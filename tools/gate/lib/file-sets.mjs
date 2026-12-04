import { lstatSync, readFileSync, readlinkSync } from 'node:fs';
import path from 'node:path';
import { GateError, runProgram } from './process.mjs';

const BINARY_SNIFF_BYTES = 8000;

export function runGit(repository, args, { input } = {}) {
  const result = runProgram('git', ['--literal-pathspecs', ...args], {
    cwd: repository.root,
    env: repository.env,
    input,
  });
  if (result.status !== 0) {
    throw new GateError(`git ${args[0]} failed: ${result.stderr.trim()}`);
  }
  return result.stdout;
}

function splitNul(buffer) {
  return buffer.toString('utf8').split('\0').filter((part) => part !== '');
}

export function isBinaryContent(content) {
  return content.subarray(0, BINARY_SNIFF_BYTES).includes(0);
}

export function splitLines(content) {
  const text = content.toString('utf8');
  if (text === '') return [];
  const parts = text.split(/\r?\n/);
  if (parts.at(-1) === '') parts.pop();
  return parts.map((lineText, index) => ({ number: index + 1, text: lineText }));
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

function createEntry({ filePath, commit, readContent, readLines }) {
  const content = memoize(readContent);
  const binary = memoize(() => isBinaryContent(content()));
  const lines = memoize(() => (binary() ? [] : readLines ? readLines() : splitLines(content())));
  return { path: filePath, commit, readContent: content, isBinary: binary, lines };
}

// Inside Claude Code's sandbox a denied file, such as a .env, is a device mounted over the real one:
// its path still counts for the path checks, and its content reads as empty.
export function readWorkingFile(root, filePath) {
  const absolutePath = path.join(root, filePath);
  const stats = lstatSync(absolutePath);
  if (stats.isSymbolicLink()) return Buffer.from(readlinkSync(absolutePath), 'utf8');
  if (!stats.isFile()) return Buffer.alloc(0);
  return readFileSync(absolutePath);
}

export function isWorkingPath(root, filePath) {
  try {
    return !lstatSync(path.join(root, filePath)).isDirectory();
  } catch {
    return false;
  }
}

function workingEntries(repository, paths) {
  return [...new Set(paths)]
    .filter((filePath) => isWorkingPath(repository.root, filePath))
    .map((filePath) =>
      createEntry({ filePath, readContent: () => readWorkingFile(repository.root, filePath) }),
    );
}

function indexEntry(repository, filePath) {
  return createEntry({
    filePath,
    readContent: () => runGit(repository, ['cat-file', 'blob', `:${filePath}`]),
  });
}

function indexPaths(repository) {
  const output = runGit(repository, ['ls-files', '-z', '--cached', '--stage']);
  const paths = [];
  for (const record of splitNul(output)) {
    const [meta, filePath] = record.split('\t');
    if (!meta.startsWith('160000')) paths.push(filePath);
  }
  return [...new Set(paths)];
}

export function workingSet(repository) {
  const tracked = splitNul(runGit(repository, ['ls-files', '-z', '--cached']));
  const untracked = splitNul(runGit(repository, ['ls-files', '-z', '--others', '--exclude-standard']));
  return workingEntries(repository, [...tracked, ...untracked]);
}

export function stagedSet(repository) {
  const paths = splitNul(
    runGit(repository, ['diff', '--cached', '--name-only', '-z', '--no-renames', '--diff-filter=ACMR']),
  );
  return [...new Set(paths)].map((filePath) => indexEntry(repository, filePath));
}

export function stagedRepositoryView(repository) {
  return indexPaths(repository).map((filePath) => indexEntry(repository, filePath));
}

function emptyTree(repository) {
  return runGit(repository, ['hash-object', '-t', 'tree', '--stdin'], { input: '' })
    .toString('utf8')
    .trim();
}

function parseRawDiff(output) {
  const parts = splitNul(output);
  const changes = [];
  for (let index = 0; index + 1 < parts.length; index += 2) {
    const [, newMode, , newBlob, status] = parts[index].slice(1).split(' ');
    changes.push({ newMode, newBlob, status, filePath: parts[index + 1] });
  }
  return changes;
}

const HUNK_HEADER = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/;

export function parseAddedLines(patch) {
  const added = [];
  let nextLine = null;
  for (const patchLine of patch.split('\n')) {
    const header = HUNK_HEADER.exec(patchLine);
    if (header) {
      nextLine = Number(header[1]);
      continue;
    }
    if (nextLine === null) continue;
    if (patchLine.startsWith('+')) {
      added.push({ number: nextLine, text: patchLine.slice(1).replace(/\r$/, '') });
      nextLine += 1;
    } else if (patchLine.startsWith(' ')) {
      nextLine += 1;
    }
  }
  return added;
}

export function historySet(repository) {
  const commits = runGit(repository, ['rev-list', '--all', '--full-history'])
    .toString('utf8')
    .split('\n')
    .filter(Boolean);
  const baseTree = emptyTree(repository);
  const entries = [];
  for (const commit of commits) {
    const parents = runGit(repository, ['rev-list', '--parents', '-n', '1', commit])
      .toString('utf8')
      .trim()
      .split(' ')
      .slice(1);
    const base = parents[0] ?? baseTree;
    const raw = runGit(repository, ['diff-tree', '-r', '-z', '--no-renames', '--no-commit-id', base, commit]);
    for (const change of parseRawDiff(raw)) {
      if (!['A', 'M', 'T'].includes(change.status) || change.newMode === '160000') continue;
      entries.push(
        createEntry({
          filePath: change.filePath,
          commit,
          readContent: () => runGit(repository, ['cat-file', 'blob', change.newBlob]),
          readLines: () =>
            parseAddedLines(
              runGit(repository, [
                'diff', '-U0', '--text', '--no-color', '--no-ext-diff', '--no-textconv', '--no-renames',
                base, commit, '--', change.filePath,
              ]).toString('utf8'),
            ),
        }),
      );
    }
  }
  return entries;
}

export function shortCommit(commit) {
  return commit.slice(0, 12);
}
