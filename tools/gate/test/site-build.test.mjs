import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import siteBuild from '../checks/site-build.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { createFixtureRepo } from './helpers/fixture-repo.mjs';
import { astroPage, createSiteFixture } from './helpers/site-project.mjs';

const lines = (findings) => findings.map(formatFinding);
const BROKEN_PAGE = '---\nconst broken = ;\n---\n<p>broken</p>\n';

describe('site-build check', () => {
  let fixture;
  afterEach(() => fixture.cleanup());

  test('passes when the site builds', async () => {
    fixture = createSiteFixture();
    fixture.write('src/pages/en/index.astro', astroPage('en', '<p>Hello</p>'));
    assert.deepEqual(lines(await fixture.runCheck(siteBuild)), []);
  });

  test('fails with site-build on a page that does not compile', async () => {
    fixture = createSiteFixture();
    fixture.write('src/pages/en/index.astro', BROKEN_PAGE);
    const findings = await fixture.runCheck(siteBuild);
    assert.equal(findings.length, 1, lines(findings).join('\n'));
    assert.equal(findings[0].check, 'site-build');
  });

  test('in staged mode, builds the index: a page fixed only in the working tree still fails', async () => {
    fixture = createSiteFixture();
    fixture.write('src/pages/en/index.astro', BROKEN_PAGE).stage();
    fixture.write('src/pages/en/index.astro', astroPage('en', '<p>Fixed</p>'));
    assert.equal((await fixture.runCheck(siteBuild, 'staged')).length, 1);
    assert.deepEqual(lines(await fixture.runCheck(siteBuild, 'full')), []);
  });

  test('reports nothing in a repository without a site', async () => {
    fixture = createFixtureRepo();
    assert.deepEqual(await fixture.runCheck(siteBuild), []);
  });
});
