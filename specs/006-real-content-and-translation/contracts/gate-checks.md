# Contract: the checks this feature adds to the gate

The gate's interface — modes, output, exit codes, notices — is feature 001's ([its contract](../../001-repository-foundation/contracts/gate-cli.md)), with the site checks of [feature 002](../../002-commit-to-production/contracts/gate-checks.md), [feature 004](../../004-nothing-ships-broken/contracts/gate-checks.md) and [feature 005](../../005-site-layout-desktop-mobile/contracts/gate-checks.md). This feature adds four checks, extends feature 004's `content-schema`, and adds no new kind of line.

## Checks added or extended

| Check | Requirement | full | staged | history | What fails |
|---|---|---|---|---|---|
| `content-pairs` | FR-001 to FR-003, FR-019, FR-024 | yes | yes | no | a content file without its counterpart; a folder that is not a language; a pair differing in a data field, a code block, a link or an image; a site link to another page or in the other language; a pair with the same whole text; a date not written in its form — the rules of [language-pairs.md](language-pairs.md) |
| `repository-links` | FR-021 | yes | yes | no | a link of a generated page into this repository, with `/blob/` or `/tree/`, at a reference other than the build's commit, or to a path missing from the files the build ran from |
| `number-kind` | FR-011 | yes | yes | no | an element with `data-number` without `data-kind`; a `data-kind="simulated"` element without the `simulatedNumber` text of the page's language |
| `yaml-copies` | FR-025 | yes | yes | no | `npm ls yaml` resolving more than one version of `yaml`, so the pair guard and Astro would read the content with different code (ADR-0015) |
| `content-schema` (feature 004's, extended) | FR-011, FR-020, FR-021, FR-007 | yes | yes | no | also: a number without `kind`; the portfolio with a decision without documents, or with `numbers`; `documents` or `ownNumbers` in another project; a photo without alternative text |

None needs the network, so every one also runs in the `pre-commit` hook ([001 FR-002](../../001-repository-foundation/spec.md#functional-requirements)). `content-pairs` runs inside the build command before Astro, and `repository-links` after it, so the publication build fails by itself; in the gate, both report what the run's shared build found, as feature 004's content guards do. `number-kind` and `repository-links` leave out the root page and the redirect pages Astro writes, recognized by the `meta refresh` in their head, as feature 004 decided ([004 research §9](../../004-nothing-ships-broken/research.md)). The files `repository-links` checks a path against are the working tree in full mode and the index export in `--staged` mode ([002 research §3](../../002-commit-to-production/research.md)). `yaml-copies` reads the installed packages in every mode, not the index: a lockfile staged without `npm ci` is checked against the tree installed before it, and CI, which installs from the lockfile with `npm ci`, fails the PR.

## Where each runs

| Check | Build command | Gate |
|---|---|---|
| `content-pairs` | before Astro, over `src/content/` | reports the shared build's result |
| `repository-links` | after Astro, over the build folder | reports the shared build's result |
| `number-kind` | — | over the shared build's pages, with parse5 |
| `yaml-copies` | — | `npm ls yaml --all --json` over the installed packages |
| `content-schema` | the collection sync of the build | reports the shared build's result (feature 004) |

## The build's commit

| Build | `SITE_VERSION` | Commit in a repository link |
|---|---|---|
| publication | set to the release tag | `GITHUB_SHA`; missing or not 40 hexadecimal characters fails the build |
| gate, owner, phone preview | unset | `HEAD`; never published |

## Output

Findings keep feature 001's line. Locations:

| Check | Location of a finding |
|---|---|
| `content-pairs` | `<file>:<line>`, `<file>` or `<folder>` ([language-pairs.md](language-pairs.md), *Findings*) |
| `repository-links` | `<page>` |
| `number-kind` | `<page>` |
| `yaml-copies` | `package-lock.json` |
| `content-schema` | `<file>` (feature 004) |

Examples, with placeholders:

```text
content-pairs  src/content/projects/en/<project>.md  no counterpart at src/content/projects/pt-br/<project>.md
content-pairs  src/content/projects/pt-br/<project>.md:21  numbers[0].sampleSize differs from src/content/projects/en/<project>.md:21
content-pairs  src/content/notes/pt-br/<note>.md:40  body: code block 2 not in src/content/notes/en/<note>.md
content-pairs  src/content/notes/pt-br/<note>.md:12  body: link /en/projects/<project>/ is not in pt-br
content-pairs  src/content/profile/pt-br/profile.md  same text as src/content/profile/en/profile.md: not translated
repository-links  en/<segment>/<project>/index.html  https://github.com/<owner>/sisbodeveloper/blob/main/<path>: not at the build's commit
repository-links  pt-br/<segment>/<project>/index.html  https://github.com/<owner>/sisbodeveloper/blob/<commit>/docs/adr/<old name>.md: no such file
number-kind  pt-br/<segment>/<project>/index.html  simulated number without its label: <value>
yaml-copies  package-lock.json  yaml resolves to more than one version: 2.9.1, <other version>
content-pairs  src/content/notes/en/<note>.md:4  date: 2026-1-5 is not YYYY-MM-DD
```

## Tools it calls

| Tool | How | Pinned by |
|---|---|---|
| `yaml` | `parseDocument` with Astro's options and a `LineCounter`; the values from `toJS()` | ADR-0015 |
| npm | `npm ls yaml --all --json`, read by `yaml-copies` | `docs/decisions.md`, *Versions* |
| parse5 | the Node API, `scriptingEnabled: false`; the fragment parser for HTML written in Markdown | ADR-0007 |
| Node | type stripping, to import `src/i18n/languages.ts`, `src/i18n/routes.ts`, `src/content/text-fields.ts` and `src/site/repository.ts` | `docs/decisions.md`, *Versions* |
| Astro | the shared build, as feature 004 set | ADR-0001 |
