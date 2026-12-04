import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import projectInstructions from '../checks/project-instructions.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { createFixtureRepo } from './helpers/fixture-repo.mjs';

const lines = (findings) => findings.map(formatFinding);

describe('project-instructions check', () => {
  let fixture;
  beforeEach(() => {
    fixture = createFixtureRepo({ copy: ['.node-version', 'CLAUDE.md'] });
  });
  afterEach(() => fixture.cleanup());

  const withClaude = (text) => fixture.write('CLAUDE.md', text);
  const VALID = ['# Project', '', '@.specify/memory/constitution.md', '', '**Quality gate:** `npm run verify`', ''].join('\n');

  test("passes the project's CLAUDE.md", async () => {
    assert.deepEqual(lines(await fixture.runCheck(projectInstructions)), []);
  });

  test('fails on a missing CLAUDE.md', async () => {
    fixture.remove('CLAUDE.md');
    assert.deepEqual(lines(await fixture.runCheck(projectInstructions)), ['project-instructions  CLAUDE.md  missing']);
  });

  test('fails on a CLAUDE.md of 200 lines or more', async () => {
    withClaude(`${VALID}${'line\n'.repeat(200)}`);
    assert.deepEqual(lines(await fixture.runCheck(projectInstructions)), ['project-instructions  CLAUDE.md  205 lines, must be under 200']);
  });

  test('fails without the constitution import', async () => {
    withClaude(VALID.replace('@.specify/memory/constitution.md', 'See the constitution.'));
    assert.deepEqual(lines(await fixture.runCheck(projectInstructions)), [
      'project-instructions  CLAUDE.md  no import of @.specify/memory/constitution.md',
    ]);
  });

  test('fails without the Quality gate line', async () => {
    withClaude(VALID.replace('**Quality gate:** `npm run verify`', 'Run the checks.'));
    assert.deepEqual(lines(await fixture.runCheck(projectInstructions)), ['project-instructions  CLAUDE.md  no **Quality gate:** line']);
  });

  test('fails on a Quality gate line that names another command', async () => {
    withClaude(VALID.replace('`npm run verify`', '`npm test`'));
    assert.deepEqual(lines(await fixture.runCheck(projectInstructions)), [
      'project-instructions  CLAUDE.md:5  the **Quality gate:** line must name `npm run verify`',
    ]);
  });

  test('fails on an import from docs/, but not on a path shown in code', async () => {
    withClaude(`${VALID}@docs/architecture.md\n\nThe ADRs are in \`@docs/adr/\`.\n`);
    assert.deepEqual(lines(await fixture.runCheck(projectInstructions)), [
      'project-instructions  CLAUDE.md:6  imports @docs/architecture.md; point to docs/ instead',
    ]);
  });

  test('reads the staged CLAUDE.md', async () => {
    withClaude(VALID.replace('@.specify/memory/constitution.md', ''));
    fixture.stage('CLAUDE.md');
    withClaude(VALID);
    assert.deepEqual(lines(await fixture.runCheck(projectInstructions, 'staged')), [
      'project-instructions  CLAUDE.md  no import of @.specify/memory/constitution.md',
    ]);
  });
});
