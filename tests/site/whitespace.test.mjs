import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { linkNodeModules, runAstro } from '../../tools/gate/lib/site.mjs';

const CONFIGURATION = ['package.json', 'astro.config.mjs', 'tsconfig.json', 'src/i18n/languages.ts', 'src/pages/index.astro'];
const FIXTURE_PAGE = '---\n---\n<p>\n  <a href="/en/">One</a>\n  <a href="/en/">Two</a>\n</p>\n';

let projectRoot;
before(() => {
  projectRoot = mkdtempSync(path.join(os.tmpdir(), 'site-whitespace-'));
  for (const filePath of CONFIGURATION) {
    mkdirSync(path.dirname(path.join(projectRoot, filePath)), { recursive: true });
    cpSync(path.join(process.cwd(), filePath), path.join(projectRoot, filePath));
  }
  mkdirSync(path.join(projectRoot, 'src/pages/en'), { recursive: true });
  writeFileSync(path.join(projectRoot, 'src/pages/en/index.astro'), FIXTURE_PAGE);
  linkNodeModules(process.cwd(), projectRoot);
});
after(() => rmSync(projectRoot, { recursive: true, force: true }));

test('two inline elements written on separate lines keep a space between them', () => {
  const result = runAstro(projectRoot, ['build', '--outDir', path.join(projectRoot, 'dist')], process.env);
  assert.equal(result.status, 0, result.stderr);
  const built = readFileSync(path.join(projectRoot, 'dist/en/index.html'), 'utf8');
  assert.match(built, /One<\/a>\s+<a href="\/en\/">Two/);
});
