import { createFinding } from '../lib/findings.mjs';
import { filesUnder } from '../lib/materialize.mjs';
import { runProgramText } from '../lib/process.mjs';
import { pythonProgram, pythonTool } from '../lib/python-tools.mjs';
import { siteProject } from '../lib/site.mjs';

const CHECK = 'server-scripts';
const SUITE = /^(ansible\/roles\/[^/]+\/files\/tests)\/test_[^/]+\.py$/;
const FAILED = /^(?:FAIL|ERROR): \S+ \(([\w.]+)\)/gm;

const suiteFolders = (context) =>
  [...new Set(filesUnder(context, 'ansible/roles/').map((file) => SUITE.exec(file)?.[1]).filter(Boolean))].sort();

export default {
  id: CHECK,
  modes: ['full', 'staged'],
  tools: [pythonTool('python', (context) => suiteFolders(context).length > 0)],
  run(context) {
    const folders = suiteFolders(context);
    if (folders.length === 0) return [];
    const projectRoot = siteProject(context);
    const findings = [];
    for (const folder of folders) {
      const result = runProgramText(pythonProgram(context, 'python'), ['-m', 'unittest', 'discover', '--start-directory', folder], {
        cwd: projectRoot,
        env: { ...context.env, PYTHONDONTWRITEBYTECODE: '1' },
      });
      if (result.status === 0) continue;
      const failed = [...result.stderr.matchAll(FAILED)].map((match) => match[1]);
      if (failed.length === 0) {
        findings.push(createFinding(CHECK, { file: folder }, `could not run: ${result.stderr.trim().split('\n').at(-1)}`));
      }
      for (const test of failed) findings.push(createFinding(CHECK, { file: test }, 'failed'));
    }
    return findings;
  },
};
