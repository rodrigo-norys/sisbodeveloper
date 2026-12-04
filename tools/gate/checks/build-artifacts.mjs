import { createFinding } from '../lib/findings.mjs';

const CHECK = 'build-artifacts';
const BUILD_FOLDERS = new Set(['dist', 'build', 'out', '.astro', '.output', 'coverage', 'node_modules']);

export default {
  id: CHECK,
  modes: ['full', 'staged', 'history'],
  run(context) {
    const findings = [];
    for (const entry of context.files()) {
      const folder = entry.path.split('/').slice(0, -1).find((segment) => BUILD_FOLDERS.has(segment));
      if (folder) findings.push(createFinding(CHECK, context.locate(entry), `build artifact under ${folder}/`));
    }
    return findings;
  },
};
