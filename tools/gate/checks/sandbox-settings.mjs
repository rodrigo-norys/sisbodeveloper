import { parseSettings, SETTINGS_FILE } from '../lib/agent-settings.mjs';
import { createFinding } from '../lib/findings.mjs';

const CHECK = 'sandbox-settings';

const REQUIRED_SETTINGS = [
  ['sandbox', 'enabled', true],
  ['sandbox', 'failIfUnavailable', true],
  ['sandbox', 'allowUnsandboxedCommands', false],
  ['sandbox', 'autoAllowBashIfSandboxed', false],
  ['permissions', 'disableBypassPermissionsMode', 'disable'],
];

const atSetting = (rule, detail) => createFinding(CHECK, { settingsFile: SETTINGS_FILE, rule }, detail);

export default {
  id: CHECK,
  modes: ['full', 'staged'],
  run(context) {
    const findings = [];
    const { settings, error } = parseSettings(context.readRepositoryText(SETTINGS_FILE));
    if (error) findings.push(createFinding(CHECK, { file: SETTINGS_FILE }, `cannot read: ${error}`));

    for (const [block, key, required] of REQUIRED_SETTINGS) {
      const name = `${block}.${key}`;
      const actual = settings?.[block]?.[key];
      if (actual === undefined) {
        findings.push(atSetting(name, `missing, must be ${JSON.stringify(required)}`));
      } else if (actual !== required) {
        findings.push(atSetting(name, `set to ${JSON.stringify(actual)}, must be ${JSON.stringify(required)}`));
      }
    }
    if (settings?.sandbox?.excludedCommands !== undefined) {
      findings.push(atSetting('sandbox.excludedCommands', 'must not be set'));
    }

    const projectServers = context.repositoryFiles().get('.mcp.json');
    if (projectServers && projectServers.readContent().toString('utf8').trim() !== '') {
      findings.push(createFinding(CHECK, { file: '.mcp.json' }, 'MCP server declared in the project'));
    }
    if (settings?.mcpServers !== undefined) findings.push(atSetting('mcpServers', 'MCP server declared in the project'));
    return findings;
  },
};
