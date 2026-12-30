#!/usr/bin/env python3
"""site-release: installs only a release that proves it came from the publication workflow."""

import dataclasses
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import urllib.request
from pathlib import Path, PurePosixPath
from typing import Callable

VERSION_TAG = re.compile(r'^v(\d+)$')
DEFAULT_PURGE_TOKEN_FILE = '/run/secrets/purge-token'
HTTP_TIMEOUT_SECONDS = 60
DEFAULT_MAX_ARCHIVE_BYTES = 50 * 1024 * 1024
DOWNLOAD_CHUNK_BYTES = 64 * 1024


class Discarded(Exception):
    """A release that fails a check: logged, and the next candidate is tried."""


@dataclasses.dataclass
class Config:
    repository: str
    repository_id: str
    owner_id: str
    api: str
    site_root: Path
    state_directory: Path
    gh: str
    purge: Callable[[], None]
    max_archive_bytes: int = DEFAULT_MAX_ARCHIVE_BYTES

    @property
    def releases_directory(self):
        return Path(self.site_root) / 'releases'

    @property
    def state_file(self):
        return Path(self.state_directory) / 'state.json'


def log(message):
    print(message, flush=True)


def tag_number(tag):
    match = VERSION_TAG.match(tag or '')
    return int(match.group(1)) if match else None


def read_state(config):
    if config.state_file.exists():
        return json.loads(config.state_file.read_text())
    return {'in_use': None, 'previous': None, 'withdrawn': []}


def write_state(config, state):
    Path(config.state_directory).mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile('w', dir=config.state_directory, delete=False) as staged:
        json.dump(state, staged, indent=2)
        staged.write('\n')
    os.replace(staged.name, config.state_file)


def http_get(url):
    request = urllib.request.Request(url, headers={'Accept': 'application/vnd.github+json', 'User-Agent': 'site-release'})
    with urllib.request.urlopen(request, timeout=HTTP_TIMEOUT_SECONDS) as response:
        return response.read()


def download_file(url, target, max_bytes):
    request = urllib.request.Request(url, headers={'User-Agent': 'site-release'})
    written = 0
    with urllib.request.urlopen(request, timeout=HTTP_TIMEOUT_SECONDS) as response, open(target, 'wb') as file:
        while chunk := response.read(DOWNLOAD_CHUNK_BYTES):
            written += len(chunk)
            if written > max_bytes:
                raise Discarded(f'download of {target.name} grew past {max_bytes} bytes')
            file.write(chunk)


def list_candidates(config, state):
    releases = json.loads(http_get(f'{config.api}/repos/{config.repository}/releases?per_page=100'))
    in_use = tag_number(state['in_use']) or 0
    candidates = [
        release for release in releases
        if not release.get('draft') and (tag_number(release['tag_name']) or 0) > in_use
        and release['tag_name'] not in state['withdrawn']
    ]
    return sorted(candidates, key=lambda release: tag_number(release['tag_name']), reverse=True)


def download(config, release, folder):
    tag = release['tag_name']
    names = {'archive': f'site-{tag}.tar.gz', 'digests': 'SHA256SUMS', 'bundle': f'site-{tag}.sigstore.json'}
    assets = {asset['name']: asset for asset in release.get('assets', [])}
    for name in names.values():
        if name not in assets:
            raise Discarded(f'asset missing: {name}')
        if assets[name]['size'] > config.max_archive_bytes:
            raise Discarded(f'{name} is listed with {assets[name]["size"]} bytes, above {config.max_archive_bytes}')
    files = {}
    for role, name in names.items():
        files[role] = folder / name
        download_file(assets[name]['browser_download_url'], files[role], config.max_archive_bytes)
    return files


def verify_attestation(config, file, bundle):
    result = subprocess.run(
        [config.gh, 'attestation', 'verify', str(file), '--bundle', str(bundle), '--repo', config.repository,
         '--signer-workflow', f'{config.repository}/.github/workflows/publish.yml', '--source-ref', 'refs/heads/main',
         '--deny-self-hosted-runners', '--format', 'json'],
        capture_output=True, text=True, check=False,
    )
    if result.returncode != 0:
        raise Discarded(f'attestation of {file.name} does not verify: {result.stderr.strip().splitlines()[-1:]}')
    for verified in json.loads(result.stdout):
        certificate = verified['verificationResult']['signature']['certificate']
        if (str(certificate.get('sourceRepositoryIdentifier')) != config.repository_id
                or str(certificate.get('sourceRepositoryOwnerIdentifier')) != config.owner_id):
            raise Discarded(f'attestation of {file.name} names another repository or owner identifier')


def unpack(archive, destination):
    with tarfile.open(archive, 'r:gz') as tar:
        members = tar.getmembers()
        for member in members:
            path = PurePosixPath(member.name)
            if path.is_absolute() or '..' in path.parts:
                raise Discarded(f'archive member outside its folder: {member.name}')
            try:
                tarfile.data_filter(member, str(destination))
            except tarfile.FilterError as error:
                raise Discarded(f'archive member refused: {error}') from error
        destination.mkdir(parents=True)
        tar.extractall(destination, members=members, filter='data')


def check_digests(folder, digests_file):
    expected = {}
    for line in digests_file.read_text().splitlines():
        digest, name = line.split('  ', 1)
        expected[name] = digest
    found = {str(path.relative_to(folder)): path for path in folder.rglob('*') if path.is_file() or path.is_symlink()}
    if set(found) != set(expected):
        raise Discarded(f'files differ from SHA256SUMS: {sorted(set(found) ^ set(expected))}')
    for name, path in found.items():
        if hashlib.sha256(path.read_bytes()).hexdigest() != expected[name]:
            raise Discarded(f'digest differs: {name}')


def check_version(folder, tag):
    try:
        version = json.loads((folder / 'version.json').read_text()).get('version')
    except (OSError, ValueError) as error:
        raise Discarded(f'version.json unreadable: {error}') from error
    if version != tag:
        raise Discarded(f'version.json holds {version!r}, not {tag!r}')


def switch(config, tag):
    staged_link = Path(config.site_root) / '.current-new'
    if staged_link.is_symlink():
        staged_link.unlink()
    staged_link.symlink_to(f'releases/{tag}')
    os.replace(staged_link, Path(config.site_root) / 'current')


def remove_release(config, tag):
    shutil.rmtree(config.releases_directory / tag, ignore_errors=True)


def install(config, release, state):
    tag = release['tag_name']
    config.releases_directory.mkdir(parents=True, exist_ok=True)
    work = Path(tempfile.mkdtemp(prefix='download-', dir=config.state_directory))
    incoming = config.releases_directory / f'.incoming-{tag}'
    try:
        files = download(config, release, work)
        verify_attestation(config, files['archive'], files['bundle'])
        verify_attestation(config, files['digests'], files['bundle'])
        shutil.rmtree(incoming, ignore_errors=True)
        unpack(files['archive'], incoming)
        check_digests(incoming, files['digests'])
        check_version(incoming, tag)
        remove_release(config, tag)
        incoming.rename(config.releases_directory / tag)
    finally:
        shutil.rmtree(work, ignore_errors=True)
        shutil.rmtree(incoming, ignore_errors=True)
    switch(config, tag)
    previous = state['in_use']
    for folder in config.releases_directory.iterdir():
        if folder.name not in (tag, previous):
            shutil.rmtree(folder, ignore_errors=True)
    write_state(config, {**state, 'in_use': tag, 'previous': previous})
    log(f'installed {tag}; previous {previous}')


def pull(config):
    Path(config.state_directory).mkdir(parents=True, exist_ok=True)
    state = read_state(config)
    for release in list_candidates(config, state):
        try:
            install(config, release, state)
        except Discarded as reason:
            log(f'discarded {release["tag_name"]}: {reason}')
            continue
        config.purge()
        return 0
    log(f'nothing to install; in use {state["in_use"]}')
    return 0


def rollback(config):
    state = read_state(config)
    previous = state['previous']
    if previous is None or not (config.releases_directory / previous).is_dir():
        log(f'rollback refused: no previous release is kept; in use {state["in_use"]}')
        return 1
    left = state['in_use']
    switch(config, previous)
    remove_release(config, left)
    write_state(config, {'in_use': previous, 'previous': None, 'withdrawn': [*state['withdrawn'], left]})
    log(f'rolled back from {left} to {previous}; {left} withdrawn')
    config.purge()
    return 0


def status(config):
    state = read_state(config)
    log(f'in use: {state["in_use"]}; previous: {state["previous"]}; withdrawn: {", ".join(state["withdrawn"]) or "none"}')
    return 0


def post_json(url, headers, body):
    request = urllib.request.Request(url, data=body, headers=headers, method='POST')
    with urllib.request.urlopen(request, timeout=HTTP_TIMEOUT_SECONDS) as response:
        return json.loads(response.read())


def cloudflare_purge(zone, token_file, api, send=post_json):
    def purge():
        token = Path(token_file).read_text().strip()
        answer = send(
            f'{api}/zones/{zone}/purge_cache',
            {'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'},
            json.dumps({'purge_everything': True}).encode(),
        )
        if not answer.get('success'):
            raise RuntimeError(f'purge failed: {answer.get("errors")}')
        log('cache purged')
    return purge


def config_from_environment():
    environment = os.environ
    return Config(
        repository=environment['SITE_RELEASE_REPOSITORY'],
        repository_id=environment['SITE_RELEASE_REPOSITORY_ID'],
        owner_id=environment['SITE_RELEASE_OWNER_ID'],
        api=environment.get('SITE_RELEASE_API', 'https://api.github.com'),
        site_root=Path(environment.get('SITE_RELEASE_SITE_ROOT', '/srv/site')),
        state_directory=Path(environment.get('SITE_RELEASE_STATE', '/var/lib/site-release')),
        gh=environment.get('SITE_RELEASE_GH', 'gh'),
        purge=cloudflare_purge(
            zone=environment.get('CLOUDFLARE_ZONE_ID', ''),
            token_file=environment.get('SITE_RELEASE_PURGE_TOKEN_FILE', DEFAULT_PURGE_TOKEN_FILE),
            api=environment.get('CLOUDFLARE_API', 'https://api.cloudflare.com/client/v4'),
        ),
        max_archive_bytes=int(environment.get('SITE_RELEASE_MAX_ARCHIVE_BYTES', DEFAULT_MAX_ARCHIVE_BYTES)),
    )


COMMANDS = {'pull': pull, 'rollback': rollback, 'status': status, 'purge': lambda config: config.purge() or 0}


def main(arguments):
    if len(arguments) != 1 or arguments[0] not in COMMANDS:
        print(f'usage: site-release {{{",".join(COMMANDS)}}}', file=sys.stderr)
        return 2
    try:
        return COMMANDS[arguments[0]](config_from_environment())
    except Exception as error:  # every failure ends the unit with its reason in the journal
        print(f'site-release {arguments[0]} failed: {error}', file=sys.stderr)
        return 1


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
