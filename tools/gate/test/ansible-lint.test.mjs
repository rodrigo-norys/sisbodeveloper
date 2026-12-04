import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import ansibleLint from '../checks/ansible-lint.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { createFixtureRepo } from './helpers/fixture-repo.mjs';

const lines = (findings) => findings.map(formatFinding);
const META = "---\ngalaxy_info:\n  author: Fixture\n  description: A fixture role\n  license: MIT\n  min_ansible_version: '2.22'\n  platforms:\n    - name: EL\n      versions:\n        - '10'\ndependencies: []\n";
const ruleOf = (line) => line.split('  ')[2].split(':')[0];

describe('ansible-lint check', () => {
  let fixture;
  beforeEach(() => {
    fixture = createFixtureRepo();
    fixture.write('ansible/.ansible-lint', '---\nprofile: shared\noffline: true\n');
    fixture.write('ansible/roles/demo/meta/main.yml', META);
  });
  afterEach(() => fixture.cleanup());

  const tasks = (content) => fixture.write('ansible/roles/demo/tasks/main.yml', content);

  test('fails a command with no changed_when, creates or removes, on no-changed-when', async () => {
    tasks('---\n- name: Touch a file\n  ansible.builtin.command: touch /tmp/marker\n');
    const found = lines(await fixture.runCheck(ansibleLint));
    assert.deepEqual(found.map(ruleOf), ['no-changed-when']);
    assert.match(found[0], /^ansible-lint {2}ansible\/roles\/demo\/tasks\/main\.yml:2 {2}/);
  });

  test('fails a command where a module does the same, on command-instead-of-module', async () => {
    tasks('---\n- name: Restart a service\n  ansible.builtin.command: systemctl restart sshd\n  changed_when: true\n');
    assert.deepEqual(lines(await fixture.runCheck(ansibleLint)).map(ruleOf), ['command-instead-of-module']);
  });

  test('fails a .ansible-lint with no profile, or with one below shared', async () => {
    tasks('---\n- name: Say hello\n  ansible.builtin.debug:\n    msg: hello\n');
    for (const configuration of ['---\noffline: true\n', '---\nprofile: basic\noffline: true\n']) {
      fixture.write('ansible/.ansible-lint', configuration);
      assert.deepEqual(
        lines(await fixture.runCheck(ansibleLint)).filter((line) => line.includes('ansible/.ansible-lint')),
        [`ansible-lint  ansible/.ansible-lint:1  the profile must be shared or stricter (production)`],
      );
    }
  });

  test('passes a clean role', async () => {
    tasks('---\n- name: Say hello\n  ansible.builtin.debug:\n    msg: hello\n');
    assert.deepEqual(lines(await fixture.runCheck(ansibleLint)), []);
  });

  test('reports nothing in a repository without ansible/', async () => {
    const empty = createFixtureRepo();
    try {
      assert.deepEqual(await empty.runCheck(ansibleLint), []);
    } finally {
      empty.cleanup();
    }
  });
});
