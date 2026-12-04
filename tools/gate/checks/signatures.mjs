import { createFinding } from '../lib/findings.mjs';
import { runProgramText } from '../lib/process.mjs';

const CHECK = 'signatures';

export function countRegistryPackages(lockText) {
  const lock = JSON.parse(lockText);
  return Object.entries(lock.packages ?? {}).filter(
    ([key, entry]) => key !== '' && !entry.link && typeof entry.resolved === 'string' && /^https?:\/\//.test(entry.resolved),
  ).length;
}

function auditSummary(output) {
  const lines = output.split('\n').map((line) => line.trim()).filter(Boolean);
  return lines.find((line) => /registry signature|attestation/.test(line) && !line.startsWith('npm warn')) ?? lines.at(-1) ?? 'no output';
}

export default {
  id: CHECK,
  modes: ['full'],
  run(context) {
    const lockText = context.readRepositoryText('package-lock.json');
    if (lockText === null) return [];
    let registryPackages;
    try {
      registryPackages = countRegistryPackages(lockText);
    } catch (error) {
      return [createFinding(CHECK, { file: 'package-lock.json' }, `cannot read: invalid JSON: ${error.message}`)];
    }
    if (registryPackages === 0) return [];
    const result = runProgramText('npm', ['audit', 'signatures'], { cwd: context.root, env: context.env });
    if (result.status === 0) return [];
    return [createFinding(CHECK, { file: 'package-lock.json' }, `npm audit signatures: ${auditSummary(`${result.stdout}\n${result.stderr}`)}`)];
  },
};
