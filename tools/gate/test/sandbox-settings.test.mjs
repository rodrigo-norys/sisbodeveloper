import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import sandboxSettings from '../checks/sandbox-settings.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { settingsJson, VALID_SANDBOX } from './helpers/agent-fixtures.mjs';
import { createFixtureRepo } from './helpers/fixture-repo.mjs';

const lines = (findings) => findings.map(formatFinding);

describe('sandbox-settings check', () => {
  let fixture;
  beforeEach(() => {
    fixture = createFixtureRepo();
  });
  afterEach(() => fixture.cleanup());

  const writeSettings = (options = {}) => fixture.write('.claude/settings.json', settingsJson(options));

  test('passes the required settings', async () => {
    writeSettings();
    assert.deepEqual(lines(await fixture.runCheck(sandboxSettings)), []);
  });

  const REQUIRED = [
    ['enabled', true],
    ['failIfUnavailable', true],
    ['allowUnsandboxedCommands', false],
    ['autoAllowBashIfSandboxed', false],
  ];

  for (const [key, required] of REQUIRED) {
    test(`fails when sandbox.${key} is missing`, async () => {
      const sandbox = { ...VALID_SANDBOX };
      delete sandbox[key];
      writeSettings({ sandbox });
      assert.deepEqual(lines(await fixture.runCheck(sandboxSettings)), [
        `sandbox-settings  .claude/settings.json sandbox.${key}  missing, must be ${required}`,
      ]);
    });

    test(`fails when sandbox.${key} is ${!required}`, async () => {
      writeSettings({ sandbox: { ...VALID_SANDBOX, [key]: !required } });
      assert.deepEqual(lines(await fixture.runCheck(sandboxSettings)), [
        `sandbox-settings  .claude/settings.json sandbox.${key}  set to ${!required}, must be ${required}`,
      ]);
    });
  }

  test('fails when excludedCommands is present', async () => {
    writeSettings({ sandbox: { ...VALID_SANDBOX, excludedCommands: ['docker *'] } });
    assert.deepEqual(lines(await fixture.runCheck(sandboxSettings)), [
      'sandbox-settings  .claude/settings.json sandbox.excludedCommands  must not be set',
    ]);
  });

  test('fails when the sandbox block is missing', async () => {
    writeSettings({ sandbox: null });
    const findings = lines(await fixture.runCheck(sandboxSettings));
    assert.equal(findings.length, 4);
    assert.match(findings[0], /sandbox\.enabled {2}missing, must be true/);
  });

  test('fails when permissions.disableBypassPermissionsMode is missing', async () => {
    writeSettings({ bypass: null });
    assert.deepEqual(lines(await fixture.runCheck(sandboxSettings)), [
      'sandbox-settings  .claude/settings.json permissions.disableBypassPermissionsMode  missing, must be "disable"',
    ]);
  });

  test('fails on a project .mcp.json', async () => {
    writeSettings();
    fixture.write('.mcp.json', JSON.stringify({ mcpServers: {} }));
    assert.deepEqual(lines(await fixture.runCheck(sandboxSettings)), [
      'sandbox-settings  .mcp.json  MCP server declared in the project',
    ]);
  });

  test("passes an empty .mcp.json, like the mount point Claude Code's sandbox shows", async () => {
    writeSettings();
    fixture.write('.mcp.json', '');
    assert.deepEqual(lines(await fixture.runCheck(sandboxSettings)), []);
  });

  test('fails on an mcpServers entry in the settings', async () => {
    writeSettings({ extra: { mcpServers: { files: { command: 'server' } } } });
    assert.deepEqual(lines(await fixture.runCheck(sandboxSettings)), [
      'sandbox-settings  .claude/settings.json mcpServers  MCP server declared in the project',
    ]);
  });
});
