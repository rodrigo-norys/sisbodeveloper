import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import identifiers from '../checks/identifiers.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { createFixtureRepo } from './helpers/fixture-repo.mjs';

const SPEC_LINK = (number, folder) => `[${number}](../specs/${folder}/spec.md#functional-requirements)`;
const lines = (findings) => findings.map(formatFinding);

function writeBase(fixture) {
  fixture.write(
    '.specify/memory/constitution.md',
    ['# Constitution', '', '## Core Principles', '', '### I. First', '', '### II. Second', '', '### ~~III. Third~~', '', 'Removed by ADR-0001.', ''].join('\n'),
  );
  fixture.write('docs/adr/0001-first.md', '# ADR-0001: First\n\n- **Status:** accepted\n');
  fixture.write('docs/constraints.md', '| ID | Constraint |\n|---|---|\n| `C-01` | One |\n');
  fixture.write('docs/risks.md', '| ID | Risk |\n|---|---|\n| R-01 | One |\n');
  fixture.write(
    'specs/001-alpha/spec.md',
    [
      '# Alpha',
      '',
      '### Functional Requirements',
      '',
      '- **FR-001**: The first.',
      '- ~~**FR-002**: The second.~~ Removed on 2026-12-01: merged into FR-001.',
      '- **FR-003**: The third, after FR-001.',
      '',
    ].join('\n'),
  );
  fixture.write('specs/002-beta/spec.md', '# Beta\n\n## Requirements\n\n- **FR-001**: Beta first.\n');
}

describe('identifiers check', () => {
  let fixture;
  beforeEach(() => {
    fixture = createFixtureRepo();
    writeBase(fixture);
  });
  afterEach(() => fixture.cleanup());

  const findingsFor = async (file, text, mode = 'full') => {
    fixture.write(file, text);
    if (mode === 'staged') fixture.stage();
    return lines(await fixture.runCheck(identifiers, mode));
  };

  test('passes the base repository and a valid link citation', async () => {
    assert.deepEqual(await findingsFor('docs/notes.md', `See ${SPEC_LINK('001 FR-003', '001-alpha')}, ADR-0001, C-01, R-01 and Principle II.\n`), []);
  });

  test('fails on a removed requirement still cited', async () => {
    assert.deepEqual(await findingsFor('docs/notes.md', `See ${SPEC_LINK('001 FR-002', '001-alpha')}.\n`), [
      'identifiers  docs/notes.md:1  001 FR-002 is marked as removed',
    ]);
  });

  const adr = (status, body) => `# ADR-0002: Second\n\n- **Status:** ${status}\n\n${body}\n`;
  const SUPERSEDED = 'superseded by [ADR-0001](0001-first.md)';

  test('passes a removed requirement cited by a superseded ADR', async () => {
    assert.deepEqual(await findingsFor('docs/adr/0002-second.md', adr(SUPERSEDED, `See ${SPEC_LINK('001 FR-002', '001-alpha').replace('../', '../../')}.`)), []);
  });

  test('fails on a removed requirement cited by an ADR in force, even one that names a superseded ADR', async () => {
    const body = `Supersedes ADR-0001, superseded by this one. See ${SPEC_LINK('001 FR-002', '001-alpha').replace('../', '../../')}.`;
    assert.deepEqual(await findingsFor('docs/adr/0002-second.md', adr('accepted', body)), [
      'identifiers  docs/adr/0002-second.md:5  001 FR-002 is marked as removed',
    ]);
  });

  test('fails on a requirement that never existed, cited by a superseded ADR', async () => {
    assert.deepEqual(await findingsFor('docs/adr/0002-second.md', adr(SUPERSEDED, `See ${SPEC_LINK('001 FR-009', '001-alpha').replace('../', '../../')}.`)), [
      'identifiers  docs/adr/0002-second.md:5  001 FR-009 does not resolve in specs/001-alpha/spec.md',
    ]);
  });

  test('fails on a removed requirement cited outside the ADRs by a file with a superseded status', async () => {
    assert.deepEqual(await findingsFor('docs/notes.md', `- **Status:** superseded by ADR-0001\n\nSee ${SPEC_LINK('001 FR-002', '001-alpha')}.\n`), [
      'identifiers  docs/notes.md:3  001 FR-002 is marked as removed',
    ]);
  });

  test('resolves an ADR kept in docs/adr/superseded/, which may cite a removed requirement', async () => {
    const text = adr('superseded by [ADR-0001](../0001-first.md)', `See ${SPEC_LINK('001 FR-002', '001-alpha').replace('../', '../../../')}.`);
    fixture.write('docs/adr/superseded/0002-second.md', text);
    assert.deepEqual(await findingsFor('docs/notes.md', 'ADR-0002 was replaced.\n'), []);
  });

  test('fails on an ADR number with no file', async () => {
    assert.deepEqual(await findingsFor('docs/notes.md', 'As ADR-0099 says.\n'), ['identifiers  docs/notes.md:1  ADR-0099 does not resolve']);
  });

  test('fails on a link to an ignored folder', async () => {
    fixture.write('.gitignore', 'build-output/\n').write('build-output/report.md', 'x\n');
    assert.deepEqual(await findingsFor('docs/notes.md', 'The [report](../build-output/report.md).\n'), [
      'identifiers  docs/notes.md:1  link to ../build-output/report.md: not a versioned file',
    ]);
  });

  test('fails on a principle numeral the constitution lacks or marks as removed', async () => {
    assert.deepEqual(await findingsFor('docs/notes.md', 'Principle IX and Principle III.\n'), [
      'identifiers  docs/notes.md:1  Principle IX does not resolve',
      'identifiers  docs/notes.md:1  Principle III is marked as removed',
    ]);
  });

  test('fails when the spec number in the text differs from the linked folder', async () => {
    assert.deepEqual(await findingsFor('docs/notes.md', `See ${SPEC_LINK('002 FR-001', '001-alpha')}.\n`), [
      'identifiers  docs/notes.md:1  002 FR-001 links to specs/001-alpha, another spec',
    ]);
  });

  test('fails on a requirement family no versioned file defines', async () => {
    assert.deepEqual(await findingsFor('docs/notes.md', 'As REQ-31 asked.\n'), [
      'identifiers  docs/notes.md:1  REQ-31: no versioned file defines this family',
    ]);
  });

  test('resolves a bare FR-NNN inside its own feature folder and fails it outside', async () => {
    fixture.write('specs/001-alpha/plan.md', 'Covers FR-001 and FR-003; not FR-009.\n');
    assert.deepEqual(await findingsFor('docs/notes.md', 'Covers FR-001.\n'), [
      'identifiers  docs/notes.md:1  FR-001 outside its spec: cite it as a link with the spec number',
      'identifiers  specs/001-alpha/plan.md:1  FR-009 does not resolve in specs/001-alpha/spec.md',
    ]);
  });

  test('fails on a requirement cited outside its spec without the link form', async () => {
    assert.deepEqual(await findingsFor('specs/002-beta/plan.md', 'Builds on 001 FR-001.\n'), [
      'identifiers  specs/002-beta/plan.md:1  001 FR-001 outside its spec: cite it as a link to the spec',
    ]);
  });

  test('fails on a link to a spec without its #functional-requirements heading', async () => {
    assert.deepEqual(await findingsFor('docs/notes.md', `See ${SPEC_LINK('002 FR-001', '002-beta')}.\n`), [
      'identifiers  docs/notes.md:1  link to ../specs/002-beta/spec.md#functional-requirements: no such heading',
    ]);
  });

  test('passes a link to a folder that holds a versioned file', async () => {
    assert.deepEqual(await findingsFor('docs/notes.md', 'The [ADRs](adr/) and [specs](../specs).\n'), []);
  });

  test('fails on a C-NN missing from docs/constraints.md and an R-NN missing from docs/risks.md', async () => {
    assert.deepEqual(await findingsFor('docs/notes.md', 'C-09 and R-02.\n'), [
      'identifiers  docs/notes.md:1  C-09 is not in docs/constraints.md',
      'identifiers  docs/notes.md:1  R-02 is not in docs/risks.md',
    ]);
  });

  test('reads a citation inside a fenced code block like any other', async () => {
    assert.deepEqual(await findingsFor('docs/notes.md', '```text\nADR-0099\n```\n'), ['identifiers  docs/notes.md:2  ADR-0099 does not resolve']);
  });

  test('does not resolve a link shown in code, while the identifier inside it is still checked', async () => {
    const shown = '[001 FR-009](../nowhere/spec.md#functional-requirements)';
    assert.deepEqual(await findingsFor('docs/notes.md', `Inline \`${shown}\`.\n\n\`\`\`md\n${shown}\n\`\`\`\n`), [
      'identifiers  docs/notes.md:1  001 FR-009 does not resolve in specs/001-alpha/spec.md',
      'identifiers  docs/notes.md:4  001 FR-009 does not resolve in specs/001-alpha/spec.md',
    ]);
  });

  test("leaves Spec Kit's own files out", async () => {
    fixture.write('.specify/templates/spec-template.md', 'FR-001 and ADR-0099 [x](missing.md)\n');
    fixture.write('.claude/skills/speckit-plan/SKILL.md', 'FR-023 [x](missing.md)\n');
    assert.deepEqual(await findingsFor('docs/notes.md', 'Nothing.\n'), []);
  });

  test('in staged mode, a commit that removes a cited requirement fails in the same commit', async () => {
    fixture.write('docs/notes.md', `See ${SPEC_LINK('001 FR-003', '001-alpha')}.\n`).stage();
    fixture.commit();
    const spec = '# Alpha\n\n### Functional Requirements\n\n- **FR-001**: The first.\n- ~~**FR-002**: The second.~~ Removed.\n- ~~**FR-003**: The third.~~ Removed on 2026-12-02: no longer needed.\n';
    assert.deepEqual(await findingsFor('specs/001-alpha/spec.md', spec, 'staged'), [
      'identifiers  docs/notes.md:1  001 FR-003 is marked as removed',
    ]);
  });
});
