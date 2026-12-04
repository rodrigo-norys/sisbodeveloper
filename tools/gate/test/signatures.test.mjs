import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { after, afterEach, before, beforeEach, describe, test } from 'node:test';
import signatures, { countRegistryPackages } from '../checks/signatures.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { createFixtureRepo } from './helpers/fixture-repo.mjs';
import { makeWorkDirectory, npmEnvironment, packProbePackage, runNpm, startLocalRegistry } from './helpers/npm-project.mjs';

const lines = (findings) => findings.map(formatFinding);

describe('signatures check', () => {
  let work;
  let probe;
  let fixture;
  before(() => {
    work = makeWorkDirectory();
    probe = packProbePackage(work.directory, npmEnvironment(path.join(work.directory, 'cache')));
  });
  after(() => work.remove());
  beforeEach(() => {
    fixture = createFixtureRepo({ copy: ['.node-version', '.npmrc'] });
    fixture.write('package.json', `${JSON.stringify({ name: 'fixture', version: '0.0.0', private: true }, null, 2)}\n`);
    fixture.write(
      'package-lock.json',
      `${JSON.stringify({ name: 'fixture', version: '0.0.0', lockfileVersion: 3, requires: true, packages: { '': { name: 'fixture', version: '0.0.0' } } }, null, 2)}\n`,
    );
  });
  afterEach(() => fixture.cleanup());

  test('passes a lock file that holds 0 registry packages', async () => {
    assert.equal(countRegistryPackages(readFileSync(path.join(fixture.root, 'package-lock.json'), 'utf8')), 0);
    assert.deepEqual(lines(await fixture.runCheck(signatures)), []);
  });

  for (const [signature, expected] of [
    ['valid', []],
    ['invalid', ['signatures  package-lock.json  npm audit signatures: 1 package has an invalid registry signature:']],
  ]) {
    test(`a registry package with a ${signature} registry signature ${signature === 'valid' ? 'passes' : 'fails'}`, async () => {
      const registry = await startLocalRegistry(probe, signature);
      const env = npmEnvironment(path.join(work.directory, 'cache'), { npm_config_registry: registry.url });
      try {
        const installed = runNpm(fixture.root, ['install', '--save-exact', `${probe.name}@${probe.version}`], env);
        assert.equal(installed.status, 0, installed.output);
        const lock = fixture.git('status', '--short', '--', 'package-lock.json');
        assert.match(lock, /package-lock\.json/);
        assert.deepEqual(lines(await fixture.runCheck(signatures, 'full', env)), expected);
      } finally {
        registry.stop();
      }
    });
  }
});
