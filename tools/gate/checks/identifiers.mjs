import path from 'node:path';
import { createFinding } from '../lib/findings.mjs';
import { findLinks, headingSlugs, maskCode, parseLocalTarget } from '../lib/markdown.mjs';

const CHECK = 'identifiers';
const CONSTITUTION = '.specify/memory/constitution.md';
const SPEC_KIT_FILES = /^(\.specify\/(templates|scripts|extensions)\/|\.claude\/skills\/speckit-[^/]+\/)/;
const ADR_FILE = /^docs\/adr\/(?:superseded\/)?(\d{4})-[^/]+\.md$/;
const SUPERSEDED_STATUS = /^\s*-\s*\*\*Status:\*\*\s*superseded by\b/m;
const SPEC_FOLDER = /^specs\/((\d{3})-[^/]+)\//;
const UNDEFINED_FAMILIES = /\b(REQ|RF|RNF|NFR|RS|P|Q)-\d+\b/g;
const REQUIREMENTS_ANCHOR = 'functional-requirements';

function createIndex(context) {
  const files = context.repositoryFiles();
  const textOf = (filePath) => files.get(filePath)?.readContent().toString('utf8') ?? null;
  const paths = [...files.keys()];
  const definitions = (filePath, pattern) => new Set([...(textOf(filePath) ?? '').matchAll(pattern)].map((match) => match[1]));

  const principles = new Map();
  for (const match of (textOf(CONSTITUTION) ?? '').matchAll(/^###\s+(~~)?\s*([IVXLCDM]+)\./gm)) {
    principles.set(match[2], match[1] ? 'removed' : 'active');
  }

  const specs = new Map();
  const specOf = (folder) => {
    if (!specs.has(folder)) {
      const specPath = `specs/${folder}/spec.md`;
      const text = textOf(specPath);
      const requirements = new Map();
      for (const match of (text ?? '').matchAll(/^\s*-\s*(~~)?\s*\*\*FR-(\d{3})\*\*/gm)) {
        requirements.set(match[2], match[1] ? 'removed' : 'active');
      }
      specs.set(folder, { specPath, exists: text !== null, requirements, slugs: text === null ? new Set() : headingSlugs(text) });
    }
    return specs.get(folder);
  };
  const folderOfNumber = (number) => paths.map((filePath) => SPEC_FOLDER.exec(filePath)?.[1]).find((folder) => folder?.startsWith(`${number}-`));

  return {
    paths,
    textOf,
    principles,
    specOf,
    folderOfNumber,
    adrs: new Set(paths.map((filePath) => ADR_FILE.exec(filePath)?.[1]).filter(Boolean)),
    constraints: definitions('docs/constraints.md', /^\|\s*`?(C-\d+)`?\s*\|/gm),
    risks: definitions('docs/risks.md', /^\|\s*`?(R-\d+)`?\s*\|/gm),
    isVersioned: (target) => files.has(target) || paths.some((filePath) => filePath.startsWith(`${target.replace(/\/$/, '')}/`)),
  };
}

function resolveRequirement(index, folder, number, label, { allowRemoved = false } = {}) {
  if (!folder) return `${label}: no spec folder specs/${label.slice(0, 3)}-*`;
  const spec = index.specOf(folder);
  const state = spec.requirements.get(number);
  if (state === 'removed') return allowRemoved ? null : `${label} is marked as removed`;
  if (!state) return `${label} does not resolve in ${spec.specPath}`;
  return null;
}

function checkLinks(index, filePath, links, report) {
  for (const link of links) {
    const target = parseLocalTarget(link.target);
    if (!target || target.path === '') continue;
    const resolved = target.path.startsWith('/')
      ? path.posix.normalize(target.path.slice(1))
      : path.posix.normalize(path.posix.join(path.posix.dirname(filePath), target.path));
    if (resolved.startsWith('..') || !index.isVersioned(resolved)) {
      report(link.line, link.start, `link to ${link.target}: not a versioned file`);
      continue;
    }
    const specFolder = /^specs\/([^/]+)\/spec\.md$/.exec(resolved)?.[1];
    if (specFolder && target.anchor === REQUIREMENTS_ANCHOR && !index.specOf(specFolder).slugs.has(REQUIREMENTS_ANCHOR)) {
      report(link.line, link.start, `link to ${link.target}: no such heading`);
    }
    link.resolved = resolved;
  }
}

function checkRequirements(index, filePath, rawLines, maskedLines, links, report) {
  const ownFolder = SPEC_FOLDER.exec(filePath)?.[1];
  const allowRemoved = ADR_FILE.test(filePath) && SUPERSEDED_STATUS.test(index.textOf(filePath));
  rawLines.forEach((rawLine, lineIndex) => {
    const lineLinks = links.filter((link) => link.line === lineIndex + 1);
    const definition = /^\s*-\s*(?:~~)?\s*\*\*FR-(\d{3})\*\*/.exec(rawLine);
    for (const match of rawLine.matchAll(/(?:(\d{3}) )?FR-(\d{3})\b/g)) {
      const [, specNumber, number] = match;
      const column = match.index;
      if (ownFolder && filePath.endsWith('/spec.md') && definition && definition.index <= column && column <= definition.index + definition[0].length) continue;
      const inCode = maskedLines[lineIndex][match.index + match[0].length - 1] === ' ';
      const label = specNumber ? `${specNumber} FR-${number}` : `FR-${number}`;
      const link = lineLinks.find((candidate) => candidate.start < column && column < candidate.end);
      if (specNumber) {
        if (!inCode && !link) {
          report(lineIndex + 1, column, `${label} outside its spec: cite it as a link to the spec`);
          continue;
        }
        if (link?.resolved) {
          const linkedFolder = /^specs\/([^/]+)\/spec\.md$/.exec(link.resolved)?.[1];
          if (!linkedFolder?.startsWith(`${specNumber}-`)) {
            report(lineIndex + 1, column, `${label} links to ${linkedFolder ? `specs/${linkedFolder}` : link.resolved}, another spec`);
            continue;
          }
        }
        const problem = resolveRequirement(index, index.folderOfNumber(specNumber), number, label, { allowRemoved });
        if (problem) report(lineIndex + 1, column, problem);
      } else if (ownFolder) {
        const problem = resolveRequirement(index, ownFolder, number, label);
        if (problem) report(lineIndex + 1, column, problem);
      } else {
        report(lineIndex + 1, column, `${label} outside its spec: cite it as a link with the spec number`);
      }
    }
  });
}

function checkOtherFamilies(index, rawLines, report) {
  rawLines.forEach((rawLine, lineIndex) => {
    const at = (match, detail) => report(lineIndex + 1, match.index, detail);
    for (const match of rawLine.matchAll(/\bPrinciple ([IVXLCDM]+)\b/g)) {
      const state = index.principles.get(match[1]);
      if (!state) at(match, `Principle ${match[1]} does not resolve`);
      else if (state === 'removed') at(match, `Principle ${match[1]} is marked as removed`);
    }
    for (const match of rawLine.matchAll(/\bADR-(\d{4})\b/g)) {
      if (!index.adrs.has(match[1])) at(match, `ADR-${match[1]} does not resolve`);
    }
    for (const match of rawLine.matchAll(/\bC-\d+\b/g)) {
      if (!index.constraints.has(match[0])) at(match, `${match[0]} is not in docs/constraints.md`);
    }
    for (const match of rawLine.matchAll(/\bR-\d+\b/g)) {
      if (!index.risks.has(match[0])) at(match, `${match[0]} is not in docs/risks.md`);
    }
    for (const match of rawLine.matchAll(UNDEFINED_FAMILIES)) {
      at(match, `${match[0]}: no versioned file defines this family`);
    }
  });
}

export default {
  id: CHECK,
  modes: ['full', 'staged'],
  run(context) {
    const index = createIndex(context);
    const collected = [];
    for (const filePath of index.paths) {
      if (!filePath.endsWith('.md') || SPEC_KIT_FILES.test(filePath)) continue;
      const text = index.textOf(filePath);
      const rawLines = text.split('\n').map((line) => line.replace(/\r$/, ''));
      const maskedLines = maskCode(text).split('\n');
      const report = (line, column, detail) => collected.push({ filePath, line, column, detail });
      const links = findLinks(text);
      checkLinks(index, filePath, links, report);
      checkRequirements(index, filePath, rawLines, maskedLines, links, report);
      checkOtherFamilies(index, rawLines, report);
    }
    collected.sort((a, b) => a.filePath.localeCompare(b.filePath) || a.line - b.line || a.column - b.column);
    return collected.map(({ filePath, line, detail }) => createFinding(CHECK, { file: filePath, line }, detail));
  },
};
