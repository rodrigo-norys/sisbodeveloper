import { createFinding } from '../lib/findings.mjs';
import { runProgramText } from '../lib/process.mjs';

const CHECK = 'versions';
const DEPENDENCY_KINDS = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'];
const EXACT_VERSION = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const NPM_FLOOR = '11.15.0';

const compareVersions = (left, right) => {
  const a = left.split('.').map(Number);
  const b = right.split('.').map(Number);
  for (let index = 0; index < 3; index += 1) {
    if ((a[index] ?? 0) !== (b[index] ?? 0)) return (a[index] ?? 0) - (b[index] ?? 0);
  }
  return 0;
};

function lineOf(text, name) {
  const index = text.split('\n').findIndex((line) => line.includes(`${JSON.stringify(name)}:`));
  return index === -1 ? undefined : index + 1;
}

function dependencyFindings(text) {
  let manifest;
  try {
    manifest = JSON.parse(text);
  } catch (error) {
    return [createFinding(CHECK, { file: 'package.json' }, `cannot read: invalid JSON: ${error.message}`)];
  }
  const findings = [];
  for (const kind of DEPENDENCY_KINDS) {
    for (const [name, specifier] of Object.entries(manifest[kind] ?? {})) {
      if (typeof specifier === 'string' && EXACT_VERSION.test(specifier)) continue;
      const line = lineOf(text, name);
      findings.push(
        createFinding(CHECK, line ? { file: 'package.json', line } : { file: 'package.json' }, `${kind} ${name}: "${specifier}" is not an exact version`),
      );
    }
  }
  return findings;
}

function npmFloorFindings(context) {
  const result = runProgramText('npm', ['--version'], { cwd: context.root, env: context.env });
  const version = result.stdout.trim();
  if (result.status !== 0 || !/^\d+\.\d+\.\d+/.test(version)) {
    return [createFinding(CHECK, { file: 'npm' }, 'cannot read the npm version')];
  }
  return compareVersions(version, NPM_FLOOR) < 0
    ? [createFinding(CHECK, { file: 'npm' }, `npm ${version} is below the floor ${NPM_FLOOR}`)]
    : [];
}

export default {
  id: CHECK,
  modes: ['full', 'staged'],
  run(context) {
    const text = context.readRepositoryText('package.json');
    return [...(text === null ? [] : dependencyFindings(text)), ...npmFloorFindings(context)];
  },
};
