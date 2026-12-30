import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import monitorTests from '../checks/monitor-tests.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { createFixtureRepo } from './helpers/fixture-repo.mjs';

const lines = (findings) => findings.map(formatFinding);
const suite = (body) => `import assert from 'node:assert/strict';\nimport { describe, test } from 'node:test';\n${body}\n`;

describe('monitor-tests check', () => {
  let fixture;
  beforeEach(() => {
    fixture = createFixtureRepo();
  });
  afterEach(() => fixture.cleanup());

  test("fails on each failing test in a fixture's tools/monitor/ suites, naming only the test", async () => {
    fixture.write(
      'tools/monitor/availability.test.mjs',
      suite(
        "describe('availability', () => {\n  test('a stale answer fails', () => assert.equal(1, 2));\n  test('a fresh answer passes', () => {});\n});",
      ),
    );
    fixture.write('tools/monitor/weekly.test.mjs', suite("test('one failing part fails the run', () => assert.equal(1, 2));"));
    assert.deepEqual(lines(await fixture.runCheck(monitorTests)).sort(), [
      'monitor-tests  a stale answer fails  failed',
      'monitor-tests  one failing part fails the run  failed',
    ]);
  });

  test('fails on a suite that does not load, naming the suite', async () => {
    fixture.write('tools/monitor/weekly.test.mjs', "import './missing.mjs';\n");
    assert.deepEqual(lines(await fixture.runCheck(monitorTests)), ['monitor-tests  tools/monitor/weekly.test.mjs  failed']);
  });

  test('passes suites whose tests pass', async () => {
    fixture.write('tools/monitor/weekly.test.mjs', suite("test('passes', () => {});"));
    assert.deepEqual(await fixture.runCheck(monitorTests), []);
  });

  test('reports nothing in a repository without a monitor suite', async () => {
    fixture.write('tools/monitor/weekly.mjs', 'export {};\n');
    assert.deepEqual(await fixture.runCheck(monitorTests), []);
  });
});
