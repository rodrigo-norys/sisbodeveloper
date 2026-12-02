# Quickstart: Real content and translation

How to set up and prove this feature, story by story. The checks and their output are in [contracts/gate-checks.md](contracts/gate-checks.md); what the pair guard compares in [contracts/language-pairs.md](contracts/language-pairs.md); the entities in [data-model.md](data-model.md); the records in [verification.md](verification.md).

## Prerequisites

- Features 001 to 005 implemented: the gate, the site build with its content collections and guards, the pages in both languages and the owner's approved form.
- Node 26.13.1 (`.node-version`), then `npm ci`, which now installs `yaml` 2.9.1 (ADR-0015).
- Sample pairs under `tests/fixtures/content/pairs/`: no build publishes them ([004 FR-009](../004-nothing-ships-broken/spec.md#functional-requirements)).

## The guards first (US1)

```bash
node --test tools/content-guards/pairs.test.mjs tools/content-guards/repository-links.test.mjs
npm run verify
```

The first runs every sample of [contracts/language-pairs.md](contracts/language-pairs.md), *Samples*: each failing case names its files and its field, each passing case passes. To see the guard on the real content, on a scratch branch: delete one file of a pair; change a source in one file; copy the English file over the Portuguese one; link from the Portuguese file to an `/en/` page. `npm run verify` fails each, naming the files.

To see the publication build's rules on the owner's machine, without publishing:

```bash
SITE_VERSION=v1 GITHUB_SHA=$(git rev-parse HEAD) npm run build
```

It fails on placeholder text (feature 004) and on a link to a document missing at that commit; without `GITHUB_SHA`, it fails naming the variable.

## A content item, from the owner's input to the live site

1. **Input** (FR-015): the owner gives the English text in the working session; for CronosComex, the agent first shows each candidate measure, and the owner confirms or refuses it. Each confirmed fact and number goes into *Owner confirmations* before its commit.
2. **Translation** (FR-004): the agent writes the Portuguese file part by part; the owner reads each part on the screen and approves or corrects it. A project or a note keeps `draft: true` in both files meanwhile. `npm run verify -- --staged` runs the pair guard at each commit.
3. **Look** (FR-016): `npm run dev`, then `npm run preview:phone` ([005 quickstart](../005-site-layout-desktop-mobile/quickstart.md)); the owner approves both languages on the computer and on the phone, and the line goes into *Owner approvals*.
4. **Going live** (FR-023): `draft: false` in both files, then `/suggest-commits` and `/suggest-prs`; the item merges in its own PR, and the merge publishes it. Then the owner creates this feature's branch again from the updated main branch and binds it:

   ```bash
   tools/branch-guard/guard.sh bind specs/006-real-content-and-translation
   ```

## Story 2 — the portfolio, as a project

- Build the portfolio's page in both languages and follow each decision's link: each leads to `…/blob/HEAD/<path>` outside the publication, and to `…/blob/<commit>/<path>` in it.
- Rename a document the page links to, without changing the content, and run `npm run verify`: `repository-links` names the page and the link.
- Give the portfolio a typed number, or a decision without `documents`: the build fails, naming the file.
- Write a private-network address in its text: feature 001's sensitive-data guard names the file and the line.
- **Before the post** (SC-007): with the page live, open it in both languages, follow each document link, and record the live version, the approval line and the result in *Proofs*.

## Story 3 — the profile

- Leave a placeholder word in the Portuguese profile and run the publication build shown in *The guards first*: it fails, naming the file; `npm run verify` passes with a `pending` notice.
- Remove a number's `kind`: the build fails, naming the file.
- With a photo, on a scratch branch: give it a GPS tag or an author with `exiftool` and run `npm run verify`; the sensitive-data guard names the file and the field. Remove `photo` from both files: the profile shows no place for it.

## Story 4 — CronosComex

- Read each number on the page with its source, method, sample size and, for a simulated one, the label in the page's language; `number-kind` fails a simulated number without it.
- Check that every number on the page has its line in *Owner confirmations*, and that no candidate measure is on the page without one.
- Embed the demo in a frame on a scratch branch: feature 004's `csp-browser` fails the violation; a link passes.

## Story 5 — the first note

- Read the note in both languages with script off: every step's caption is in the page's language, and the drawing is the same file.
- Follow the link to the decision and back, in both languages; with the project still a draft, feature 004's `drafts` fails the note's link.
- Write a number in the note's data without its source: the build fails, naming the file.

## Story 6 — the privacy notice

The owner gives the notice in English and confirms each fact: what a visit sends, where it goes, for how long and who controls it against `docs/threat-model.md` §2, *Visitor data*; what each is for and how to reach the owner by the owner's word; the agent records the confirmations, the Portuguese is translated part by part, and the owner approves the privacy page in both languages on the computer, then on the phone, as *A content item, from the owner's input to the live site* sets.
