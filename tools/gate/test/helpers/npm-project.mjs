import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REGISTRY_SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'local-registry.mjs');
const PACKAGE = { name: 'gate-probe-package', version: '1.0.0' };
const NO_PROXY = '127.0.0.1,localhost';

export function npmEnvironment(cacheDirectory, extra = {}) {
  return { npm_config_cache: cacheDirectory, npm_config_noproxy: NO_PROXY, NO_PROXY, no_proxy: NO_PROXY, ...extra };
}

export function runNpm(cwd, args, env) {
  const result = spawnSync('npm', args, { cwd, env: { ...process.env, ...env }, encoding: 'utf8' });
  return { status: result.status, output: `${result.stdout}\n${result.stderr}` };
}

export function packProbePackage(workDirectory, env) {
  const source = path.join(workDirectory, 'package-source');
  mkdirSync(source, { recursive: true });
  writeFileSync(path.join(source, 'package.json'), `${JSON.stringify(PACKAGE)}\n`);
  const packed = runNpm(source, ['pack', '--silent'], env);
  if (packed.status !== 0) throw new Error(`npm pack failed: ${packed.output}`);
  return { ...PACKAGE, tarball: path.join(source, `${PACKAGE.name}-${PACKAGE.version}.tgz`) };
}

export function startLocalRegistry(probe, signature) {
  const child = spawn(process.execPath, [REGISTRY_SCRIPT, probe.tarball, probe.name, probe.version, signature], {
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  return new Promise((resolve, reject) => {
    child.stdout.once('data', (chunk) =>
      resolve({ url: `http://127.0.0.1:${chunk.toString().trim()}/`, stop: () => child.kill() }),
    );
    child.once('error', reject);
  });
}

export function makeWorkDirectory() {
  const directory = mkdtempSync(path.join(os.tmpdir(), 'gate-npm-'));
  return { directory, remove: () => rmSync(directory, { recursive: true, force: true }) };
}
