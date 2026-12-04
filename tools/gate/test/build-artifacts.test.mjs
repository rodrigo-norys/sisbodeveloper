import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import buildArtifacts from '../checks/build-artifacts.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { createFixtureRepo } from './helpers/fixture-repo.mjs';

const BUILD_FOLDERS = ['dist', 'build', 'out', '.astro', '.output', 'coverage', 'node_modules'];
const lines = (findings) => findings.map(formatFinding);

describe('build-artifacts check', () => {
  let fixture;
  beforeEach(() => {
    fixture = createFixtureRepo();
  });
  afterEach(() => fixture.cleanup());

  for (const folder of BUILD_FOLDERS) {
    test(`fails on a file under ${folder}/, at the root and nested`, async () => {
      fixture.write(`${folder}/index.js`, 'x\n').write(`packages/site/${folder}/page.html`, 'x\n').stage();
      assert.deepEqual(lines(await fixture.runCheck(buildArtifacts, 'staged')).sort(), [
        `build-artifacts  ${folder}/index.js  build artifact under ${folder}/`,
        `build-artifacts  packages/site/${folder}/page.html  build artifact under ${folder}/`,
      ].sort());
    });
  }

  test('passes a file whose own name is a build folder name', async () => {
    fixture.write('docs/build', 'x\n').write('src/output.ts', 'x\n');
    assert.deepEqual(lines(await fixture.runCheck(buildArtifacts)), []);
  });
});
