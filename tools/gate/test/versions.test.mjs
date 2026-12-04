import assert from 'node:assert/strict';
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import versions from '../checks/versions.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { createFixtureRepo } from './helpers/fixture-repo.mjs';

const KINDS = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'];
const NOT_EXACT = ['^1.2.3', '~1.2.3', '*', 'latest', 'next', '>=1.0.0', '1.x', '1.2', '1.2.3 - 2.0.0', 'git+https://github.com/a/b.git', 'github:a/b', 'https://example.com/b.tgz', 'file:../b'];
const lines = (findings) => findings.map(formatFinding).filter((line) => !line.includes('  npm  '));

describe('versions check', () => {
  let fixture;
  beforeEach(() => {
    fixture = createFixtureRepo();
  });
  afterEach(() => fixture.cleanup());

  const writeManifest = (manifest) => fixture.write('package.json', `${JSON.stringify({ name: 'x', private: true, ...manifest }, null, 2)}\n`);

  for (const specifier of NOT_EXACT) {
    test(`fails on "${specifier}" in each dependency kind, naming the dependency`, async () => {
      writeManifest(Object.fromEntries(KINDS.map((kind) => [kind, { [`pkg-${kind}`]: specifier }])));
      const findings = lines(await fixture.runCheck(versions));
      assert.equal(findings.length, KINDS.length, findings.join('\n'));
      for (const kind of KINDS) {
        assert.ok(findings.some((line) => line.includes(`${kind} pkg-${kind}: "${specifier}" is not an exact version`)), kind);
      }
      assert.match(findings[0], /^versions {2}package\.json:\d+ {2}/);
    });
  }

  test('passes exact versions, with a pre-release and a build', async () => {
    writeManifest({ dependencies: { a: '1.2.3', b: '2.0.0-rc.1' }, devDependencies: { c: '0.0.1+build.5' } });
    assert.deepEqual(lines(await fixture.runCheck(versions)), []);
  });

  describe('npm floor', () => {
    let stubDirectory;
    beforeEach(() => {
      stubDirectory = mkdtempSync(path.join(os.tmpdir(), 'gate-npm-stub-'));
    });
    afterEach(() => rmSync(stubDirectory, { recursive: true, force: true }));

    const withNpm = async (version) => {
      writeFileSync(path.join(stubDirectory, 'npm'), `#!/bin/sh\necho ${version}\n`);
      chmodSync(path.join(stubDirectory, 'npm'), 0o755);
      writeManifest({});
      const findings = await fixture.runCheck(versions, 'full', { PATH: `${stubDirectory}:${process.env.PATH}` });
      return findings.map(formatFinding);
    };

    test('fails on npm 11.14.0', async () => {
      assert.deepEqual(await withNpm('11.14.0'), ['versions  npm  npm 11.14.0 is below the floor 11.15.0']);
    });

    test('passes npm 11.15.0', async () => {
      assert.deepEqual(await withNpm('11.15.0'), []);
    });
  });

  test('the gate exits 2 when .node-version differs from the running Node', () => {
    fixture.write('.node-version', '24.0.0\n');
    assert.equal(fixture.runCli().status, 2);
  });
});
