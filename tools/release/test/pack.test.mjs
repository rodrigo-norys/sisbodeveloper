import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { pack } from '../pack.mjs';

const FILES = {
  'index.html': '<!doctype html><title>Root</title>\n',
  'en/index.html': '<!doctype html><title>Home</title>\n',
  'en/404/index.html': '<!doctype html><title>Not found</title>\n',
  'version.json': '{"version":"v7"}',
  '_astro/page.3f2a.js': 'console.log(1);\n',
};

const sha256 = (content) => createHash('sha256').update(content).digest('hex');

describe('pack', () => {
  let work;
  let result;
  before(() => {
    work = mkdtempSync(path.join(os.tmpdir(), 'release-pack-'));
    const build = path.join(work, 'dist');
    for (const [filePath, content] of Object.entries(FILES)) {
      mkdirSync(path.dirname(path.join(build, filePath)), { recursive: true });
      writeFileSync(path.join(build, filePath), content);
    }
    result = pack({ buildDirectory: build, tag: 'v7', outputDirectory: path.join(work, 'out') });
  });
  after(() => rmSync(work, { recursive: true, force: true }));

  test('names the archive site-<tag>.tar.gz and writes SHA256SUMS beside it', () => {
    assert.deepEqual(
      [path.basename(result.archive), path.basename(result.digests)],
      ['site-v7.tar.gz', 'SHA256SUMS'],
    );
  });

  test("holds every file of the build in the archive, with paths relative to the site's root", () => {
    const listed = spawnSync('tar', ['-tzf', result.archive], { encoding: 'utf8' });
    assert.equal(listed.status, 0, listed.stderr);
    const entries = listed.stdout.split('\n').filter((entry) => entry && !entry.endsWith('/'));
    assert.deepEqual(entries.sort(), Object.keys(FILES).sort());
  });

  test('lists every file once in SHA256SUMS, sorted by path, with its correct digest', () => {
    const expected = Object.keys(FILES)
      .sort()
      .map((filePath) => `${sha256(FILES[filePath])}  ${filePath}`);
    assert.deepEqual(readFileSync(result.digests, 'utf8').trimEnd().split('\n'), expected);
  });
});
