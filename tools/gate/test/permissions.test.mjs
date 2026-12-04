import assert from 'node:assert/strict';
import { chmodSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import permissions from '../checks/permissions.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { settingsJson } from './helpers/agent-fixtures.mjs';
import { createFixtureRepo } from './helpers/fixture-repo.mjs';

const BASE_ALLOW = ['Bash(npm run verify)'];

const writeSettings = (fixture, rules = {}) =>
  fixture.write('.claude/settings.json', settingsJson({ allow: BASE_ALLOW, ask: ['Bash(git push *)'], deny: ['Read(./.env)'], ...rules }));

const lines = (findings) => findings.map(formatFinding);

describe('permissions check', () => {
  let fixture;
  beforeEach(() => {
    fixture = createFixtureRepo();
  });
  afterEach(() => fixture.cleanup());

  const TOO_BROAD = [
    ['Bash', 'whole terminal'],
    ['Bash(*)', 'whole terminal'],
    ['Bash(python*)', 'interpreter with a wildcard'],
    ['Bash(node *)', 'interpreter with a wildcard'],
    ['Bash(npm run *)', 'script runner with a wildcard'],
    ['Bash(npm run:*)', 'script runner with a wildcard'],
    ['Bash(timeout *)', 'wrapper followed only by a wildcard'],
    ['Bash(* --version)', 'starts with a wildcard'],
    ['Agent', 'Agent or Monitor'],
    ['Monitor', 'Agent or Monitor'],
    ['Bash(git * main)', 'wildcard before the subcommand'],
    ['Bash(npx *)', 'environment runner with a wildcard'],
    ['Bash(docker exec *)', 'environment runner with a wildcard'],
    ['Edit', 'Edit with no path'],
    ['WebFetch', 'WebFetch with no domain'],
    ['Read(//**)', 'path outside the repository'],
    ['Edit(~/**)', 'path outside the repository'],
    ['Read(../**)', 'path outside the repository'],
  ];

  for (const [rule, shape] of TOO_BROAD) {
    test(`fails on the too-broad allow ${rule}, naming the shape`, async () => {
      writeSettings(fixture, { allow: [...BASE_ALLOW, rule] });
      assert.deepEqual(lines(await fixture.runCheck(permissions)), [
        `permissions  .claude/settings.json ${rule}  too broad: ${shape}`,
      ]);
    });
  }

  test('passes an exact allow, a broad deny and a broad ask', async () => {
    writeSettings(fixture, {
      allow: ['Bash(npm run verify)', 'Bash(npm test)', 'Read(./docs/**)', 'WebFetch(domain:code.claude.com)'],
      ask: ['Bash(git push *)', 'Bash(*)'],
      deny: ['Read(./.env)', 'Bash(ssh *)', 'Read(~/.ssh/**)', 'Bash(npx *)'],
    });
    assert.deepEqual(lines(await fixture.runCheck(permissions)), []);
  });

  test('fails on a too-broad allow in .claude/settings.local.json, cited with that file', async () => {
    writeSettings(fixture);
    fixture.write('.claude/settings.local.json', JSON.stringify({ permissions: { allow: ['Bash(npm run *)', 'Bash(ls)'] } }));
    assert.deepEqual(lines(await fixture.runCheck(permissions)), [
      'permissions  .claude/settings.local.json Bash(npm run *)  too broad: script runner with a wildcard',
    ]);
  });

  test('passes with no .claude/settings.local.json to read', async () => {
    writeSettings(fixture);
    assert.deepEqual(lines(await fixture.runCheck(permissions)), []);
  });

  test('reads a local settings path that is not a regular file as absent, like the sandbox placeholder', async () => {
    writeSettings(fixture);
    mkdirSync(path.join(fixture.root, '.claude/settings.local.json'));
    assert.deepEqual(lines(await fixture.runCheck(permissions)), []);
  });

  test('fails on a local settings file it cannot read', async () => {
    writeSettings(fixture);
    fixture.write('.claude/settings.local.json', '{}');
    chmodSync(path.join(fixture.root, '.claude/settings.local.json'), 0o000);
    assert.deepEqual(lines(await fixture.runCheck(permissions)), [
      'permissions  .claude/settings.local.json  cannot read: EACCES',
    ]);
  });

  test('never reads the user-level settings', async () => {
    writeSettings(fixture);
    const home = mkdtempSync(path.join(os.tmpdir(), 'gate-home-'));
    try {
      mkdirSync(path.join(home, '.claude'));
      writeFileSync(path.join(home, '.claude/settings.json'), JSON.stringify({ permissions: { allow: ['Bash(*)'] } }));
      assert.deepEqual(lines(await fixture.runCheck(permissions, 'full', { HOME: home })), []);
    } finally {
      rmSync(home, { recursive: true, force: true });
    }
  });

  test('staged mode reads the settings from the index', async () => {
    writeSettings(fixture);
    fixture.stage();
    writeSettings(fixture, { allow: [...BASE_ALLOW, 'Bash(npx *)'] });
    assert.deepEqual(lines(await fixture.runCheck(permissions, 'staged')), []);

    fixture.stage();
    writeSettings(fixture);
    assert.deepEqual(lines(await fixture.runCheck(permissions, 'staged')), [
      'permissions  .claude/settings.json Bash(npx *)  too broad: environment runner with a wildcard',
    ]);
  });
});
