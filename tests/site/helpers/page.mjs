import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'parse5';

export function buildDirectory() {
  const directory = process.env.SITE_BUILD_DIR;
  if (!directory || !existsSync(directory)) throw new Error('SITE_BUILD_DIR is not set to a built site; the gate sets it');
  return directory;
}

export const builtFile = (relativePath) => path.join(buildDirectory(), relativePath);

export const readBuilt = (relativePath) => readFileSync(builtFile(relativePath), 'utf8');

export const readPage = (relativePath) => parse(readBuilt(relativePath));

export function findAll(node, predicate, found = []) {
  if (node.tagName && predicate(node)) found.push(node);
  for (const child of node.childNodes ?? []) findAll(child, predicate, found);
  if (node.content) findAll(node.content, predicate, found);
  return found;
}

export const attribute = (element, name) => element.attrs?.find((candidate) => candidate.name === name)?.value;

export function textOf(node) {
  if (node.nodeName === '#text') return node.value;
  return (node.childNodes ?? []).map(textOf).join('');
}

export const byTag = (tagName) => (element) => element.tagName === tagName;

export const links = (document) =>
  findAll(document, byTag('a')).map((element) => ({ href: attribute(element, 'href'), text: textOf(element).trim(), element }));
