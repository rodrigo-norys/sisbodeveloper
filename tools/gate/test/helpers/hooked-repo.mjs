import { spawnSync } from 'node:child_process';
import { symlinkSync } from 'node:fs';
import path from 'node:path';
import { gateProjectRoot } from '../../lib/context.mjs';
import { createFixtureRepo, gateProjectFiles } from './fixture-repo.mjs';

export function createHookedRepo() {
  const files = gateProjectFiles();
  const fixture = createFixtureRepo({ copy: files });
  symlinkSync(path.join(gateProjectRoot, '.tools'), path.join(fixture.root, '.tools'));
  fixture.stage(...files);
  fixture.commit('chore: start');
  const installed = spawnSync('bash', ['-c', 'source tools/branch-guard/lib.sh && guard_install_git_hooks "$PWD"'], {
    cwd: fixture.root,
    env: fixture.env,
    encoding: 'utf8',
  });
  if (installed.status !== 0) throw new Error(`could not install the hooks: ${installed.stderr}`);

  fixture.shell = (script) => {
    const result = spawnSync('bash', ['-c', script], { cwd: fixture.root, env: fixture.env, encoding: 'utf8' });
    return { status: result.status, stdout: result.stdout, stderr: result.stderr };
  };
  fixture.tryCommit = (message) => fixture.shell(`git commit -q -m ${JSON.stringify(message)}`);
  fixture.head = () => fixture.git('rev-parse', 'HEAD').trim();
  return fixture;
}
