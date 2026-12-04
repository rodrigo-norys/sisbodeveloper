import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  historySet,
  runGit,
  shortCommit,
  stagedRepositoryView,
  stagedSet,
  workingSet,
} from './file-sets.mjs';
import { GateError, runProgram } from './process.mjs';

export const MODES = ['full', 'staged', 'history'];

export const gateProjectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

function findRepositoryRoot(cwd, env) {
  const result = runProgram('git', ['rev-parse', '--show-toplevel'], { cwd, env });
  if (result.status !== 0) throw new GateError(`not inside a git repository: ${cwd}`);
  return result.stdout.toString('utf8').trim();
}

function memoize(compute) {
  let cached;
  let done = false;
  return () => {
    if (!done) {
      cached = compute();
      done = true;
    }
    return cached;
  };
}

export function createContext({ cwd = process.cwd(), mode = 'full', env = process.env } = {}) {
  if (!MODES.includes(mode)) throw new GateError(`unknown mode: ${mode}`);
  const repository = { root: findRepositoryRoot(cwd, env), env };

  const fileSets = { full: workingSet, staged: stagedSet, history: historySet };
  const files = memoize(() => fileSets[mode](repository));

  const repositoryFiles = memoize(() => {
    if (mode === 'history') throw new GateError('the history mode has no repository view');
    const entries = mode === 'staged' ? stagedRepositoryView(repository) : files();
    return new Map(entries.map((entry) => [entry.path, entry]));
  });

  const readRepositoryFile = (filePath) => repositoryFiles().get(filePath)?.readContent() ?? null;

  return {
    mode,
    env,
    root: repository.root,
    toolsDirectory: path.join(gateProjectRoot, '.tools'),
    files,
    repositoryFiles,
    readRepositoryFile,
    readRepositoryText: (filePath) => readRepositoryFile(filePath)?.toString('utf8') ?? null,
    readWorkingTreeText: (filePath) => {
      const absolutePath = path.join(repository.root, filePath);
      if (!existsSync(absolutePath)) return null;
      // Claude Code's sandbox mounts a device over protected paths that do not exist on disk.
      if (!statSync(absolutePath).isFile()) return null;
      return readFileSync(absolutePath, 'utf8');
    },
    git: (args, options) => runGit(repository, args, options),
    locate: (entry, extra = {}) => ({
      file: entry.path,
      ...(entry.commit ? { commit: shortCommit(entry.commit) } : {}),
      ...extra,
    }),
  };
}
