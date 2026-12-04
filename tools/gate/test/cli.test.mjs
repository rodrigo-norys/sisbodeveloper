import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { createFinding, formatFinding } from '../lib/findings.mjs';
import { createFixtureRepo, gateProjectFiles } from './helpers/fixture-repo.mjs';

const SUMMARY_LINE = /^gate {2}(full|staged|history): \d+ checks, \d+ findings, \d+ notices$/m;

describe('finding line', () => {
  test('text check: <check>  <file>:<line>  <detail>', () => {
    const finding = createFinding('secrets', { file: 'scripts/deploy.sh', line: 12 }, 'github-pat');
    assert.equal(formatFinding(finding), 'secrets  scripts/deploy.sh:12  github-pat');
  });

  test('metadata: <check>  <file> [<field>]  <detail>', () => {
    const finding = createFinding('metadata', { file: 'public/resume.pdf', field: 'PDF:Author' }, 'author field');
    assert.equal(formatFinding(finding), 'metadata  public/resume.pdf [PDF:Author]  author field');
  });

  test('history: <check>  <commit> <file>:<line>  <detail>', () => {
    const finding = createFinding('secrets', { commit: 'abc123def456', file: 'a.txt', line: 3 }, 'github-pat');
    assert.equal(formatFinding(finding), 'secrets  abc123def456 a.txt:3  github-pat');
  });

  test('settings: <check>  <settings file> <rule>  <detail>', () => {
    const finding = createFinding(
      'permissions',
      { settingsFile: '.claude/settings.json', rule: 'Bash(npm run *)' },
      'too broad: script runner with a wildcard',
    );
    assert.equal(
      formatFinding(finding),
      'permissions  .claude/settings.json Bash(npm run *)  too broad: script runner with a wildcard',
    );
  });

  test('file only: <check>  <file>  <detail>', () => {
    const finding = createFinding('env-files', { file: 'config/.env' }, 'environment file');
    assert.equal(formatFinding(finding), 'env-files  config/.env  environment file');
  });
});

describe('gate command', () => {
  let fixture;

  before(() => {
    fixture = createFixtureRepo({ copy: gateProjectFiles() });
    fixture.stage();
    fixture.commit();
  });

  after(() => fixture.cleanup());

  test('exits 2 on an unknown argument', () => {
    const result = fixture.runCli(['--fast']);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /unknown argument: --fast/);
  });

  test('exits 2 on two mode flags', () => {
    assert.equal(fixture.runCli(['--staged', '--history']).status, 2);
  });

  test('exits 0 with the summary line when no check finds anything', () => {
    const result = fixture.runCli();
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, SUMMARY_LINE);
    assert.equal(result.stderr, '');
  });

  test('exits 2 when .node-version differs from the running Node', () => {
    const other = createFixtureRepo({ copy: [] });
    try {
      other.write('.node-version', '0.0.1\n');
      const result = other.runCli();
      assert.equal(result.status, 2);
      assert.match(result.stderr, /differs from \.node-version/);
    } finally {
      other.cleanup();
    }
  });

  test('exits 2 outside a git repository', () => {
    const other = createFixtureRepo({ copy: [] });
    try {
      other.remove('.git');
      assert.equal(other.runCli().status, 2);
    } finally {
      other.cleanup();
    }
  });
});
