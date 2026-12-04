const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})/;

function isFenceClose(lineText, fence) {
  const match = /^ {0,3}(`+|~+)\s*$/.exec(lineText);
  return Boolean(match) && match[1][0] === fence[0] && match[1].length >= fence.length;
}

function blank(text) {
  return text.replace(/[^\n]/g, ' ');
}

function maskCodeSpans(block) {
  let output = '';
  let index = 0;
  while (index < block.length) {
    const character = block[index];
    if (character === '\\' && block[index + 1] === '`') {
      output += '\\`';
      index += 2;
      continue;
    }
    if (character !== '`') {
      output += character;
      index += 1;
      continue;
    }
    let runEnd = index;
    while (block[runEnd] === '`') runEnd += 1;
    const runLength = runEnd - index;
    let closeStart = -1;
    let search = runEnd;
    while (search < block.length) {
      const next = block.indexOf('`', search);
      if (next === -1) break;
      let nextEnd = next;
      while (block[nextEnd] === '`') nextEnd += 1;
      if (nextEnd - next === runLength) {
        closeStart = next;
        break;
      }
      search = nextEnd;
    }
    if (closeStart === -1) {
      output += block.slice(index, runEnd);
      index = runEnd;
      continue;
    }
    output += blank(block.slice(index, closeStart + runLength));
    index = closeStart + runLength;
  }
  return output;
}

export function maskCode(text) {
  const lines = text.split('\n');
  const masked = [];
  let paragraph = [];
  let fence = null;
  const flushParagraph = () => {
    if (paragraph.length > 0) masked.push(...maskCodeSpans(paragraph.join('\n')).split('\n'));
    paragraph = [];
  };
  for (const lineText of lines) {
    if (fence) {
      masked.push(blank(lineText));
      if (isFenceClose(lineText, fence)) fence = null;
      continue;
    }
    const opening = FENCE_OPEN.exec(lineText);
    if (opening && !(opening[1][0] === '`' && lineText.slice(opening[0].length).includes('`'))) {
      flushParagraph();
      fence = opening[1];
      masked.push(blank(lineText));
      continue;
    }
    if (lineText.trim() === '') {
      flushParagraph();
      masked.push(lineText);
      continue;
    }
    paragraph.push(lineText);
  }
  flushParagraph();
  return masked.join('\n');
}

function toLines(text) {
  return text.split('\n').map((lineText, index) => ({ number: index + 1, text: lineText.replace(/\r$/, '') }));
}

const HEADING = /^ {0,3}(#{1,6})[ \t]+(.*?)[ \t]*#*[ \t]*$/;

export function parseSections(text) {
  const original = toLines(text);
  const masked = toLines(maskCode(text));
  const headings = [];
  masked.forEach((maskedLine, index) => {
    const match = HEADING.exec(maskedLine.text);
    if (!match) return;
    const originalMatch = HEADING.exec(original[index].text);
    headings.push({ level: match[1].length, title: originalMatch[2].trim(), index });
  });
  return headings.map((heading, position) => {
    const following = headings.slice(position + 1).find((other) => other.level <= heading.level);
    const endIndex = following ? following.index : original.length;
    return {
      level: heading.level,
      title: heading.title,
      line: heading.index + 1,
      lines: original.slice(heading.index + 1, endIndex),
    };
  });
}

export function splitTableRow(rowText) {
  let row = rowText.trim();
  if (row.startsWith('|')) row = row.slice(1);
  if (row.endsWith('|') && !row.endsWith('\\|')) row = row.slice(0, -1);
  const cells = [];
  let current = '';
  for (let index = 0; index < row.length; index += 1) {
    if (row[index] === '\\' && row[index + 1] === '|') {
      current += '|';
      index += 1;
    } else if (row[index] === '|') {
      cells.push(current.trim());
      current = '';
    } else {
      current += row[index];
    }
  }
  cells.push(current.trim());
  return cells;
}

const DELIMITER_ROW = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;

export function parseTables(lines) {
  const tables = [];
  let index = 0;
  while (index + 1 < lines.length) {
    const header = lines[index];
    const delimiter = lines[index + 1];
    if (!header.text.includes('|') || !DELIMITER_ROW.test(delimiter.text) || !delimiter.text.includes('-')) {
      index += 1;
      continue;
    }
    const columns = splitTableRow(header.text);
    const rows = [];
    index += 2;
    while (index < lines.length && lines[index].text.trim() !== '' && lines[index].text.includes('|')) {
      const values = splitTableRow(lines[index].text);
      const cells = {};
      columns.forEach((column, position) => {
        cells[column] = values[position] ?? '';
      });
      rows.push({ line: lines[index].number, cells });
      index += 1;
    }
    tables.push({ line: header.number, columns, rows });
  }
  return tables;
}

const INLINE_LINK =
  /!?\[((?:[^\[\]]|\[[^\[\]]*\])*)\]\(\s*(<[^<>\n]*>|(?:[^\s()]|\([^\s()]*\))+)(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/g;
const REFERENCE_DEFINITION = /^ {0,3}\[[^\]]+\]:\s*(<[^<>]*>|\S+)/;

export function findLinks(text) {
  const links = [];
  for (const { number, text: maskedLine } of toLines(maskCode(text))) {
    for (const match of maskedLine.matchAll(INLINE_LINK)) {
      links.push({
        line: number,
        text: match[1],
        target: match[2].replace(/^<|>$/g, ''),
        start: match.index,
        end: match.index + match[0].length,
      });
    }
    const definition = REFERENCE_DEFINITION.exec(maskedLine);
    if (definition) {
      links.push({ line: number, text: '', target: definition[1].replace(/^<|>$/g, ''), start: 0, end: maskedLine.length });
    }
  }
  return links;
}

const URL_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

export function parseLocalTarget(target) {
  if (target === '' || URL_SCHEME.test(target) || target.startsWith('//')) return null;
  const hashIndex = target.indexOf('#');
  const rawPath = hashIndex === -1 ? target : target.slice(0, hashIndex);
  const anchor = hashIndex === -1 ? null : target.slice(hashIndex + 1);
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(rawPath);
  } catch {
    decodedPath = rawPath;
  }
  return { path: decodedPath, anchor };
}

export function headingSlug(title) {
  return title
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\- _]/gu, '')
    .replace(/ /g, '-');
}

export function headingSlugs(text) {
  const counts = new Map();
  const slugs = new Set();
  for (const section of parseSections(text)) {
    const base = headingSlug(section.title);
    const seen = counts.get(base) ?? 0;
    slugs.add(seen === 0 ? base : `${base}-${seen}`);
    counts.set(base, seen + 1);
  }
  return slugs;
}
