import assert from 'node:assert/strict';
import { test } from 'node:test';
import { attribute, byTag, findAll, readBuilt, readPage } from './helpers/page.mjs';

const meta = (document, key, value) =>
  findAll(document, (element) => element.tagName === 'meta' && attribute(element, key) === value)[0];

test('the root page leads to the Portuguese home after 2 seconds', () => {
  assert.equal(attribute(meta(readPage('index.html'), 'http-equiv', 'refresh'), 'content'), '2;url=/pt-br/');
});

test('the root page is not indexable', () => {
  assert.equal(attribute(meta(readPage('index.html'), 'name', 'robots'), 'content'), 'noindex');
});

test('the root page declares the Portuguese home as canonical', () => {
  const canonical = findAll(readPage('index.html'), (element) => element.tagName === 'link' && attribute(element, 'rel') === 'canonical');
  assert.deepEqual(canonical.map((element) => attribute(element, 'href')), ['https://sisbodeveloper.com.br/pt-br/']);
});

test('the root page has no stylesheet', () => {
  assert.equal(findAll(readPage('index.html'), byTag('style')).length, 0);
});

test('robots.txt is the build\'s own and allows every agent', () => {
  assert.equal(readBuilt('robots.txt'), 'User-agent: *\nAllow: /\n');
});
