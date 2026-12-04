import { createFinding } from '../lib/findings.mjs';
import { filesUnder } from '../lib/materialize.mjs';

const CHECK = 'galaxy-pins';
const REQUIREMENTS = 'ansible/requirements.yml';
const QUADLET_FILE = /\.(?:container|pod|build|image)(?:\.j2)?$/;
const CONTAINERFILE = /(?:^|\/)Containerfile$/;
const EXACT_VERSION = /^\d+\.\d+\.\d+$/;
const COMMIT = /^[0-9a-f]{40}$/;
const DIGEST = /@sha256:[0-9a-f]{64}$/;

const unquote = (value) => value.trim().replace(/^(['"])(.*)\1$/, '$2');

function collectionEntries(text) {
  const entries = [];
  let current = null;
  text.split('\n').forEach((line, index) => {
    const item = /^\s*-\s+(?:name:\s*)?(.+)$/.exec(line);
    if (item) {
      current = { name: unquote(item[1]), line: index + 1, fields: {} };
      entries.push(current);
      return;
    }
    const field = /^\s+(version|type|source):\s*(.+)$/.exec(line);
    if (field && current) current.fields[field[1]] = unquote(field[2]);
  });
  return entries;
}

function collectionFindings(text) {
  const findings = [];
  for (const { name, line, fields } of collectionEntries(text)) {
    const location = { file: REQUIREMENTS, line };
    const fromGit = fields.type === 'git' || name.endsWith('.git') || (fields.source ?? '').startsWith('git');
    if (fromGit) {
      if (!COMMIT.test(fields.version ?? '')) findings.push(createFinding(CHECK, location, `${name} from git has no commit: ${fields.version ?? '(none)'}`));
    } else if (fields.version === undefined) {
      findings.push(createFinding(CHECK, location, `${name} has no exact version`));
    } else if (!EXACT_VERSION.test(fields.version)) {
      findings.push(createFinding(CHECK, location, `${name} has no exact version: ${fields.version}`));
    }
  }
  return findings;
}

function imageFinding(file, line, reference) {
  const withoutDigest = reference.replace(/@.*$/, '');
  const lastSegment = withoutDigest.split('/').at(-1);
  if (!DIGEST.test(reference)) return createFinding(CHECK, { file, line }, `image without its digest: ${reference}`);
  if (!lastSegment.includes(':')) return createFinding(CHECK, { file, line }, `image without its tag: ${reference}`);
  return null;
}

function logicalLines(text) {
  const result = [];
  let pending = null;
  text.split('\n').forEach((line, index) => {
    if (pending === null) pending = { text: '', line: index + 1 };
    pending.text += line.replace(/\\$/, ' ');
    if (!line.endsWith('\\')) {
      result.push(pending);
      pending = null;
    }
  });
  return result;
}

function quadletFindings(file, text) {
  return text.split('\n').flatMap((line, index) => {
    const image = /^\s*Image=\s*(\S+)/.exec(line)?.[1];
    if (image === undefined || image.endsWith('.build')) return [];
    return [imageFinding(file, index + 1, image)].filter(Boolean);
  });
}

function containerfileFindings(file, text) {
  return logicalLines(text).flatMap(({ text: instruction, line }) => {
    const from = /^\s*FROM\s+(?:--\S+\s+)*(\S+)/i.exec(instruction)?.[1];
    if (from !== undefined) return [imageFinding(file, line, from)].filter(Boolean);
    const add = /^\s*ADD\s+(.*)$/i.exec(instruction)?.[1];
    if (add !== undefined && /https?:\/\//.test(add) && !/--checksum=sha256:[0-9a-f]{64}\b/.test(add)) {
      return [createFinding(CHECK, { file, line }, 'ADD of a URL without --checksum=sha256:')];
    }
    return [];
  });
}

export default {
  id: CHECK,
  modes: ['full', 'staged'],
  run(context) {
    const findings = [];
    const requirements = context.readRepositoryText(REQUIREMENTS);
    if (requirements !== null) findings.push(...collectionFindings(requirements));
    for (const file of filesUnder(context, 'ansible/').sort()) {
      if (QUADLET_FILE.test(file)) findings.push(...quadletFindings(file, context.readRepositoryText(file)));
      else if (CONTAINERFILE.test(file)) findings.push(...containerfileFindings(file, context.readRepositoryText(file)));
    }
    return findings;
  },
};
