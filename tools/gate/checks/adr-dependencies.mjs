import { createFinding } from '../lib/findings.mjs';

const CHECK = 'adr-dependencies';
const DEPENDENCY_KINDS = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'];
const ADR_FILE = /^docs\/adr\/(?!0000-)\d{4}-[^/]+\.md$/;
const STATUS = /^\s*-\s*\*\*Status:\*\*\s*(.+?)\s*$/m;

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function acceptedAdrTexts(context) {
  const texts = [];
  for (const [filePath, entry] of context.repositoryFiles()) {
    if (!ADR_FILE.test(filePath)) continue;
    const text = entry.readContent().toString('utf8');
    if (STATUS.exec(text)?.[1] === 'accepted') texts.push(text);
  }
  return texts;
}

const PYTHON_FILES = ['requirements/pip.in', 'requirements/tools.in'];
const PYTHON_NAME = /^([A-Za-z0-9][A-Za-z0-9._-]*)/;

function npmDependencies(context) {
  const text = context.readRepositoryText('package.json');
  if (text === null) return [];
  let manifest;
  try {
    manifest = JSON.parse(text);
  } catch {
    return [];
  }
  const names = [...new Set(DEPENDENCY_KINDS.flatMap((kind) => Object.keys(manifest[kind] ?? {})))];
  const lines = text.split('\n');
  return names.map((name) => {
    const line = lines.findIndex((candidate) => candidate.includes(`${JSON.stringify(name)}:`)) + 1;
    return { name, location: line > 0 ? { file: 'package.json', line } : { file: 'package.json' } };
  });
}

function pythonDependencies(context) {
  return PYTHON_FILES.flatMap((file) => {
    const text = context.readRepositoryText(file);
    if (text === null) return [];
    return text.split('\n').flatMap((line, index) => {
      const name = PYTHON_NAME.exec(line.replace(/#.*$/, '').trim())?.[1];
      return name ? [{ name, location: { file, line: index + 1 } }] : [];
    });
  });
}

export default {
  id: CHECK,
  modes: ['full', 'staged'],
  run(context) {
    const dependencies = [...npmDependencies(context), ...pythonDependencies(context)];
    if (dependencies.length === 0) return [];
    const adrs = acceptedAdrTexts(context);
    const findings = [];
    for (const { name, location } of dependencies) {
      const cited = new RegExp(`(?<![\\w@/.-])${escapeRegExp(name)}(?![\\w/-])`);
      if (adrs.some((adr) => cited.test(adr))) continue;
      findings.push(createFinding(CHECK, location, `${name} is cited by no accepted ADR`));
    }
    return findings;
  },
};
