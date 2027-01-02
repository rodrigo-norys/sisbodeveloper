import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { pack } from '../pack.mjs';
import { unpack } from '../unpack.mjs';

const TAG = 'v7';
const REPOSITORY = { repository: 'owner/site', repositoryId: '11', ownerId: '22' };
const FILES = { 'index.html': '<!doctype html><title>Root</title>\n', 'en/index.html': '<!doctype html><title>Home</title>\n' };

describe('unpack', () => {
  let work;
  let releaseDirectory;
  let outputDirectory;
  let gh;
  beforeEach(() => {
    work = mkdtempSync(path.join(os.tmpdir(), 'release-unpack-'));
    releaseDirectory = path.join(work, 'release');
    outputDirectory = path.join(work, 'site');
    gh = path.join(work, 'gh');
    writeRelease({ ...FILES, 'version.json': '{"version":"v7"}' });
    stubGh({ status: 0, repositoryId: '11', ownerId: '22' });
  });
  afterEach(() => rmSync(work, { recursive: true, force: true }));

  function writeRelease(files) {
    const build = mkdtempSync(path.join(work, 'build-'));
    for (const [filePath, content] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(build, filePath)), { recursive: true });
      writeFileSync(path.join(build, filePath), content);
    }
    pack({ buildDirectory: build, tag: TAG, outputDirectory: releaseDirectory });
    writeFileSync(path.join(releaseDirectory, `site-${TAG}.sigstore.json`), '{}');
  }

  function stubGh({ status, repositoryId, ownerId }) {
    const certificate = { sourceRepositoryIdentifier: repositoryId, sourceRepositoryOwnerIdentifier: ownerId };
    const answer = JSON.stringify([{ verificationResult: { signature: { certificate } } }]);
    writeFileSync(gh, `#!/bin/sh\nprintf '%s\\n' "$*" >> '${gh}.calls'\n[ ${status} -eq 0 ] && printf '%s' '${answer}' || echo 'no matching attestation' >&2\nexit ${status}\n`);
    chmodSync(gh, 0o755);
  }

  const run = (overrides = {}) => unpack({ releaseDirectory, tag: TAG, outputDirectory, ...REPOSITORY, gh, ...overrides });

  test('unpacks a release whose attestation, digests and version match', () => {
    run();
    assert.equal(readFileSync(path.join(outputDirectory, 'en/index.html'), 'utf8'), FILES['en/index.html']);
  });

  test('verifies the archive and SHA256SUMS against the publication workflow on main, on a GitHub-hosted runner', () => {
    run();
    const calls = readFileSync(`${gh}.calls`, 'utf8').trimEnd().split('\n');
    assert.deepEqual(calls.map((call) => path.basename(call.split(' ')[2])), ['site-v7.tar.gz', 'SHA256SUMS']);
    for (const call of calls) {
      assert.match(call, /--repo owner\/site --signer-workflow owner\/site\/\.github\/workflows\/publish\.yml --source-ref refs\/heads\/main --deny-self-hosted-runners/);
    }
  });

  test('refuses a release whose attestation does not verify, before unpacking it', () => {
    stubGh({ status: 1, repositoryId: '11', ownerId: '22' });
    assert.throws(() => run(), /does not verify: no matching attestation/);
    assert.equal(existsSync(outputDirectory), false);
  });

  test('refuses an attestation of another repository or owner identifier', () => {
    stubGh({ status: 0, repositoryId: '99', ownerId: '22' });
    assert.throws(() => run(), /another repository or owner identifier/);
    stubGh({ status: 0, repositoryId: '11', ownerId: '99' });
    assert.throws(() => run(), /another repository or owner identifier/);
  });

  test('refuses a file with one extra byte', () => {
    const digests = readFileSync(path.join(releaseDirectory, 'SHA256SUMS'));
    writeRelease({ ...FILES, 'index.html': `${FILES['index.html']} `, 'version.json': '{"version":"v7"}' });
    writeFileSync(path.join(releaseDirectory, 'SHA256SUMS'), digests);
    assert.throws(() => run(), /the digest differs: index\.html/);
  });

  test('refuses a file outside SHA256SUMS', () => {
    const digests = readFileSync(path.join(releaseDirectory, 'SHA256SUMS'));
    writeRelease({ ...FILES, 'extra.html': 'extra', 'version.json': '{"version":"v7"}' });
    writeFileSync(path.join(releaseDirectory, 'SHA256SUMS'), digests);
    assert.throws(() => run(), /differ from SHA256SUMS: extra\.html/);
  });

  test('refuses a version.json that differs from the tag', () => {
    writeRelease({ ...FILES, 'version.json': '{"version":"v6"}' });
    assert.throws(() => run(), /version\.json holds v6, not v7/);
  });

  test('refuses to run without the identifiers of the repository', () => {
    assert.throws(() => run({ repositoryId: undefined }), /identifier/);
  });
});
