import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { createHookedRepo } from './helpers/hooked-repo.mjs';
import { githubToken } from './helpers/secret-samples.mjs';

function planCommand(commits) {
  const steps = commits
    .map(
      ({ paths, header, body }, index) =>
        `printf 'commit ${index + 1} of ${commits.length}\\n' && git add -- ${paths.join(' ')} && git commit -q -m ${JSON.stringify(header)} -m ${JSON.stringify(body)}`,
    )
    .join(' &&\n  ');
  return `start=$(git rev-parse HEAD) && (\n  ${steps}\n) || { git reset --quiet "$start"; printf 'rolled back to %s\\n' "$start" >&2; false; }`;
}

const PLAN = [
  { paths: ['a.txt'], header: 'feat(a): add a', body: '- the first file' },
  { paths: ['b.txt'], header: 'feat(b): add b', body: '- the second file' },
  { paths: ['c.txt'], header: 'feat(c): add c', body: '- the third file' },
];

describe('commit plan', () => {
  let fixture;
  beforeEach(() => {
    fixture = createHookedRepo();
  });
  afterEach(() => fixture.cleanup());

  test('a failing middle commit leaves HEAD at the start, keeps every change and names commit 2 of 3', () => {
    const start = fixture.head();
    fixture.write('a.txt', 'a\n').write('b.txt', `${githubToken()}\n`).write('c.txt', 'c\n');
    const result = fixture.shell(planCommand(PLAN));
    assert.notEqual(result.status, 0);
    assert.equal(fixture.head(), start);
    assert.equal(result.stdout.trim().split('\n').at(-1), 'commit 2 of 3');
    assert.match(result.stderr, new RegExp(`rolled back to ${start}`));
    for (const file of ['a.txt', 'b.txt', 'c.txt']) assert.ok(existsSync(path.join(fixture.root, file)), file);
    assert.match(fixture.git('status', '--short'), /\?\? a\.txt/);
  });

  test('with no failing step, it makes the three commits', () => {
    const start = fixture.head();
    fixture.write('a.txt', 'a\n').write('b.txt', 'b\n').write('c.txt', 'c\n');
    const result = fixture.shell(planCommand(PLAN));
    assert.equal(result.status, 0, result.stderr);
    assert.equal(fixture.git('rev-parse', 'HEAD~3').trim(), start);
    assert.deepEqual(fixture.git('log', '--format=%s', '-3').trim().split('\n'), ['feat(c): add c', 'feat(b): add b', 'feat(a): add a']);
  });
});
