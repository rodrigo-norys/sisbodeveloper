import { rmSync } from 'node:fs';
import { createFinding } from '../lib/findings.mjs';
import { filesUnder, materialize } from '../lib/materialize.mjs';
import { GateError, runProgramText } from '../lib/process.mjs';
import { pythonProgram, pythonTool } from '../lib/python-tools.mjs';

const CHECK = 'workflows';
const FINDINGS_EXIT_CODES = new Set([0, 10, 11, 12, 13, 14]);

const hasWorkflows = (context) => filesUnder(context, '.github/').length > 0;

function primaryRow(finding) {
  const location = finding.locations.find((candidate) => candidate.symbolic.kind === 'Primary') ?? finding.locations[0];
  return { file: location.symbolic.key.Local.verbatim_path, line: location.concrete.location.start_point.row + 1 };
}

export default {
  id: CHECK,
  modes: ['full', 'staged'],
  tools: [pythonTool('zizmor', hasWorkflows)],
  run(context) {
    if (!hasWorkflows(context)) return [];
    const scanRoot = materialize(context, '.github/', 'gate-workflows-');
    try {
      const result = runProgramText(pythonProgram(context, 'zizmor'), ['--offline', '--format', 'json-v1', '.github'], {
        cwd: scanRoot,
        env: context.env,
      });
      if (!FINDINGS_EXIT_CODES.has(result.status)) {
        throw new GateError(`zizmor could not run: ${result.stderr.trim().split('\n').at(-1)}`);
      }
      return JSON.parse(result.stdout).map((finding) => createFinding(CHECK, primaryRow(finding), `${finding.ident}: ${finding.desc}`));
    } finally {
      rmSync(scanRoot, { recursive: true, force: true });
    }
  },
};
