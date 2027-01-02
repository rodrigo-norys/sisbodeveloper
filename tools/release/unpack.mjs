import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { siteFiles } from './pack.mjs';

const VERSION_TAG = /^v\d+$/;
const DIGEST_LINE = /^([0-9a-f]{64}) {2}(.+)$/;
const PUBLICATION_WORKFLOW = '.github/workflows/publish.yml';

function run(program, args) {
  const result = spawnSync(program, args, { encoding: 'utf8' });
  if (result.error) throw new Error(`${program} did not run: ${result.error.message}`);
  return result;
}

export function verifyAttestation({ file, bundle, repository, repositoryId, ownerId, gh = 'gh' }) {
  const name = path.basename(file);
  const result = run(gh, [
    'attestation', 'verify', file,
    '--bundle', bundle,
    '--repo', repository,
    '--signer-workflow', `${repository}/${PUBLICATION_WORKFLOW}`,
    '--source-ref', 'refs/heads/main',
    '--deny-self-hosted-runners',
    '--format', 'json',
  ]);
  if (result.status !== 0) throw new Error(`the attestation of ${name} does not verify: ${result.stderr.trim()}`);
  const attestations = JSON.parse(result.stdout);
  if (attestations.length === 0) throw new Error(`${name} has no attestation`);
  for (const { verificationResult } of attestations) {
    const { sourceRepositoryIdentifier, sourceRepositoryOwnerIdentifier } = verificationResult.signature.certificate;
    if (String(sourceRepositoryIdentifier) !== repositoryId || String(sourceRepositoryOwnerIdentifier) !== ownerId) {
      throw new Error(`the attestation of ${name} names another repository or owner identifier`);
    }
  }
}

function readDigests(digestsFile) {
  const digests = new Map();
  for (const line of readFileSync(digestsFile, 'utf8').trimEnd().split('\n')) {
    const match = DIGEST_LINE.exec(line);
    if (!match) throw new Error(`SHA256SUMS has an unreadable line: ${line}`);
    digests.set(match[2], match[1]);
  }
  return digests;
}

function checkDigests(siteDirectory, digests) {
  const found = siteFiles(siteDirectory);
  const different = [...new Set([...found, ...digests.keys()])].filter((file) => !digests.has(file) || !found.includes(file));
  if (different.length > 0) throw new Error(`the files differ from SHA256SUMS: ${different.join(', ')}`);
  for (const file of found) {
    const digest = createHash('sha256').update(readFileSync(path.join(siteDirectory, file))).digest('hex');
    if (digest !== digests.get(file)) throw new Error(`the digest differs: ${file}`);
  }
}

function checkVersion(siteDirectory, tag) {
  const { version } = JSON.parse(readFileSync(path.join(siteDirectory, 'version.json'), 'utf8'));
  if (version !== tag) throw new Error(`version.json holds ${version}, not ${tag}`);
}

export function unpack({ releaseDirectory, tag, outputDirectory, repository, repositoryId, ownerId, gh }) {
  if (!VERSION_TAG.test(tag)) throw new Error(`the tag must be v<N>, got "${tag}"`);
  if (!repository || !repositoryId || !ownerId) throw new Error('the repository, its identifier and its owner identifier are required');
  if (existsSync(outputDirectory)) throw new Error(`${outputDirectory} already exists`);
  const archive = path.join(releaseDirectory, `site-${tag}.tar.gz`);
  const digestsFile = path.join(releaseDirectory, 'SHA256SUMS');
  const bundle = path.join(releaseDirectory, `site-${tag}.sigstore.json`);
  for (const file of [archive, digestsFile]) verifyAttestation({ file, bundle, repository, repositoryId, ownerId, gh });

  mkdirSync(outputDirectory, { recursive: true });
  const tar = run('tar', ['--extract', '--gzip', '--file', archive, '--directory', outputDirectory, '--no-same-owner']);
  if (tar.status !== 0) throw new Error(`tar failed: ${tar.stderr.trim()}`);
  checkDigests(outputDirectory, readDigests(digestsFile));
  checkVersion(outputDirectory, tag);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [releaseDirectory, tag, outputDirectory] = process.argv.slice(2);
  if (!releaseDirectory || !tag || !outputDirectory) {
    process.stderr.write('usage: node tools/release/unpack.mjs <release directory> <tag> <output directory>\n');
    process.exit(2);
  }
  unpack({
    releaseDirectory,
    tag,
    outputDirectory,
    repository: process.env.GITHUB_REPOSITORY,
    repositoryId: process.env.GITHUB_REPOSITORY_ID,
    ownerId: process.env.GITHUB_REPOSITORY_OWNER_ID,
  });
  process.stdout.write(`${tag} verified and unpacked into ${outputDirectory}\n`);
}
