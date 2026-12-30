import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { now, report } from '../release/check-live.mjs';

const SITE = 'https://sisbodeveloper.com.br';
const MAX_REQUESTS = 3;
const RETRY_DELAY_MS = 60_000;
const REQUEST_TIMEOUT_MS = 20_000;
const VERSION_BODY = /^\{"version":"(v\d+)"\}$/;
const RELEASE_TAG = /^v[1-9]\d*$/;
const SERVER_CACHE_STATES = new Set(['DYNAMIC', 'BYPASS']);

async function requestHealth(site, timeoutMs) {
  try {
    const response = await fetch(`${site}/_health`, { redirect: 'manual', signal: AbortSignal.timeout(timeoutMs) });
    const body = await response.text();
    return {
      status: response.status,
      version: VERSION_BODY.exec(body)?.[1] ?? '-',
      cacheState: response.headers.get('cf-cache-status') ?? '-',
      ray: response.headers.get('cf-ray') ?? '-',
    };
  } catch {
    return { status: 'none', version: '-', cacheState: '-', ray: '-' };
  }
}

function failureReason({ status, version, cacheState }) {
  if (status === 'none') return 'no answer';
  if (status !== 200) return 'status';
  if (!RELEASE_TAG.test(version)) return 'body';
  if (!SERVER_CACHE_STATES.has(cacheState)) return 'cache state';
  return null;
}

export async function checkAvailability({ site = SITE, retryDelayMs = RETRY_DELAY_MS, timeoutMs = REQUEST_TIMEOUT_MS, log }) {
  for (let attempt = 1; attempt <= MAX_REQUESTS; attempt += 1) {
    if (attempt > 1) await sleep(retryDelayMs);
    const time = now();
    const answer = await requestHealth(site, timeoutMs);
    const reason = failureReason(answer);
    const result = reason ? `fail: ${reason}` : 'pass';
    log(`${time}  status=${answer.status}  version=${answer.version}  cf-cache-status=${answer.cacheState}  cf-ray=${answer.ray}  ${result}`);
    if (!reason) return true;
  }
  return false;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = (await checkAvailability({ log: report })) ? 0 : 1;
}
