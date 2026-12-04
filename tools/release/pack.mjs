import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const VERSION_TAG = /^v\d+$/;

export function siteFiles(buildDirectory) {
  const files = [];
  const walk = (directory) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const absolutePath = path.join(directory, entry.name);
      if (entry.isDirectory()) walk(absolutePath);
      else if (entry.isFile()) files.push(path.relative(buildDirectory, absolutePath).split(path.sep).join('/'));
      else throw new Error(`not a regular file: ${absolutePath}`);
    }
  };
  walk(buildDirectory);
  return files.sort();
}

export function pack({ buildDirectory, tag, outputDirectory }) {
  if (!VERSION_TAG.test(tag)) throw new Error(`the tag must be v<N>, got "${tag}"`);
  const files = siteFiles(buildDirectory);
  mkdirSync(outputDirectory, { recursive: true });

  const digests = path.join(outputDirectory, 'SHA256SUMS');
  const lines = files.map((file) => `${createHash('sha256').update(readFileSync(path.join(buildDirectory, file))).digest('hex')}  ${file}`);
  writeFileSync(digests, `${lines.join('\n')}\n`);

  const archive = path.join(outputDirectory, `site-${tag}.tar.gz`);
  const tar = spawnSync(
    'tar',
    ['--create', '--gzip', '--file', archive, '--directory', buildDirectory, '--owner=0', '--group=0', '--numeric-owner', '--mode=u=rwX,go=rX', '--', ...files],
    { encoding: 'utf8' },
  );
  if (tar.status !== 0) throw new Error(`tar failed: ${tar.stderr}`);
  return { archive, digests };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [buildDirectory, tag, outputDirectory] = process.argv.slice(2);
  if (!buildDirectory || !tag || !outputDirectory) {
    process.stderr.write('usage: node tools/release/pack.mjs <build directory> <tag> <output directory>\n');
    process.exit(1);
  }
  const { archive, digests } = pack({ buildDirectory, tag, outputDirectory });
  process.stdout.write(`${archive}\n${digests}\n`);
}
