import { createFinding } from '../lib/findings.mjs';
import { hasSite, runAstro, SITE_CONFIG_FILE, siteProject } from '../lib/site.mjs';

const CHECK = 'types';
const DIAGNOSTIC = /^(.+?):(\d+):\d+ - (?:error|warning|hint) ts\(\d+\): (.+)$/;

export default {
  id: CHECK,
  modes: ['full', 'staged'],
  run(context) {
    if (!hasSite(context)) return [];
    const result = runAstro(siteProject(context), ['check', '--minimumFailingSeverity', 'hint'], context.env);
    const findings = [];
    for (const line of `${result.stdout}\n${result.stderr}`.split('\n')) {
      const match = DIAGNOSTIC.exec(line.trim());
      if (match) findings.push(createFinding(CHECK, { file: match[1], line: Number(match[2]) }, match[3]));
    }
    if (result.status !== 0 && findings.length === 0) {
      const lastLine = `${result.stderr}\n${result.stdout}`.trim().split('\n').at(-1);
      findings.push(createFinding(CHECK, { file: SITE_CONFIG_FILE }, `astro check failed: ${lastLine}`));
    }
    return findings;
  },
};
