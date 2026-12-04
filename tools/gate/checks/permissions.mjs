import { LOCAL_SETTINGS_FILE, parseSettings, SETTINGS_FILE } from '../lib/agent-settings.mjs';
import { createFinding } from '../lib/findings.mjs';
import { classifyAllowRule, rulesFromSettings } from '../lib/permission-rules.mjs';

const CHECK = 'permissions';

function readSettings(text, file, findings) {
  const { settings, error } = parseSettings(text);
  if (error) findings.push(createFinding(CHECK, { file }, `cannot read: ${error}`));
  return settings;
}

function checkTooBroad(settings, settingsFile, findings) {
  for (const rule of rulesFromSettings(settings, settingsFile)) {
    const broad = classifyAllowRule(rule);
    if (broad) findings.push(createFinding(CHECK, { settingsFile, rule: rule.text }, broad));
  }
}

function readLocalSettings(context, findings) {
  try {
    return readSettings(context.readWorkingTreeText(LOCAL_SETTINGS_FILE), LOCAL_SETTINGS_FILE, findings);
  } catch (error) {
    findings.push(createFinding(CHECK, { file: LOCAL_SETTINGS_FILE }, `cannot read: ${error.code ?? error.message}`));
    return null;
  }
}

export default {
  id: CHECK,
  modes: ['full', 'staged'],
  run(context) {
    const findings = [];
    checkTooBroad(readSettings(context.readRepositoryText(SETTINGS_FILE), SETTINGS_FILE, findings), SETTINGS_FILE, findings);
    checkTooBroad(readLocalSettings(context, findings), LOCAL_SETTINGS_FILE, findings);
    return findings;
  },
};
