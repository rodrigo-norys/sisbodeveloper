import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { after, before, describe, test } from 'node:test';
import { compareWithoutScript } from '../checks/no-script.mjs';
import { createContext } from '../lib/context.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { createBuiltSite, htmlPage } from './helpers/site-project.mjs';

const lines = (findings) => findings.map(formatFinding);

describe('no-script check', () => {
  let root;
  let findings;
  before(async () => {
    root = createBuiltSite({
      'static/index.html': htmlPage('<p>Only static text</p> <a href="/static/">Home</a>'),
      'inserted/index.html': htmlPage('<p>Static</p>\n<script>document.body.insertAdjacentHTML("beforeend", "<p>Added by script</p><a href=\\"/static/\\">Added link</a>");</script>'),
      'hidden/index.html': htmlPage('<p id="reveal" hidden>Revealed by script</p>\n<script src="/reveal.js"></script>'),
      'reveal.js': 'document.getElementById("reveal").hidden = false;\n',
      'marked/index.html': htmlPage('<p>Static</p>\n<div data-script-only></div>\n<script>document.querySelector("[data-script-only]").textContent = "Pause motion";</script>'),
    });
    findings = lines(await compareWithoutScript(root, createContext()));
  });
  after(() => rmSync(root, { recursive: true, force: true }));

  test('fails on text and links inserted by script', () => {
    assert.ok(findings.includes('no-script  inserted/index.html  text missing without script: "Added by script"'), findings.join('\n'));
    assert.ok(findings.includes('no-script  inserted/index.html  link missing without script: /static/'), findings.join('\n'));
  });

  test('fails on content hidden until a script runs, when every script request is aborted', () => {
    assert.ok(
      findings.includes('no-script  hidden/index.html  text missing when scripts fail to load: "Revealed by script"'),
      findings.join('\n'),
    );
  });

  test('does not require an element marked data-script-only', () => {
    assert.deepEqual(findings.filter((line) => line.includes('  marked/index.html  ')), []);
  });

  test('passes a page with no script', () => {
    assert.deepEqual(findings.filter((line) => line.includes('  static/index.html  ')), []);
  });
});
