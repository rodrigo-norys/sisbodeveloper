import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { attribute, byTag, findAll, links, readPage } from './helpers/page.mjs';

const HOMES = [
  { language: 'pt-br', home: '/pt-br/', other: { name: 'English', home: '/en/' }, contact: 'Contato' },
  { language: 'en', home: '/en/', other: { name: 'Português', home: '/pt-br/' }, contact: 'Contact' },
];

for (const { language, home, other, contact } of HOMES) {
  describe(`the ${language} home`, () => {
    const page = () => readPage(`${language}/index.html`);

    test(`declares lang="${language}"`, () => {
      assert.equal(attribute(findAll(page(), byTag('html'))[0], 'lang'), language);
    });

    test('carries the brand "Rodrigo Norys", leading to its own home', () => {
      assert.deepEqual(
        links(page()).filter((link) => link.text === 'Rodrigo Norys').map((link) => link.href),
        [home],
      );
    });

    test(`links to the other language, named "${other.name}"`, () => {
      assert.deepEqual(
        links(page()).filter((link) => link.text === other.name).map((link) => link.href),
        [other.home],
      );
    });

    test(`carries the contact link to LinkedIn, labeled "${contact}"`, () => {
      const contactLinks = links(page()).filter((link) => link.text === contact);
      assert.equal(contactLinks.length, 1);
      assert.match(contactLinks[0].href, /^https:\/\/www\.linkedin\.com\/in\/[A-Za-z0-9_-]+\/?$/);
    });

    test('has no stylesheet of its own', () => {
      const stylesheets = findAll(page(), (element) => element.tagName === 'style' || (element.tagName === 'link' && attribute(element, 'rel') === 'stylesheet'));
      assert.equal(stylesheets.length, 0);
    });
  });
}
