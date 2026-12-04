import { appendFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { gateProjectRoot } from '../../lib/context.mjs';
import { linkNodeModules } from '../../lib/site.mjs';
import { createFixtureRepo } from './fixture-repo.mjs';

export const SITE_CONFIGURATION = [
  '.node-version',
  'package.json',
  'astro.config.mjs',
  'tsconfig.json',
  'src/i18n/languages.ts',
  'src/pages/index.astro',
];

export function astroPage(language, body, title = 'Sample') {
  return `---\n---\n<!doctype html>\n<html lang="${language}">\n<head><meta charset="utf-8"><title>${title}</title></head>\n<body>\n${body}\n</body>\n</html>\n`;
}

export function htmlPage(body, { language = 'en', title = 'Sample', head = '' } = {}) {
  return `<!doctype html>\n<html lang="${language}">\n<head><meta charset="utf-8"><title>${title}</title>${head}</head>\n<body>\n${body}\n</body>\n</html>\n`;
}

export function createSiteFixture() {
  const fixture = createFixtureRepo({ copy: SITE_CONFIGURATION });
  appendFileSync(path.join(fixture.root, '.git', 'info', 'exclude'), 'node_modules\n.astro/\ndist/\n');
  linkNodeModules(gateProjectRoot, fixture.root);
  return fixture;
}

export function createBuiltSite(files) {
  const root = mkdtempSync(path.join(os.tmpdir(), 'gate-built-site-'));
  for (const [filePath, content] of Object.entries(files)) {
    const target = path.join(root, filePath);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  return root;
}
