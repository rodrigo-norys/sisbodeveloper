import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import galaxyPins from '../checks/galaxy-pins.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { createFixtureRepo } from './helpers/fixture-repo.mjs';

const lines = (findings) => findings.map(formatFinding);
const DIGEST = `sha256:${'a'.repeat(64)}`;

describe('galaxy-pins check', () => {
  let fixture;
  beforeEach(() => {
    fixture = createFixtureRepo();
  });
  afterEach(() => fixture.cleanup());

  const run = async () => lines(await fixture.runCheck(galaxyPins));

  describe('the collections in ansible/requirements.yml', () => {
    test('passes collections: []', async () => {
      fixture.write('ansible/requirements.yml', '---\ncollections: []\n');
      assert.deepEqual(await run(), []);
    });

    test('passes an exact version', async () => {
      fixture.write('ansible/requirements.yml', '---\ncollections:\n  - name: community.general\n    version: 10.4.0\n');
      assert.deepEqual(await run(), []);
    });

    test('fails an entry without a version, one with a range, and a git source without a commit', async () => {
      fixture.write(
        'ansible/requirements.yml',
        [
          '---',
          'collections:',
          '  - name: community.general',
          '  - name: containers.podman',
          "    version: '>=1.10.0'",
          '  - name: https://github.com/example/collection.git',
          '    type: git',
          '    version: main',
          '',
        ].join('\n'),
      );
      assert.deepEqual(await run(), [
        'galaxy-pins  ansible/requirements.yml:3  community.general has no exact version',
        'galaxy-pins  ansible/requirements.yml:4  containers.podman has no exact version: >=1.10.0',
        'galaxy-pins  ansible/requirements.yml:6  https://github.com/example/collection.git from git has no commit: main',
      ]);
    });
  });

  describe('the images in the Quadlet files and the Containerfile', () => {
    test('passes a tag with its digest, and an Image= naming a .build unit', async () => {
      fixture.write('ansible/roles/web/templates/caddy.container.j2', `[Container]\nImage=docker.io/library/caddy:2.11.9-alpine@${DIGEST}\n`);
      fixture.write('ansible/roles/jobs/templates/job@.container.j2', '[Container]\nImage=site-jobs.build\n');
      fixture.write('ansible/roles/jobs/files/Containerfile', `FROM docker.io/almalinux/10-minimal:10@${DIGEST}\n`);
      assert.deepEqual(await run(), []);
    });

    test('fails an Image= or a FROM with a tag and no digest, and one with a digest and no tag', async () => {
      fixture.write('ansible/roles/web/files/caddy.container', '[Container]\nImage=docker.io/library/caddy:2.11.9-alpine\n');
      fixture.write('ansible/roles/web/files/tunnel.container', `[Container]\nImage=docker.io/cloudflare/cloudflared@${DIGEST}\n`);
      fixture.write('ansible/roles/jobs/files/Containerfile', 'FROM docker.io/almalinux/10-minimal:10\n');
      assert.deepEqual(await run(), [
        'galaxy-pins  ansible/roles/jobs/files/Containerfile:1  image without its digest: docker.io/almalinux/10-minimal:10',
        'galaxy-pins  ansible/roles/web/files/caddy.container:2  image without its digest: docker.io/library/caddy:2.11.9-alpine',
        `galaxy-pins  ansible/roles/web/files/tunnel.container:2  image without its tag: docker.io/cloudflare/cloudflared@${DIGEST}`,
      ]);
    });

    test('fails an Image= with a tag and no digest in a .image file', async () => {
      fixture.write('ansible/roles/web/files/caddy.image', '[Image]\nImage=docker.io/library/caddy:2.11.9-alpine\n');
      assert.deepEqual(await run(), ['galaxy-pins  ansible/roles/web/files/caddy.image:2  image without its digest: docker.io/library/caddy:2.11.9-alpine']);
    });

    test('fails an ADD of a URL without --checksum=sha256:, and passes one with it', async () => {
      fixture.write(
        'ansible/roles/jobs/files/Containerfile',
        [
          `FROM docker.io/almalinux/10-minimal:10@${DIGEST}`,
          'ADD https://example.invalid/tool.tar.gz /tmp/tool.tar.gz',
          `ADD --checksum=${DIGEST} \\`,
          '    https://example.invalid/other.tar.gz /tmp/other.tar.gz',
          '',
        ].join('\n'),
      );
      assert.deepEqual(await run(), [
        'galaxy-pins  ansible/roles/jobs/files/Containerfile:2  ADD of a URL without --checksum=sha256:',
      ]);
    });
  });
});
