import { createFinding } from '../lib/findings.mjs';
import { maskCode } from '../lib/markdown.mjs';

const CHECK = 'project-instructions';
const FILE = 'CLAUDE.md';
const CONSTITUTION_IMPORT = '@.specify/memory/constitution.md';
const GATE_COMMAND = 'npm run verify';
const MAX_LINES = 200;

const at = (line, detail) => createFinding(CHECK, line === undefined ? { file: FILE } : { file: FILE, line }, detail);

export default {
  id: CHECK,
  modes: ['full', 'staged'],
  run(context) {
    const text = context.readRepositoryText(FILE);
    if (text === null) return [at(undefined, 'missing')];
    const findings = [];
    const rawLines = text.replace(/\n$/, '').split('\n');
    const maskedLines = maskCode(text).replace(/\n$/, '').split('\n');

    if (rawLines.length >= MAX_LINES) findings.push(at(undefined, `${rawLines.length} lines, must be under ${MAX_LINES}`));

    const imports = maskedLines.flatMap((line, index) =>
      [...line.matchAll(/(?:^|\s)@(\S+)/g)].map((match) => ({ target: match[1], line: index + 1 })),
    );
    if (!imports.some(({ target }) => `@${target}` === CONSTITUTION_IMPORT)) findings.push(at(undefined, `no import of ${CONSTITUTION_IMPORT}`));

    const gateLine = rawLines.findIndex((line) => line.includes('**Quality gate:**'));
    if (gateLine === -1) findings.push(at(undefined, 'no **Quality gate:** line'));
    else if (!rawLines[gateLine].includes(`\`${GATE_COMMAND}\``)) {
      findings.push(at(gateLine + 1, `the **Quality gate:** line must name \`${GATE_COMMAND}\``));
    }

    for (const { target, line } of imports) {
      if (target.startsWith('docs/')) findings.push(at(line, `imports @${target}; point to docs/ instead`));
    }
    return findings;
  },
};
