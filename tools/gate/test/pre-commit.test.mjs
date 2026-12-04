import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { createHookedRepo } from './helpers/hooked-repo.mjs';
import { githubToken } from './helpers/secret-samples.mjs';

describe('pre-commit hook', () => {
  let fixture;
  beforeEach(() => {
    fixture = createHookedRepo();
  });
  afterEach(() => fixture.cleanup());

  test('refuses a hand commit with a staged secret, citing the file and the line', () => {
    const start = fixture.head();
    fixture.write('scripts/deploy.sh', `#!/bin/sh\nexport TOKEN=${githubToken()}\n`).stage('scripts/deploy.sh');
    const result = fixture.tryCommit('feat(deploy): add the deploy script');
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /secrets {2}scripts\/deploy\.sh:2 {2}github-pat/);
    assert.equal(fixture.head(), start);
  });

  test('passes a clean commit with nothing in specs/ staged', () => {
    const start = fixture.head();
    fixture.write('docs/notes.md', 'clean\n').stage('docs/notes.md');
    const result = fixture.tryCommit('docs(notes): add notes');
    assert.equal(result.status, 0, result.stderr);
    assert.notEqual(fixture.head(), start);
  });

  test('fails, naming what is missing, when the gate is not there', () => {
    const start = fixture.head();
    fixture.remove('tools/gate/cli.mjs');
    fixture.write('docs/notes.md', 'clean\n').stage('docs/notes.md');
    const result = fixture.tryCommit('docs(notes): add notes');
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /tools\/gate\/cli\.mjs is missing/);
    assert.equal(fixture.head(), start);
  });
});
