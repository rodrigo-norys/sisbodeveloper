import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createFinding } from '../lib/findings.mjs';
import { shortCommit } from '../lib/file-sets.mjs';
import { betterleaks } from '../lib/pinned-tools.mjs';
import { GateError, runProgram } from '../lib/process.mjs';

const CHECK = 'secrets';
const CONFIG_FILE = '.betterleaks.toml';
const HISTORY_LOG_OPTIONS = '--full-history --all --diff-filter=tuxdb --diff-merges=first-parent';

function copyWorkingSet(context, scanDirectory) {
  for (const entry of context.files()) {
    const target = path.join(scanDirectory, entry.path);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, entry.readContent());
  }
}

function readConfig(context) {
  if (context.mode === 'history') {
    const onDisk = path.join(context.root, CONFIG_FILE);
    return existsSync(onDisk) ? readFileSync(onDisk) : null;
  }
  return context.readRepositoryFile(CONFIG_FILE);
}

function scanArguments(context, workDirectory, reportPath, configPath) {
  const ignoreDirectory = path.join(workDirectory, 'no-ignore-file');
  mkdirSync(ignoreDirectory);
  const common = [
    '--config', configPath,
    '--no-banner', '--no-color', '--redact', '--verbose', '--ignore-gitleaks-allow',
    '--gitleaks-ignore-path', ignoreDirectory,
    '--report-format', 'json', '--report-path', reportPath,
    '--exit-code', '0',
  ];
  if (context.mode === 'staged') return ['git', '--pre-commit', '--staged', ...common, context.root];
  if (context.mode === 'history') return ['git', '--log-opts', HISTORY_LOG_OPTIONS, ...common, context.root];
  const scanDirectory = path.join(workDirectory, 'scan');
  mkdirSync(scanDirectory);
  copyWorkingSet(context, scanDirectory);
  return ['dir', ...common, scanDirectory];
}

function locationOf(context, leak, workDirectory) {
  const base = context.mode === 'full' ? path.join(workDirectory, 'scan') : context.root;
  const file = path.isAbsolute(leak.File) ? path.relative(base, leak.File) : leak.File;
  return {
    ...(context.mode === 'history' ? { commit: shortCommit(leak.Commit) } : {}),
    file: file.split(path.sep).join('/'),
    line: leak.StartLine,
  };
}

export default {
  id: CHECK,
  modes: ['full', 'staged', 'history'],
  tools: [betterleaks],
  run(context) {
    const config = readConfig(context);
    if (config === null) {
      return [createFinding(CHECK, { file: CONFIG_FILE }, "missing: the project's own secret rules")];
    }
    const workDirectory = mkdtempSync(path.join(os.tmpdir(), 'gate-secrets-'));
    try {
      const reportPath = path.join(workDirectory, 'report.json');
      const configPath = path.join(workDirectory, CONFIG_FILE);
      writeFileSync(configPath, config);
      const result = runProgram(betterleaks.program(context), scanArguments(context, workDirectory, reportPath, configPath), {
        cwd: context.root,
        env: context.env,
      });
      if (result.status !== 0) {
        throw new GateError(`betterleaks could not scan: ${result.stderr.trim().split('\n').at(-1)}`);
      }
      const leaks = JSON.parse(readFileSync(reportPath, 'utf8'));
      return leaks.map((leak) => createFinding(CHECK, locationOf(context, leak, workDirectory), leak.RuleID));
    } finally {
      rmSync(workDirectory, { recursive: true, force: true });
    }
  },
};
