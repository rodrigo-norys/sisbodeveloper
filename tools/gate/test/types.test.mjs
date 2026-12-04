import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import types from '../checks/types.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { astroPage, createSiteFixture } from './helpers/site-project.mjs';

const lines = (findings) => findings.map(formatFinding);

describe('types check', () => {
  let fixture;
  beforeEach(() => {
    fixture = createSiteFixture();
  });
  afterEach(() => fixture.cleanup());

  test('fails on a global variable without a declared type, citing the file and the line', async () => {
    fixture.write('src/pages/en/index.astro', "---\nglobalThis.siteVersion = 'v0';\n---\n<p>Hello</p>\n");
    assert.deepEqual(lines(await fixture.runCheck(types)), [
      "types  src/pages/en/index.astro:2  Element implicitly has an 'any' type because type 'typeof globalThis' has no index signature.",
    ]);
  });

  test('fails on a call to a deprecated API, citing the file and the line', async () => {
    fixture.write('src/pages/en/index.astro', "---\nconst encoded = escape('a b');\n---\n<p>{encoded}</p>\n");
    assert.deepEqual(lines(await fixture.runCheck(types)), [
      "types  src/pages/en/index.astro:2  The signature '(string: string): string' of 'escape' is deprecated.",
    ]);
  });

  test('passes code with no diagnostic', async () => {
    fixture.write('src/pages/en/index.astro', astroPage('en', '<p>Hello</p>'));
    assert.deepEqual(lines(await fixture.runCheck(types)), []);
  });
});
