import { rmSync } from 'node:fs';
import path from 'node:path';
import { createFinding } from '../lib/findings.mjs';
import { filesUnder, materialize } from '../lib/materialize.mjs';
import { GateError, runProgramText } from '../lib/process.mjs';
import { pythonProgram, pythonTool } from '../lib/python-tools.mjs';

const CHECK = 'ansible-lint';
const CONFIG_FILE = 'ansible/.ansible-lint';
const ACCEPTED_PROFILES = ['shared', 'production'];
const PROFILE = /^profile:\s*['"]?([\w-]+)/m;

const hasAnsible = (context) => filesUnder(context, 'ansible/').length > 0;

function profileFindings(context) {
  const profile = PROFILE.exec(context.readRepositoryText(CONFIG_FILE) ?? '')?.[1];
  if (ACCEPTED_PROFILES.includes(profile)) return [];
  return [createFinding(CHECK, { file: CONFIG_FILE, line: 1 }, 'the profile must be shared or stricter (production)')];
}

export default {
  id: CHECK,
  modes: ['full', 'staged'],
  tools: [pythonTool('ansible-lint', hasAnsible)],
  run(context) {
    if (!hasAnsible(context)) return [];
    const root = materialize(context, 'ansible/', 'gate-ansible-');
    try {
      const result = runProgramText(pythonProgram(context, 'ansible-lint'), ['--offline', '--nocolor', '-f', 'codeclimate'], {
        cwd: path.join(root, 'ansible'),
        env: context.env,
      });
      if (result.status !== 0 && result.status !== 2) {
        throw new GateError(`ansible-lint could not run: ${result.stderr.trim().split('\n').at(-1)}`);
      }
      const lintFindings = JSON.parse(result.stdout || '[]').map((finding) =>
        createFinding(
          CHECK,
          { file: `ansible/${finding.location.path}`, line: finding.location.lines?.begin ?? 1 },
          `${finding.check_name}: ${finding.description}`,
        ),
      );
      return [...profileFindings(context), ...lintFindings];
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  },
};
