import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { describe, test } from 'node:test';
import { builtFile, byTag, findAll, links, readPage, textOf } from './helpers/page.mjs';

const PAGES = [
  { language: 'pt-br', message: 'Página não encontrada', home: '/pt-br/' },
  { language: 'en', message: 'Page not found', home: '/en/' },
];

for (const { language, message, home } of PAGES) {
  describe(`the ${language} "not found" page`, () => {
    const file = `${language}/404/index.html`;

    test(`is built at ${file}`, () => {
      assert.ok(existsSync(builtFile(file)));
    });

    test(`says in its language that the URL was not found ("${message}")`, () => {
      assert.ok(textOf(findAll(readPage(file), byTag('body'))[0]).includes(message));
    });

    test("leads its brand to that language's home", () => {
      assert.deepEqual(
        links(readPage(file)).filter((link) => link.text === 'Rodrigo Norys').map((link) => link.href),
        [home],
      );
    });
  });
}
