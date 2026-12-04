import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import lineEndings from '../checks/line-endings.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { createFixtureRepo } from './helpers/fixture-repo.mjs';

const lines = (findings) => findings.map(formatFinding);

describe('line-endings', () => {
  let fixture;
  afterEach(() => fixture.cleanup());

  describe("with the project's .gitattributes", () => {
    beforeEach(() => {
      fixture = createFixtureRepo({ copy: ['.node-version', '.gitattributes'] });
    });

    test('a file saved with CRLF enters the index with LF', async () => {
      fixture.write('notes.md', 'one\r\ntwo\r\n').stage('notes.md');
      assert.match(fixture.git('ls-files', '--eol', '--', 'notes.md'), /^i\/lf\s/);
      assert.deepEqual(lines(await fixture.runCheck(lineEndings, 'staged')), []);
    });
  });

  describe('without that rule', () => {
    beforeEach(() => {
      fixture = createFixtureRepo();
    });

    test('fails on a text file stored with CRLF in the index', async () => {
      fixture.write('notes.md', 'one\r\ntwo\r\n').stage('notes.md');
      assert.deepEqual(lines(await fixture.runCheck(lineEndings, 'staged')), ['line-endings  notes.md  stored with CRLF in the index']);
    });

    test('fails on mixed line endings', async () => {
      fixture.write('mixed.txt', 'one\r\ntwo\n').stage('mixed.txt');
      assert.deepEqual(lines(await fixture.runCheck(lineEndings)), ['line-endings  mixed.txt  stored with mixed line endings in the index']);
    });
  });
});
