import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { afterEach, describe, test } from 'node:test';
import html, { validatePages } from '../checks/html.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { astroPage, createBuiltSite, createSiteFixture, htmlPage } from './helpers/site-project.mjs';

const lines = (findings) => findings.map(formatFinding);

describe('html check', () => {
  const roots = [];
  afterEach(() => {
    for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
  });
  const site = (files) => {
    const root = createBuiltSite(files);
    roots.push(root);
    return root;
  };

  test('fails on an unclosed tag, citing the page and the line', async () => {
    const findings = await validatePages(site({ 'en/index.html': htmlPage('<div>\n<p>open</p>') }));
    assert.ok(findings.length > 0);
    assert.ok(findings.every((finding) => finding.check === 'html' && finding.location.file === 'en/index.html'));
    assert.match(lines(findings)[0], /^html {2}en\/index\.html:\d+ {2}.*'<div>'/);
  });

  test('fails on an invalid attribute value, citing the page and the line', async () => {
    const findings = await validatePages(site({ 'pt-br/index.html': htmlPage('<button type="submits">Send</button>', { language: 'pt-br' }) }));
    assert.deepEqual(
      lines(findings).map((line) => line.split('  ').slice(0, 2).join('  ')),
      ['html  pt-br/index.html:5'],
    );
  });

  test('passes a valid page', async () => {
    assert.deepEqual(await validatePages(site({ 'en/index.html': htmlPage('<p>Valid</p>') })), []);
  });

  test('reads every built page through the site build', async () => {
    const fixture = createSiteFixture();
    try {
      fixture.write('src/pages/en/index.astro', astroPage('en', '<p>Hello</p>'));
      fixture.write('public/broken.html', htmlPage('<div>\n<p>open</p>'));
      const findings = await fixture.runCheck(html);
      assert.ok(findings.length > 0);
      assert.ok(findings.every((finding) => finding.location.file === 'broken.html'));
    } finally {
      fixture.cleanup();
    }
  });
});
