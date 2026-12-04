import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import workflows from '../checks/workflows.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { createFixtureRepo } from './helpers/fixture-repo.mjs';

const lines = (findings) => findings.map(formatFinding);
const PINNED_CHECKOUT = 'actions/checkout@0000000000000000000000000000000000000000 # v7.0.1';
const workflow = (uses, run) =>
  [
    'name: ci',
    'on: pull_request',
    'permissions: {}',
    'jobs:',
    '  build:',
    '    runs-on: ubuntu-latest',
    '    timeout-minutes: 5',
    '    steps:',
    `      - uses: ${uses}`,
    '        with:',
    '          persist-credentials: false',
    `      - run: ${run}`,
    '',
  ].join('\n');

describe('workflows check', () => {
  let fixture;
  beforeEach(() => {
    fixture = createFixtureRepo();
  });
  afterEach(() => fixture.cleanup());

  test('fails an action pinned by tag, citing the workflow and the line', async () => {
    fixture.write('.github/workflows/ci.yml', workflow('actions/checkout@v7', 'echo ready'));
    assert.deepEqual(lines(await fixture.runCheck(workflows)), [
      'workflows  .github/workflows/ci.yml:9  unpinned-uses: unpinned action reference',
    ]);
  });

  test('fails an expression an attacker can control inside run:, citing the workflow and the line', async () => {
    fixture.write('.github/workflows/ci.yml', workflow(PINNED_CHECKOUT, 'echo "${{ github.event.pull_request.title }}"'));
    assert.deepEqual(lines(await fixture.runCheck(workflows)), [
      'workflows  .github/workflows/ci.yml:12  template-injection: code injection via template expansion',
    ]);
  });

  test('runs offline even with GH_TOKEN set', async () => {
    fixture.write('.github/workflows/ci.yml', workflow(PINNED_CHECKOUT, 'echo ready'));
    assert.deepEqual(lines(await fixture.runCheck(workflows, 'full', { GH_TOKEN: 'not-a-token', GITHUB_TOKEN: 'not-a-token' })), []);
  });

  test('reads the staged workflow in staged mode', async () => {
    fixture.write('.github/workflows/ci.yml', workflow('actions/checkout@v7', 'echo ready')).stage();
    fixture.write('.github/workflows/ci.yml', workflow(PINNED_CHECKOUT, 'echo ready'));
    assert.equal((await fixture.runCheck(workflows, 'staged')).length, 1);
  });

  test('reports nothing in a repository without workflows', async () => {
    assert.deepEqual(await fixture.runCheck(workflows), []);
  });
});
