import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import siteTests from '../checks/site-tests.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { astroPage, createSiteFixture } from './helpers/site-project.mjs';

const lines = (findings) => findings.map(formatFinding);
const suite = (body) =>
  `import assert from 'node:assert/strict';\nimport { existsSync } from 'node:fs';\nimport path from 'node:path';\nimport { test } from 'node:test';\n${body}\n`;

describe('site-tests check', () => {
  let fixture;
  beforeEach(() => {
    fixture = createSiteFixture();
    fixture.write('src/pages/en/index.astro', astroPage('en', '<p>Hello</p>'));
  });
  afterEach(() => fixture.cleanup());

  test("fails on a failing suite in tests/site/, citing the suite file", async () => {
    fixture.write('tests/site/failing.test.mjs', suite("test('the home says goodbye', () => assert.equal(1, 2));"));
    assert.deepEqual(lines(await fixture.runCheck(siteTests)), [
      'site-tests  tests/site/failing.test.mjs  failed: the home says goodbye',
    ]);
  });

  test("runs each suite against the run's build", async () => {
    fixture.write(
      'tests/site/build.test.mjs',
      suite("test('the build has the home', () => assert.ok(existsSync(path.join(process.env.SITE_BUILD_DIR, 'en/index.html'))));"),
    );
    assert.deepEqual(lines(await fixture.runCheck(siteTests)), []);
  });
});
