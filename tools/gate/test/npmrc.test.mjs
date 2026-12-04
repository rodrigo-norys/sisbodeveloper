import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import npmrc from '../checks/npmrc.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { createFixtureRepo } from './helpers/fixture-repo.mjs';

const REQUIRED = [
  ['ignore-scripts', 'true', 'false'],
  ['min-release-age', '7', '1'],
  ['allow-git', 'none', 'all'],
  ['allow-remote', 'none', 'all'],
];
const lines = (findings) => findings.map(formatFinding);
const npmrcText = (overrides = {}) =>
  `${REQUIRED.filter(([key]) => overrides[key] !== null).map(([key, value]) => `${key}=${overrides[key] ?? value}`).join('\n')}\n`;

describe('npmrc check', () => {
  let fixture;
  beforeEach(() => {
    fixture = createFixtureRepo({ copy: ['.node-version', '.npmrc'] });
  });
  afterEach(() => fixture.cleanup());

  test("passes the project's .npmrc", async () => {
    assert.deepEqual(lines(await fixture.runCheck(npmrc)), []);
  });

  for (const [key, required, other] of REQUIRED) {
    test(`fails when ${key} is missing`, async () => {
      fixture.write('.npmrc', npmrcText({ [key]: null }));
      assert.deepEqual(lines(await fixture.runCheck(npmrc)), [`npmrc  .npmrc  ${key} missing, must be ${required}`]);
    });

    test(`fails when ${key} is ${other}`, async () => {
      fixture.write('.npmrc', npmrcText({ [key]: other }));
      const findings = lines(await fixture.runCheck(npmrc));
      assert.equal(findings.length, 1);
      assert.match(findings[0], new RegExp(`^npmrc {2}\\.npmrc:\\d+ {2}${key}=${other}, must be ${required}$`));
    });
  }
});
