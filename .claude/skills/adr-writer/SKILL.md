---
name: adr-writer
description: Writes a new ADR, or repairs an existing one, in this project's form — short, with the decision and why, and links to the research or contract where the investigation lives — without losing a fact the record holds. Never decides in the owner's place, and ends by suggesting the adr-fact-check subagent to the owner.
when_to_use: When the user asks to write, create, draft, record, fix, repair, shorten or tidy an ADR or an architecture decision, says "this ADR is too long", "record this decision", "write the ADR for …", or invokes /adr-writer. Repair only while the project is still in planning; once it is not, a changed decision is a new ADR that supersedes the old one. Not for checking whether an ADR is true — that is the adr-fact-check subagent.
---

# Write or repair an ADR

The binding rules are the project's, not this skill's: the constitution's
*Architecture decisions* and *Persistence of specifications*
(`.specify/memory/constitution.md`) and the form of `docs/adr/0000-template.md`.
This skill is the procedure that applies them. Talk to the owner in the owner's
language; the ADR itself is written in English (`ADR-0016`).

## What the form rests on

- Michael Nygard, ["Documenting Architecture Decisions"](https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions)
  (2011): Context, Decision, Status, Consequences; "The whole document should be
  one or two pages long"; the Context "describes the forces at play" in
  value-neutral language; the Decision is stated "with active voice. 'We will …'" — this project states it impersonally instead, in the present ("The site is served with …"), since one person decides;
  "All consequences should be listed here, not just the 'positive' ones".
- Martin Fowler, ["Architecture Decision Record"](https://martinfowler.com/bliki/ArchitectureDecisionRecord.html):
  "Keep the ADR short and to the point - typically a single page. If there's
  supporting material, link to it"; "explicitly list all the serious
  alternatives that were considered"; name what "should trigger the team to
  reevaluate the decision".
- Microsoft Azure Well-Architected, ["Maintain an architecture decision record"](https://learn.microsoft.com/en-us/azure/well-architected/architect-role/architecture-decision-record):
  "Avoid making decision records design guides. If more justification or design
  ideation is available, provide a link to a document as supplemental material,
  but the decision must be clear and stand alone without that material."

## The rules that hold in both modes

1. **The owner decides.** The decision, its date and the owner's words come
   from the owner. A choice the record needs and nobody has made goes to the
   owner as a question; it is never filled in.
2. **The size follows from what stays.** One page as the target, two as the
   limit. Decide what stays first; if the result passes the limit, take it to the
   owner. A fact never leaves to make the record fit.
3. **The ADR points, the research proves.** The decision, the forces, each
   rejected alternative with the reason that rejected it, the consequences, the
   trigger and, for a dependency, the weight and what the platform would do stay
   in the ADR. Flags, versions, setup, measurements and passages read live in the
   feature's `research.md` or contract, and the ADR links to them.
4. **A link must hold what it is trusted with.** Before replacing a sentence
   with a link, open the target and find the fact there, by file and line.
5. **Another feature's `specs/` is written only on that feature's branch.** When
   a fact has to move into a feature's research, write a patch for that branch
   and say so; never write it from the current branch.
6. **No topology.** Only "the server": no address, machine name, network or
   identifier of the infrastructure.

## Create

1. Confirm that the decision earns an ADR: it costs more than a task to undo,
   or it brings a dependency (constitution, *Architecture decisions*), and it is
   "architecturally significant" in Nygard's sense — it affects "the structure,
   non-functional characteristics, dependencies, interfaces, or construction
   techniques".
2. Take the next number after the highest in `docs/adr/`; a number is never
   reused. File name: `NNNN-title-in-kebab-case.md`, the title saying the
   decision.
3. Find where the investigation lives: the feature's research section, the
   contract, the requirements it touches. If the research does not hold it yet,
   it goes there first, on the feature's branch, and the ADR links to it.
4. Fill the template. Context without pointing at the way out; Decision in
   an impersonal sentence in the present, such as "The site is served with …", a few sentences; each alternative in one or two sentences, with
   the reason that rejected it; consequences, the bad ones included; an
   observable trigger.
5. Update what lists the ADRs in the same change: the row of
   `docs/decisions.md` (decision, reversibility, status), the dependency table
   of `docs/constraints.md` for a dependency, and the count of decisions in
   `README.md`.
6. Check every relative link and every `[NNN FR-NNN]` citation resolves.
7. Suggest the fact-check (below).

## Repair

1. **Mind the status.** An accepted ADR is repaired in place only while the
   project is still in planning — specified, with no implementation started.
   Once implementation starts, a changed decision becomes a new ADR that
   supersedes it, and the old one's status says so (Nygard; Fowler: "Once an ADR
   is accepted, it should never be reopened or changed").
2. **Read the whole ADR** and the last fact-check decisions that touch it, in
   `.fact-checks/<YYYY-MM-DD>/adr-NNNN/` (ignored by git): the latest date
   folder with the ADR's number. Each decided sentence carries a decision.
3. **Classify every sentence:**
   - part of the decision, a force, an alternative's reason, a consequence, the
     trigger or Principle V's lines — **stays**;
   - detail that already lives in a research or contract, found by file and
     line — **becomes a link**;
   - a fact found nowhere else — **stays**, or **moves** to a named destination
     (a patch for that feature's branch), or **leaves only by the owner's
     decision**. Who maintains a dependency, the code path that lets someone
     check the trigger and the proof behind a measurement are facts, not detail.
4. **A sentence the fact-check confirmed is not rewritten to save words.** It
   stays word for word, or it leaves whole, with a link. Compressing it drops a
   condition and changes what it claims.
5. **Present before writing:** a table of segment, words before, destination
   and proof (the file and line each link relies on), the facts that would leave
   and the riskiest cut. Stop and wait for the owner's go-ahead. A draft may be
   written outside the repository for the owner to compare.
6. **Apply** on the docs branch the owner names, one commit per ADR; then check
   the links and the citations, and that `docs/decisions.md` and
   `docs/constraints.md` still say what the ADR says.
7. Suggest the fact-check (below).

## The fact-check is the owner's to run

This skill does not run the adr-fact-check subagent. It ends by suggesting it
to the owner, with the scope ready: which ADR, whether it is a first check or a
review of a repaired one, and, for a review, the earlier decisions file to read
and what changed (what became a link, and to where). The owner decides whether
and when it runs.

## Optional signal

`node .claude/skills/debloat-docs/scripts/measure.mjs sections --document <adr> --against docs specs .specify/memory`
lists, per section, the terms found nowhere else. It compares terms, not
claims: a term found elsewhere does not mean the sentence is said there. Use it
to look, never to decide.
