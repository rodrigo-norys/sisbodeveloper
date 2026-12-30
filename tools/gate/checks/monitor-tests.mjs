import { createFinding } from '../lib/findings.mjs';
import { filesUnder } from '../lib/materialize.mjs';
import { runProgramText } from '../lib/process.mjs';
import { siteProject } from '../lib/site.mjs';

const CHECK = 'monitor-tests';
const SUITE = /\.test\.mjs$/;
const FAILED_TEST = /^\s*not ok \d+ - (.+)\n\s*---\n(?:.*\n)*?\s*failureType: '(\w+)'/gm;
const TAP_ESCAPE = /\\([\\#])/g;

const failedTests = (output) =>
  [...output.matchAll(FAILED_TEST)]
    .filter(([, , failureType]) => failureType !== 'subtestsFailed')
    .map(([, name]) => name.replace(TAP_ESCAPE, '$1'));

export default {
  id: CHECK,
  modes: ['full', 'staged'],
  run(context) {
    const suites = filesUnder(context, 'tools/monitor/').filter((filePath) => SUITE.test(filePath)).sort();
    if (suites.length === 0) return [];
    const { NODE_TEST_CONTEXT, ...environment } = context.env;
    const result = runProgramText(process.execPath, ['--test', '--test-reporter=tap', ...suites], {
      cwd: siteProject(context),
      env: environment,
    });
    if (result.status === 0) return [];
    const failed = failedTests(result.stdout);
    if (failed.length === 0) {
      return [createFinding(CHECK, { file: 'tools/monitor' }, `could not run: ${result.stderr.trim().split('\n').at(-1)}`)];
    }
    return failed.map((name) => createFinding(CHECK, { file: name }, 'failed'));
  },
};
