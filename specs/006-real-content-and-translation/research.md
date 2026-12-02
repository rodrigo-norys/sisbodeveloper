# Research: Real content and translation

Phase 0 of [plan.md](plan.md). Each item records the decision, the rationale and the alternatives considered. What an accepted ADR or a line of `docs/decisions.md` decides is cited, not decided again. Inside this feature folder, a bare `FR-NNN` refers to [spec.md](spec.md); other features' requirements are cited as links. Every source was read on 2026-11-25 unless another date is given. "Measured" means a command run on 2026-11-25 in a scratch folder outside the repository, with the machine's Node 22.23.2; the project pins Node 26.13.1 ([001 FR-016](../001-repository-foundation/spec.md#functional-requirements)).

## 1. Versions

- **Decision**: the newest version published at least 7 days before the task pins it, as feature 002 set ([002 research §1](../002-commit-to-production/research.md)). This feature adds one package:

  | Pinned | Version | Published | Cited by |
  |---|---|---|---|
  | `yaml` | 2.9.1 | 2026-09-11 | ADR-0015 |

  From the npm registry: `dist-tags.latest` is `2.9.1`, `next` is a 3.0 prerelease; `"license": "ISC"`; no `dependencies`; `"engines": {"node": ">= 14.6"}`. `astro` 7.4.12 already brings it, through `@astrojs/internal-helpers` 0.13.2 and its `"yaml": "^2.9.1"`.
- **Alternatives considered**: none; the rule is the project's.

## 2. Reading the content outside the generator (FR-001 to FR-003, FR-019)

Decided by ADR-0001 (the guards that read the body text are Node scripts over the content files, run before Astro), ADR-0015 (the YAML reader) and `docs/decisions.md` (*Translation guards*).

- **Decision**: one guard, `tools/content-guards/pairs.mjs`, over `src/content/projects/`, `src/content/notes/`, `src/content/profile/` and `src/content/privacy/`. A Markdown file's frontmatter is the text Astro's own reader captures (`@astrojs/internal-helpers` 0.13.2, `dist/frontmatter.js`): from right after the opening `---` at the top of the file, which may follow a byte order mark or blank lines, to the first line after it that starts with `---` or `+++`; a file opened by `+++` fails, naming it, since Astro reads that one as TOML; a `.yaml` or `.yml` file is all data. The frontmatter is parsed with `parseDocument(source, { customTags: ['timestamp'], merge: true, schema: 'core', lineCounter })`, Astro's options plus a `LineCounter`, and the guard compares the values `toJS()` returns, as Astro does, using the nodes only to find each line and each date's written text — a merge key's fields exist only in those values —, and adds the lines before the opening fence, so each finding names its line in the file (ADR-0015). A parse error fails the guard, naming the file and the line, as the build would.
- **The modules it reads from `src/`**: `src/i18n/languages.ts`, `src/i18n/routes.ts`, `src/content/text-fields.ts` and `src/site/repository.ts`, imported by Node directly. Node "will execute TypeScript files that contains only erasable TypeScript syntax", by default, and type stripping is stable since v25.2.0 ([Modules: TypeScript](https://nodejs.org/docs/latest-v26.x/api/typescript.html)); measured, a module with `as const` and an exported type imported by an `.mjs` file with no flag. So these four modules hold only erasable syntax, import each other with the `.ts` extension — which Astro's base configuration allows, `"allowImportingTsExtensions": true` (`astro` 7.4.12, `tsconfigs/base.json`) — and import nothing from `astro:*`. `tsconfig.json` sets `erasableSyntaxOnly: true`, under which TypeScript fails "enum declarations", "namespaces and modules with runtime code", "parameter properties in classes", "`import =` and `export =`" and "`<prefix>`-style type assertions" ([TSConfig reference](https://www.typescriptlang.org/tsconfig/#erasableSyntaxOnly)), so `astro check` stops what Node could not run.
- **Rationale**: the guard reads the body — its code blocks, its links, the untranslated copy —, so it stays outside the generator (ADR-0001, R-02); reading the four modules, not copies of them, keeps one place for the languages, the routes, the text fields and the repository.
- **Alternatives considered**: comparing inside the content layer, and Astro's own frontmatter reader — both tie the guard to the generator (ADR-0015); a JSON copy of the languages and routes for the guard — two places for one list.

## 3. The pairs (FR-001)

- **Decision**: the identifier of a content file is its path inside `<collection>/<language>/`, as feature 004 set ([004 data model](../004-nothing-ships-broken/data-model.md)). For each identifier, a file must exist under every language of `src/i18n/languages.ts`; a missing one fails, naming the file that exists and the path expected. A folder under a collection that is not a language of the list fails, naming it. The language-neutral folders — `src/content/links/` and `src/content/drawings/` ([005 data model](../005-site-layout-desktop-mobile/data-model.md)) — and files outside the language folders, such as the photo (item 10), are not content of a pair.
- **Drafts included**: a draft pair is still a pair, so an English file committed alone, or a Portuguese file that is an untranslated copy, fails even as a draft; the translation enters part by part, each reviewed, before the commit (FR-004; item 14).

## 4. What is text, and what must be identical (FR-002)

- **Decision**: one table, `src/content/text-fields.ts`, lists per collection the fields that are text — free to differ between the two files —; every other field must be identical. The table:

  | Collection | Text fields |
  |---|---|
  | `projects` | `title`, `description`, `need`, `built`, `decisions[].title`, `decisions[].text`, `images[].alt` |
  | `notes` | `title`, `description`, `subjects[]`, `explanation.steps[].caption`, `images[].alt`, the body |
  | `privacy` | `title`, `description`, the body |
  | `profile` | `focus`, `tools[]`, `experience[].title`, `experience[].organization`, `experience[].summary`, `education[].title`, `education[].institution`, `hiring.city`, `hiring.country`, `hiring.availability`, `hiring.formats[]`, `photo.alt`, `images[].alt` |

  Every field the table does not list — each number's `value`, `unit`, `source`, `method`, `sampleSize` and `kind`; a note's `date` and the privacy notice's `updated`, `experience[].start`, `experience[].end`, `education[].end`; `order`; `draft`; `decisions[].id` and a note's `decisions`; `explanation.drawing`; `images[].src` and `photo.src`; `hiring.timeZone`; a project's `repository`, `documents` and `ownNumbers` (item 8) — is compared as data: scalars by value, a date by its time, a map key by key, a list item by item and in order, so a number moved, added or removed fails. A list the table marks as text, such as `subjects[]`, is free in length and order.
- **Fail closed**: a field added to a schema and not to the table must be identical, so a forgotten text field fails the pair the first time it is translated, naming it; it never lets a number differ in silence. A site test walks each collection's schema, as feature 004's test of numeric fields does ([004 research §2](../004-nothing-ships-broken/research.md)), and fails a table entry that names no string field of it.
- **Source, method and unit stay in English**: the translation never changes a source, a method or a sample (FR-004; `docs/decisions.md`, *Translation*), so they are compared as data. The unit is part of the number, written as a symbol or a term that stays in English in both versions.
- **The written form of a date** (FR-024): with Astro's options, `2026-1-5` comes back as the date 2026-01-05 and `20/11/2026` as a string (`yaml` 2.9.1, tested on 2026-11-25 on Node 22.23.2 and on Node 26.13.1); once a value is a date, neither the schema nor the comparison of the pair sees how it was written. So the guard reads, from its node, the written text of every value read as a date — a note's `date` and the privacy notice's `updated` among them —, and of the profile's months — the profile's `experience[].start`, `experience[].end` and `education[].end` —, and fails a value read as a date that is not `YYYY-MM-DD`, or a month of the profile that is not `YYYY-MM`, naming the file, the field and the line: `<file>:<line>  <field>: <text> is not <form>`. The form shown on each page belongs to the interface (spec, *Edge Cases*).
- **A finding**: `<file>:<line>  <field>  differs from <counterpart>:<line>`, with the field as a path, such as `numbers[2].source` or `decisions[1].id`; a field present in one file only names the file that lacks it.
- **Alternatives considered**: a table of the non-text fields — a field forgotten there would be free to differ, the opposite of Principle I; deriving the table from the Zod schema — the schema lives in `src/content.config.ts`, which imports `astro:content` and does not run outside the generator (item 2).

## 5. Inside the Markdown (FR-002, FR-003)

- **Decision**: the body and every text field are read by one module, `tools/content-guards/markdown-parts.mjs`, shared with feature 004's `markdown-images`, which already reads the fenced code ([004 research §6](../004-nothing-ships-broken/research.md)). It returns:
  - **the code blocks**: each fenced block — opened by three or more backticks or tildes, closed by the same character at least as many times —, with its info string and its content, in order;
  - **the links**: the destination of each inline link `[…](…)`, each reference definition `[…]: …`, each autolink `<https://…>`, each bare `https://` address in the text, and each `href` of an `<a>` written in the Markdown, read with parse5's fragment parser, as feature 004 reads an `<img>`;
  - **the images**: the source of each `![…](…)`, each reference image, and each `src` of an `<img>` written in the Markdown;

  all outside the code blocks, a link inside code being code. The code blocks of a field or of the body must be identical in both files, in order; the links and the images, as a multiset, since a translated sentence may move a link inside its paragraph. No Markdown parser: these patterns are the ones feature 004 already reads without one.
- **A link to a page of the site** (FR-003): an address starting with `/` or with `https://sisbodeveloper.com.br/` is read through the route table — `/<language>/` is the home, `/<language>/<segment>/<id>/` a project or a note, `/<language>/<privacy segment>/` the privacy page, `/<language>/404/` the "not found" page —, giving the page's kind, its identifier and the fragment. A link of the Portuguese file must start with `/pt-br/`, one of the English file with `/en/`, each with its own language's segment, and both must give the same kind, identifier and fragment; a decision's fragment is its identifier, the same in both languages ([005 FR-022](../005-site-layout-desktop-mobile/spec.md#functional-requirements)). A site address the route table does not read is compared as it is. Every other link must have the same address in both files (spec, *Assumptions*).
- **Numbers in the text** are not read: the guard of numbers reads the data fields only ([004 FR-002](../004-nothing-ships-broken/spec.md#functional-requirements)), and "1,250.5" and "1.250,5" are the same number in two languages; the owner's review of each translated part covers them (spec, *Edge Cases*).

## 6. The untranslated copy (FR-019)

- **Decision**: for each pair, the guard builds the item's whole text in each file — every text field of item 4's table, in the table's order, then the body —, removes the code blocks and the destination of each link and image, keeping the words of a link, and removes every whitespace character; when both are equal, it fails, naming both files: `<file>  same text as <counterpart>: not translated`.
- **Rationale**: the spec compares the pair as a whole, never field by field (FR-019), so a field that stays in English on purpose, such as `tools[]`, never fails; removing the destinations keeps a copy whose internal links were changed to the other language from passing as a translation. A paragraph left untranslated inside a translated text passes, and the owner's review covers it.
- **Alternatives considered**: a share of identical paragraphs — a threshold the spec does not set, which would fail a short note of names and code.

## 7. The kind of each number (FR-011)

- **Decision**: feature 004's number with provenance gains `kind: z.enum(['real', 'simulated'])`, required, so the schema fails a number without it and the build names the file, through feature 004's `content-schema` ([004 data model](../004-nothing-ships-broken/data-model.md)). The component that shows a number with its provenance marks it with `data-number` and `data-kind`, and writes, next to a simulated number, the interface text `simulatedNumber`, in the page's language, from `src/i18n/interface-text.ts` ([005 research §3](../005-site-layout-desktop-mobile/research.md)); its words and its form are the owner's (Principle VII).
- **The check**: `number-kind` reads every generated page with parse5 and fails an element with `data-number` without `data-kind`, or with `data-kind="simulated"` that does not hold the `simulatedNumber` text of the page's language, naming the page and the number. It runs on the real content in every gate and build, not only on samples, so the first publication shows every label (SC-003).
- **The site's own numbers**: counted from the repository at build time ([005 FR-036](../005-site-layout-desktop-mobile/spec.md#functional-requirements)), they are measured on real data, and the component marks them `real`.
- **Alternatives considered**: a boolean `simulated` with a default of `false` — a number without the field would pass as real, the silence Principle II forbids.

## 8. The portfolio, as a project (FR-020, FR-022)

- **Decision**: the portfolio is a project like any other, a pair of files in `src/content/projects/`, with its identifier chosen by the owner, since it is part of its address (`docs/decisions.md`, *Languages and routes*). A project gains three optional fields:
  - `repository`: the `https:` address of the project's public repository;
  - `documents`, inside each decision: a list of paths in this repository, each leading to the versioned document that records the decision (item 9);
  - `ownNumbers`: a list of the site's own numbers — `tests`, `checks`, `pages` — shown in the results block with their provenance ([005 data model](../005-site-layout-desktop-mobile/data-model.md), *Site's own number*).

  `src/site/repository.ts` holds this repository's address once. The schema ties the three together: a project whose `repository` is this repository's address — the portfolio — must give each decision at least one document, and must have no `numbers`, since every number about the site is one of its own, counted at build time (FR-020); `documents` and `ownNumbers` are refused in any other project, naming the file.
- **Identifiers in the text**: feature 004's `exposed-code` fails an identifier of the plan — `FR-NNN`, `SC-NNN`, `TNNN`, `C-NN`, `R-NN`, `ADR-NNNN` — shown as text outside a code element ([004 research §8](../004-nothing-ships-broken/research.md)), so the portfolio's text writes one, such as an ADR's number, as inline code, and the component writes each document link's text inside `<code>`; the link's form is the owner's.
- **The server's name** (FR-022): the page names the infrastructure only as "the server"; feature 001's sensitive-data guard fails a private-network address in the content files, naming the file and the line (`docs/decisions.md`, *Sensitive-data guard*), and the owner's review covers a machine's name or a network's, which no pattern recognizes.
- **Alternatives considered**: links to the documents written by hand in the Markdown — the owner cannot write the commit of a publication that does not exist yet (item 9); a boolean marking the portfolio — the repository's address says the same and also serves CronosComex.

## 9. Links at the build's commit (FR-021)

- **Decision**: a document's link is `https://github.com/<owner>/sisbodeveloper/blob/<commit>/<path>`, written by the component from the decision's `documents`, a fragment kept. The commit comes from `src/site/repository.ts`:
  - **the publication build**, the one with `SITE_VERSION` set ([002 research §2](../002-commit-to-production/research.md)), reads `GITHUB_SHA` and fails without a 40-character hexadecimal value. For `push`, GitHub sets it to the "Tip commit pushed to the ref", and for `workflow_dispatch` to the "Last commit on the `GITHUB_REF` branch or tag" ([events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)); `actions/checkout` checks out, by default, "the reference or SHA for that event" ([actions/checkout README](https://github.com/actions/checkout)), so the files the build reads are the files of that commit;
  - **every other build** — the gate's, the owner's, the phone preview — writes `HEAD`; it is never published.
- **The guard**: `tools/content-guards/repository-links.mjs`, run by the build command after Astro, as feature 004's page guard of placeholder text is (`docs/decisions.md`, *Guards outside the generator*), reads every generated page with parse5 and, for each link into this repository whose path holds `/blob/` or `/tree/`, fails a reference other than the build's commit, and a path that does not exist in the files the build ran from — the working tree, or the index export in `--staged` mode ([002 research §3](../002-commit-to-production/research.md)) —, naming the page and the link. A link to the repository's home, its releases or its other pages is not a document and passes. It reads no network.
- **Rationale**: the build reads the files of its own commit, so a path that exists there exists at the commit the link names (SC-007); a later publication that fails leaves the live site on its own commit, whose files GitHub keeps (spec, *Edge Cases*). A link written by hand to a branch, such as `/blob/main/`, fails, which keeps every link to a document pinned.
- **Alternatives considered**: the release tag in the link — the spec names the commit, and the tag exists only after the build; checking the links on GitHub — the network, which the `pre-commit` hook does not use.

## 10. The profile and the photo (FR-006, FR-007)

- **Decision**: the profile keeps feature 005's fields ([005 data model](../005-site-layout-desktop-mobile/data-model.md), *Profile*); the hero presents it and holds nothing of its own ([005 FR-031](../005-site-layout-desktop-mobile/spec.md#functional-requirements)). It gains one optional field, `photo: { src: image(), alt }`, with `alt` trimmed and non-empty, as every content image ([004 research §2](../004-nothing-ships-broken/research.md)). The file lives in `src/content/profile/`, outside the language folders, so both languages point to the same file (item 3).
- **The metadata**: feature 001's sensitive-data guard reads each image's metadata through ExifTool and fails an author, a path or a location, naming the file and the field (`docs/decisions.md`, *Sensitive-data guard*; ADR-0012); the photo goes through it as any versioned image.
- **No empty place**: without `photo`, the profile renders no element for it; a site test builds the profile with and without it (FR-007; [005 FR-007](../005-site-layout-desktop-mobile/spec.md#functional-requirements)). Where and how it shows is the owner's, decided on the development environment (Principle VII).
- **Going live**: the profile has no draft mark, and feature 005 renders neither the hero nor the profile without a published profile ([005 tasks](../005-site-layout-desktop-mobile/tasks.md), T076), so the profile files enter the main branch only with the owner's approval; with placeholder text left in them, the publication build fails ([004 FR-004](../004-nothing-ships-broken/spec.md#functional-requirements)), and no other item would go live while it does (item 13).

## 11. CronosComex (FR-008 to FR-012)

- **Decision**: the agent reads CronosComex's code only through its public repository (C-04), in a shallow clone into `.tools/cronoscomex/`, which git ignores ([001 plan](../001-repository-foundation/plan.md)); the clone and its update are asked of the owner each time (item 16). Each fact the page states comes from that repository or from the owner, and each number from the owner (FR-009); the candidate measures the agent raised during planning stay outside the repository and off the page until the owner confirms each, with its source, its method, its sample size and its kind (FR-010, FR-011), and each confirmation is recorded (item 13).
- **The demo** (FR-012): a link, in the text or in a decision. The content security policy has no `frame-src` nor `child-src`, so a frame falls back to `default-src 'self'` — "`frame-src` Return << `frame-src`, `child-src`, `default-src` >>" ([CSP3 §6.8.3](https://www.w3.org/TR/CSP3/#directive-fallback-list)) —, and feature 004's `csp-browser` fails the violation on any page that embeds another site ([004 contract](../004-nothing-ships-broken/contracts/content-security-policy.md)). An image the page shows is served by the site, for the same reason, through `img-src`.

## 12. The first note (FR-013, FR-014)

- **Decision**: feature 005's note, with its drawn explanation ([005 research §18](../005-site-layout-desktop-mobile/research.md)): the drawing, `src/content/drawings/<drawing>.svg`, is language-neutral and shared by both files of the pair, and each step's caption is a text field of each file (item 4). Feature 005's `drawings` check already fails a `<text>` in a drawing, which is stricter than FR-014: a name or a technical term that the owner wants in the drawing is drawn as shapes, or the drawing becomes per language with a change to 005 research §18.
- **Tied to a decision**: the mention, `<project id>/<decision id>`, is data, identical in both files (item 4), and feature 005 builds the link both ways ([005 FR-026](../005-site-layout-desktop-mobile/spec.md#functional-requirements)); while the project is a draft, feature 004's `drafts` fails the note's link to it ([004 FR-007](../004-nothing-ships-broken/spec.md#functional-requirements)).

## 13. The owner's input, confirmation, approval and going live (FR-015, FR-016, FR-018, FR-023)

- **Blocked until the input arrives**: each content item's task waits for its input — the portfolio's text; the profile's text; the confirmation of the CronosComex content and of each of its numbers; the note's text; the privacy notice's text, each fact confirmed —, marked as blocked, with the question recorded, while the others move on (Principle VIII; C-03).
- **The records**: [verification.md](verification.md) holds one line per confirmation — the date, the item, the fact or the number, where it came from (the owner, or a path of CronosComex's public repository) — written before the commit that brings it, and one line per approval — the date, the item, the computer step, the phone step and the translation reviewed —, closing only with both steps, as feature 005 set ([005 research §16](../005-site-layout-desktop-mobile/research.md)). Nothing in it names the server or an address of the local network.
- **One item at a time**: the guards of this feature merge first, in a PR of their own, with no content; then each item merges in its own PR once approved, the portfolio's page first, so the owner can post as soon as it is live (FR-023). Merges into the main branch are by squash, and each one publishes ([002 FR-028](../002-commit-to-production/spec.md#functional-requirements)); after each, the owner creates this feature's branch again from the up-to-date main branch and binds it to this folder with `tools/branch-guard/guard.sh bind specs/006-real-content-and-translation`, since only a branch bound to this feature writes in it (`tools/branch-guard/README.md`).
- **Before the post** (SC-007): with the portfolio's page live, the owner opens it in both languages and follows each document link; the agent records the live version, the approval line and the result in [verification.md](verification.md), *Proofs*. The proof of the LinkedIn card stays with [005 FR-040](../005-site-layout-desktop-mobile/spec.md#functional-requirements).

## 14. The translation, in the working session (FR-004)

- **Decision**: no tool, skill, subagent or service (`docs/architecture.md` §4; `docs/decisions.md`, *Translation*). The owner gives the English file; the agent writes the Portuguese counterpart part by part — a field, a paragraph, a caption —, changing only the text fields of item 4 and the body's prose, never a code block, a link's address or a field key; the owner reads each part on the screen and approves or corrects it before the next. Code, technical terms, names and quotes stay in English. While the translation runs, a project or a note carries `draft: true` in both files; the pair guard runs at each commit, so a part written in the wrong field fails at once.

## 15. The gate (FR-017)

- **Decision**: four checks, none needing the network, so each runs in the `pre-commit` hook too ([contracts/gate-checks.md](contracts/gate-checks.md)). `content-pairs` and `repository-links` run inside the build command — before and after Astro —, so the publication build fails by itself, and the gate reports what the run's shared build found, as feature 004's content guards do ([004 contract](../004-nothing-ships-broken/contracts/gate-checks.md)); `number-kind` reads the shared build's pages; `yaml-copies` runs `npm ls yaml` and fails when it resolves more than one version, so the pair guard and Astro run the same code — `@astrojs/internal-helpers`, which `astro` 7.4.12 asks for at `^0.13.2`, may raise its `yaml` range in a minor or patch version, which arrives in Dependabot's grouped PR (`docs/decisions.md`, *GitHub*; ADR-0015; FR-025). No browser check is added, so the gate's time is not measured again.

## 16. The agent's permissions

- **Decision**: the agent's settings of feature 001 (`.claude/settings.json`) gain a rule for the shallow clone of CronosComex's public repository into `.tools/cronoscomex/` and its update, starting from asking, with the reason C-04 gives; `github.com` is already in the sandbox's network list ([001 research §11](../001-repository-foundation/research.md)).

## 17. What the facts changed outside the spec

- **ADR-0015**: the pair guard needed a YAML reader, which is a new dependency (Principle V); `docs/constraints.md` and `docs/decisions.md`, *Translation guards*, cite it, and that entry says where the guard runs.
- **`tsconfig.json`**: `erasableSyntaxOnly: true` (item 2).
- **Feature 004's number**: gains `kind` (FR-011; spec, *Assumptions*); feature 004's research describes its own state and is not changed.
- **Feature 004's `markdown-images`**: reads the fenced code through `tools/content-guards/markdown-parts.mjs` (item 5).

## 18. The privacy notice (FR-026)

- **Decision**: the privacy notice of [005 FR-046](../005-site-layout-desktop-mobile/spec.md#functional-requirements) is a content item of this feature, a language pair like the profile: the owner gives its text in English, confirms what a visit sends, where it goes, for how long and who controls it against the [threat model](../../docs/threat-model.md) §2, *Visitor data*, and what each is for and how to reach the owner, which the table does not list, by the owner's word alone; and the owner and the agent translate it part by part (spec, *Clarifications*, 2026-11-29). Its text fields are `title`, `description` and the body; `updated` is data, the same in both files (item 4).
- **Why the threat model is the reference**: it lists what a visit sends, where it goes and for how long, each row pointing to the requirement or the ADR that sets it; a notice that says something else misleads the visitor. When a row of *Visitor data* changes, the notice changes with it, in the same pull request.
- **Like the profile**: it has no draft mark, so it is translated and approved on the feature branch and goes live in its own pull request, as the profile does (item 13).

## Sources read for this plan

- npm registry: `yaml`, `js-yaml`, `astro` 7.4.12, `@astrojs/internal-helpers` 0.13.2, `@astrojs/markdown-satteri` 0.4.10; the source of `astro` 7.4.12 (`dist/content/content-layer.js`, `dist/content/utils.js`, `dist/markdown/index.js`, `tsconfigs/base.json`, `package.json`) and of `@astrojs/internal-helpers` 0.13.2 (`dist/yaml.js`, `dist/frontmatter.js`).
- [yaml documentation](https://eemeli.org/yaml/) (`parseDocument`, options, `LineCounter`); [Node.js 26, Modules: TypeScript](https://nodejs.org/docs/latest-v26.x/api/typescript.html); [TSConfig reference, `erasableSyntaxOnly`](https://www.typescriptlang.org/tsconfig/#erasableSyntaxOnly).
- GitHub: [events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows) (`push`, `workflow_dispatch`), [variables reference](https://docs.github.com/en/actions/reference/workflows-and-actions/variables) (`GITHUB_SHA`), [actions/checkout README](https://github.com/actions/checkout) (`ref`).
- [CSP3 §6.8.3](https://www.w3.org/TR/CSP3/#directive-fallback-list), the fetch directive fallback list.
- For item 18, on 2026-11-29: the project's own [`docs/threat-model.md`](../../docs/threat-model.md) §2, *Visitor data*, and [005 research §28](../005-site-layout-desktop-mobile/research.md), with the LGPD's art. 9º read there.
