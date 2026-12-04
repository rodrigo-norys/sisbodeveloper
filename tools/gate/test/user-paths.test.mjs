import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import userPaths from '../checks/user-paths.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { createFixtureRepo } from './helpers/fixture-repo.mjs';

const NAME = ['ma', 'ria'].join('');
const lines = (findings) => findings.map(formatFinding);

describe('user-paths check', () => {
  let fixture;
  beforeEach(() => {
    fixture = createFixtureRepo();
  });
  afterEach(() => fixture.cleanup());

  const FAILING = [
    ['a Linux home path', `cd /${'home'}/${NAME}/projects`],
    ['a macOS home path', `"/${'Users'}/${NAME}/Library/x"`],
    ['a Windows home path', `C:\\${'Users'}\\${NAME}\\Documents`],
    ['a Windows home path with forward slashes', `c:/${'Users'}/${NAME}/x`],
    ['a file URL', `file:///${'home'}/${NAME}/site/index.html`],
    ['a home path with no trailing slash', `HOME=/${'home'}/${NAME}`],
  ];

  for (const [name, text] of FAILING) {
    test(`fails on ${name}, citing the file and the line`, async () => {
      fixture.write('config/paths.txt', `first line\n${text}\n`);
      assert.deepEqual(lines(await fixture.runCheck(userPaths)), ['user-paths  config/paths.txt:2  home path with a user name']);
    });
  }

  test('passes the placeholder names', async () => {
    fixture.write(
      'docs/paths.md',
      ['/home/<user>/', '/home/$USER/x', '/Users/${USER}/x', 'C:\\Users\\%USERNAME%\\x', '~/projects', '/home/~/x', '/home/*/x', ''].join('\n'),
    );
    assert.deepEqual(lines(await fixture.runCheck(userPaths)), []);
  });

  test("passes the owner's public GitHub profile address and a URL path named home", async () => {
    fixture.write('docs/links.md', 'https://github.com/rodrigo-norys\nhttps://example.com/home/page/\n');
    assert.deepEqual(lines(await fixture.runCheck(userPaths)), []);
  });

  test('reads the staged content', async () => {
    fixture.write('a.sh', `cd /${'home'}/${NAME}/x\n`).stage('a.sh');
    fixture.write('a.sh', 'cd ~/x\n');
    assert.deepEqual(lines(await fixture.runCheck(userPaths, 'staged')), ['user-paths  a.sh:1  home path with a user name']);
  });
});
