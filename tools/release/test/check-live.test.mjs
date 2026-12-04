import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, beforeEach, describe, test } from 'node:test';
import { checkNotFound, READ_LINE, waitForVersion } from '../check-live.mjs';

const notFoundPage = (language) => `<!doctype html><html lang="${language}"><head><title>Not found</title></head><body></body></html>`;

describe('check-live', () => {
  let server;
  let site;
  let live;
  before(async () => {
    server = createServer((request, response) => {
      const url = new URL(request.url, 'http://localhost');
      if (url.pathname === '/version.json') {
        live.reads += 1;
        const version = live.reads >= live.switchAfter ? live.next : live.current;
        response.writeHead(200, { 'content-type': 'application/json', 'cf-ray': `ray${live.reads}-GRU`, 'cf-cache-status': 'HIT' });
        response.end(JSON.stringify({ version }));
        return;
      }
      const language = url.pathname.startsWith('/en/') ? 'en' : 'pt-br';
      response.writeHead(live.notFoundStatus, { 'content-type': 'text/html' });
      response.end(notFoundPage(live.swapLanguages ? (language === 'en' ? 'pt-br' : 'en') : language));
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    site = `http://127.0.0.1:${server.address().port}`;
  });
  after(() => server.close());
  beforeEach(() => {
    live = { reads: 0, current: 'v6', next: 'v7', switchAfter: 3, notFoundStatus: 404, swapLanguages: false };
  });

  test('passes when the tag appears, writing one line per read with the time, the version, cf-ray and cf-cache-status', async () => {
    const lines = [];
    const passed = await waitForVersion({ site, tag: 'v7', intervalMs: 5, deadlineMs: 2000, log: (line) => lines.push(line) });
    assert.equal(passed, true);
    assert.equal(lines.length, 3);
    for (const line of lines) assert.match(line, READ_LINE);
    assert.match(lines[0], / {2}version=v6 {2}cf-ray=ray1-GRU {2}cf-cache-status=HIT$/);
    assert.match(lines[2], / {2}version=v7 {2}/);
  });

  test('fails when the tag never appears before the deadline', async () => {
    live.switchAfter = Number.POSITIVE_INFINITY;
    const lines = [];
    const passed = await waitForVersion({ site, tag: 'v7', intervalMs: 5, deadlineMs: 60, log: (line) => lines.push(line) });
    assert.equal(passed, false);
    assert.ok(lines.length > 1);
  });

  test("passes when each nonexistent URL answers 404 with its language's page", async () => {
    assert.deepEqual(await checkNotFound(site), []);
  });

  test('fails when a nonexistent URL answers 200', async () => {
    live.notFoundStatus = 200;
    assert.equal((await checkNotFound(site)).length, 2);
  });

  test("fails when a nonexistent URL answers 404 with the other language's page", async () => {
    live.swapLanguages = true;
    assert.equal((await checkNotFound(site)).length, 2);
  });
});
