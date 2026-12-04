import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { linkNodeModules, runAstro } from '../../tools/gate/lib/site.mjs';

const SITE_SOURCES = ['package.json', 'astro.config.mjs', 'tsconfig.json', 'src', 'public'];

let projectRoot;
before(() => {
  projectRoot = mkdtempSync(path.join(os.tmpdir(), 'site-version-'));
  for (const source of SITE_SOURCES) cpSync(path.join(process.cwd(), source), path.join(projectRoot, source), { recursive: true });
  linkNodeModules(process.cwd(), projectRoot);
});
after(() => rmSync(projectRoot, { recursive: true, force: true }));

function build(siteVersion) {
  const { SITE_VERSION, ...environment } = process.env;
  const outputDirectory = path.join(projectRoot, `dist-${siteVersion ?? 'unset'}`);
  const result = runAstro(
    projectRoot,
    ['build', '--outDir', outputDirectory],
    siteVersion === undefined ? environment : { ...environment, SITE_VERSION: siteVersion },
  );
  return { result, read: () => readFileSync(path.join(outputDirectory, 'version.json'), 'utf8') };
}

test('version.json holds exactly {"version":"v0"} when SITE_VERSION is not set', () => {
  const { result, read } = build(undefined);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(read(), '{"version":"v0"}');
});

test('version.json holds exactly the given tag when SITE_VERSION is v7', () => {
  const { result, read } = build('v7');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(read(), '{"version":"v7"}');
});

test('the build fails when SITE_VERSION is not v<N>', () => {
  assert.notEqual(build('7').result.status, 0);
  assert.notEqual(build('v7-beta').result.status, 0);
});
