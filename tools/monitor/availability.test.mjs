import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, beforeEach, describe, test } from 'node:test';
import { checkAvailability } from './availability.mjs';

const TIME = String.raw`\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ`;
const VALID_BODY = '{"version":"v7"}';
const healthy = { status: 200, body: VALID_BODY, cacheState: 'DYNAMIC' };
const badGateway = { status: 502, body: 'bad gateway', cacheState: 'DYNAMIC' };

describe('availability', () => {
  let server;
  let site;
  let answers;
  let requests;

  before(async () => {
    server = createServer((request, response) => {
      requests.push(request.url);
      const answer = answers[Math.min(requests.length, answers.length) - 1];
      if (answer.silent) return;
      if (answer.dropped) {
        request.socket.destroy();
        return;
      }
      const headers = { 'content-type': 'application/json', 'cf-ray': `ray${requests.length}-GRU`, ...answer.headers };
      if (answer.cacheState) headers['cf-cache-status'] = answer.cacheState;
      response.writeHead(answer.status, headers);
      response.end(answer.body);
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    site = `http://127.0.0.1:${server.address().port}`;
  });
  after(() => {
    server.closeAllConnections();
    server.close();
  });
  beforeEach(() => {
    requests = [];
  });

  async function check(...planned) {
    answers = planned;
    const lines = [];
    const passed = await checkAvailability({ site, retryDelayMs: 5, timeoutMs: 200, log: (line) => lines.push(line) });
    return { passed, lines };
  }

  for (const cacheState of ['DYNAMIC', 'BYPASS']) {
    test(`passes at the first request on 200, a valid version and ${cacheState}`, async () => {
      const { passed, lines } = await check({ ...healthy, cacheState });
      assert.equal(passed, true);
      assert.deepEqual(requests, ['/_health']);
      assert.equal(lines.length, 1);
      assert.match(lines[0], new RegExp(`^${TIME}  status=200  version=v7  cf-cache-status=${cacheState}  cf-ray=ray1-GRU  pass$`));
    });
  }

  for (const cacheState of ['HIT', 'STALE', 'MISS', 'EXPIRED', undefined]) {
    test(`fails on ${cacheState ?? 'no cf-cache-status'}`, async () => {
      const { passed, lines } = await check({ ...healthy, cacheState });
      assert.equal(passed, false);
      assert.match(lines[0], new RegExp(`  status=200  version=v7  cf-cache-status=${cacheState ?? '-'}  cf-ray=ray1-GRU  fail: cache state$`));
    });
  }

  for (const status of [502, 530]) {
    test(`fails on ${status}, even with a valid body`, async () => {
      const { passed, lines } = await check({ ...healthy, status });
      assert.equal(passed, false);
      assert.match(lines[0], new RegExp(`  status=${status}  .*  fail: status$`));
    });
  }

  test('fails on a redirect, without following it', async () => {
    const { passed, lines } = await check({ ...healthy, status: 301, headers: { location: '/version.json' } });
    assert.equal(passed, false);
    assert.deepEqual(requests, ['/_health', '/_health', '/_health']);
    assert.match(lines[0], / {2}status=301 {2}.* {2}fail: status$/);
  });

  for (const version of ['v0', 'v07']) {
    test(`fails on ${version}, which is no release's tag, and records it`, async () => {
      const { passed, lines } = await check({ ...healthy, body: JSON.stringify({ version }) });
      assert.equal(passed, false);
      assert.match(lines[0], new RegExp(`  status=200  version=${version}  .*  fail: body$`));
    });
  }

  for (const body of [
    '{"version":"7"}',
    '{"version":"v7","other":1}',
    `${VALID_BODY}\n`,
    '{"version":"v7\\n::error::"}',
    '<!doctype html>',
    '',
  ]) {
    test(`fails on the body ${JSON.stringify(body)}, keeping it out of the line`, async () => {
      const { passed, lines } = await check({ ...healthy, body });
      assert.equal(passed, false);
      assert.match(lines[0], new RegExp(`^${TIME}  status=200  version=-  cf-cache-status=DYNAMIC  cf-ray=ray1-GRU  fail: body$`));
    });
  }

  for (const [name, answer] of [['a dropped connection', { dropped: true }], ['no answer before the timeout', { silent: true }]]) {
    test(`fails on ${name}`, async () => {
      const { passed, lines } = await check(answer);
      assert.equal(passed, false);
      assert.match(lines[0], new RegExp(`^${TIME}  status=none  version=-  cf-cache-status=-  cf-ray=-  fail: no answer$`));
    });
  }

  test('passes when a pass follows one failure', async () => {
    const { passed, lines } = await check(badGateway, healthy);
    assert.equal(passed, true);
    assert.equal(requests.length, 2);
    assert.match(lines[0], / {2}status=502 .* {2}fail: status$/);
    assert.match(lines[1], / {2}status=200 .* {2}pass$/);
  });

  test('passes when a pass follows two failures', async () => {
    const { passed, lines } = await check(badGateway, { dropped: true }, healthy);
    assert.equal(passed, true);
    assert.equal(requests.length, 3);
    assert.equal(lines.length, 3);
  });

  test('fails after three failures, with no fourth request', async () => {
    const { passed, lines } = await check(badGateway, badGateway, badGateway, healthy);
    assert.equal(passed, false);
    assert.equal(requests.length, 3);
    assert.equal(lines.length, 3);
  });
});
