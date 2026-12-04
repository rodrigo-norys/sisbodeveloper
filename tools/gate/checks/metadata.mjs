import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createFinding } from '../lib/findings.mjs';
import { exiftool } from '../lib/pinned-tools.mjs';
import { GateError } from '../lib/process.mjs';

const CHECK = 'metadata';
const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp', '.tif', '.tiff', '.heic', '.heif', '.avif', '.bmp']);
const AUTHOR_TAGS = new Set(['Artist', 'XPAuthor', 'By-line', 'Author']);
const PLACE_TAG = /City$|Sub-?location$|Province-?State$|^State$|^Country|CountryName$|CountryCode$|^Location/;
const IGNORED_GROUPS = new Set(['System', 'File', 'ExifTool']);
const NO_PREVIOUS_UPDATE = 'File contains no previous ExifTool update';

const isAbsolutePath = (value) =>
  typeof value === 'string' && (value.startsWith('/') || value.startsWith('~/') || /^[A-Za-z]:\\/.test(value) || value.startsWith('file://'));

function fieldKind(group, tag, value) {
  if (AUTHOR_TAGS.has(tag) || (tag === 'Creator' && group === 'XMP-dc')) return 'author field';
  if (tag.startsWith('GPS') || PLACE_TAG.test(tag)) return 'location field';
  const values = Array.isArray(value) ? value : [value];
  return values.some(isAbsolutePath) ? 'absolute path' : null;
}

function recordFindings(context, entry, record, suffix) {
  const findings = [];
  for (const [key, value] of Object.entries(record)) {
    if (key === 'SourceFile') continue;
    const [group, document, tag] = key.split(':');
    if (IGNORED_GROUPS.has(group)) continue;
    const kind = fieldKind(group, tag, value);
    if (kind) {
      const field = document === 'Main' ? `${group}:${tag}` : `${document}:${group}:${tag}`;
      findings.push(createFinding(CHECK, context.locate(entry, { field }), `${kind}${suffix}`));
    }
  }
  return findings;
}

function readWithExiftool(context, files) {
  const result = exiftool.run(context, ['-ee', '-j', '-G1:3', '-a', '--', ...files]);
  const output = result.stdout.toString('utf8').trim();
  if (output === '') throw new GateError(`exiftool could not read: ${result.stderr.trim()}`);
  return new Map(JSON.parse(output).map((record) => [record.SourceFile, record]));
}

function unreadable(context, entry, message) {
  return createFinding(CHECK, context.locate(entry), `cannot read: ${message.replace(/ - \/.*$/, '').replace(/^Error: /, '')}`);
}

function mediaFindings(context, entries, workDirectory) {
  const findings = [];
  const copies = entries.map((entry, index) => {
    const copy = path.join(workDirectory, `${index}${path.extname(entry.path).toLowerCase()}`);
    writeFileSync(copy, entry.readContent());
    return { entry, copy };
  });
  const records = readWithExiftool(context, copies.map(({ copy }) => copy));
  for (const { entry, copy } of copies) {
    const record = records.get(copy) ?? {};
    const error = record['ExifTool:Main:Error'];
    if (error) {
      findings.push(unreadable(context, entry, error));
      continue;
    }
    findings.push(...recordFindings(context, entry, record, ''));
    if (path.extname(copy) === '.pdf') findings.push(...earlierRevisionFindings(context, entry, copy));
  }
  return findings;
}

function earlierRevisionFindings(context, entry, copy) {
  const reverted = exiftool.run(context, ['-PDF-update:all=', '-o', '-', '--', copy]);
  if (reverted.status !== 0) {
    return reverted.stderr.includes(NO_PREVIOUS_UPDATE) ? [] : [unreadable(context, entry, reverted.stderr.trim())];
  }
  const revertedCopy = `${copy}.reverted.pdf`;
  writeFileSync(revertedCopy, reverted.stdout);
  const record = readWithExiftool(context, [revertedCopy]).get(revertedCopy) ?? {};
  return recordFindings(context, entry, record, ', earlier revision');
}

const SVG_METADATA = /<(?:[\w-]+:)?metadata\b[^>]*>([\s\S]*?)<\/(?:[\w-]+:)?metadata>/gi;
const SVG_AUTHOR = /<(dc:(?:creator|contributor))\b[^>]*>([\s\S]*?)<\/\1>/gi;
const SVG_EDITOR_ATTRIBUTE = /\s((?:inkscape|sodipodi):[\w.-]+|(?:xlink:)?href)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

function svgFindings(context, entry) {
  const text = entry.readContent().toString('utf8');
  const findings = [];
  const add = (field, detail) => findings.push(createFinding(CHECK, context.locate(entry, { field }), detail));
  for (const [, metadata] of text.matchAll(SVG_METADATA)) {
    for (const [, element, inner] of metadata.matchAll(SVG_AUTHOR)) {
      if (inner.replace(/<[^>]*>/g, '').trim() !== '') add(`metadata ${element}`, 'author field');
    }
    const metadataText = metadata.replace(/<[^>]*>/g, ' ').split(/\s+/);
    if (metadataText.some(isAbsolutePath)) add('metadata', 'absolute path');
  }
  for (const [, attribute, doubleQuoted, singleQuoted] of text.matchAll(SVG_EDITOR_ATTRIBUTE)) {
    const value = doubleQuoted ?? singleQuoted;
    const isEditorAttribute = /^(inkscape|sodipodi):/.test(attribute);
    if ((isEditorAttribute && isAbsolutePath(value)) || (!isEditorAttribute && value.startsWith('file://'))) {
      add(attribute, 'absolute path');
    }
  }
  return findings;
}

export default {
  id: CHECK,
  modes: ['full', 'staged', 'history'],
  tools: [exiftool],
  run(context) {
    const findings = [];
    const media = [];
    for (const entry of context.files()) {
      const extension = path.extname(entry.path).toLowerCase();
      if (extension === '.svg') findings.push(...svgFindings(context, entry));
      else if (extension === '.pdf' || IMAGE_EXTENSIONS.has(extension)) media.push(entry);
    }
    if (media.length === 0) return findings;
    const workDirectory = mkdtempSync(path.join(os.tmpdir(), 'gate-metadata-'));
    try {
      findings.push(...mediaFindings(context, media, workDirectory));
    } finally {
      rmSync(workDirectory, { recursive: true, force: true });
    }
    return findings;
  },
};
