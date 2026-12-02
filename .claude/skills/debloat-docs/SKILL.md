---
name: debloat-docs
description: Shrinks a documentation corpus, or one long document, without deleting the record — measures how much of each file or section is original against what stays, sorts it into archive/consolidate/extract/keep, and executes with the project's suite as the checker. Use when the request is to shrink docs/, clean up accumulated documentation, decide what can be removed from a folder or from one document, or when reports, audits and session logs pile up that nobody reads.
when_to_use: When the user says "debloat docs", "what can I remove from docs/", "this documentation is too big", "clean up the docs", "are these reports still useful?", "what can I cut from this document", "this file is too long", or invokes /debloat-docs.
---

# Debloat a documentation corpus

The result is **fewer lines with the same recoverable knowledge**, proven by the
project's suite. Never less knowledge.

**The operation is not `rm`. It is `mv` and then `rm`.** Whoever asks "remove or
keep" gets "keep" almost every time, because any file with one original sentence
survives a binary test. The question that shrinks is **"is this file the right
place for what only it holds?"**

This is not a home-made method: it is four established practices, named with
their sources in **Phase 2**. When a case does not fit the four destinations,
that is where the source to consult is.

**Two modes.** A corpus of files — a folder like `docs/` — goes through Phases 0
to 4. One document — a long architecture file, a status or decision log — goes
through Phase 0, then **One document, by segment**, below. The criteria of
Phase 2 hold in both.

---

## Phase 0 — the baseline

**Run the project's gate BEFORE measuring anything** (`npm run verify`,
`make check`, `pytest`, whatever the project has). Without a green baseline, a
failure after the removal is ambiguous, and you do not know whether you broke it
or it was already broken. If the gate aborts because of the environment — a
development server running, a port in use —, **do not kill the user's process**:
run the steps that do not collide, and state which ones were left out.

---

## Phase 1 — inventory

```bash
node ${CLAUDE_SKILL_DIR}/scripts/measure.mjs inventory [--docs docs] [--fixed <paths>]
```

Before looking at the output, settle three things with the user:

1. **What leaves the evaluation by a prior decision.** Pass it in `--fixed`.
   Natural candidates: the file that accumulates the legitimate record (see
   *sink*, below) and the decision records (ADRs). **An ADR is never removed** —
   in the Nygard format a superseded decision changes its `STATUS` to
   `Superseded by`, and the record stays; deleting it breaks the chain that makes
   the decision auditable. If an ADR looks obsolete, propose a status change and
   say which one supersedes it.
2. **An unversioned file is not a candidate.** The inventory lists them apart.
   Uncommitted work and ignored files are another conversation — raise it
   separately, never as documentation cleanup.
3. **The sink.** The inventory points to the candidate: many incoming references
   *and* many lines. It is the file where the record legitimately accumulates,
   and it is usually **the destination of the extractions**. Emptying it is the
   most expensive mistake possible: it destroys the place where the content of
   the others survives. It is big because it is doing the right job.

Then read:

- **Incoming references by origin.** A citation in a test or in the agent's
  instructions file is worth more than ten among documents that are also under
  evaluation. The raw total misleads; the origin is what decides.
- **Named in a place that executes.** Open each line and determine the
  mechanics: is it `readFileSync` (removing it breaks at once), is it a `grep`
  inside a skill (it breaks when someone invokes it), is it a path checked with
  `existsSync` against a code comment (it breaks, and find out what the haystack
  is — it is almost never the whole repository), or is it only prose (it breaks
  nothing). **Do not assume the haystack of a guard: read its code.**
- **Cycles.** Two files that only cite each other are both candidates, and the
  raw count wrongly saves them. The `outside` counts separate the suspect cycle
  (`0 / 1`) from the plan's normal cycle (`31 / 14`).

---

## Phase 2 — four destinations, never two

### Where each destination comes from

The four destinations are not an invention: each one is an established practice,
and knowing which one lets you go to the source when a case does not fit.

| Practice | Source | What it decides here |
|---|---|---|
| **Diátaxis** — documentation has four modes: *tutorial*, *how-to*, *reference*, *explanation* | Daniele Procida · `diataxis.fr` · adopted by Django and Canonical, among others | **What KEEP is.** The corollary is the part that shrinks: **what fits none of the four modes is not documentation** — it is a process artifact. A dated audit report, a session log and a measurement result are none of the four |
| **Record × document** | a classic distinction of *records management*, re-imported by the docs-as-code literature | **What ARCHIVE is.** It is the operational criterion of the item above, and the mechanical cause of the bloat |
| **Extract, then delete** | Fowler's `Extract Function` (*Refactoring*) applied to prose | **What EXTRACT-AND-KILL is.** You do not keep the 1,400-line class because one of its methods is used: you extract the method and kill the class |
| **The ADR as the sink of durable knowledge** | Michael Nygard, *Documenting Architecture Decisions* (2011) | **Where what is extracted goes**, and what CONSOLIDATE is. The ADR is short and immutable on purpose: it is the canonical destination of "decision X was made because of Y, measured like this". The industry kills a long report by extracting the decision into an ADR |

**The fifth practice is the one that explains why nothing ever leaves:**
*freshness metadata* — an owner and a review date per document, with an expiry.
Without it, no document has a moment when someone is forced to look at it and
decide, and the corpus only grows. If the project has nothing of the kind, it is
worth proposing.

### The destinations

| Destination | Criterion | What happens |
|---|---|---|
| **ARCHIVE** | it is a *record*, not a *document* | it leaves the corpus and becomes a one-line pointer |
| **CONSOLIDATE** | several files cover the same object | they merge into one; the originals leave |
| **EXTRACT-AND-KILL** | the unique part is small relative to the file | it migrates to the durable destination; the file leaves |
| **KEEP** | it is a living reference or explanation, with a consumer | it stays |

**How to tell a record from a document, in practice:**

- A **document** is maintained: it has an owner, it is updated, it describes the
  current state.
- A **record** is immutable: dated, it describes a past event.

And the bloat mechanism is this: a record **never becomes obsolete** — by
construction it stays true on its date —, so no obsolescence criterion reaches
it, and it accumulates forever. An audit report, a session log, the result of a
measurement that ran: all records.

**And the distinction people get wrong:** *exhausted* ≠ *redundant*.

- **Exhausted**: it already produced all the work it had to produce. **It is not
  removable** — the work produced exists, but what it measured may be nowhere
  else.
- **Redundant**: everything it states is preserved somewhere else. **This one
  leaves.**

Never claim that a piece of information exists somewhere else without citing the
file and the line.

---

## Phase 3 — density of unique content

```bash
node ${CLAUDE_SKILL_DIR}/scripts/measure.mjs density --candidates a.md,b.md,... [--json /tmp/d.json]
```

It gives, per file: the lines, how many hold a new fact, the density, the
citations that become orphans, and the execution order by lines recovered per
edit.

Three things about how to read it:

1. **Exclusivity is measured against what STAYS, with the candidates treated as
   one block.** Two files that leave together cannot save each other — it is the
   content version of the cycle problem.
2. **Look at the histogram of exclusive tokens before trusting the percentage.**
   If the top is general vocabulary (`utf-8`, `iso-8601`) instead of project
   fact, the extractor is inflating, and the density is not worth it. If it is
   `pr-01`, `d-3`, `defaultMode`, the measure is good.
3. **A small set is validated by full inspection.** The meter prints every line
   when there are 20 or fewer. Read them. Low density with a durable fact in the
   middle is the case that misleads the most.

**A citation of the DIRECTORY is counted apart, and only when the directory
empties.** The meter does it since one escaped: `docs/sessao-autonoma/` was
mentioned in the instructions file and in a guard's comment, without naming any
file, and after the removal the two sentences described a nonexistent target —
without failing a test.

**The cost is the number of orphan citations, not the file's size.** A
1,000-line file with one citation leaves cheaper than a 150-line one with eight.
Execute in the order the meter prints, and prefer the low-citation batch first —
it closes with no new writing.

---

## One document, by segment

When the request names one document, the unit is the segment, not the file:
each heading, and each top-level bullet under it (numbered steps stay together,
since they are one flow).

```bash
node ${CLAUDE_SKILL_DIR}/scripts/measure.mjs sections --document <file> [--against <files or folders>] [--json /tmp/s.json]
```

Run it from the repository root. The document may be versioned or not, inside
the repository or outside it. **`--against` names everything else that will
still be read** — the agent's memory, a plan kept outside the repository, a
sibling folder —, because a fact counts as preserved only where someone will
read it again; outside a git repository, `--against` is required.

It gives, per segment: the lines, the words, the facts it recognizes, the
**UNIQUE** ones (found nowhere else), the **DOC-ONLY** ones (found only in this
document, in another segment too), the citations **IN** — by the segment's name
in italics or in quotes, by its anchor, by `§N` for a numbered heading —, from
outside and from inside the document, and the range of **DATES** in it. Then it
sorts the segments into four groups. **The groups are signals, not verdicts:** a
living explanation with no unique fact and no citation is still a document.

Then, for each segment:

1. **Classify it** with the Phase 2 criteria: record or document. In a section
   that describes the current state — a status, a resume point —, check whether
   it still does: the newest date is the first hint, the content is the proof. A
   stale status section is worse than a long one: it misleads the next session
   before anything else is read.
2. **Prove it on the three axes** before proposing a cut or a shrink:
   - **Citations:** open each line under IN. A cited segment keeps its name —
     the heading or the label —, even when its detail shrinks to a pointer.
   - **Unique facts:** each one needs a destination, cited with the file and the
     line. A DOC-ONLY fact may lose all its copies but one, never all of them.
   - **The meter's blind spot:** it sees numbers, identifiers and technical
     terms, not meaning. **Read every segment you plan to cut, whole.** Measured:
     a private configuration value, written with common numbers, passed as not
     unique, and it existed nowhere else.
3. **Give it a destination:**
   - **archive** — a record that is no longer read: into a dated copy, with a
     one-line pointer left in the document. A versioned document has its trail in
     git; an unversioned one gets a full copy of the file before the cut, with
     restricted permissions when it may hold sensitive data;
   - **shrink** — keep the name and the decision, and point to where the detail
     lives (the requirement, the ADR, the file and the line), without repeating it;
   - **move** — to the document that is the right place for it;
   - **keep** — a living reference or explanation.
4. **Respect what the owner already decided about the document**, such as when
   or how it is to be slimmed: a decided moment is not overridden by a
   measurement.

Present a table — segment, words, destination, proof —, name the riskiest cut,
**stop, and wait for the go-ahead.** After the cut, prove it the way Phase 4
does for files: every line that was meant to stay is still in the document,
every line that left is in the copy or in git, and every pointer that described
the old layout — an index, a memory, a resume note — is updated in the same pass.

---

## Phase 4 — extract, remove, prove

For each file, **before** removing it:

1. **Give the unique part a destination.** A durable decision and a refused
   decision go to a new ADR — it is the canonical use of the format, and the ADR
   becomes immune to future removal by the ADR rule itself. A measurement the
   code depends on goes to the module's header. A configuration fact goes to the
   agent's instructions file. An open finding becomes a backlog item. **A refused
   decision ("what NOT to do") is the one most often lost and most often
   re-litigated — always extract it.**
2. **Leave the trail.** `git show <sha>:<path>` preserves the whole content,
   forever, auditably. The findable trail is one line with the date, the reason
   and the SHA. **This is what reconciles "never discard silently" with
   shrinking:** 1,400 lines become 1 line without losing a byte. Do not stack
   these lines in the corpus's index — an index is for what exists; their place
   is the decision log, which is already chronological and usually has a guard.
3. **Fix the orphans in the same commit as the removal.** A citation that points
   to a nonexistent file is the defect the removal introduces.
4. **One commit per removed file**, with the edits it forces, and the gate green
   before each. A dedicated branch, an open PR, never straight on the main
   branch. The PR is the proof: if the removal is wrong, it is not merged.

Follow the project's commit and PR conventions, if it has any.

## Measured traps

These cost real mistakes. Do not rediscover them.

- **Counting references by file name lies.** `RESULTADO.md` exists in several
  folders, and a grep by the name returns the same inflated total for all of
  them. Count by the full relative path **and** by the citing file's relative
  spelling — inside the corpus the links are relative, and counting only the
  full path loses the index.
- **Capture asymmetry produces a false new fact.** A term captured in one file
  and not in the other because of syntactic context counts as original. The rule:
  **a permissive dictionary on the side that stays, a strict extractor on the
  side that leaves** — and the strict one runs on both sides, otherwise a
  compound format (`4,38:1`) is broken on one side and never matches the other.
  It is already in `scripts/measure.mjs`; do not "simplify" it.
- **An identifier family without a digit floor.** One corpus had `D-1` to `D-7`
  (pending decisions of an audit) living alongside `D-01` to `D-44` (the
  decision log). Requiring `\d{2}` lost the seven — and they were exactly the
  content that had to migrate before the file left. Two homonymous families in
  the same corpus are a sign of a namespace collision: worth reporting.
- **A code block inflates the measure.** A generic snippet is not a project
  fact. The meter counts them apart.
- **The modification date is not a criterion.** An old, correct document is a
  finished document, not a dead one.
- **Mechanical substitution of a citation breaks the grammar, and nothing flags
  it.** When `` `docs/x/RESULTADO.md` `` was replaced by "a revisão de estilo de
  18/08/2026" in a Portuguese corpus, the surrounding prose became
  ungrammatical — *"os números **de a** revisão"*, *"medido **em a** revisão"* —,
  with dates doubled where the label already held the date and the sentence did
  too. **Measured: 21 occurrences in 5 files in a single pass**, one of them in
  the rule written two hours earlier. No test catches it — the text stays wrong
  and green. After substituting, sweep for the broken pattern in the corpus's
  language — in that case `git grep -nE '\b(de|em|por) a (revisão|verificação|proposta)'`
  —, and the equivalent pattern for the label you used.
- **The meter counts tokens, not meaning — and so it overestimates the loss.**
  Measured in the second batch: of the 440 exclusive tokens of the removed files,
  **8% appear in the destination**. It looks like a catastrophe and is not: most
  of the 92% was the documents' internal taxonomy (`PR-01`–`PR-09`,
  `LAC-1`–`LAC-7`), which disappears by construction when the consolidated file
  rewrites the content in its own prose. **Do not use this ratio as a verdict.**
  Use it to choose what to audit by hand: I took the family that worried me
  most — seven pending decisions that showed up as dead — and confirmed, one by
  one, that they were resolved or preserved under another name.
- **A runtime error message that points to a corpus file breaks no test** — and
  it is the worst possible removal, because the end user receives a pointer to
  nothing. Look for the corpus's paths in code strings, not only in comments.

---

## Acceptance criteria

Before presenting, check:

1. The gate's baseline recorded, with what ran and what did not.
2. Every removal verdict has **negative** evidence on the three axes — guard,
   living instruction, unique content — and the content one cites where each
   statement survives, with the file and the line.
3. No count made by file name.
4. Cycles looked for explicitly.
5. The sink identified and declared out of scope.
6. **Say which of your removals is the riskiest, and why.** "All safe" is not an
   acceptable answer — point to the one whose determination depends on a regex
   cut or on a haystack you inferred.
7. If the measurement contradicts a number you already stated, correct the
   number.
8. In a document pass, every segment you propose to cut was read whole, not
   only measured.

Present in the language of the conversation, **stop, and wait for the go-ahead**
before removing anything.
