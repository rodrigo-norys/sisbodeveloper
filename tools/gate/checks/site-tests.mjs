import { createFinding } from '../lib/findings.mjs';
import { runProgramText } from '../lib/process.mjs';
import { hasSite, siteBuild, siteUnavailable } from '../lib/site.mjs';

const CHECK = 'site-tests';
const SUITE = /^tests\/site\/[^/]+\.test\.mjs$/;
const FAILED_TEST = /^\s*not ok \d+ - (.+?)(?: # .*)?$/m;

export default {
  id: CHECK,
  modes: ['full', 'staged'],
  run(context) {
    if (!hasSite(context)) return [];
    const suites = [...context.repositoryFiles().keys()].filter((filePath) => SUITE.test(filePath)).sort();
    if (suites.length === 0) return [];
    const build = siteBuild(context);
    if (!build.ok) return siteUnavailable(CHECK, createFinding);
    const { NODE_TEST_CONTEXT, ...environment } = context.env;
    const findings = [];
    for (const suite of suites) {
      const result = runProgramText(process.execPath, ['--test', '--test-reporter=tap', suite], {
        cwd: build.projectRoot,
        env: { ...environment, SITE_BUILD_DIR: build.outputDirectory },
      });
      if (result.status === 0) continue;
      const failed = FAILED_TEST.exec(result.stdout)?.[1];
      findings.push(createFinding(CHECK, { file: suite }, failed ? `failed: ${failed}` : `could not run: ${result.stderr.trim().split('\n').at(-1)}`));
    }
    return findings;
  },
};
