import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import adrDependencies from '../checks/adr-dependencies.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { createFixtureRepo } from './helpers/fixture-repo.mjs';

const lines = (findings) => findings.map(formatFinding);
const adr = (status, body) => `# ADR-0001: A decision\n\n- **Status:** ${status}\n- **Date:** 2026-01-01\n\n${body}\n`;

describe('adr-dependencies check', () => {
  let fixture;
  beforeEach(() => {
    fixture = createFixtureRepo();
  });
  afterEach(() => fixture.cleanup());

  const withDependency = (name) =>
    fixture.write('package.json', `${JSON.stringify({ name: 'x', private: true, devDependencies: { [name]: '1.0.0' } }, null, 2)}\n`);

  test('fails on a dependency no ADR cites', async () => {
    withDependency('yaml');
    fixture.write('docs/adr/0001-a.md', adr('accepted', 'Nothing about it.'));
    assert.deepEqual(lines(await fixture.runCheck(adrDependencies)), ['adr-dependencies  package.json:5  yaml is cited by no accepted ADR']);
  });

  test('passes a dependency cited in backticks in an accepted ADR', async () => {
    withDependency('@astrojs/compiler-rs');
    fixture.write('docs/adr/0014-a.md', adr('accepted', 'The site reads Astro files with `@astrojs/compiler-rs`.'));
    assert.deepEqual(lines(await fixture.runCheck(adrDependencies)), []);
  });

  test('passes a dependency cited as a whole word in an accepted ADR', async () => {
    withDependency('yaml');
    fixture.write('docs/adr/0015-a.md', adr('accepted', 'The content is read with yaml, at an exact version.'));
    assert.deepEqual(lines(await fixture.runCheck(adrDependencies)), []);
  });

  test('fails on a dependency cited only in a proposed ADR or in the template', async () => {
    withDependency('yaml');
    fixture.write('docs/adr/0015-a.md', adr('proposed', 'The content is read with `yaml`.'));
    fixture.write('docs/adr/0000-template.md', adr('accepted', 'An example: `yaml`.'));
    assert.equal(lines(await fixture.runCheck(adrDependencies)).length, 1);
  });

  test('fails on a name that only appears inside a longer word', async () => {
    withDependency('yaml');
    fixture.write('docs/adr/0015-a.md', adr('accepted', 'The parser is js-yaml, read from yamlparser.'));
    assert.equal(lines(await fixture.runCheck(adrDependencies)).length, 1);
  });

  test('fails on a Python package in requirements/tools.in that no accepted ADR cites, citing it', async () => {
    fixture.write('requirements/tools.in', 'ansible-core\nzizmor\n');
    fixture.write('docs/adr/0009-a.md', adr('accepted', 'The workflows are checked with `zizmor`.'));
    assert.deepEqual(lines(await fixture.runCheck(adrDependencies)), [
      'adr-dependencies  requirements/tools.in:1  ansible-core is cited by no accepted ADR',
    ]);
  });

  test('passes Python packages cited by accepted ADRs, in tools.in and pip.in', async () => {
    fixture.write('requirements/tools.in', '# the tools\nzizmor\n');
    fixture.write('requirements/pip.in', 'pip\n');
    fixture.write('docs/adr/0009-a.md', adr('accepted', 'The workflows are checked with `zizmor`.'));
    fixture.write('docs/adr/0010-a.md', adr('accepted', 'The file is installed with `pip` 26.1 or newer.'));
    assert.deepEqual(lines(await fixture.runCheck(adrDependencies)), []);
  });
});
