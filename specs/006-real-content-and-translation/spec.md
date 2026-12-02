# Feature Specification: Real content and translation

**Feature Branch**: `006-real-content-and-translation`

**Created**: 2026-11-25

**Status**: Draft

**Input**: User description: "Puts the owner's content on the site — the real profile, the CronosComex project and the first real note — and its translation, every content item in Portuguese and in English, with the guards of each language pair. It comes last because it depends on the owner's input: each content item stays blocked until its input arrives, and the execution moves on through the others (C-03; Principle VIII)."

## Clarifications

### Session 2026-11-25

- Q: Must the build fail when the Portuguese file of a content item is an untranslated copy of the English one? → A: Yes, only when the whole text of the pair — the body and every text field, without the code blocks — is identical in both files, ignoring whitespace; a field or a paragraph that stays in English on purpose, such as a list of tools, a name or a quote, passes while any other part was translated, and a paragraph left untranslated inside a translated text stays with the owner's review.
- Q: What must be ready before the owner posts the site on LinkedIn? → A: Only the page of the portfolio itself as a project — this site, showing how it is specified and built —, live in both languages and approved; each content item goes live once approved, with no item waiting for another, and the CronosComex page and the owner's further projects come after the post.
- Q: Do the portfolio page's links to the constitution, the specs and the ADRs lead to the repository's current state or to the exact version the live site was built from? → A: To the exact version: each link names the commit the publication build runs from, so it changes with each publication and follows the published structure; a link naming a file that does not exist at that commit fails the build.
- Q: Does the photo enter the profile, and does the profile wait for it? → A: The owner decides by seeing the profile in the development environment; the profile does not wait for the photo, which may enter later, by the same rules.

### Session 2026-11-29

- Q: Is the privacy notice of [005 FR-046](../005-site-layout-desktop-mobile/spec.md#functional-requirements) a content item of this feature? → A: Yes. It is a language pair like the profile: the owner gives its text in English, each fact it states confirmed against the [threat model](../../docs/threat-model.md) §2, *Visitor data*, and the owner and the agent translate it, part by part, under the pair guards.

## User Scenarios & Testing *(mandatory)*

The visitors are people who assess technical profiles, arriving mostly through the link in a LinkedIn post, often on a phone (`docs/architecture.md` §1). The owner is the only person who writes, maintains and publishes the site (C-02), and the texts, the numbers with provenance, the résumé and the photo come from the owner; the execution does not produce them (C-03). The owner writes each content item in English; the owner and the agent, Claude Code, translate it into Portuguese in the working session, part by part, and the owner reviews each part by eye (`docs/decisions.md`, *Translation*). Feature 005-site-layout-desktop-mobile delivers the pages, built and tested on sample content that no build publishes ([004 FR-009](../004-nothing-ships-broken/spec.md#functional-requirements)); this feature fills them with the real content. Every check of this feature runs in the one gate command, on the owner's machine before each commit is accepted and in the CI of each PR ([001 FR-001](../001-repository-foundation/spec.md#functional-requirements), [002 FR-010](../002-commit-to-production/spec.md#functional-requirements)), next to the checks of features 004 and 005, which the real content must pass.

### User Story 1 - Every content item, the same in both languages (Priority: P1)

A visitor reads a project, a note, the profile or the privacy notice in Portuguese or in English and finds the same facts: the same numbers with the same source, method and sample size, the same dates, the same links, the same images, the same code. Only the words change. A content item written in one language and missing in the other never goes live.

**Why this priority**: a number that differs between the two versions of a page makes one of them false (Principle I); the guards come before the content, so that every real item enters already checked by them, as the form of feature 005 entered checked by feature 004.

**Independent Test**: on sample pairs kept apart from the site's content, remove one file of a pair; change, in one file of a pair, a number, its source, a date, a link, an image, a code block, a decision mention and the draft mark, one at a time; link to a site page by its counterpart's address in each language; copy one English file over its Portuguese counterpart; write a date in another form than its own; run the build and see each forbidden case fail, naming the files and the field, and each allowed case pass.

**Acceptance Scenarios**:

1. **Given** a project, a note, the profile or the privacy notice in English with no counterpart in Portuguese, or in Portuguese with none in English, **When** the build runs, **Then** it fails, naming the file.
2. **Given** a pair whose files differ in a number, its source, its method or its sample size, **When** the build runs, **Then** it fails, naming both files and the field.
3. **Given** a pair whose files differ in a date, an image file, a code block, a decision mention or the draft mark, **When** the build runs, **Then** it fails, naming both files and the field.
4. **Given** a pair whose files link to different external addresses, **When** the build runs, **Then** it fails, naming both files and the link.
5. **Given** a pair in which each file links to the same site page in its own language — the Portuguese file to the Portuguese page, the English file to its English counterpart —, **When** the build runs, **Then** it passes.
6. **Given** a pair whose files differ only in the body and the text fields — the words, the alternative texts, the captions —, **When** the build runs, **Then** it passes.
7. **Given** a content item marked as a draft in one language and not in the other, **When** the build runs, **Then** it fails, naming both files ([004 FR-006](../004-nothing-ships-broken/spec.md#functional-requirements)).
8. **Given** a pair whose whole text, without the code blocks, is identical in both files, as when the English file is copied over the Portuguese one, **When** the build runs, **Then** it fails, naming both files.
9. **Given** a pair in which the list of tools, a name and a quote stay in English and the rest of the text is translated, **When** the build runs, **Then** it passes.
10. **Given** a date written in another form than its own — `2026-1-5` as a note's date, `2024-3` as a month of the profile —, **When** the build runs, **Then** it fails, naming the file, the field and the line.

---

### User Story 2 - The portfolio itself, as a project (Priority: P1)

The assessor opens the project page of the portfolio itself — the site they are reading — and sees how it is made: the need that gave rise to it, what was built, the decisions made — the constitution, the specs, the ADRs, the quality gate and the path from a commit to the live site — and its results. Each decision leads to the versioned document that records it in the public repository. This page is what the owner's LinkedIn post presents: the post waits for it alone, and every other content item goes live on its own, once approved.

**Why this priority**: the post opens the 30-day window of the success criterion, and the owner opens it with the portfolio itself as the first project; how the site is specified and built is the work the assessor can check, document by document, in the repository.

**Independent Test**: with the owner's content in English, translated into Portuguese and reviewed, build the portfolio's project page in both languages; follow each decision's link; read each number about the site with its provenance; plant a private-network address in its text and run the gate; read the record of the owner's approval.

**Acceptance Scenarios**:

1. **Given** the portfolio's project page, **When** it loads, **Then** it shows the need, what was built, the decisions and the results ([005 FR-022](../005-site-layout-desktop-mobile/spec.md#functional-requirements), [005 FR-023](../005-site-layout-desktop-mobile/spec.md#functional-requirements)).
2. **Given** a decision on the page, **When** the visitor follows its link, **Then** it leads to the versioned document that records it in the public repository — the constitution, a spec or an ADR —, at the commit the live site was built from.
3. **Given** a document of the repository renamed or moved, with the page still linking to the old path, **When** the publication build runs, **Then** it fails, naming the page and the link.
4. **Given** a number about the site on the page, **When** the page loads, **Then** it is one of the site's own numbers, counted at build time, with its source, method and sample ([005 FR-036](../005-site-layout-desktop-mobile/spec.md#functional-requirements)).
5. **Given** a private-network address in the page's text, **When** the gate runs, **Then** it fails, naming the file and the line ([001 FR-003](../001-repository-foundation/spec.md#functional-requirements)).
6. **Given** the page, **When** the owner reviews it, **Then** it names the infrastructure only as "the server", with no address, machine name or network.
7. **Given** the portfolio's project page live in both languages and approved, **When** the owner decides to post the site on LinkedIn, **Then** no other content item of this feature has to be live.

---

### User Story 3 - The owner's real profile (Priority: P2)

The assessor finds who the owner really is: the focus, the tools, the experience, the education and the hiring conditions, each fact given and confirmed by the owner, and the photo, if the owner wants one on the site. No provisional text and no fact the owner did not give reaches the page.

**Why this priority**: the profile frames everything the assessor sees, and a provisional or unconfirmed fact in it misleads the reader at the first look; the contact link, the only path of the success criterion (C-05), is already on every page ([005 FR-004](../005-site-layout-desktop-mobile/spec.md#functional-requirements)), so the post does not wait for the profile.

**Independent Test**: with the owner's profile text in English, translated into Portuguese and reviewed, build the site and read the profile in both languages; leave placeholder text in it and run the publication build; give the photo author or location metadata and run the gate; read the record of the owner's confirmation and approval.

**Acceptance Scenarios**:

1. **Given** the owner's profile, **When** the site is built, **Then** the profile shows, in both languages, the focus, the tools, the experience, the education and the hiring conditions the owner gave ([005 FR-029](../005-site-layout-desktop-mobile/spec.md#functional-requirements)).
2. **Given** a fact of the profile, **When** it enters a commit, **Then** the owner has confirmed it, and the confirmation is recorded.
3. **Given** a number in the profile without its source, method or sample size, **When** the build runs, **Then** it fails, naming the file ([004 FR-002](../004-nothing-ships-broken/spec.md#functional-requirements)).
4. **Given** placeholder text left in the profile in either language, **When** the publication build runs, **Then** it fails, naming the file ([004 FR-004](../004-nothing-ships-broken/spec.md#functional-requirements)).
5. **Given** the owner provides a photo, **When** the site is built, **Then** it is a file served by the site itself, with alternative text in each language.
6. **Given** a photo with author, path or location metadata, **When** the gate runs, **Then** it fails, naming the file and the field ([001 FR-003](../001-repository-foundation/spec.md#functional-requirements)).
7. **Given** the owner has not decided on the photo, or decided against it, **When** the profile goes live, **Then** it shows no empty place for one ([005 FR-007](../005-site-layout-desktop-mobile/spec.md#functional-requirements)).

---

### User Story 4 - CronosComex, the real project (Priority: P2)

The assessor opens the CronosComex page and reads the need that gave rise to it, what was built, the decisions made and the results, each number with where it came from. Everything on the page comes from the project's public repository or from the owner; a measure made on simulated data says so next to the number; the demo is only a link.

**Why this priority**: its numbers are the strongest and the most fragile claim on the site (Principle I, Principle II); it comes after the owner's post, which presents the portfolio first.

**Independent Test**: with the owner's confirmed content, build the CronosComex page in both languages and read each number with its provenance and its kind; give a number no declaration of whether it was measured or simulated; mark a number as simulated and read its label; read the record of the owner's confirmation of each fact and each number.

**Acceptance Scenarios**:

1. **Given** the CronosComex page, **When** it loads, **Then** it shows the need, what was built, the decisions and, where there are any, the results ([005 FR-022](../005-site-layout-desktop-mobile/spec.md#functional-requirements), [005 FR-023](../005-site-layout-desktop-mobile/spec.md#functional-requirements)).
2. **Given** a candidate measure the agent raised during planning, **When** the owner has not confirmed it, **Then** it stays off the page.
3. **Given** a number the owner confirmed, with its source, method and sample size, **When** the site is built, **Then** it is published, with its provenance at hand.
4. **Given** a number with no declaration of whether it was measured on real data or on simulated data, **When** the build runs, **Then** it fails, naming the file.
5. **Given** a number declared as measured on simulated data, **When** its page loads, **Then** a label next to it, in the page's language, says it was simulated.
6. **Given** a fact about CronosComex that is neither in its public repository nor given by the owner, **When** the content is written, **Then** it stays off the page (C-04).
7. **Given** the CronosComex demo, **When** the page mentions it, **Then** it is only a link to it (`docs/architecture.md` §4).

---

### User Story 5 - The first real note (Priority: P3)

The reader opens the owner's first note and finds its title, date, subjects, text and the idea drawn step by step; if it is tied to a decision of CronosComex, the note leads to the decision, and the decision leads back to the note.

**Why this priority**: the note shows how the owner thinks and reaches the reader who is not technical; it adds to the projects and the profile, which come first.

**Independent Test**: with the owner's note text in English, translated into Portuguese and reviewed, build the note's page in both languages; read each part and each step's caption with script off; follow the link to the project decision and back; plant a number without provenance in the note.

**Acceptance Scenarios**:

1. **Given** the owner's first note, **When** its page loads, **Then** it shows the title, the date, the subjects, the text and the drawn explanation, in the page's language ([005 FR-025](../005-site-layout-desktop-mobile/spec.md#functional-requirements)).
2. **Given** the note tied to a decision of a project — the portfolio or CronosComex —, **When** the pages are built, **Then** the note links to the decision, and the decision links back to the note, in both languages ([005 FR-026](../005-site-layout-desktop-mobile/spec.md#functional-requirements)).
3. **Given** a number in the note without its source, method or sample size, **When** the build runs, **Then** it fails, naming the file ([004 FR-002](../004-nothing-ships-broken/spec.md#functional-requirements)).
4. **Given** the note's drawn explanation, **When** the Portuguese page and the English page load, **Then** they show the same drawing, each with the captions in its own language.

---

### User Story 6 - The privacy notice, in the owner's words (Priority: P3)

The visitor reads, on the privacy page of [005 FR-046](../005-site-layout-desktop-mobile/spec.md#functional-requirements), what a visit sends and where it goes, in the owner's words and in their language, each fact the same as the [threat model](../../docs/threat-model.md) §2, *Visitor data*, lists.

**Why this priority**: the page exists for the visitor's right to know what happens to their data, and a fact in it that the owner has not confirmed, or that differs from what the site does, would mislead the reader; it adds nothing the assessor comes for, so it follows the content that does.

**Independent Test**: with the owner's notice in English, translated into Portuguese and reviewed, build the site and read the privacy page in both languages; leave placeholder text in it and run the publication build; remove its Portuguese file and build.

**Acceptance Scenarios**:

1. **Given** the owner's privacy notice, **When** the site is built, **Then** the privacy page shows it in both languages, with the same date of its last change.
2. **Given** a fact of the notice, **When** it enters a commit, **Then** the owner has confirmed it against the threat model's *Visitor data*, and the confirmation is recorded.
3. **Given** placeholder text left in the notice in either language, **When** the publication build runs, **Then** it fails, naming the file ([004 FR-004](../004-nothing-ships-broken/spec.md#functional-requirements)).

---

### Edge Cases

- A link to a page of the site differs between the two files of a pair by design: each language has its own prefix and its own route names (`docs/decisions.md`, *Languages and routes*). The pair guard counts it as identical when it leads to the counterpart of the same page; an external link must have the same address in both files, even when the external site has a version in the other language.
- A date is written once per file, in the same form in both; each page shows it in its own language's format, which belongs to the interface, not to the content.
- A number in running text, outside the data fields, is not recognized by any guard ([004 FR-002](../004-nothing-ships-broken/spec.md#functional-requirements)); its form changes with the language — "1,250.5" and "1.250,5" — and the owner's review of each translated part covers it.
- A code block, its comments included, stays in English in both files, so the pair guard asks it to be identical.
- The untranslated-copy check of FR-019 compares the pair as a whole, never field by field: a field that stays in English on purpose, such as the profile's list of tools, never fails it; a paragraph left untranslated inside a translated text passes it, and the owner's review of each part covers it (FR-004). A content item whose whole text stays in English on purpose would fail it; the profile, a project, a note and the privacy notice always hold prose to translate.
- An image's alternative text is text and is translated; the image file is the same in both files.
- The drawing of the drawn explanation is the same file in both languages (`docs/decisions.md`, *Drawn explanation*): a word drawn into it would show in English on the Portuguese page, so the words live in the captions; a name or a technical term, which stays in English in both versions, may appear in the drawing.
- While the Portuguese version of a project or note is being translated, both files carry the draft mark, and the item stays off the published site ([004 FR-006](../004-nothing-ships-broken/spec.md#functional-requirements)); the profile and the privacy notice have no draft mark, so an unfinished one holds placeholder text, which the gate lets through by its escape and the publication build refuses ([004 FR-005](../004-nothing-ships-broken/spec.md#functional-requirements)).
- A note tied to a decision of a project waits for that project's page: while the project is a draft, the gate fails the note's link to it ([004 FR-007](../004-nothing-ships-broken/spec.md#functional-requirements)).
- The portfolio keeps changing after the post: each of its decisions links to the versioned document at the commit the live site was built from, so the page and the document always agree, and each number about the site is counted at build time ([005 FR-036](../005-site-layout-desktop-mobile/spec.md#functional-requirements)), so neither ages on the page; a fact typed in its text ages, and the owner's review of each change covers it.
- The documents the portfolio's page links to are in English (`docs/decisions.md`, *Project language*); the Portuguese page links to them as they are, with the same address as the English page (FR-003).
- The repository goes public once its guards are in place (C-06), before the owner's post. The gate's link check reads only the links inside the site ([002 FR-007](../002-commit-to-production/spec.md#functional-requirements)), so a link from the page to a document of the repository gets its own check against the repository's files at the build's commit (FR-021), with no network. Every merge to the main branch triggers a publication, so the links follow the structure at each one; when a publication fails, as with placeholder text (R-01), the live site keeps leading to the files of its own commit, which still exist.
- A measure the owner made on simulated data, such as aging simulated over the repository, is a number like any other, with its source, method and sample size, and its label says it was simulated (Principle II).
- A fact the agent could only know from outside CronosComex's public repository — a private repository, a client's data, a conversation — stays off the page unless the owner gives it (C-04).
- The real content may break a layout the sample content did not, such as a long word or a long name on the phone; the checks of feature 005 under each device profile catch it, and the owner's look on the phone closes it ([005 FR-017](../005-site-layout-desktop-mobile/spec.md#functional-requirements), [005 FR-045](../005-site-layout-desktop-mobile/spec.md#functional-requirements)).
- The real content does not arrive: the content items stay blocked and visible, and the site stays without them (R-01).

## Requirements *(mandatory)*

### Functional Requirements

**Every content item, in a guarded language pair**

- **FR-001**: Every content item — each project, each note, the profile and the privacy notice — MUST exist as a language pair: one file in Portuguese (pt-br) and one in English (en), with the same identifier (`docs/decisions.md`, *Translation guards*). The build MUST fail a content file in either language without its counterpart, naming the file. This feature delivers the pair guards that [005 FR-001](../005-site-layout-desktop-mobile/spec.md#functional-requirements) leaves to it.
- **FR-002**: For each pair, everything that is not text MUST be identical in both files: each number with its source, its method, its sample size and its kind (FR-011); each date; each link; each image file; each code block; each mention of a decision and each decision's identifier; and the draft mark (Principle I; `docs/decisions.md`, *Translation guards*). The build MUST fail a pair that differs in any of them, naming both files and the field.
- **FR-003**: A link to a page of the site MUST count as identical when the link in each file leads to the counterpart of the same page in that file's language; every other link MUST have the same address in both files.
- **FR-004**: The owner MUST write each content item in English, and the owner and the agent MUST translate it into Portuguese in the working session, part by part, with the owner reviewing each part by eye before it enters a commit (`docs/decisions.md`, *Translation*). The translation MUST change only the body and the text fields — never a number, a source, a method, a sample size, a date, a link, a code block or a field key —, and code, technical terms, names and quotes MUST stay in English in both versions. No translation MUST happen in the browser or at build time, and no translation skill, subagent or service enters (`docs/architecture.md` §4).
- **FR-019**: The build MUST fail a pair whose whole text — the body and every text field, without the code blocks, and ignoring whitespace — is identical in both files, naming both files, so that an untranslated copy never goes live as the Portuguese version. The check MUST compare the pair as a whole, never field by field or paragraph by paragraph: a field or a paragraph that stays in English on purpose passes while any other part of the item was translated.
- **FR-024**: Every date in the content MUST be written in its ISO 8601 form: every value read as a date, a note's `date` and the privacy notice's `updated` among them, as `YYYY-MM-DD`, and the profile's `experience[].start`, `experience[].end` and `education[].end` as `YYYY-MM`. The pair guard MUST read the form from each date's written text, since a value read as a date no longer shows how it was written, and the build MUST fail a date in another form, naming the file, the field and the line.
- **FR-005**: The pair guards MUST be proven on sample pairs kept apart from the site's content, which no build publishes, as [004 FR-009](../004-nothing-ships-broken/spec.md#functional-requirements) sets for the other content guards (Principle II).

**The portfolio, as a project**

- **FR-020**: The portfolio itself MUST be a published project, with its own page presenting the need that gave rise to it, what was built, the decisions made and the results ([005 FR-022](../005-site-layout-desktop-mobile/spec.md#functional-requirements), [005 FR-023](../005-site-layout-desktop-mobile/spec.md#functional-requirements)), from content the owner gives, each fact confirmed by the owner before the commit that brings it (C-03). Its decisions MUST show how the site is specified and built: the constitution, the specs, the ADRs, the quality gate and the path from a commit to the live site. Each number about the site MUST be one of the site's own numbers, counted at build time ([005 FR-036](../005-site-layout-desktop-mobile/spec.md#functional-requirements)).
- **FR-021**: Each decision on the portfolio's page MUST link to the versioned document that records it in the public repository (C-06), and every fact about the portfolio MUST come from the repository or from the owner. Each link to a document of the repository MUST lead to it at the exact commit the build runs from, never at a branch, so that the live site always leads to the documents as they were when it was built, even when a later publication fails and the live site stays on the previous one. A link to a document of the repository MUST name a file that exists at that commit: the gate and the publication build MUST fail one that does not, naming the page and the link, by reading the repository's own files, with no network.
- **FR-022**: The portfolio's page MUST name the infrastructure only as "the server", with no address, machine name or network, as the versioned roles do ([002 FR-032](../002-commit-to-production/spec.md#functional-requirements)); a private-network address in it fails the gate ([001 FR-003](../001-repository-foundation/spec.md#functional-requirements)), and the owner's review covers the rest.
- **FR-023**: Each content item MUST go live once the owner approves it (FR-016), with no item waiting for another. The owner's post of the site on LinkedIn MUST wait only for the portfolio's project page, live in both languages and approved; the CronosComex page, the note and the owner's further projects come after it, each when ready.

**The profile**

- **FR-006**: The profile MUST hold the owner's facts — the focus, the tools, the experience, the education and the hiring conditions of [005 FR-029](../005-site-layout-desktop-mobile/spec.md#functional-requirements), and the hero's presentation of the owner, which belongs to the profile —, each given by the owner and confirmed by the owner before the commit that brings it (C-03). The agent MUST NOT write a fact of the profile the owner did not give.
- **FR-007**: The photo MUST enter only if the owner provides it and decides that it enters, after seeing the profile in the development environment (`docs/decisions.md`, *Photo*; Principle VII); the profile MUST NOT wait for it, and the photo MAY enter in a later change. If it enters, it MUST be a file served by the site itself, with alternative text in each language ([004 FR-008](../004-nothing-ships-broken/spec.md#functional-requirements)) and without author, path or location metadata ([001 FR-003](../001-repository-foundation/spec.md#functional-requirements)); its place and form on the page are the owner's (Principle VII).

**CronosComex, the real project**

- **FR-008**: The CronosComex page MUST present the need that gave rise to it, what was built, the decisions made and, where there are any, the results ([005 FR-022](../005-site-layout-desktop-mobile/spec.md#functional-requirements), [005 FR-023](../005-site-layout-desktop-mobile/spec.md#functional-requirements)), from content the owner gave or confirmed.
- **FR-009**: The agent MUST read CronosComex's code only through its public repository, and every number about CronosComex MUST come from the owner (C-04). A fact that is neither in the public repository nor given by the owner MUST stay off the page.
- **FR-010**: A candidate measure the agent raised during planning MUST enter only after the owner confirms it, with its source, its method and its sample size (Principle I); without the confirmation, it stays off the page.
- **FR-011**: Every number in the content MUST declare its kind: measured on real data, or measured on simulated data. The schema MUST require the declaration, and the build MUST fail a number without it, naming the file. A number declared as simulated MUST show, next to it, a label in the page's language that says it was simulated (Principle II).
- **FR-012**: The CronosComex demo MUST appear on the site only as a link to it (`docs/architecture.md` §4).

**The first real note**

- **FR-013**: The owner's first note MUST enter with its title, date, subjects, text and drawn explanation ([005 FR-025](../005-site-layout-desktop-mobile/spec.md#functional-requirements), [005 FR-027](../005-site-layout-desktop-mobile/spec.md#functional-requirements)) and, where it is tied to a decision of a project, with the mention of that decision ([005 FR-026](../005-site-layout-desktop-mobile/spec.md#functional-requirements)).
- **FR-014**: The drawing of the drawn explanation MUST be the same file in both languages (`docs/decisions.md`, *Drawn explanation*), with no word in it other than names and technical terms, which stay in English; the captions of the steps MUST live in each language's content.

**The privacy notice**

- **FR-026**: The privacy notice MUST hold the owner's text, given in English and translated as FR-004 sets. What a visit sends, where it goes, for how long and who controls it MUST be the same as the [threat model](../../docs/threat-model.md) §2, *Visitor data*, lists; what each is for and how to reach the owner, which the table does not list, are the owner's. Each fact MUST be confirmed by the owner before the commit that brings it (C-03; [005 FR-046](../005-site-layout-desktop-mobile/spec.md#functional-requirements)).

**The owner's input, confirmation and approval**

- **FR-015**: Each content item — the portfolio's project page, the profile, the CronosComex page, the first note and the privacy notice — MUST stay blocked until its input arrives from the owner: the portfolio's text; the profile's text, with no wait for the photo (FR-007); the confirmation of the CronosComex content and of each of its numbers; the note's text; and the privacy notice's text, each fact confirmed (C-03). While one is blocked, the execution MUST move on through the others (Principle VIII).
- **FR-016**: Each content item MUST close only with the owner's approval of its pages, in both languages, first on the computer and right after on the phone, as [005 FR-020](../005-site-layout-desktop-mobile/spec.md#functional-requirements) sets for every visual part; the approval MUST cover the facts confirmed (FR-006, FR-009, FR-010, FR-020, FR-026) and the Portuguese translation reviewed (FR-004).

**The gate and the records**

- **FR-017**: Every check this feature adds MUST enter the one gate command ([001 FR-001](../001-repository-foundation/spec.md#functional-requirements)) and run on the owner's machine and in CI ([002 FR-010](../002-commit-to-production/spec.md#functional-requirements)); those that need no network MUST also run in the pre-commit hook ([001 FR-002](../001-repository-foundation/spec.md#functional-requirements)); the build's checks MUST also fail the publication build ([002 FR-028](../002-commit-to-production/spec.md#functional-requirements)); none MUST be downgraded to a warning (Principle IV).
- **FR-018**: Every scenario proven outside the gate's own tests — each owner confirmation of FR-006, FR-009, FR-010, FR-020 and FR-026 and each owner approval of FR-016 — MUST be recorded with the step taken, its result and its date, versioned in this feature's folder, as [005 FR-044](../005-site-layout-desktop-mobile/spec.md#functional-requirements) sets.
- **FR-025**: The gate MUST fail when `npm ls yaml` resolves more than one version of `yaml`, naming the versions, so that the pair guard and the generator read the content with the same code (`ADR-0015`).

### Key Entities

- **Content item**: a project — the portfolio itself, CronosComex —, a note, the profile or the privacy notice, written by the owner, existing as a language pair.
- **Language pair**: the Portuguese file and the English file of one content item, with the same identifier; they differ only in the body and the text fields.
- **Number**: a published number, with its source, method, sample size and kind — measured on real data or on simulated data —, identical in both files of its pair.
- **Candidate measure**: a number the agent raised during planning, which becomes a published number only with the owner's confirmation.
- **Photo**: the owner's picture, if the owner provides it, served by the site itself, without author, path or location metadata, with alternative text in each language.
- **Owner confirmation**: a fact or a number of a content item, confirmed by the owner before the commit that brings it, with the date.
- **Owner approval**: a content item's pages, in both languages, approved by the owner on the computer and on the phone in the same pass, with the date.
- **Verification record**: a confirmation or an approval, with the step, its result and its date, in the place FR-018 sets.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of the content items exist in both languages, and 0 pairs differ in a number, a source, a method, a sample size, a kind, a date, a link, an image file, a code block, a decision mention or the draft mark, and 0 pairs hold the same whole text in both files.
- **SC-002**: 100% of the forbidden sample pairs of this feature fail the build, naming the files and the field; 100% of the allowed sample pairs pass.
- **SC-003**: At the first publication with the real content, 100% of the published numbers carry their source, method, sample size and kind, and 0 numbers measured on simulated data appear without their label.
- **SC-004**: 100% of the facts of the portfolio's project page, of the profile, of the CronosComex page and of the privacy notice, and 100% of the CronosComex numbers, have the owner's confirmation recorded; 0 candidate measures appear without it.
- **SC-005**: 100% of the content items close with the owner's approval on the computer and on the phone, in both languages, in the same pass, and each approval is recorded.
- **SC-006**: A visitor reaches, in each language, the portfolio's project page, the profile, the CronosComex page, the first note and the privacy page, and reads in both the same numbers, dates and links.
- **SC-007**: When the owner posts the site on LinkedIn, the portfolio's project page is live in both languages with the owner's approval recorded, and 100% of its links to documents of the repository lead to a file that exists in it.

## Assumptions

- The owner is the only editor and holds every account involved (C-01, C-02); the agent is Claude Code, under the permissions of feature 001.
- Features 001 to 005 are implemented: the gate and its guards, the path to production, the server, the content guards of feature 004 — the number with provenance, the placeholder text, the draft mark, the alternative text — and the pages of feature 005, with their content schemas and the owner's approved form.
- The owner writes the content in English and gives it in the working session (C-03; `docs/decisions.md`, *Translation*).
- The real projects of this feature are the portfolio itself and CronosComex, and the first real note is the owner's; the owner's further projects and notes enter later as content, under the same guards, with no new requirement.
- Going live and posting are separate moments: each content item goes live once approved, and the owner's LinkedIn post waits only for the portfolio's project page (FR-023); until an item is approved, it stays as a draft or, for the profile and the privacy notice, out of the publication build.
- The declaration of each number's kind (FR-011) is an addition of this spec to the number schema of [004 FR-002](../004-nothing-ships-broken/spec.md#functional-requirements), so that a simulated measure can never pass for a real one in silence; the owner kept it on 2026-11-25.
- Recording each owner confirmation (FR-018) is an addition of this spec, so that C-03 and C-04 leave a trace in the repository; the owner kept it on 2026-11-25.
- An external link keeps the same address in both files, even when the external site has a version in the other language; this is a default of this spec, which the owner kept on 2026-11-25.
- The ISO form of each date, read from its written text (FR-024), and the gate check of a single copy of `yaml` (FR-025) are additions of this spec, so that a date the parser accepts in another form and a second parser beside Astro's never pass in silence; the owner decided them on 2026-11-25.
- **Scope boundary — feature 004**: feature 004 delivers the guards of the number with provenance, the placeholder text, the draft mark and the alternative text; this feature adds the pair guards, the declaration of each number's kind and the real content those guards check. The same draft mark in both files of a pair, which feature 004 left out, is part of FR-002.
- **Scope boundary — feature 005**: feature 005 delivers every page in both languages, the interface text, the language link, the project and note pages, the profile, the drawn explanation and the approval of every visual part; this feature brings the real content into them, with the pair guards [005 FR-001](../005-site-layout-desktop-mobile/spec.md#functional-requirements) leaves to it. The proof of the LinkedIn card, which waits for the real content to go live — the project card with the portfolio's page, the note card with the first note —, stays with [005 FR-040](../005-site-layout-desktop-mobile/spec.md#functional-requirements).
- **Out of scope**: the CronosComex demo, which is another project with its own plan (`docs/architecture.md` §4); a translation skill, subagent or service, and translation in the browser or at build time (`docs/architecture.md` §4; `docs/decisions.md`, *Translation*); a third language; projects and notes beyond the first, which enter as content later.
