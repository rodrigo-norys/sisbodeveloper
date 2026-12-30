import { appendFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

export const READ_LINE = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ {2}version=\S+ {2}cf-ray=\S+ {2}cf-cache-status=\S+$/;

const SITE = 'https://sisbodeveloper.com.br';
const LANGUAGES = ['pt-br', 'en'];
const READ_INTERVAL_MS = 30_000;
const DEADLINE_MS = 30 * 60_000;
const REQUEST_TIMEOUT_MS = 20_000;

export const now = () => new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

export async function readVersion(site) {
  try {
    const response = await fetch(`${site}/version.json`, { cache: 'no-store', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    const version = response.ok ? (await response.json()).version : `HTTP-${response.status}`;
    return { version, ray: response.headers.get('cf-ray') ?? '-', cacheStatus: response.headers.get('cf-cache-status') ?? '-' };
  } catch (error) {
    return { version: `unreadable:${error.name}`, ray: '-', cacheStatus: '-' };
  }
}

export function formatRead({ version, ray, cacheStatus }) {
  return `${now()}  version=${version}  cf-ray=${ray}  cf-cache-status=${cacheStatus}`;
}

export async function waitForVersion({ site = SITE, tag, intervalMs = READ_INTERVAL_MS, deadlineMs = DEADLINE_MS, log }) {
  const deadline = Date.now() + deadlineMs;
  for (;;) {
    const read = await readVersion(site);
    log(formatRead(read));
    if (read.version === tag) return true;
    if (Date.now() + intervalMs > deadline) return false;
    await sleep(intervalMs);
  }
}

export async function checkNotFound(site = SITE) {
  const failures = [];
  for (const language of LANGUAGES) {
    const url = `${site}/${language}/${randomUUID()}/`;
    const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    const body = await response.text();
    if (response.status !== 404) failures.push(`${url} answered ${response.status}, not 404`);
    else if (!new RegExp(`<html[^>]*\\slang="${language}"`, 'i').test(body)) failures.push(`${url} answered 404 without the ${language} "not found" page`);
  }
  return failures;
}

export function report(line) {
  process.stdout.write(`${line}\n`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `    ${line}\n`);
}

async function main([command, tag]) {
  if (command === 'read') {
    report(formatRead(await readVersion(SITE)));
    return 0;
  }
  if (command === 'wait' && /^v\d+$/.test(tag ?? '')) {
    if (!(await waitForVersion({ tag, log: report }))) {
      report(`${tag} did not appear on the live site within 30 minutes`);
      return 1;
    }
    const failures = await checkNotFound();
    for (const failure of failures) report(failure);
    return failures.length === 0 ? 0 : 1;
  }
  process.stderr.write('usage: node tools/release/check-live.mjs read | wait v<N>\n');
  return 2;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
