import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import serverScripts from '../checks/server-scripts.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { createFixtureRepo } from './helpers/fixture-repo.mjs';

const lines = (findings) => findings.map(formatFinding);
const SUITE = 'ansible/roles/release_pull/files/tests/test_site_release.py';
const suite = (body) => `import unittest\n\n\nclass SiteReleaseTest(unittest.TestCase):\n${body}\n`;

describe('server-scripts check', () => {
  let fixture;
  beforeEach(() => {
    fixture = createFixtureRepo();
  });
  afterEach(() => fixture.cleanup());

  test("fails on a failing test in a fixture's site-release suite, naming the test", async () => {
    fixture.write(SUITE, suite('    def test_installs_the_release(self):\n        self.assertEqual(1, 2)\n\n    def test_passes(self):\n        pass\n'));
    assert.deepEqual(lines(await fixture.runCheck(serverScripts)), [
      'server-scripts  test_site_release.SiteReleaseTest.test_installs_the_release  failed',
    ]);
  });

  test('passes a suite whose tests pass', async () => {
    fixture.write(SUITE, suite('    def test_passes(self):\n        pass\n'));
    assert.deepEqual(lines(await fixture.runCheck(serverScripts)), []);
  });

  test('reports nothing in a repository without a server suite', async () => {
    assert.deepEqual(await fixture.runCheck(serverScripts), []);
  });
});
