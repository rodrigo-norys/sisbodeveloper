import { execFileSync } from 'node:child_process';
import os from 'node:os';
import noScript from './checks/no-script.mjs';
import siteBuild from './checks/site-build.mjs';
import workflows from './checks/workflows.mjs';
import { createContext } from './lib/context.mjs';

const RUNS = 10;

function describeMachine() {
  const cpu = os.cpus()[0]?.model ?? 'unknown';
  const memoryGigabytes = (os.totalmem() / 1024 ** 3).toFixed(1);
  return `${cpu}, ${os.availableParallelism()} threads, ${memoryGigabytes} GB, ${os.platform()} ${os.release()}, Node ${process.version}`;
}

async function timeCheck(check, context) {
  const milliseconds = [];
  for (let run = 0; run < RUNS; run += 1) {
    const start = process.hrtime.bigint();
    const findings = await check.run(context);
    milliseconds.push(Number(process.hrtime.bigint() - start) / 1e6);
    if (findings.length > 0) throw new Error(`${check.id} reported ${findings.length} findings`);
  }
  const sorted = [...milliseconds].sort((left, right) => left - right);
  const median = (sorted[RUNS / 2 - 1] + sorted[RUNS / 2]) / 2;
  const runs = milliseconds.map((value) => value.toFixed(0)).join(', ');
  return `${check.id}: ${RUNS} runs in one process, ms in order: ${runs}; median ${median.toFixed(0)}, min ${sorted[0].toFixed(0)}, max ${sorted.at(-1).toFixed(0)}`;
}

const context = createContext({ mode: 'full' });
for (const tool of [...noScript.tools, ...workflows.tools]) tool.verify(context);
const buildFindings = await siteBuild.run(context);
if (buildFindings.length > 0) throw new Error('the site did not build');

console.log(`machine: ${describeMachine()}`);
console.log(`zizmor: ${execFileSync('.tools/python/bin/zizmor', ['--version'], { encoding: 'utf8' }).trim()}`);
console.log(await timeCheck(noScript, context));
console.log(await timeCheck(workflows, context));
