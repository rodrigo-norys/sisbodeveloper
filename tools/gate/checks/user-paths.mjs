import { createFinding } from '../lib/findings.mjs';

const CHECK = 'user-paths';
const NAME = String.raw`([^\\/\s'"\x60<>$%{}()\[\]]+)`;
const END = String.raw`(?=[\\/\s'"\x60)\]]|$)`;
const HOME_PATHS = [
  new RegExp(String.raw`(?<![\w.%-])\/(?:home|Users)\/${NAME}${END}`, 'g'),
  new RegExp(String.raw`(?<![\w])[A-Za-z]:[\\/]+Users[\\/]+${NAME}${END}`, 'gi'),
];

const isPlaceholder = (name) => name === '~' || name.includes('*');

export default {
  id: CHECK,
  modes: ['full', 'staged', 'history'],
  run(context) {
    const findings = [];
    for (const entry of context.files()) {
      for (const line of entry.lines()) {
        const found = HOME_PATHS.some((pattern) =>
          [...line.text.matchAll(pattern)].some((match) => !isPlaceholder(match[1])),
        );
        if (found) findings.push(createFinding(CHECK, context.locate(entry, { line: line.number }), 'home path with a user name'));
      }
    }
    return findings;
  },
};
