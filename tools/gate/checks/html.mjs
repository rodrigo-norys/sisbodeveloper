import path from 'node:path';
import { createFinding } from '../lib/findings.mjs';
import { builtPages, hasSite, siteBuild, siteUnavailable } from '../lib/site.mjs';

const CHECK = 'html';

export async function validatePages(outputDirectory) {
  const { HtmlValidate } = await import('html-validate');
  const validator = new HtmlValidate({ extends: ['html-validate:standard'] });
  const findings = [];
  for (const page of builtPages(outputDirectory)) {
    const report = await validator.validateFile(path.join(outputDirectory, page));
    for (const result of report.results) {
      for (const message of result.messages) {
        findings.push(createFinding(CHECK, { file: page, line: message.line }, `${message.ruleId}: ${message.message}`));
      }
    }
  }
  return findings;
}

export default {
  id: CHECK,
  modes: ['full', 'staged'],
  async run(context) {
    if (!hasSite(context)) return [];
    const build = siteBuild(context);
    return build.ok ? validatePages(build.outputDirectory) : siteUnavailable(CHECK, createFinding);
  },
};
