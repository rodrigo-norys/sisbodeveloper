import hashlib
import http.server
import io
import json
import os
import shutil
import sys
import tarfile
import tempfile
import threading
import unittest
import unittest.mock
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import site_release  # noqa: E402

REPOSITORY = 'owner/site'
REPOSITORY_ID = '1001'
OWNER_ID = '2002'
WORKFLOW = f'{REPOSITORY}/.github/workflows/publish.yml'
MAX_ARCHIVE_BYTES = 100_000

GH_STUB = r'''#!/usr/bin/env python3
import hashlib, json, sys
args = sys.argv[1:]
if args[:2] != ['attestation', 'verify']:
    sys.exit(2)
target = args[2]
option = lambda name: args[args.index(name) + 1]
bundle = json.load(open(option('--bundle')))
digest = hashlib.sha256(open(target, 'rb').read()).hexdigest()
name = target.rsplit('/', 1)[-1]
if bundle['subjects'].get(name) != digest:
    print('digest not in the attestation', file=sys.stderr); sys.exit(1)
if bundle['workflow'] != option('--signer-workflow') or bundle['repository'] != option('--repo'):
    print('signer does not match', file=sys.stderr); sys.exit(1)
certificate = {'sourceRepositoryIdentifier': bundle['repository_id'], 'sourceRepositoryOwnerIdentifier': bundle['owner_id']}
print(json.dumps([{'verificationResult': {'signature': {'certificate': certificate}}}]))
'''


def sha256(content):
    return hashlib.sha256(content).hexdigest()


class FakeGitHub:
    """Serves a release list and its assets on the loopback address."""

    def __init__(self, root):
        self.root = Path(root)
        self.releases = []
        self.requests = []
        fake = self

        class Handler(http.server.BaseHTTPRequestHandler):
            def do_GET(self):
                fake.requests.append(self.path)
                if self.path.startswith(f'/repos/{REPOSITORY}/releases'):
                    body = json.dumps(fake.releases).encode()
                else:
                    file = fake.root / self.path.lstrip('/')
                    if not file.is_file():
                        self.send_response(404)
                        self.end_headers()
                        return
                    body = file.read_bytes()
                self.send_response(200)
                self.send_header('Content-Length', str(len(body)))
                self.end_headers()
                self.wfile.write(body)

            def log_message(self, *args):
                pass

        self.server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Handler)
        self.url = f'http://127.0.0.1:{self.server.server_address[1]}'
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def stop(self):
        self.server.shutdown()
        self.server.server_close()

    def publish(self, tag, files=None, *, workflow=WORKFLOW, repository_id=REPOSITORY_ID, extra_byte=False,
                version=None, extra_member=None, unlisted_file=None, latest=False, listed_size=None):
        files = dict(files or {'index.html': b'<!doctype html><title>Site</title>\n'})
        files['version.json'] = json.dumps({'version': version or tag}).encode()
        sums = ''.join(f'{sha256(content)}  {name}\n' for name, content in sorted(files.items()))
        if unlisted_file:
            files[unlisted_file] = b'not in SHA256SUMS\n'
        if extra_byte:
            files['index.html'] = files['index.html'] + b'!'
        folder = self.root / tag
        folder.mkdir(parents=True)
        archive = io.BytesIO()
        with tarfile.open(fileobj=archive, mode='w:gz') as tar:
            for name, content in sorted(files.items()):
                info = tarfile.TarInfo(name)
                info.size = len(content)
                tar.addfile(info, io.BytesIO(content))
            if extra_member:
                tar.addfile(extra_member, io.BytesIO(b'x') if extra_member.isfile() else None)
        archive_name = f'site-{tag}.tar.gz'
        (folder / archive_name).write_bytes(archive.getvalue())
        (folder / 'SHA256SUMS').write_text(sums)
        bundle = {
            'workflow': workflow, 'repository': REPOSITORY, 'repository_id': repository_id, 'owner_id': OWNER_ID,
            'subjects': {archive_name: sha256(archive.getvalue()), 'SHA256SUMS': sha256(sums.encode())},
        }
        (folder / f'site-{tag}.sigstore.json').write_text(json.dumps(bundle))
        assets = [{'name': name, 'browser_download_url': f'{self.url}/{tag}/{name}',
                   'size': listed_size or (folder / name).stat().st_size}
                  for name in (archive_name, 'SHA256SUMS', f'site-{tag}.sigstore.json')]
        self.releases.append({'tag_name': tag, 'draft': False, 'prerelease': False, 'assets': assets,
                              'make_latest': 'true' if latest else 'false'})


class SiteReleaseTest(unittest.TestCase):
    def setUp(self):
        self.work = Path(tempfile.mkdtemp(prefix='site-release-'))
        self.github = FakeGitHub(self.work / 'github')
        self.site = self.work / 'srv-site'
        self.state_directory = self.work / 'state'
        gh = self.work / 'gh'
        gh.write_text(GH_STUB)
        gh.chmod(0o755)
        self.purges = []
        self.config = site_release.Config(
            repository=REPOSITORY, repository_id=REPOSITORY_ID, owner_id=OWNER_ID,
            api=self.github.url, site_root=self.site, state_directory=self.state_directory, gh=str(gh),
            purge=lambda: self.purges.append('purged'), max_archive_bytes=MAX_ARCHIVE_BYTES,
        )

    def tearDown(self):
        self.github.stop()
        shutil.rmtree(self.work, ignore_errors=True)

    def pull(self):
        return site_release.pull(self.config)

    def in_use(self):
        current = self.site / 'current'
        return os.readlink(current).rsplit('/', 1)[-1] if current.is_symlink() else None

    def state(self):
        return json.loads((self.state_directory / 'state.json').read_text())

    def test_installs_the_highest_release_and_switches_current_by_a_rename(self):
        self.github.publish('v1')
        self.github.publish('v2')
        self.assertEqual(self.pull(), 0)
        self.assertEqual(self.in_use(), 'v2')
        self.assertTrue((self.site / 'current').is_symlink())
        self.assertEqual((self.site / 'current' / 'version.json').read_text(), '{"version": "v2"}')

    def test_discards_a_release_from_another_workflow_and_installs_the_next_legitimate_one(self):
        self.github.publish('v1')
        self.github.publish('v2', workflow=f'{REPOSITORY}/.github/workflows/other.yml')
        self.assertEqual(self.pull(), 0)
        self.assertEqual(self.in_use(), 'v1')

    def test_discards_a_release_whose_repository_identifier_differs(self):
        self.github.publish('v1')
        self.github.publish('v2', repository_id='9999')
        self.pull()
        self.assertEqual(self.in_use(), 'v1')

    def test_discards_a_release_with_one_extra_byte_in_a_file(self):
        self.github.publish('v1')
        self.github.publish('v2', extra_byte=True)
        self.pull()
        self.assertEqual(self.in_use(), 'v1')

    def test_discards_a_release_with_a_file_outside_sha256sums(self):
        self.github.publish('v1')
        self.github.publish('v2', unlisted_file='extra.html')
        self.pull()
        self.assertEqual(self.in_use(), 'v1')

    def test_discards_a_release_whose_version_json_differs_from_its_tag(self):
        self.github.publish('v1')
        self.github.publish('v2', version='v3')
        self.pull()
        self.assertEqual(self.in_use(), 'v1')

    def test_never_reads_the_latest_mark(self):
        self.github.publish('v1', latest=True)
        self.github.publish('v2')
        self.pull()
        self.assertEqual(self.in_use(), 'v2')

    def test_only_older_releases_change_nothing(self):
        self.github.publish('v1')
        self.github.publish('v2')
        self.pull()
        self.purges.clear()
        self.github.releases = [release for release in self.github.releases if release['tag_name'] == 'v1']
        self.assertEqual(self.pull(), 0)
        self.assertEqual(self.in_use(), 'v2')
        self.assertEqual(self.purges, [])

    def test_with_no_release_that_passes_current_stays(self):
        self.github.publish('v1')
        self.pull()
        self.github.publish('v2', extra_byte=True)
        self.assertEqual(self.pull(), 0)
        self.assertEqual(self.in_use(), 'v1')

    def test_refuses_an_archive_that_escapes_its_folder_before_writing_any_file(self):
        for name, member in [
            ('absolute', self._member('/tmp/escaped.html')),
            ('dot-dot', self._member('../escaped.html')),
            ('link', self._link('index-link.html', '/etc/passwd')),
        ]:
            with self.subTest(name):
                self.github.releases.clear()
                shutil.rmtree(self.github.root, ignore_errors=True)
                self.github.publish('v1', extra_member=member)
                self.assertEqual(self.pull(), 0)
                self.assertIsNone(self.in_use())
                releases = self.site / 'releases'
                self.assertEqual(sorted(path.name for path in releases.iterdir()) if releases.exists() else [], [])

    def test_keeps_the_previous_release_and_removes_older_ones(self):
        for tag in ('v1', 'v2', 'v3'):
            self.github.publish(tag)
            self.pull()
        self.assertEqual(sorted(path.name for path in (self.site / 'releases').iterdir()), ['v2', 'v3'])
        self.assertEqual(self.state()['previous'], 'v2')

    def test_rollback_switches_to_the_previous_release_marks_withdrawn_and_removes_its_folder(self):
        self.github.publish('v1')
        self.pull()
        self.github.publish('v2')
        self.pull()
        self.purges.clear()
        self.assertEqual(site_release.rollback(self.config), 0)
        self.assertEqual(self.in_use(), 'v1')
        self.assertEqual(self.state()['withdrawn'], ['v2'])
        self.assertFalse((self.site / 'releases' / 'v2').exists())
        self.assertEqual(self.purges, ['purged'])

    def test_the_next_pull_does_not_reinstall_a_withdrawn_release_while_a_higher_one_installs(self):
        self.github.publish('v1')
        self.pull()
        self.github.publish('v2')
        self.pull()
        site_release.rollback(self.config)
        self.pull()
        self.assertEqual(self.in_use(), 'v1')
        self.github.publish('v3')
        self.pull()
        self.assertEqual(self.in_use(), 'v3')

    def test_a_rollback_with_no_previous_release_fails_and_changes_nothing(self):
        self.github.publish('v1')
        self.pull()
        for moment in ('after the first install', 'after another rollback'):
            with self.subTest(moment):
                if moment == 'after another rollback':
                    self.github.publish('v2')
                    self.pull()
                    site_release.rollback(self.config)
                before = (self.in_use(), (self.state_directory / 'state.json').read_text())
                self.purges.clear()
                self.assertEqual(site_release.rollback(self.config), 1)
                self.assertEqual((self.in_use(), (self.state_directory / 'state.json').read_text()), before)
                self.assertEqual(self.purges, [])

    def test_discards_a_release_listed_above_the_cap_without_downloading_it_and_installs_the_next_one(self):
        self.github.publish('v1')
        self.github.publish('v2', listed_size=MAX_ARCHIVE_BYTES + 1)
        self.assertEqual(self.pull(), 0)
        self.assertEqual(self.in_use(), 'v1')
        self.assertEqual([path for path in self.github.requests if path.startswith('/v2/')], [])

    def test_stops_a_download_that_grows_past_the_cap_and_discards_its_release(self):
        self.github.publish('v1')
        self.github.publish('v2', files={'photo.jpg': os.urandom(MAX_ARCHIVE_BYTES * 2)}, listed_size=1000)
        self.assertEqual(self.pull(), 0)
        self.assertEqual(self.in_use(), 'v1')
        self.assertEqual([path for path in self.github.requests if path.startswith('/v2/')], ['/v2/site-v2.tar.gz'])
        self.assertEqual([path.name for path in self.state_directory.iterdir()], ['state.json'])

    def test_a_stopped_download_writes_no_more_than_the_cap(self):
        self.github.publish('v1', files={'photo.jpg': os.urandom(MAX_ARCHIVE_BYTES * 2)})
        target = self.work / 'archive'
        with self.assertRaises(site_release.Discarded):
            site_release.download_file(f'{self.github.url}/v1/site-v1.tar.gz', target, MAX_ARCHIVE_BYTES)
        self.assertLessEqual(target.stat().st_size, MAX_ARCHIVE_BYTES)

    def test_installs_a_release_under_the_cap(self):
        self.github.publish('v1', files={'photo.jpg': os.urandom(MAX_ARCHIVE_BYTES // 2)})
        self.assertEqual(self.pull(), 0)
        self.assertEqual(self.in_use(), 'v1')

    def test_the_cap_is_50_mib_unless_the_environment_sets_it(self):
        environment = {'SITE_RELEASE_REPOSITORY': REPOSITORY, 'SITE_RELEASE_REPOSITORY_ID': REPOSITORY_ID,
                       'SITE_RELEASE_OWNER_ID': OWNER_ID}
        with unittest.mock.patch.dict(os.environ, environment, clear=True):
            self.assertEqual(site_release.config_from_environment().max_archive_bytes, 50 * 1024 * 1024)
            os.environ['SITE_RELEASE_MAX_ARCHIVE_BYTES'] = '1000'
            self.assertEqual(site_release.config_from_environment().max_archive_bytes, 1000)

    def test_purges_after_each_switch(self):
        self.github.publish('v1')
        self.pull()
        self.github.publish('v2')
        self.pull()
        self.assertEqual(self.purges, ['purged', 'purged'])

    def test_the_purge_reads_the_token_from_its_secret_file(self):
        token = self.work / 'purge-token'
        token.write_text('token-value\n')
        requests = []
        purge = site_release.cloudflare_purge(
            zone='zone-id', token_file=token, api='https://api.cloudflare.invalid/client/v4',
            send=lambda url, headers, body: requests.append((url, headers, body)) or {'success': True},
        )
        purge()
        url, headers, body = requests[0]
        self.assertEqual(url, 'https://api.cloudflare.invalid/client/v4/zones/zone-id/purge_cache')
        self.assertEqual(headers['Authorization'], 'Bearer token-value')
        self.assertEqual(json.loads(body), {'purge_everything': True})
        self.assertEqual(site_release.DEFAULT_PURGE_TOKEN_FILE, '/run/secrets/purge-token')

    @staticmethod
    def _member(name):
        info = tarfile.TarInfo(name)
        info.size = 1
        return info

    @staticmethod
    def _link(name, target):
        info = tarfile.TarInfo(name)
        info.type = tarfile.SYMTYPE
        info.linkname = target
        return info


if __name__ == '__main__':
    unittest.main()
