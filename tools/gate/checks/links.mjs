import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { createFinding } from '../lib/findings.mjs';
import { builtPages, hasSite, SITE_CONFIG_FILE, siteBuild, siteUnavailable } from '../lib/site.mjs';

const CHECK = 'links';
const LINK_ATTRIBUTES = ['href', 'src'];
const NOT_INTERNAL = /^(?:mailto|tel|data|javascript):/i;
const SITE_ADDRESS = /\bsite:\s*['"]([^'"]+)['"]/;

function elementsOf(node, found = []) {
  if (node.attrs) found.push(node);
  for (const child of node.childNodes ?? []) elementsOf(child, found);
  if (node.content) elementsOf(node.content, found);
  return found;
}

function readPages(outputDirectory, parse) {
  const pages = new Map();
  for (const page of builtPages(outputDirectory)) {
    const elements = elementsOf(parse(readFileSync(path.join(outputDirectory, page), 'utf8')));
    const ids = new Set(elements.flatMap((element) => element.attrs.filter((attr) => attr.name === 'id').map((attr) => attr.value)));
    pages.set(page, { elements, ids });
  }
  return pages;
}

function resolveTarget(outputDirectory, pathname) {
  const relative = decodeURIComponent(pathname).replace(/^\/+/, '');
  const candidates = relative === '' || relative.endsWith('/')
    ? [`${relative}index.html`]
    : [relative, `${relative}index.html`, `${relative}/index.html`];
  return candidates.find((candidate) => {
    const absolutePath = path.join(outputDirectory, candidate);
    return existsSync(absolutePath) && statSync(absolutePath).isFile();
  });
}

export async function checkLinks(outputDirectory, siteOrigin) {
  const { parse } = await import('parse5');
  const origin = new URL(siteOrigin).origin;
  const pages = readPages(outputDirectory, parse);
  const findings = [];
  for (const [page, { elements }] of pages) {
    const pageUrl = new URL(`/${page}`, origin);
    for (const element of elements) {
      for (const attribute of element.attrs) {
        if (!LINK_ATTRIBUTES.includes(attribute.name)) continue;
        const value = attribute.value.trim();
        if (value === '' || NOT_INTERNAL.test(value)) continue;
        const url = new URL(value, pageUrl);
        if (url.origin !== origin) continue;
        const target = resolveTarget(outputDirectory, url.pathname);
        const fragment = decodeURIComponent(url.hash.slice(1));
        const broken = target === undefined || (fragment !== '' && !pages.get(target)?.ids.has(fragment));
        if (broken) findings.push(createFinding(CHECK, { file: page }, value));
      }
    }
  }
  return findings;
}

export default {
  id: CHECK,
  modes: ['full', 'staged'],
  async run(context) {
    if (!hasSite(context)) return [];
    const build = siteBuild(context);
    if (!build.ok) return siteUnavailable(CHECK, createFinding);
    const siteAddress = SITE_ADDRESS.exec(context.readRepositoryText(SITE_CONFIG_FILE) ?? '')?.[1];
    if (siteAddress === undefined) return [createFinding(CHECK, { file: SITE_CONFIG_FILE }, 'no site address: set `site` to resolve absolute links')];
    return checkLinks(build.outputDirectory, siteAddress);
  },
};
