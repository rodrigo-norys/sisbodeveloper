import assert from 'node:assert/strict';
import { chmodSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import secrets from '../checks/secrets.mjs';
import { formatFinding } from '../lib/findings.mjs';
import { createFixtureRepo, projectFilePaths } from './helpers/fixture-repo.mjs';
import {
  claudeAccessToken,
  claudeRefreshToken,
  githubToken,
  npmToken,
  privateKeyPem,
  tunnelCertificate,
  tunnelCredentialsFile,
  tunnelToken,
} from './helpers/secret-samples.mjs';

const lines = (findings) => findings.map(formatFinding);

describe('secrets check', () => {
  let fixture;
  beforeEach(() => {
    fixture = createFixtureRepo({ copy: ['.node-version', '.betterleaks.toml'] });
  });
  afterEach(() => fixture.cleanup());

  const FORMS = [
    ['the whole Cloudflare Tunnel token', 'deploy/token.txt', () => `TUNNEL_TOKEN=${tunnelToken()}\n`, 'cloudflare-tunnel-token', 1],
    ['a credentials file with TunnelSecret filled', 'tunnel/credentials.json', tunnelCredentialsFile, 'cloudflare-tunnel-credentials-file', 3],
    ['cert.pem with the ARGO TUNNEL TOKEN block filled', 'tunnel/cert.pem', tunnelCertificate, 'cloudflare-tunnel-cert', 1],
    ['a Claude OAuth access token', 'notes/access.txt', () => `first line\n${claudeAccessToken()}\n`, 'claude-oauth-access-token', 2],
    ['a Claude OAuth refresh token', 'notes/refresh.txt', () => `${claudeRefreshToken()}\n`, 'claude-oauth-refresh-token', 1],
    ['a GitHub token', 'scripts/push.sh', () => `#!/bin/sh\nexport TOKEN=${githubToken()}\n`, 'github-pat', 2],
    ['an npm token', 'config/registry.txt', () => `//registry.npmjs.org/:_authToken=${npmToken()}\n`, 'npm-access-token', 1],
    ['a private key generated with node:crypto', 'keys/site.txt', privateKeyPem, 'private-key', 1],
  ];

  for (const [name, file, build, rule, line] of FORMS) {
    test(`fails on ${name}, citing the file, the line and the rule, never the value`, async () => {
      const content = build();
      fixture.write(file, content);
      const findings = lines(await fixture.runCheck(secrets));
      assert.deepEqual(findings, [`secrets  ${file}:${line}  ${rule}`]);
      const secretPart = content.split(/[\s=]/).sort((a, b) => b.length - a.length)[0];
      assert.ok(!findings.join('\n').includes(secretPart));
    });
  }

  test('passes the look-alikes of the project rules: names and prefixes with no value', async () => {
    fixture.write(
      'docs/tunnel.md',
      [
        'The token starts with eyJhIjoi and the file has a "TunnelSecret" field.',
        '"TunnelSecret": ""',
        `The certificate starts with ${['-----BEGIN ARGO', 'TUNNEL TOKEN-----'].join(' ')}.`,
        `Claude tokens start with ${['sk-ant-', 'oat01-'].join('')} or ${['sk-ant-', 'ort01-'].join('')}.`,
        '',
      ].join('\n'),
    );
    assert.deepEqual(lines(await fixture.runCheck(secrets)), []);
  });

  test('fails in the staged mode, reading what the commit will hold', async () => {
    fixture.write('a.txt', `${githubToken()}\n`).stage('a.txt', '.betterleaks.toml');
    fixture.write('a.txt', 'clean in the working tree\n');
    assert.deepEqual(lines(await fixture.runCheck(secrets, 'staged')), ['secrets  a.txt:1  github-pat']);
  });

  test('fails in the history mode, citing the commit', async () => {
    fixture.write('a.txt', `line\n${npmToken()}\n`).stage();
    const commit = fixture.commit();
    assert.deepEqual(lines(await fixture.runCheck(secrets, 'history')), [`secrets  ${commit.slice(0, 12)} a.txt:2  npm-access-token`]);
  });

  test('ignores an allow comment and an ignore file inside the repository', async () => {
    const leak = githubToken();
    fixture.write('a.txt', `${leak} # betterleaks:allow\n`).write('.betterleaksignore', 'a.txt:github-pat:1\n');
    assert.deepEqual(lines(await fixture.runCheck(secrets)), ['secrets  a.txt:1  github-pat']);
  });

  test('staged mode reads the project rules from the index, not from disk', async () => {
    fixture.stage('.betterleaks.toml');
    fixture.remove('.betterleaks.toml');
    fixture.write('notes.txt', `${claudeAccessToken()}\n`).stage('notes.txt');
    assert.deepEqual(lines(await fixture.runCheck(secrets, 'staged')), ['secrets  notes.txt:1  claude-oauth-access-token']);
  });

  test('fails when the project rules are missing', async () => {
    fixture.remove('.betterleaks.toml');
    assert.deepEqual(lines(await fixture.runCheck(secrets)), [
      "secrets  .betterleaks.toml  missing: the project's own secret rules",
    ]);
  });
});

describe('pinned tool versions', () => {
  let fixture;
  beforeEach(() => {
    fixture = createFixtureRepo({ copy: projectFilePaths().filter((file) => file.startsWith('tools/gate/') || file === '.node-version') });
  });
  afterEach(() => fixture.cleanup());

  const stub = (file, content) => {
    fixture.write(file, content);
    chmodSync(path.join(fixture.root, file), 0o755);
  };
  const runOwnCopy = () => fixture.runCli([], { cli: path.join(fixture.root, 'tools/gate/cli.mjs') });

  test('exits 2 before any check runs when betterleaks reports another version', () => {
    stub('.tools/betterleaks', '#!/bin/sh\necho 1.10.0\n');
    stub('.tools/exiftool/exiftool', 'print "13.63\\n";\n');
    const result = runOwnCopy();
    assert.equal(result.status, 2);
    assert.match(result.stderr, /betterleaks is missing or reports "1\.10\.0", pinned 1\.10\.1/);
    assert.equal(result.stdout, '');
  });

  test('exits 2 before any check runs when exiftool reports another version', () => {
    stub('.tools/betterleaks', '#!/bin/sh\necho 1.10.1\n');
    stub('.tools/exiftool/exiftool', 'print "13.62\\n";\n');
    const result = runOwnCopy();
    assert.equal(result.status, 2);
    assert.match(result.stderr, /exiftool is missing or reports "13\.62", pinned 13\.63/);
    assert.equal(result.stdout, '');
  });

  test('exits 2 when a pinned tool is not installed', () => {
    const result = runOwnCopy();
    assert.equal(result.status, 2);
    assert.match(result.stderr, /betterleaks is not installed; run tools\/gate\/install\/betterleaks\.sh/);
  });
});
