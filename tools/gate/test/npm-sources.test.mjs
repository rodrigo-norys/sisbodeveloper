import assert from 'node:assert/strict';
import { copyFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { gateProjectRoot } from '../lib/context.mjs';
import { makeWorkDirectory, npmEnvironment, runNpm } from './helpers/npm-project.mjs';

describe("npm under the project's .npmrc", () => {
  let work;
  beforeEach(() => {
    work = makeWorkDirectory();
    copyFileSync(path.join(gateProjectRoot, '.npmrc'), path.join(work.directory, '.npmrc'));
    writeFileSync(path.join(work.directory, 'package.json'), `${JSON.stringify({ name: 'probe', version: '1.0.0', private: true })}\n`);
  });
  afterEach(() => work.remove());

  const install = (source) => runNpm(work.directory, ['install', '--save-exact', source], npmEnvironment(path.join(work.directory, 'cache')));

  test('refuses a dependency from a git repository', () => {
    const result = install('git+https://github.com/jonschlinkert/is-number.git');
    assert.notEqual(result.status, 0);
    assert.match(result.output, /Fetching packages of type "git" have been disabled/);
  });

  test('refuses a dependency from a tarball URL', () => {
    const result = install('https://registry.npmjs.org/is-number/-/is-number-7.0.0.tgz');
    assert.notEqual(result.status, 0);
    assert.match(result.output, /EALLOWREMOTE/);
  });
});
