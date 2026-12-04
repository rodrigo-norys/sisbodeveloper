import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { GateError, runProgramText } from './process.mjs';

export const SITE_CONFIG_FILE = 'astro.config.mjs';

const ASTRO_ENVIRONMENT = { ASTRO_TELEMETRY_DISABLED: '1', NO_COLOR: '1', FORCE_COLOR: '0' };
const ANSI_ESCAPE = /\u001b\[[0-9;]*m/g;

const temporaryDirectories = new Set();
process.once('exit', () => {
  for (const directory of temporaryDirectories) rmSync(directory, { recursive: true, force: true });
});

export function createTemporaryDirectory(prefix) {
  const directory = mkdtempSync(path.join(os.tmpdir(), prefix));
  temporaryDirectories.add(directory);
  return directory;
}

export const stripAnsi = (text) => text.replace(ANSI_ESCAPE, '');

// Each package is linked on its own, so the caches tools write under node_modules stay in the linking project.
export function linkNodeModules(sourceRoot, targetRoot) {
  const source = path.join(sourceRoot, 'node_modules');
  if (!existsSync(source)) throw new GateError(`node_modules not found in ${sourceRoot}; run npm ci`);
  const target = path.join(targetRoot, 'node_modules');
  mkdirSync(target, { recursive: true });
  for (const entry of readdirSync(source)) {
    if (entry === '.vite' || entry === '.astro') continue;
    symlinkSync(path.join(source, entry), path.join(target, entry));
  }
}

export function hasSite(context) {
  return context.repositoryFiles().has(SITE_CONFIG_FILE);
}

const projects = new WeakMap();

export function siteProject(context) {
  if (!projects.has(context)) {
    if (context.mode !== 'staged') {
      projects.set(context, context.root);
    } else {
      const exportRoot = createTemporaryDirectory('gate-site-index-');
      context.git(['checkout-index', '--all', `--prefix=${exportRoot}/`]);
      linkNodeModules(context.root, exportRoot);
      projects.set(context, exportRoot);
    }
  }
  return projects.get(context);
}

export function runAstro(projectRoot, args, env) {
  const astro = path.join(projectRoot, 'node_modules', 'astro', 'bin', 'astro.mjs');
  if (!existsSync(astro)) throw new GateError('astro not found in node_modules; run npm ci');
  const result = runProgramText(process.execPath, [astro, ...args], {
    cwd: projectRoot,
    env: { ...env, ...ASTRO_ENVIRONMENT },
  });
  return { ...result, stdout: stripAnsi(result.stdout), stderr: stripAnsi(result.stderr) };
}

function firstErrorLine(output) {
  const lines = output.split('\n').map((line) => line.trim()).filter(Boolean);
  const marked = lines.find((line) => /^\[[A-Za-z]+\]|error/i.test(line) && !/^\d\d:\d\d:\d\d \[(build|vite|types|content)\]/.test(line));
  return marked ?? lines.at(-1) ?? 'the build failed with no output';
}

const builds = new WeakMap();

export function siteBuild(context) {
  if (!builds.has(context)) {
    const projectRoot = siteProject(context);
    const outputDirectory = path.join(createTemporaryDirectory('gate-site-build-'), 'dist');
    const result = runAstro(projectRoot, ['build', '--outDir', outputDirectory], context.env);
    builds.set(
      context,
      result.status === 0
        ? { ok: true, outputDirectory, projectRoot }
        : { ok: false, projectRoot, error: firstErrorLine(`${result.stderr}\n${result.stdout}`) },
    );
  }
  return builds.get(context);
}

export function builtPages(outputDirectory) {
  const pages = [];
  const walk = (directory) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const absolutePath = path.join(directory, entry.name);
      if (entry.isDirectory()) walk(absolutePath);
      else if (entry.name.endsWith('.html')) pages.push(path.relative(outputDirectory, absolutePath).split(path.sep).join('/'));
    }
  };
  walk(outputDirectory);
  return pages.sort();
}

export function siteUnavailable(check, createFinding) {
  return [createFinding(check, { file: SITE_CONFIG_FILE }, 'could not run: the site did not build (see site-build)')];
}
