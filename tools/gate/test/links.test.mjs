import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { afterEach, describe, test } from 'node:test';
import { checkLinks } from '../checks/links.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { createBuiltSite, htmlPage } from './helpers/site-project.mjs';

const ORIGIN = 'https://sisbodeveloper.com.br';
const lines = (findings) => findings.map(formatFinding);

describe('links check', () => {
  const roots = [];
  afterEach(() => {
    for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
  });
  const check = async (files) => {
    const root = createBuiltSite(files);
    roots.push(root);
    return lines(await checkLinks(root, ORIGIN));
  };

  test('fails on a link to a missing page, citing the page and the link', async () => {
    assert.deepEqual(await check({ 'pt-br/index.html': htmlPage('<a href="/en/missing/">Missing</a>') }), [
      'links  pt-br/index.html  /en/missing/',
    ]);
  });

  test('fails on a fragment with no matching id at the target', async () => {
    assert.deepEqual(
      await check({
        'pt-br/index.html': htmlPage('<a href="/en/#contact">Contact</a> <a href="#top">Top</a>'),
        'en/index.html': htmlPage('<h1 id="contact">Contact</h1>'),
      }),
      ['links  pt-br/index.html  #top'],
    );
  });

  test('resolves <path>/index.html, <path>index.html, plain files, relative links and the site address', async () => {
    assert.deepEqual(
      await check({
        'pt-br/index.html': htmlPage(
          [
            '<a href="/en/">Dir</a>',
            '<a href="/en">No slash</a>',
            '<a href="../en/#contact">Relative</a>',
            '<a href="/robots.txt">File</a>',
            `<a href="${ORIGIN}/en/">Absolute</a>`,
            '<img src="/icon.svg" alt="Icon">',
          ].join('\n'),
        ),
        'en/index.html': htmlPage('<p id="contact">Here</p>'),
        'robots.txt': 'User-agent: *\n',
        'icon.svg': '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
      }),
      [],
    );
  });

  test('does not read links to other origins, mailto: or tel:', async () => {
    assert.deepEqual(
      await check({
        'en/index.html': htmlPage(
          '<a href="https://www.linkedin.com/in/nobody/">Out</a> <a href="mailto:a@example.invalid">Mail</a> <a href="tel:+5500">Call</a>',
        ),
      }),
      [],
    );
  });

  test('fails on a missing src, citing the page and the link', async () => {
    assert.deepEqual(await check({ 'en/index.html': htmlPage('<img src="/missing.png" alt="Missing">') }), [
      'links  en/index.html  /missing.png',
    ]);
  });
});
