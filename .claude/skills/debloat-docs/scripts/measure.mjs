#!/usr/bin/env node
// Documentation corpus meter. Two phases for a corpus of files, and the ORDER
// matters: `inventory` says who the candidates are; `density` says how much of
// each one is original. Running the second without the first is guessing the
// set. A third phase, `sections`, does the same inside one document.
//
//   node measure.mjs inventory [--docs docs] [--fixed <paths>]
//   node measure.mjs density --candidates a.md,b.md[,...] [--docs docs] [--json output.json]
//   node measure.mjs sections --document <file> [--against <files or folders>] [--json output.json]
//
// It depends only on `git ls-files` and fs: it serves a repository in any
// language. Nothing is written to the project — the output goes to stdout, and
// `--json` writes wherever the caller says. What counts as a fact, and why, is
// in the FACTS section.

import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs'
import { execSync } from 'node:child_process'
import { relative, dirname, join, resolve, basename } from 'node:path'

// ───────────────────────────────── REPOSITORY ─────────────────────────────────
// The repository side of the meter: which files are versioned, reading them,
// where a citation comes from, and who cites a file.

// `inventory` and `density` need the repository; `sections` can measure a
// document outside it, against the files named in `--against`, and gets null
// here when there is no repository.
function loadVersionedFiles(required) {
  let listing
  try {
    listing = execSync('git ls-files', {
      encoding: 'utf-8',
      ...(required ? {} : { stdio: ['ignore', 'pipe', 'ignore'] }),
    })
  } catch {
    if (required) {
      console.error('not a git repository, or `git ls-files` failed')
      process.exit(1)
    }
    return null
  }
  return listing
    .trim()
    .split('\n')
    .filter((file) => file && !file.endsWith('package-lock.json') && !file.endsWith('yarn.lock') && !file.endsWith('.min.js'))
}

const read = (file) => {
  try {
    return readFileSync(file, 'utf-8')
  } catch {
    return null
  }
}

const citationAt = (file, index, line) => ({ file, line: index + 1, text: line.trim().slice(0, 130) })

// Every Markdown file under a folder, or the named file itself.
function filesUnder(path) {
  const stats = statSync(path, { throwIfNoEntry: false })
  if (!stats) {
    console.error(`--against: not found: ${path}`)
    process.exit(1)
  }
  if (stats.isFile()) return [path]
  return readdirSync(path, { recursive: true })
    .map((name) => join(path, name))
    .filter((file) => file.endsWith('.md') && statSync(file).isFile())
}

// ── ORIGIN: a citation is not worth what the count says, it is worth what its
// source is. A test line weighs more than ten among documents that are also
// under evaluation — that is why the origin goes into the report, never only the
// total.
const AGENT_DIRECTORIES = ['.claude/', '.cursor/', '.github/copilot', '.aider']
function originOf(file, candidates, docs) {
  const baseName = file.split('/').pop() ?? file
  if (!file.includes('/') && /^(CLAUDE|AGENTS?|README|CONTRIBUTING)\.md$/i.test(baseName)) return 'ROOT'
  if (AGENT_DIRECTORIES.some((directory) => file.startsWith(directory))) return 'AGENT'
  if (file.startsWith('.github/')) return 'CI'
  if (/(^|\/)(tests?|spec|__tests__)\//.test(file)) return 'TEST'
  if (/\.(tsx?|jsx?|mjs|cjs|py|go|rs|rb|java|kt|swift|php|cs|css|scss)$/.test(file)) return 'CODE'
  if (file.startsWith(`${docs}/`)) return candidates.has(file) ? 'DOCS_CAND' : 'DOCS_FIXED'
  return 'SUPPORT'
}

// ── The spellings a file can be cited by. Counting only the full path LOSES
// the relative links inside the docs directory itself; counting only the name
// LIES, because `RESULTADO.md` exists in several folders. It takes both.
function spellingsOf(target, citingFile, docs) {
  const spellings = new Set([target])
  if (citingFile.startsWith(`${docs}/`)) spellings.add(relative(dirname(citingFile), target))
  return spellings
}

// Each target, with every line of the universe that cites it — one entry per
// line, whichever spelling matched.
function references(targets, universe, docs) {
  const citationsByTarget = new Map(targets.map((target) => [target, []]))
  for (const file of universe) {
    const text = read(file)
    if (text === null) continue
    const lines = text.split('\n')
    for (const target of targets) {
      if (file === target) continue // a self-reference does not count
      const spellings = [...spellingsOf(target, file, docs)]
      lines.forEach((line, index) => {
        if (spellings.some((spelling) => spelling && line.includes(spelling))) {
          citationsByTarget.get(target).push(citationAt(file, index, line))
        }
      })
    }
  }
  return citationsByTarget
}

// ─────────────────────────────────── FACTS ────────────────────────────────────
// What the meter counts as a fact, and the vocabulary a fact is checked against.
//
// WHY THE CALIBRATION LIVES HERE AND NOT IN THE PROMPT: it took three
// iterations, and two of them gave a WRONG number in the optimistic direction.
// Each fix is commented where it acts. Rewriting this at each use is
// rediscovering the same two defects.

// The STRICT extractor: what carries fact, not prose.
const PATTERNS = [
  /\b\d+[.,]\d+(?::\d+)?\b/g, // 4,38:1 · 20,7 · 2.1.220
  /\b[0-9a-f]{7,8}\b/g, // short SHA
  // A project identifier, with the number WITHOUT a digit floor: a one-digit
  // family (`D-1`) lived alongside a two-digit one (`D-01`) in the same corpus,
  // and requiring `\d{2}` lost the seven pending decisions of a whole audit.
  /\b[A-Z]{1,5}-\d{1,4}(?:\.\d)?\b/g,
  /`([^`\s]{3,60})`/g, // technical term in backticks
  /\b[a-z][a-zA-Z0-9]*[A-Z][a-zA-Z0-9]*\b/g, // camelCase
  /\b[A-Za-z0-9_-]+\.(?:tsx?|jsx?|mjs|json|md|css|scss|sh|ya?ml|py|go|rs|rb|xlsx|woff2?)\b/g,
  /\b\d{2,5}\b/g, // whole-number measure
]
// FIX 3 — truncation noise (`H-50/…`) and loose punctuation became "exclusive
// fact" and inflated the density.
const NOISE = /[…]|^[.\-_/]+$/

function tokensOf(line) {
  const found = new Set()
  for (const pattern of PATTERNS) {
    for (const match of line.matchAll(pattern)) {
      const token = (match[1] ?? match[0]).toLowerCase()
      if (!NOISE.test(token)) found.add(token)
    }
  }
  return found
}

// FIX 1 — a PERMISSIVE dictionary on the side that stays. A token captured in
// one file and not in the other because of syntactic context makes a false
// exclusive: `nvm` in `` `nvm` `` matches the backtick pattern, and in
// `` `nvm use` `` it does not (it has a space) — and the term passed as new.
const DICTIONARY = /[A-Za-z_$][A-Za-z0-9_$.-]*|\d+(?:[.,]\d+)*/g

// FIX 2 — the strict extractor ALSO runs on the side that stays. Without it,
// the compound format (`4,38:1`) was split by the permissive one into `4,38` +
// `1`, never matched the token on the side that leaves, and every contrast
// ratio counted as new. It was the defect that made the density RISE in the
// 2nd iteration.
function vocabularyOf(texts) {
  const vocabulary = new Set()
  for (const text of texts) {
    for (const match of text.matchAll(DICTIONARY)) vocabulary.add(match[0].toLowerCase())
    for (const line of text.split('\n')) for (const token of tokensOf(line)) vocabulary.add(token)
  }
  return vocabulary
}

// ─────────────────────────────────── TABLES ───────────────────────────────────
// Fixed-width text tables: each column pads its value to its width, aligned to
// the left or to the right.

const left = (width) => ({ width, alignLeft: true })
const right = (width) => ({ width, alignLeft: false })

const formatRow = (columns, values) =>
  values
    .map((value, index) =>
      columns[index].alignLeft ? String(value).padEnd(columns[index].width) : String(value).padStart(columns[index].width),
    )
    .join('')

// ──────────────────────────── PHASE 1 — INVENTORY ─────────────────────────────
// PHASE 1 — INVENTORY: the files of the corpus, who cites each one and from
// where, the cycles, the sink and the identifier families.

const ORIGIN_COLUMNS = ['ROOT', 'AGENT', 'CI', 'TEST', 'CODE', 'SUPPORT', 'DOCS_FIXED', 'DOCS_CAND']
const INVENTORY_COLUMNS = [left(52), right(6), right(8), ...ORIGIN_COLUMNS.map((column) => right(column.length + 1))]

function inventory({ docs, fixedPaths, versionedFiles }) {
  const files = versionedFiles.filter((file) => file.startsWith(`${docs}/`))
  if (!files.length) {
    console.error(`no versioned file in ${docs}/`)
    process.exit(1)
  }
  // `--fixed` marks what is OUT of the evaluation by a prior decision (the
  // sink, the ADRs). Without it the inventory treats the whole corpus as a
  // candidate, and the OUTSIDE column turns pessimistic: a citation coming from
  // the backlog does not count, and a file that only the backlog cites shows
  // OUTSIDE=0, looking like an orphan.
  const isFixed = (file) => fixedPaths.some((path) => file === path || file.startsWith(path))
  const candidates = new Set(files.filter((file) => !isFixed(file)))
  if (fixedPaths.length) console.log(`(out of the evaluation: ${files.filter(isFixed).length} file(s) by --fixed)\n`)
  const incoming = references(files, versionedFiles, docs)
  const lineCount = new Map(files.map((file) => [file, (read(file) ?? '').split('\n').length]))

  // ── GUARDS: who names the file in a place that EXECUTES. It does not
  // classify — it reports the line, and whoever reads judges the mechanics.
  const executable = versionedFiles.filter((file) => ['TEST', 'AGENT', 'CI'].includes(originOf(file, candidates, docs)))
  const guards = references(files, executable, docs)

  const totalLines = [...lineCount.values()].reduce((sum, count) => sum + count, 0)
  console.log(`# INVENTORY of ${docs}/ — ${files.length} versioned files, ${totalLines} lines\n`)
  printUntracked(docs)
  const perFile = printIncomingReferences({ files, incoming, guards, candidates, lineCount, docs })
  printGuards(files, perFile)
  printCycles(files, incoming, candidates, perFile)
  printSinkCandidates(files, lineCount, perFile)
  printIdentifierFamilies(files)
  console.log('\n→ next step: choose the candidates and run the `density` phase.')
}

// Untracked and ignored files are NOT candidates for documentation removal,
// and mixing them with candidates is a different conversation disguised as
// cleanup.
function printUntracked(docs) {
  let untracked = []
  try {
    const onDisk = execSync(
      `git ls-files --others --exclude-standard -- ${docs} ; git ls-files --others --ignored --exclude-standard -- ${docs}`,
      { encoding: 'utf-8' },
    )
    untracked = onDisk.trim().split('\n').filter(Boolean)
  } catch {}
  if (!untracked.length) return
  console.log('## OUT OF THE EVALUATION — not versioned (a separate conversation)')
  for (const file of untracked) console.log(`  ${file}`)
  console.log()
}

function printIncomingReferences({ files, incoming, guards, candidates, lineCount, docs }) {
  console.log('## Incoming references, by origin')
  console.log(formatRow(INVENTORY_COLUMNS, ['FILE', 'LINES', 'OUTSIDE', ...ORIGIN_COLUMNS]))
  const perFile = new Map()
  for (const file of files) {
    const citations = incoming.get(file)
    const countByOrigin = {}
    for (const citation of citations) {
      const origin = originOf(citation.file, candidates, docs)
      countByOrigin[origin] = (countByOrigin[origin] ?? 0) + 1
    }
    const outside = citations.filter((citation) => originOf(citation.file, candidates, docs) !== 'DOCS_CAND').length
    perFile.set(file, { outside, countByOrigin, guards: guards.get(file) })
    const originCounts = ORIGIN_COLUMNS.map((column) => countByOrigin[column] ?? 0)
    console.log(formatRow(INVENTORY_COLUMNS, [file, lineCount.get(file), outside, ...originCounts]))
  }
  return perFile
}

function printGuards(files, perFile) {
  console.log('\n## Named in a place that EXECUTES (test, agent, CI) — open each line and judge the mechanics')
  const guarded = files.filter((file) => perFile.get(file).guards.length)
  if (!guarded.length) console.log('  (none)')
  for (const file of guarded) {
    console.log(`\n  ${file}`)
    for (const citation of perFile.get(file).guards) console.log(`     ${citation.file}:${citation.line}  ${citation.text}`)
  }
}

// ── CYCLE: two candidates that cite each other. Both are candidates — the raw
// count saves them.
function printCycles(files, incoming, candidates, perFile) {
  console.log('\n## Mutual citation cycles (the raw count would wrongly save them)')
  const citesTo = new Map(files.map((file) => [file, new Set()]))
  for (const target of files) {
    for (const citation of incoming.get(target)) {
      if (candidates.has(citation.file)) citesTo.get(citation.file).add(target)
    }
  }
  const cycles = []
  for (const first of files) {
    for (const second of citesTo.get(first)) {
      if (second > first && citesTo.get(second)?.has(first)) cycles.push([first, second])
    }
  }
  if (!cycles.length) console.log('  (none)')
  for (const [first, second] of cycles) {
    console.log(`  ${first} ↔ ${second}   outside: ${perFile.get(first).outside} / ${perFile.get(second).outside}`)
  }
}

// ── SINK: the file that legitimately accumulates the record. Without
// identifying it, a cleanup proposes emptying exactly the DESTINATION of the
// extractions. The signal is "many incoming references AND many lines".
function printSinkCandidates(files, lineCount, perFile) {
  console.log('\n## SINK candidate — do not remove it, it is the destination of the extractions')
  const ranking = files
    .map((file) => ({ file, lines: lineCount.get(file), outside: perFile.get(file).outside }))
    .sort((first, second) => second.outside * Math.log(second.lines + 2) - first.outside * Math.log(first.lines + 2))
    .slice(0, 3)
  for (const entry of ranking) console.log(`  ${entry.file.padEnd(50)} ${entry.lines} lines · ${entry.outside} outside refs`)
}

// ── The project's identifier families: the vocabulary the prose cites and
// that a removal can leave undefined.
function printIdentifierFamilies(files) {
  const families = new Map()
  for (const file of files) {
    for (const match of (read(file) ?? '').matchAll(/\b([A-Z]{1,5})-\d{1,4}\b/g)) {
      families.set(match[1], (families.get(match[1]) ?? 0) + 1)
    }
  }
  const frequentFamilies = [...families].filter(([, count]) => count >= 5).sort((first, second) => second[1] - first[1])
  console.log('\n## Identifier families detected (≥5 occurrences)')
  console.log('  ' + (frequentFamilies.map(([prefix, count]) => `${prefix}-NN:${count}`).join('  ') || '(none)'))
}

// ───────────────────────────── PHASE 2 — DENSITY ──────────────────────────────
// PHASE 2 — DENSITY: how much of each candidate file is original, measured
// against what stays, and what removing it costs.

const DENSITY_COLUMNS = [left(52), right(6), right(8), right(7), right(10)]

function density({ docs, leavingList, jsonPath, versionedFiles }) {
  if (!leavingList.length) {
    console.error('use --candidates a.md,b.md')
    process.exit(1)
  }
  const missing = leavingList.filter((file) => read(file) === null)
  if (missing.length) {
    console.error(`not found: ${missing.join(', ')}`)
    process.exit(1)
  }
  const leaving = new Set(leavingList)
  const staying = versionedFiles.filter((file) => !leaving.has(file))
  const vocabulary = vocabularyOf(staying.map(read).filter((text) => text !== null))

  console.log(`# DENSITY OF UNIQUE CONTENT`)
  console.log(`set that STAYS:  ${staying.length} files · ${vocabulary.size} tokens in the vocabulary`)
  console.log(`set that LEAVES: ${leavingList.length} files\n`)
  console.log('Exclusivity is measured against what STAYS, with the candidates treated as')
  console.log('ONE block: two files that leave together cannot save each other.\n')

  const detail = printDensityTable(leavingList, vocabulary)
  printHistogram(leavingList, detail)
  const orphans = references(leavingList, staying, docs)
  const directoryOrphans = findDirectoryOrphans({ leavingList, leaving, staying, versionedFiles, docs })
  printOrphans(leavingList, orphans, directoryOrphans)
  printExecutionOrder(leavingList, detail, orphans)
  printUniqueBySection(leavingList, detail)

  if (jsonPath) {
    writeFileSync(jsonPath, JSON.stringify({ candidates: [...detail], orphans: [...orphans] }, null, 1))
    console.log(`\nfull detail in ${jsonPath}`)
  }
}

// The lines of a file that hold at least one fact the vocabulary lacks.
function uniqueLinesOf(lines, vocabulary) {
  const uniqueLines = []
  let insideCode = false
  let codeLineCount = 0
  let section = '(top)'
  lines.forEach((line, index) => {
    if (/^\s*```/.test(line)) {
      insideCode = !insideCode
      return
    }
    const heading = /^#{1,6}\s+(.*)$/.exec(line)
    if (heading) section = heading[1].slice(0, 70)
    const exclusive = [...tokensOf(line)].filter((token) => !vocabulary.has(token))
    if (!exclusive.length) return
    // A code-block line leaves the main count: a generic snippet
    // (`gh pr list --json baseRefName`) is not a project fact.
    if (insideCode) {
      codeLineCount++
      return
    }
    uniqueLines.push({ line: index + 1, section, exclusive, text: line.trim() })
  })
  return { uniqueLines, codeLineCount }
}

function printDensityTable(leavingList, vocabulary) {
  const percentOf = (part, whole) => `${((part / whole) * 100).toFixed(1)}%`
  const detail = new Map()
  let totalLines = 0
  let totalUnique = 0
  console.log(formatRow(DENSITY_COLUMNS, ['FILE', 'LINES', 'UNIQUE', 'DENS', 'inCODE']))
  for (const file of leavingList) {
    const lines = read(file).split('\n')
    const { uniqueLines, codeLineCount } = uniqueLinesOf(lines, vocabulary)
    detail.set(file, uniqueLines)
    totalLines += lines.length
    totalUnique += uniqueLines.length
    console.log(formatRow(DENSITY_COLUMNS, [file, lines.length, uniqueLines.length, percentOf(uniqueLines.length, lines.length), codeLineCount]))
  }
  console.log('─'.repeat(85))
  console.log(formatRow(DENSITY_COLUMNS, ['TOTAL', totalLines, totalUnique, percentOf(totalUnique, totalLines)]))
  console.log(`\n→ removing the ${leavingList.length} and preserving the unique part recovers ~${totalLines - totalUnique} lines.`)
  return detail
}

// ── HISTOGRAM of the exclusive tokens. It is the safeguard against the
// extractor's noise: if the top of the list is general vocabulary (`utf-8`,
// `iso-8601`) instead of project fact, the measure is inflated and the density
// is not worth it. Look at this list BEFORE trusting the percentage.
function printHistogram(leavingList, detail) {
  const histogram = new Map()
  for (const file of leavingList) {
    for (const entry of detail.get(file)) {
      for (const token of entry.exclusive) histogram.set(token, (histogram.get(token) ?? 0) + 1)
    }
  }
  const mostFrequent = [...histogram].sort((first, second) => second[1] - first[1]).slice(0, 22)
  console.log('\n## Most frequent exclusive tokens — check that they are FACT, not general vocabulary')
  console.log('  ' + mostFrequent.map(([token, count]) => `${token}×${count}`).join('  '))
}

// A directory that becomes EMPTY leaves the citations of the directory itself
// orphaned too, and they do not show in the per-file count — no test catches
// them, and after the removal they describe a nonexistent target. Measured:
// two escaped this way.
function findDirectoryOrphans({ leavingList, leaving, staying, versionedFiles, docs }) {
  const directoriesThatEmpty = [...new Set(leavingList.map((file) => file.slice(0, file.lastIndexOf('/') + 1)))]
    .filter((directory) => directory && directory !== `${docs}/`)
    .filter((directory) => !versionedFiles.some((file) => file.startsWith(directory) && !leaving.has(file)))
  const directoryOrphans = new Map()
  for (const directory of directoriesThatEmpty) {
    const found = []
    for (const file of staying) {
      const text = read(file)
      if (text === null) continue
      text.split('\n').forEach((line, index) => {
        // Only what was NOT counted per file: every citation of a file holds
        // the directory as a prefix, and adding them again would double the total.
        if (line.includes(directory) && !leavingList.some((candidate) => line.includes(candidate))) {
          found.push(citationAt(file, index, line))
        }
      })
    }
    if (found.length) directoryOrphans.set(directory, found)
  }
  return directoryOrphans
}

// ── COST: orphan citations. The cost is NOT the file's size — it is how many
// places come to cite what does not exist. A large file with one citation
// leaves cheaper than a small file with eight.
function printOrphans(leavingList, orphans, directoryOrphans) {
  const printCitations = (citations) => {
    for (const citation of citations) console.log(`     ${citation.file}:${citation.line}  ${citation.text}`)
  }
  let totalOrphans = 0
  console.log('\n## COST — citations that become orphans')
  for (const file of leavingList) {
    totalOrphans += orphans.get(file).length
    console.log(`\n  ${file} — ${orphans.get(file).length}`)
    printCitations(orphans.get(file))
  }
  for (const [directory, found] of directoryOrphans) {
    totalOrphans += found.length
    console.log(`\n  ${directory} — ${found.length}  (the DIRECTORY becomes empty; these do not show per file)`)
    printCitations(found)
  }
  console.log(`\n  TOTAL: ${totalOrphans} citations to edit`)
}

function printExecutionOrder(leavingList, detail, orphans) {
  console.log('\n## EXECUTION ORDER — by lines recovered per edit')
  const order = leavingList
    .map((file) => {
      const lines = read(file).split('\n').length
      const unique = detail.get(file).length
      const orphanCount = orphans.get(file).length
      return { file, lines, unique, orphanCount, ratio: (lines - unique) / Math.max(orphanCount, 1) }
    })
    .sort((first, second) => second.ratio - first.ratio)
  for (const entry of order) {
    console.log(
      `  ${entry.file.padEnd(50)} ${String(entry.lines - entry.unique).padStart(5)} out · ${String(entry.unique).padStart(3)} extract · ${String(entry.orphanCount).padStart(2)} orphans · ${entry.ratio.toFixed(0).padStart(4)} lines/edit`,
    )
  }
}

function printUniqueBySection(leavingList, detail) {
  console.log('\n## THE UNIQUE PART, by file and section — this is what needs a destination BEFORE the removal')
  for (const file of leavingList) {
    const uniqueLines = detail.get(file)
    const bySection = new Map()
    for (const entry of uniqueLines) bySection.set(entry.section, (bySection.get(entry.section) ?? 0) + 1)
    console.log(`\n  ── ${file} (${uniqueLines.length} lines in ${bySection.size} sections)`)
    for (const [section, count] of [...bySection].sort((first, second) => second[1] - first[1]).slice(0, 10)) {
      console.log(`     ${String(count).padStart(3)}  §${section}`)
    }
    if (uniqueLines.length > 20) continue
    console.log('     — every line (a small set: validate by full inspection):')
    for (const entry of uniqueLines) {
      console.log(`       L${entry.line} [${entry.exclusive.slice(0, 4).join(' ')}] ${entry.text.slice(0, 96)}`)
    }
  }
}

// ────────────────────────────────── SEGMENTS ──────────────────────────────────
// One document cut into segments — each heading, and each top-level bullet
// under it — and the ways prose points to a segment.

const slugOf = (title) => title.toLowerCase().trim().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s/g, '-')
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Day first, as the corpora this skill was calibrated on write it; ISO dates too.
const DATE_PATTERN = /\b(\d{2})[-/](\d{2})[-/](\d{4})\b|\b(\d{4})-(\d{2})-(\d{2})\b/g
const datesOf = (text) =>
  [...text.matchAll(DATE_PATTERN)]
    .map((match) => (match[1] ? `${match[3]}-${match[2]}-${match[1]}` : `${match[4]}-${match[5]}-${match[6]}`))
    .sort()

function segmentsOf(text) {
  const segments = []
  const headingPath = []
  let current = null
  let insideCode = false
  const open = (kind, label, index, level = 0) => {
    if (current) segments.push(current)
    current = { kind, label, level, parents: [...headingPath], start: index + 1, lines: [] }
  }
  text.split('\n').forEach((line, index) => {
    const fence = /^\s*```/.test(line)
    if (!insideCode && !fence) {
      const heading = /^(#{1,6})\s+(.*)$/.exec(line)
      // Only bullets split: the numbered steps of a flow belong together.
      const item = /^[-*+]\s+(.*)$/.exec(line)
      if (heading) {
        const level = heading[1].length
        while (headingPath.length && headingPath.at(-1).level >= level) headingPath.pop()
        open('section', heading[2].trim(), index, level)
        headingPath.push({ level, title: heading[2].trim() })
      } else if (item) {
        const boldLabel = /^\*\*(.+?)\*\*/.exec(item[1])
        open('item', (boldLabel ? boldLabel[1] : item[1]).replace(/[:.]+$/, '').trim().slice(0, 70), index)
      } else if (current?.kind === 'item' && line.trim() && !/^\s/.test(line)) {
        // A paragraph that is not indented ends the list: the text belongs to the section itself.
        open('text', '(text)', index)
      }
    }
    if (fence) insideCode = !insideCode
    if (!current) open('text', '(top)', index)
    current.lines.push(line)
  })
  if (current) segments.push(current)
  return withNames(segments.filter((segment) => segment.lines.some((line) => line.trim())))
}

// A single top-level title is the document's own name: repeating it in every
// segment's name says nothing.
function withNames(segments) {
  const singleTitle = segments.filter((segment) => segment.kind === 'section' && segment.level === 1).length === 1
  return segments.map(({ parents, ...segment }) => ({
    ...segment,
    end: segment.start + segment.lines.length - 1,
    name:
      [...parents.filter(({ level }) => !(singleTitle && level === 1)).map(({ title }) => title), segment.label].join(' > ') ||
      segment.label,
  }))
}

// The ways prose points to a heading or a labeled item: its name in italics —
// not in bold, which is a heading of its own elsewhere — or in quotes; for a
// heading, its anchor; for a numbered heading, `§N`. From outside, an anchor or
// a `§N` counts only next to the document's file name: `#functional-requirements`
// exists in every spec, and `§3` in many documents.
function citationMatchers(segment, documentName) {
  if (['(top)', '(text)'].includes(segment.label) || segment.label.length < 3) return { outside: [], inside: [] }
  const italic = new RegExp(`(?<!\\*)\\*${escapeRegExp(segment.label)}\\*(?!\\*)`)
  const byName = [
    (line) => italic.test(line),
    (line) => line.includes(`"${segment.label}"`) || line.includes(`“${segment.label}”`),
  ]
  if (segment.kind !== 'section') return { outside: byName, inside: byName }
  const slug = slugOf(segment.label)
  const outside = [...byName, (line) => line.includes(`${documentName}#${slug}`)]
  const inside = [...byName, (line) => line.includes(`(#${slug})`)]
  const number = /^(\d+)\.\s/.exec(segment.label)?.[1]
  if (number) {
    const sectionSign = new RegExp(`§${number}(?!\\d)`)
    outside.push((line) => line.includes(documentName) && sectionSign.test(line))
    inside.push((line) => sectionSign.test(line))
  }
  return { outside, inside }
}

// ───────────────────────────── PHASE 3 — SECTIONS ─────────────────────────────
// PHASE 3 — SECTIONS: one document, cut into segments. A segment is measured
// against everything that stays — the versioned files and the files named in
// `--against` — and against the OTHER segments of the same document, so a fact
// repeated only inside the document shows as such: cutting every copy loses it.
// The document is read from disk, versioned or not, inside the repository or
// outside it.

const SECTION_COLUMNS = [left(11), right(6), right(6), right(7), right(9), right(8), right(2), left(23), left(0)]

// The groups sort signals, not verdicts: an explanation with no unique fact
// and no citation is still a living document. Classify each segment — record
// or document, current or past — before proposing anything.
const GROUPS = [
  ['No unique fact, not cited from outside — read and classify: a record or a repetition can go; a living explanation stays',
    (segment) => !segment.unique.length && !segment.documentOnly.length && !segment.citedFromOutside.length],
  ['No unique fact, cited from outside — the name stays; the detail can shrink to a pointer to where it lives',
    (segment) => !segment.unique.length && !segment.documentOnly.length && segment.citedFromOutside.length],
  ['Repeated only inside this document — cutting every copy loses these facts',
    (segment) => !segment.unique.length && segment.documentOnly.length],
  ['Unique facts — each needs a destination before the segment is cut or shrunk',
    (segment) => segment.unique.length],
]

function sections({ documentPath, againstPaths, jsonPath }) {
  if (!documentPath) {
    console.error('use --document <file>')
    process.exit(1)
  }
  const documentText = read(documentPath)
  if (documentText === null) {
    console.error(`not found: ${documentPath}`)
    process.exit(1)
  }
  const versionedFiles = loadVersionedFiles(false)
  if (versionedFiles === null && !againstPaths.length) {
    console.error('not a git repository: name what stays with --against <files or folders>')
    process.exit(1)
  }
  const stayingTexts = readStaying(documentPath, versionedFiles ?? [], againstPaths)
  const vocabulary = vocabularyOf(stayingTexts.values())
  const segments = segmentsOf(documentText)
  measureSegments(segments, vocabulary)
  findCitations(segments, stayingTexts, basename(documentPath))

  const totalWords = segments.reduce((sum, segment) => sum + segment.words, 0)
  console.log(`# SECTIONS of ${documentPath} — ${segments.length} segments, ${totalWords} words`)
  console.log(
    `measured against what stays: ${stayingTexts.size} files` +
      (versionedFiles === null ? ' (not a git repository: only --against)' : '') +
      ` · ${vocabulary.size} tokens in the vocabulary`,
  )
  printSegmentTable(segments)
  printGroups(segments)
  console.log(
    '\n→ the meter sees the facts it can recognize — numbers, identifiers, technical terms —, not meaning:' +
      '\n  a fact written only in prose, or with common numbers, passes as not unique. Read every segment you plan to cut.',
  )

  if (jsonPath) {
    const report = segments.map(({ lines, facts, ...segment }) => ({ ...segment, facts: [...facts] }))
    writeFileSync(jsonPath, JSON.stringify({ document: documentPath, segments: report }, null, 1))
    console.log(`\nfull detail in ${jsonPath}`)
  }
}

// Every file that stays, read once, by its absolute path, without the document.
function readStaying(documentPath, versionedFiles, againstPaths) {
  const documentFile = resolve(documentPath)
  const stayingFiles = [...new Set([...versionedFiles, ...againstPaths.flatMap(filesUnder)].map((file) => resolve(file)))]
    .filter((file) => file !== documentFile)
  const stayingTexts = new Map()
  for (const file of stayingFiles) {
    const text = read(file)
    if (text !== null) stayingTexts.set(file, text)
  }
  return stayingTexts
}

// UNIQUE: a fact found nowhere else. DOC-ONLY: a fact found only in this
// document, in another segment too.
function measureSegments(segments, vocabulary) {
  const segmentsHolding = new Map()
  for (const segment of segments) {
    let insideCode = false
    const proseLines = []
    segment.codeLines = 0
    for (const line of segment.lines) {
      if (/^\s*```/.test(line)) insideCode = !insideCode
      else if (insideCode) segment.codeLines++
      else proseLines.push(line)
    }
    const text = segment.lines.join('\n')
    segment.words = text.split(/\s+/).filter(Boolean).length
    segment.dates = datesOf(text)
    segment.facts = new Set(proseLines.flatMap((line) => [...tokensOf(line)]))
    for (const token of vocabularyOf([text])) segmentsHolding.set(token, (segmentsHolding.get(token) ?? 0) + 1)
  }
  for (const segment of segments) {
    const notOutside = [...segment.facts].filter((token) => !vocabulary.has(token))
    segment.unique = notOutside.filter((token) => segmentsHolding.get(token) === 1)
    segment.documentOnly = notOutside.filter((token) => segmentsHolding.get(token) > 1)
  }
}

// The citations of each segment, from outside and from the other segments.
function findCitations(segments, stayingTexts, documentName) {
  const stayingLines = [...stayingTexts].map(([file, text]) => [relative(process.cwd(), file), text.split('\n')])
  for (const segment of segments) {
    const matchers = citationMatchers(segment, documentName)
    segment.citedFromOutside = []
    segment.citedFromInside = []
    if (!matchers.outside.length) continue
    for (const [file, lines] of stayingLines) {
      lines.forEach((line, index) => {
        if (matchers.outside.some((matches) => matches(line))) segment.citedFromOutside.push(citationAt(file, index, line))
      })
    }
    for (const other of segments.filter((candidate) => candidate !== segment)) {
      other.lines.forEach((line, offset) => {
        if (matchers.inside.some((matches) => matches(line))) {
          segment.citedFromInside.push({ line: other.start + offset, text: line.trim().slice(0, 130) })
        }
      })
    }
  }
}

function printSegmentTable(segments) {
  const dateRange = (dates) => (dates.length ? `${dates[0]}..${dates.at(-1)}` : '-')
  console.log('UNIQUE: facts found nowhere else · DOC-ONLY: facts found only in this document, in another segment too')
  console.log('IN: citations of the segment by name or anchor, from outside / from inside the document\n')
  console.log(formatRow(SECTION_COLUMNS, ['LINES', 'WORDS', 'FACTS', 'UNIQUE', 'DOC-ONLY', 'IN', '', 'DATES', 'SEGMENT']))
  for (const segment of segments) {
    console.log(
      formatRow(SECTION_COLUMNS, [
        `${segment.start}-${segment.end}`, segment.words, segment.facts.size, segment.unique.length,
        segment.documentOnly.length, `${segment.citedFromOutside.length}/${segment.citedFromInside.length}`,
        '', dateRange(segment.dates), segment.name.slice(0, 90),
      ]),
    )
  }
}

function printGroups(segments) {
  for (const [title, belongs] of GROUPS) {
    const members = segments.filter(belongs)
    const words = members.reduce((sum, segment) => sum + segment.words, 0)
    console.log(`\n## ${title} (${members.length} segments, ${words} words)`)
    if (!members.length) console.log('  (none)')
    for (const segment of members) {
      console.log(`  ${`${segment.start}-${segment.end}`.padEnd(10)} ${String(segment.words).padStart(5)} words  ${segment.name.slice(0, 90)}`)
      if (segment.unique.length) console.log(`             unique: ${segment.unique.slice(0, 12).join(' ')}`)
      else if (segment.documentOnly.length) console.log(`             only in this document: ${segment.documentOnly.slice(0, 12).join(' ')}`)
      for (const citation of segment.citedFromOutside.slice(0, 3)) {
        console.log(`             ← ${citation.file}:${citation.line}  ${citation.text.slice(0, 80)}`)
      }
    }
  }
}

// ──────────────────────────────── COMMAND LINE ────────────────────────────────

const argv = process.argv.slice(2)
const option = (name, fallback) => {
  const index = argv.indexOf(`--${name}`)
  return index === -1 ? fallback : argv[index + 1]
}
const listOption = (name) => (option(name, '') ?? '').split(',').map((path) => path.trim()).filter(Boolean)
const docs = (option('docs', 'docs') ?? 'docs').replace(/\/$/, '')

const phases = {
  inventory: () => inventory({ docs, fixedPaths: listOption('fixed'), versionedFiles: loadVersionedFiles(true) }),
  density: () =>
    density({ docs, leavingList: listOption('candidates'), jsonPath: option('json', null), versionedFiles: loadVersionedFiles(true) }),
  sections: () => sections({ documentPath: option('document', null), againstPaths: listOption('against'), jsonPath: option('json', null) }),
}

if (Object.hasOwn(phases, argv[0] ?? '')) phases[argv[0]]()
else {
  console.error(
    'usage: node measure.mjs inventory|density|sections [--docs docs] [--fixed a,b] [--candidates a.md,b.md]' +
      ' [--document file] [--against files,folders] [--json output.json]',
  )
  process.exit(1)
}
