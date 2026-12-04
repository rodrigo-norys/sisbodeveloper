import { createFinding } from '../lib/findings.mjs';

const CHECK = 'npmrc';
const REQUIRED_SETTINGS = [
  ['ignore-scripts', 'true'],
  ['min-release-age', '7'],
  ['allow-git', 'none'],
  ['allow-remote', 'none'],
];

function parseSettings(text) {
  const settings = new Map();
  text.split('\n').forEach((rawLine, index) => {
    const line = rawLine.replace(/\r$/, '').trim();
    if (line === '' || line.startsWith('#') || line.startsWith(';')) return;
    const separator = line.indexOf('=');
    if (separator === -1) return;
    settings.set(line.slice(0, separator).trim(), { value: line.slice(separator + 1).trim(), line: index + 1 });
  });
  return settings;
}

export default {
  id: CHECK,
  modes: ['full', 'staged'],
  run(context) {
    const settings = parseSettings(context.readRepositoryText('.npmrc') ?? '');
    const findings = [];
    for (const [key, required] of REQUIRED_SETTINGS) {
      const setting = settings.get(key);
      if (!setting) {
        findings.push(createFinding(CHECK, { file: '.npmrc' }, `${key} missing, must be ${required}`));
      } else if (setting.value !== required) {
        findings.push(createFinding(CHECK, { file: '.npmrc', line: setting.line }, `${key}=${setting.value}, must be ${required}`));
      }
    }
    return findings;
  },
};
