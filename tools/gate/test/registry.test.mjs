import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { checks } from '../checks/index.mjs';
import { createFixtureRepo, projectFilePaths } from './helpers/fixture-repo.mjs';

const ALL = ['full', 'staged', 'history'];
const OFFLINE = ['full', 'staged'];
const CONTRACT = [
  ['env-files', ALL],
  ['build-artifacts', ALL],
  ['secrets', ALL],
  ['user-paths', ALL],
  ['addresses', ALL],
  ['metadata', ALL],
  ['identifiers', OFFLINE],
  ['versions', OFFLINE],
  ['npmrc', OFFLINE],
  ['signatures', ['full']],
  ['adr-dependencies', OFFLINE],
  ['line-endings', OFFLINE],
  ['permissions', OFFLINE],
  ['sandbox-settings', OFFLINE],
  ['project-instructions', OFFLINE],
];

describe('check registry', () => {
  test("holds exactly the fifteen checks of the gate's contract, each with its modes, in order", () => {
    assert.deepEqual(
      checks.map((check) => [check.id, check.modes]),
      CONTRACT,
    );
  });
});

describe('the gate on a copy of the project', () => {
  let fixture;
  before(() => {
    fixture = createFixtureRepo({ copy: projectFilePaths() });
    fixture.stage();
    fixture.commit();
  });
  after(() => fixture.cleanup());

  test('exits 0 on the project as it is', () => {
    const result = fixture.runCli();
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /^gate {2}full: 15 checks, 0 findings, 0 notices$/m);
  });

  test("exits 1, with the contract's line form, once one forbidden sample is added", () => {
    fixture.write('config/.env', 'VALUE=1\n');
    const result = fixture.runCli();
    assert.equal(result.status, 1);
    assert.equal(result.stderr, 'env-files  config/.env  environment file\n');
    assert.match(result.stdout, /^gate {2}full: 15 checks, 1 findings, 0 notices$/m);
  });
});
