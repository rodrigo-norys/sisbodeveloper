import { createFinding } from '../lib/findings.mjs';
import { runProgramText } from '../lib/process.mjs';
import { pythonProgram, pythonTool } from '../lib/python-tools.mjs';

const CHECK = 'python-requirements';
const FILES = ['requirements/pip.txt', 'requirements/tools.txt'];
const HEADER = /^#\s+uv pip compile (.+)$/m;
const MINIMUM_PIP = [26, 1];

const requirementFiles = (context) => FILES.filter((file) => context.readRepositoryText(file) !== null);

function headerFindings(file, text, pythonVersion) {
  const header = HEADER.exec(text)?.[1];
  if (header === undefined) return [createFinding(CHECK, { file }, 'no `uv pip compile` header')];
  const words = header.split(/\s+/);
  const findings = [];
  if (!words.includes('--no-python-downloads')) {
    findings.push(createFinding(CHECK, { file }, '--no-python-downloads missing from the header'));
  }
  const excludeNewer = words.indexOf('--exclude-newer');
  if (excludeNewer === -1 || words[excludeNewer + 1] !== 'P7D') {
    findings.push(createFinding(CHECK, { file }, '--exclude-newer P7D missing from the header'));
  }
  const pythonFlag = words.indexOf('--python-version');
  const declared = pythonFlag === -1 ? undefined : words[pythonFlag + 1];
  if (declared !== pythonVersion) {
    findings.push(createFinding(CHECK, { file }, `--python-version ${declared ?? '(missing)'} differs from .python-version ${pythonVersion}`));
  }
  return findings;
}

function pipFindings(context) {
  const result = runProgramText(pythonProgram(context, 'pip'), ['--version'], { cwd: context.root, env: context.env });
  const reported = /^pip (\d+)\.(\d+)/.exec(result.stdout);
  const version = reported ? [Number(reported[1]), Number(reported[2])] : null;
  const tooOld = version === null || version[0] < MINIMUM_PIP[0] || (version[0] === MINIMUM_PIP[0] && version[1] < MINIMUM_PIP[1]);
  if (!tooOld) return [];
  const shown = version ? version.join('.') : `unknown (${result.stdout.trim() || result.stderr.trim()})`;
  return [createFinding(CHECK, { file: 'requirements/pip.txt' }, `pip ${shown} is below ${MINIMUM_PIP.join('.')}`)];
}

export default {
  id: CHECK,
  modes: ['full', 'staged'],
  tools: [pythonTool('pip', (context) => requirementFiles(context).length > 0)],
  run(context) {
    const files = requirementFiles(context);
    if (files.length === 0) return [];
    const pythonVersion = context.readRepositoryText('.python-version')?.trim() ?? '(missing)';
    return [
      ...files.flatMap((file) => headerFindings(file, context.readRepositoryText(file), pythonVersion)),
      ...pipFindings(context),
    ];
  },
};
