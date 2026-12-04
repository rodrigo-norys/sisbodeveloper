import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import addresses from '../checks/addresses.mjs';
import envFiles from '../checks/env-files.mjs';
import secrets from '../checks/secrets.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { createFixtureRepo } from './helpers/fixture-repo.mjs';
import { githubToken } from './helpers/secret-samples.mjs';

const short = (commit) => commit.slice(0, 12);
const lines = (findings) => findings.map(formatFinding);

describe('history scan', () => {
  let fixture;
  beforeEach(() => {
    fixture = createFixtureRepo({ copy: ['.node-version', '.betterleaks.toml'] });
    fixture.write('README.md', 'start\n').stage();
    fixture.commit('start');
  });
  afterEach(() => fixture.cleanup());

  test('fails on a secret added in one commit and removed in the next', async () => {
    fixture.write('deploy.sh', `echo start\nTOKEN=${githubToken()}\n`).stage();
    const added = fixture.commit('add');
    fixture.write('deploy.sh', 'echo start\n').stage();
    fixture.commit('remove');
    assert.deepEqual(lines(await fixture.runCheck(secrets, 'history')), [`secrets  ${short(added)} deploy.sh:2  github-pat`]);
  });

  test('fails on a secret introduced in a merge resolution', async () => {
    fixture.git('switch', '-q', '-c', 'side');
    fixture.write('side.txt', 'side\n').stage();
    fixture.commit('side');
    fixture.git('switch', '-q', 'main');
    fixture.write('main.txt', 'main\n').stage();
    fixture.commit('main');
    fixture.git('merge', '-q', '--no-ff', '--no-commit', 'side');
    fixture.write('resolution.txt', `${githubToken()}\n`).stage();
    const merge = fixture.commit('merge');
    assert.deepEqual(lines(await fixture.runCheck(secrets, 'history')), [`secrets  ${short(merge)} resolution.txt:1  github-pat`]);
  });

  test('fails on an environment file and a private address in an old commit', async () => {
    const address = [192, 168, 50, 5].join('.');
    fixture.write('.env', 'VALUE=1\n').write('hosts.txt', `one\nserver ${address}\n`).stage();
    const old = fixture.commit('old');
    fixture.git('rm', '-q', '.env', 'hosts.txt');
    fixture.commit('clean');
    assert.deepEqual(lines(await fixture.runCheck(envFiles, 'history')), [`env-files  ${short(old)} .env  environment file`]);
    assert.deepEqual(lines(await fixture.runCheck(addresses, 'history')), [
      `addresses  ${short(old)} hosts.txt:2  private address in 192.168.0.0/16`,
    ]);
  });

  test('fails on a secret that only a ref not checked out reaches, such as a fetched PR ref', async () => {
    fixture.git('switch', '-q', '-c', 'contribution');
    fixture.write('patch.txt', `${githubToken()}\n`).stage();
    const pullRequest = fixture.commit('pull request');
    fixture.git('switch', '-q', 'main');
    fixture.git('update-ref', 'refs/pull/1/head', pullRequest);
    fixture.git('branch', '-q', '-D', 'contribution');
    assert.deepEqual(lines(await fixture.runCheck(secrets, 'history')), [`secrets  ${short(pullRequest)} patch.txt:1  github-pat`]);
  });
});
