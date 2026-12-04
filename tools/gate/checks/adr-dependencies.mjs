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

export default {
  id: CHECK,
  modes: ['full', 'staged'],
  run(context) {
    const text = context.readRepositoryText('package.json');
    if (text === null) return [];
    let manifest;
    try {
      manifest = JSON.parse(text);
    } catch {
      return [];
    }
    const names = [...new Set(DEPENDENCY_KINDS.flatMap((kind) => Object.keys(manifest[kind] ?? {})))];
    if (names.length === 0) return [];
    const adrs = acceptedAdrTexts(context);
    const lines = text.split('\n');
    const findings = [];
    for (const name of names) {
      const cited = new RegExp(`(?<![\\w@/.-])${escapeRegExp(name)}(?![\\w/-])`);
      if (adrs.some((adr) => cited.test(adr))) continue;
      const line = lines.findIndex((candidate) => candidate.includes(`${JSON.stringify(name)}:`)) + 1;
      findings.push(createFinding(CHECK, line > 0 ? { file: 'package.json', line } : { file: 'package.json' }, `${name} is cited by no accepted ADR`));
    }
    return findings;
  },
};
