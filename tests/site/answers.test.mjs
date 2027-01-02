import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { buildDirectory } from './helpers/page.mjs';

const START_TIMEOUT_MS = 30_000;
const PAGE_CACHE = 'public, max-age=0';
const DIGEST_NAMED_CACHE = 'public, max-age=31536000, immutable';

let projectRoot;
let worker;
let origin;

function freePort() {
  return new Promise((resolve) => {
    const server = createServer().listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function waitUntilAnswers() {
  const deadline = Date.now() + START_TIMEOUT_MS;
  while (Date.now() < deadline && worker.exitCode === null) {
    try {
      await fetch(`${origin}/version.json`);
      return;
    } catch {
      await sleep(100);
    }
  }
  throw new Error('the Worker did not start');
}

before(async () => {
  projectRoot = mkdtempSync(path.join(os.tmpdir(), 'site-answers-'));
  cpSync(path.join(process.cwd(), 'wrangler.jsonc'), path.join(projectRoot, 'wrangler.jsonc'));
  cpSync(buildDirectory(), path.join(projectRoot, 'dist'), { recursive: true });
  mkdirSync(path.join(projectRoot, 'dist/_astro'), { recursive: true });
  writeFileSync(path.join(projectRoot, 'dist/_astro/sample.3f2a.js'), '');
  const [port, inspectorPort] = await Promise.all([freePort(), freePort()]);
  origin = `http://127.0.0.1:${port}`;
  const wrangler = path.join(process.cwd(), 'node_modules/wrangler/bin/wrangler.js');
  worker = spawn(process.execPath, [wrangler, 'dev', '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', String(inspectorPort)], {
    cwd: projectRoot,
    env: { ...process.env, CLOUDFLARE_CF_FETCH_ENABLED: 'false', WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: path.join(projectRoot, 'logs') },
    stdio: 'ignore',
  });
  await waitUntilAnswers();
});

after(async () => {
  if (worker && worker.exitCode === null) {
    const exited = new Promise((resolve) => worker.once('exit', resolve));
    worker.kill();
    await exited;
  }
  rmSync(projectRoot, { recursive: true, force: true });
});

const request = (address) => fetch(`${origin}${address}`, { redirect: 'manual' });

describe('the Worker, with the versioned configuration', () => {
  for (const address of ['/pt-br/', '/pt-br/?probe=1', '/en/', '/version.json', '/robots.txt']) {
    test(`answers ${address} with 200`, async () => {
      assert.equal((await request(address)).status, 200);
    });
  }

  for (const [address, language] of [['/pt-br/missing/', 'pt-br'], ['/en/missing/', 'en'], ['/en/a/b', 'en'], ['/missing', 'pt-br']]) {
    test(`answers the nonexistent ${address} with 404 and the ${language} "not found" page`, async () => {
      const response = await request(address);
      assert.equal(response.status, 404);
      assert.match(await response.text(), new RegExp(`<html lang="${language}"`));
    });
  }

  for (const [address, home] of [['/404', '/pt-br/'], ['/404/', '/pt-br/'], ['/404.html', '/pt-br/'], ['/en/404', '/en/'], ['/en/404/', '/en/'], ['/en/404.html', '/en/']]) {
    test(`sends ${address}, a "not found" page's own address, to ${home}`, async () => {
      const response = await request(address);
      assert.deepEqual([response.status, response.headers.get('location')], [302, home]);
    });
  }

  for (const address of ['/pt-br/', '/en/missing/', '/en/404', '/version.json']) {
    test(`sends the site's headers with ${address}`, async () => {
      const { headers } = await request(address);
      assert.equal(headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
      assert.equal(headers.get('permissions-policy'), 'camera=(), microphone=(), geolocation=()');
      assert.equal(headers.get('cache-control'), PAGE_CACHE);
    });
  }

  test('lets the browser keep a file with a digest in its name for a year', async () => {
    assert.equal((await request('/_astro/sample.3f2a.js')).headers.get('cache-control'), DIGEST_NAMED_CACHE);
  });

  for (const address of ['/_headers', '/_redirects']) {
    test(`does not publish ${address}`, async () => {
      assert.equal((await request(address)).status, 404);
    });
  }
});
