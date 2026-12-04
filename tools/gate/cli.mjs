import { checks } from './checks/index.mjs';
import { createContext } from './lib/context.mjs';
import { formatFinding, formatSummary } from './lib/findings.mjs';
import { GateError } from './lib/process.mjs';

const MODE_FLAGS = { '--staged': 'staged', '--history': 'history' };

function parseMode(args) {
  if (args.length === 0) return 'full';
  if (args.length === 1 && MODE_FLAGS[args[0]]) return MODE_FLAGS[args[0]];
  throw new GateError(`unknown argument: ${args.join(' ')} (accepted: --staged or --history)`);
}

function checkPinnedNode(context) {
  const pinned = context.readWorkingTreeText('.node-version');
  if (pinned === null) throw new GateError('.node-version not found');
  const expected = `v${pinned.trim().replace(/^v/, '')}`;
  if (process.version !== expected) {
    throw new GateError(`Node ${process.version} differs from .node-version (${expected})`);
  }
}

function checkPinnedTools(selectedChecks, context) {
  const tools = new Map();
  for (const check of selectedChecks) {
    for (const tool of check.tools ?? []) tools.set(tool.name, tool);
  }
  for (const tool of tools.values()) tool.verify(context);
}

async function runGate(args, { cwd, env } = {}) {
  const mode = parseMode(args);
  const context = createContext({ cwd, mode, env });
  checkPinnedNode(context);
  const selectedChecks = checks.filter((check) => check.modes.includes(mode));
  checkPinnedTools(selectedChecks, context);
  const findings = [];
  for (const check of selectedChecks) findings.push(...(await check.run(context)));
  return { mode, checksRun: selectedChecks.length, findings, notices: [] };
}

async function main() {
  try {
    const result = await runGate(process.argv.slice(2));
    for (const finding of result.findings) process.stderr.write(`${formatFinding(finding)}\n`);
    process.stdout.write(
      `${formatSummary({
        mode: result.mode,
        checksRun: result.checksRun,
        findings: result.findings.length,
        notices: result.notices.length,
      })}\n`,
    );
    process.exitCode = result.findings.length > 0 ? 1 : 0;
  } catch (error) {
    const message = error instanceof GateError ? error.message : error.stack;
    process.stderr.write(`gate: could not run: ${message}\n`);
    process.exitCode = 2;
  }
}

await main();
