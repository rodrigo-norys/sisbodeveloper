import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import envFiles from '../checks/env-files.mjs';
import { isWorkingPath, readWorkingFile } from '../lib/file-sets.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { createFixtureRepo } from './helpers/fixture-repo.mjs';

const lines = (findings) => findings.map(formatFinding);

describe('env-files check', () => {
  let fixture;
  beforeEach(() => {
    fixture = createFixtureRepo();
  });
  afterEach(() => fixture.cleanup());

  test('fails on a staged .env, citing the path', async () => {
    fixture.write('.env', 'VALUE=1\n').stage('.env');
    assert.deepEqual(lines(await fixture.runCheck(envFiles, 'staged')), ['env-files  .env  environment file']);
  });

  test('fails on a .env.<anything> in a subfolder', async () => {
    fixture.write('config/.env.production', 'VALUE=1\n').stage();
    assert.deepEqual(lines(await fixture.runCheck(envFiles)), ['env-files  config/.env.production  environment file']);
  });

  test('fails on a new .env neither added nor ignored, in the full mode', async () => {
    fixture.write('app/.env', 'VALUE=1\n');
    assert.deepEqual(lines(await fixture.runCheck(envFiles)), ['env-files  app/.env  environment file']);
  });

  test("keeps a path it cannot read, such as the device Claude Code's sandbox mounts over a .env, and reads it as empty", () => {
    const made = spawnSync('mkfifo', [path.join(fixture.root, '.env')]);
    assert.equal(made.status, 0);
    assert.equal(isWorkingPath(fixture.root, '.env'), true);
    assert.equal(readWorkingFile(fixture.root, '.env').length, 0);
  });

  test('passes an ignored .env', async () => {
    fixture.write('.gitignore', '.env\n').write('.env', 'VALUE=1\n');
    assert.deepEqual(lines(await fixture.runCheck(envFiles)), []);
  });

  test('passes a name that only starts like an environment file', async () => {
    fixture.write('docs/.environment.md', 'text\n').write('docs/env.md', 'text\n');
    assert.deepEqual(lines(await fixture.runCheck(envFiles)), []);
  });
});
