import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createContext, gateProjectRoot } from '../../lib/context.mjs';

export const gateCliPath = path.join(gateProjectRoot, 'tools/gate/cli.mjs');

export function fixtureEnvironment(extra = {}) {
  return {
    ...process.env,
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_NOSYSTEM: '1',
    ...extra,
  };
}

function runGitIn(root, environment, args, input) {
  const result = spawnSync('git', args, { cwd: root, env: environment, input, encoding: 'utf8' });
  if (result.status !== 0) {
    throw new Error(`git ${args.join(' ')} failed in fixture: ${result.stderr}`);
  }
  return result.stdout;
}

export function projectFilePaths() {
  const environment = fixtureEnvironment();
  const listed = (...args) => runGitIn(gateProjectRoot, environment, ['ls-files', '-z', ...args]).split('\0').filter(Boolean);
  const tracked = new Set(listed('--cached'));
  // Inside Claude Code's sandbox, protected paths missing on disk show up as empty untracked files.
  const untracked = listed('--others', '--exclude-standard').filter(
    (filePath) => lstatSync(path.join(gateProjectRoot, filePath)).size > 0,
  );
  return [...new Set([...tracked, ...untracked])].filter((filePath) => {
    const absolutePath = path.join(gateProjectRoot, filePath);
    return existsSync(absolutePath) && lstatSync(absolutePath).isFile();
  });
}

const GATE_CONFIGURATION = [
  '.node-version', '.npmrc', '.betterleaks.toml', '.gitattributes', '.gitignore',
  '.claude/settings.json', 'CLAUDE.md',
];

export function gateProjectFiles() {
  return projectFilePaths().filter(
    (filePath) =>
      (filePath.startsWith('tools/') && !filePath.startsWith('tools/monitor/')) || GATE_CONFIGURATION.includes(filePath),
  );
}

export function createFixtureRepo({ copy = ['.node-version'], env = {} } = {}) {
  const root = mkdtempSync(path.join(os.tmpdir(), 'gate-fixture-'));
  const environment = fixtureEnvironment(env);
  const git = (...args) => runGitIn(root, environment, args);

  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'Gate Fixture');
  git('config', 'user.email', 'fixture@example.invalid');
  git('config', 'commit.gpgsign', 'false');
  git('config', 'core.autocrlf', 'false');

  const fixture = {
    root,
    env: environment,
    git,
    copyFromProject(paths) {
      for (const filePath of paths) {
        const target = path.join(root, filePath);
        mkdirSync(path.dirname(target), { recursive: true });
        cpSync(path.join(gateProjectRoot, filePath), target, { recursive: true });
      }
      return fixture;
    },
    write(filePath, content) {
      const target = path.join(root, filePath);
      mkdirSync(path.dirname(target), { recursive: true });
      writeFileSync(target, content);
      return fixture;
    },
    remove(filePath) {
      rmSync(path.join(root, filePath), { recursive: true, force: true });
      return fixture;
    },
    stage(...paths) {
      git('add', '--', ...(paths.length > 0 ? paths : ['.']));
      return fixture;
    },
    commit(message = 'fixture commit') {
      git('commit', '-q', '--allow-empty', '--no-verify', '-m', message);
      return git('rev-parse', 'HEAD').trim();
    },
    context(mode = 'full', extraEnv = {}) {
      return createContext({ cwd: root, mode, env: { ...environment, ...extraEnv } });
    },
    async runCheck(check, mode = 'full', extraEnv = {}) {
      return check.run(fixture.context(mode, extraEnv));
    },
    runCli(args = [], { env: extraEnv = {}, node = process.execPath, cli = gateCliPath } = {}) {
      const result = spawnSync(node, [cli, ...args], {
        cwd: root,
        env: { ...environment, ...extraEnv },
        encoding: 'utf8',
      });
      return { status: result.status, stdout: result.stdout, stderr: result.stderr };
    },
    cleanup() {
      rmSync(root, { recursive: true, force: true });
    },
  };
  fixture.copyFromProject(copy);
  return fixture;
}
