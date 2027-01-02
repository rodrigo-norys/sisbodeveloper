# Architecture — sisbodeveloper

The architecture overview of the site. Each consequential decision has its own ADR in [`adr/`](adr/); this document gives the context, the parts and how they work together, and is meant to be read from start to end. The records it points to are consulted, not read: the constraints and dependencies in [constraints.md](constraints.md), the ADR index and the decisions too small for an ADR in [decisions.md](decisions.md), and the risks in [risks.md](risks.md). Each feature's `plan.md`, in `specs/`, cites them.

> **The site is moving to Cloudflare Workers** ([ADR-0022](adr/0022-host-the-site-on-cloudflare-workers.md), [ADR-0023](adr/0023-publish-from-github-actions-with-a-token-for-one-worker.md)). Until the move is done, what this document says about the server and the publication describes what serves the site today, not what new work follows.

## 1. Context

A static portfolio site, in Portuguese and English, written and maintained by a single person, Rodrigo Norys, for an indefinite time. Visitors are expected to be people who assess technical profiles, arriving mostly through the link in a LinkedIn post, often on a phone. All content is born in the repository, which goes public once the guards are in place (`C-06`); the worst possible damage is publishing something false or provisional in front of whoever is assessing. The visit volume is unknown until the first post, which is why the visit count exists ([003 FR-019](../specs/003-hardened-monitored-server/spec.md#functional-requirements)).

## 2. Constraints

The constraints (`C-NN`) and the dependencies outside the project's control are in [constraints.md](constraints.md).

## 3. Quality priorities

Vocabulary of **ISO/IEC 25010:2023**, nine characteristics.

**The three this system treats as priorities:**

| Characteristic | What it means **in this** business | Measure |
|---|---|---|
| Functional suitability | Nothing goes live wrong: a number without provenance, placeholder text, a draft, an image without alternative text, exposed code | The publication build fails on a number without provenance, placeholder text or an image without alternative text, and leaves drafts out; the gate fails a draft's page and exposed code ([004 FR-002](../specs/004-nothing-ships-broken/spec.md#functional-requirements), [004 FR-004](../specs/004-nothing-ships-broken/spec.md#functional-requirements), [004 FR-006](../specs/004-nothing-ships-broken/spec.md#functional-requirements) to [004 FR-008](../specs/004-nothing-ships-broken/spec.md#functional-requirements) and [004 FR-010](../specs/004-nothing-ships-broken/spec.md#functional-requirements)) |
| Interaction capability | Any reader reaches the content: on a phone, by keyboard, by screen reader, by an agent that does not run script, in both themes and with reduced motion | [002 FR-008](../specs/002-commit-to-production/spec.md#functional-requirements), [005 FR-009](../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements), [004 FR-021](../specs/004-nothing-ships-broken/spec.md#functional-requirements) and [005 FR-011](../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements) pass in the gate: the same text with and without script, every contrast pair at the minimum for its type in both themes, no animation with reduced motion |
| Security | Nothing enters the main branch or goes live without passing the gate, no credential to access the server leaves it, and the agent does not publish or delete on its own | [001 FR-003](../specs/001-repository-foundation/spec.md#functional-requirements), [002 FR-011](../specs/002-commit-to-production/spec.md#functional-requirements) and [001 FR-021](../specs/001-repository-foundation/spec.md#functional-requirements) pass: direct push refused, PR with a red gate refused, permission without analysis failed; no secret in the repository; in CI, none today and, after the move, only the deploy token, limited to the site's Worker (`ADR-0023`) |

**What is sacrificed:**

| Characteristic | Accepted level | Why | Commitment |
|---|---|---|---|
| Performance efficiency | Each page's weight is measured on demand, by a command outside the gate, with no limit or time target ([004 FR-028](../specs/004-nothing-ships-broken/spec.md#functional-requirements) and [004 FR-029](../specs/004-nothing-ships-broken/spec.md#functional-requirements)) | The owner sets a limit only after the owner's own tests | The animation library, the fonts and the canvas drawing weigh, and no gate stops the increase. Performance requires the owner measuring the weight before deciding on a change |
| Reliability | The availability of a single server: 99% of the hourly availability checks pass over 30 days, computed when the owner orders it; the site back from the server within 24 hours (recovery time objective); nothing published lost beyond the last commit on the main branch (recovery point objective), since the content is rebuilt from the repository ([003 FR-028](../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 research §13](../specs/003-hardened-monitored-server/research.md#13-the-drill-and-the-restore-fr-024-to-fr-028)) | An outage costs a visit at that hour, not lost data: the content is rebuilt from the repository | If the server goes down, or the service that connects it to Cloudflare stops, every page without a copy in Cloudflare's cache goes down until the server is back — restarted, or rebuilt from the backup (`R-09`). Reliability requires a second server |
| Flexibility | The site is tied to the generator and the animation library | The content is already neutral, and no requirement asks for swapping only the presentation | Switching generator or library costs rewriting pages and animations. Flexibility requires the presentation layer rewritten |
| Maintainability | One person maintains it, with the specs, the ADRs and the guards as documentation; lint checks only naming ([004 FR-031](../specs/004-nothing-ships-broken/spec.md#functional-requirements)) | A single person, and a lint rule enters when there is a measured defect it would catch | Inconsistent code style passes the gate. Maintainability requires the editor's review |
| Compatibility | Current browsers and the in-app browser of the LinkedIn app | Motion is an addition, and the content does not depend on it ([Principle III](../.specify/memory/constitution.md)) | An old browser shows the page still. Compatibility requires an alternative for each effect |

Safety was discarded for lack of a referent: the site touches no physical asset and no other person's data.

**Review trigger:** the owner setting a weight or time limit after the owner's own tests, which promotes Performance efficiency; or an application coming to run on the same server as the site, which promotes Security.

## 4. Non-goals

- A database, an API or a program running on the server to generate pages — **why:** all content is born in the repository, and the server only delivers finished files.
- Login, restricted areas and comments — **why:** owner's decision, 2026-10-20; nothing on the site needs to know who is visiting.
- A public e-mail address and a contact form — **why:** contact is through LinkedIn ([005 FR-004](../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements)).
- A content editor outside the repository — **why:** one person writes, in the repository itself (`C-02`).
- A client-side router — **why:** navigation would come to depend on script ([Principle III](../.specify/memory/constitution.md)). If the owner wants animation between pages, it uses the platform's own cross-document transition, which falls back to the ordinary page change where there is no support.
- On-the-fly translation, in the browser or at build time — **why:** the Portuguese text must exist in the HTML, fixed and reviewed ([Principle III](../.specify/memory/constitution.md), [006 FR-004](../specs/006-real-content-and-translation/spec.md#functional-requirements)); translation happens at writing time ([decisions.md](decisions.md), *Translation*).
- Counting those who do not run script or block the counter — **why:** the count is a diagnostic, and the number is read as a floor (`ADR-0005`).
- The CronosComex demo — **why:** owner's decision, 2026-10-20: it is another project, with its own plan, and the site only links to it.

## 5. Overview

The site is generated statically by Astro from the content files (`ADR-0001`). The owner edits in the repository; the quality gate runs on the owner's machine before each commit is accepted and again in the CI of each PR; only a green PR enters the protected main branch. Each merge triggers, in CI, the publication build, without the placeholder escape, which becomes a release with the digest of each file and the provenance attestation; the server pulls the release, checks it and switches the site at once (`ADR-0004`). The visitor reaches the server only through Cloudflare (`ADR-0003`) and receives complete HTML; the motion layer, bundled at build time, adds animation and the theme control (`ADR-0002`); the counter counts the visit, except in the owner's browser (`ADR-0005`); contact goes out through the LinkedIn link.

```
owner ── edits ──► repository (GitHub) ── PR ──► CI: quality gate
                         │
                         │ merge into the protected main branch
                         ▼
              CI: publication build, no escape ──► release, with digests and attestation
                                                        │
                                  server ── pulls ──────┘   (outgoing connections only)
                                     │
visitor ◄── Cloudflare ◄─────────────┘
   ├── complete HTML ──► motion layer (script, optional)
   ├── counter ──► Web Analytics ──► owner reads
   └── contact link ──► LinkedIn
```

## 6. Components

The structure is that of a *static site generator* with *content collections*: the content, validated by schema, is separate from the presentation. The page follows *progressive enhancement*: the complete HTML comes first, and the script adds motion.

| Component | Responsibility | Never does |
|---|---|---|
| Content | Projects, notes and profile, per language, in files — structured data and Markdown — with a schema that rejects invalid input | Never depends on the generator; never accepts a number without source, method and sample size |
| Pages and shared parts | Build each page from the content and the interface text, in each language, with the skip link, the brand, the navigation and the footer | Never load content by script; never hold editorial text, which lives in the content |
| Design tokens | Hold the colors of both themes, the typography and the spacing in one place; the icon, the bar color and the preview image derive from them | There is never a second place with a color value |
| Motion layer | Animates, draws on canvas, builds the drawn explanation and creates the theme control, on top of the finished HTML | Never creates or hides content; never animates with the reduced-motion preference on; without it, the page stays still and complete |
| Build guards | Fail the publication build: a number without provenance, placeholder text, an image without alternative text, a language pair with diverging data; leave every draft out of the published build | Never downgrade to a warning ([Principle IV](../.specify/memory/constitution.md)); those that read the body text never depend on the generator |
| Quality gate | One command: types, naming, build, HTML, links, published URLs, sensitive data, cited identifiers, permissions, server roles, workflows and browser tests | Never checks the live site; that belongs to the weekly check |
| Publication | Generates the publication build in CI and publishes it as an immutable release, with the digest of each file and the provenance attestation; minutes later, checks that the live site reached the release | Never stores a credential to access the server in the repository or in CI; never restores cache |
| Server | Pulls the releases above the one in use and installs the highest-numbered one that passes the checks — the provenance attestation, the digests and the tag number in `version.json` —, delivers the files of the release in use, keeps the previous one and, after the switch, purges the Cloudflare cache; answers a nonexistent URL with the "not found" page of the URL's language | Never accepts a connection coming from the internet beyond the administration path the private inventory may name, none by default (`ADR-0003`); never runs a program that generates pages; never goes back to an older version on its own; never stores a GitHub credential |
| Weekly check | Checks the live site: external links, script the build did not produce, whether the live version is the highest-numbered release, and the edge's settings the live site and public DNS show | Never blocks the publication; only warns |
| Availability check | Every hour, checks whether the server answers, through a URL outside the cache | Never reads from the cache; only warns |
| Connector check | Every 5 minutes, on the server, compares the tunnel's connectors with its own and pings Healthchecks.io, which e-mails the owner when one of its two checks goes down: a foreign connector on one, a broken check or a stopped ping on the other (`ADR-0018`) | Never names an address; never holds a token that can change the tunnel |
| Visit count | Counts visits by page, by referring host and by day | Never counts in the browser marked as the owner's |
| Agent pieces | `CLAUDE.md`, path rules, skills, subagents, hooks and permissions | Never allow a command without a recorded analysis ([001 FR-021](../specs/001-repository-foundation/spec.md#functional-requirements)) |

## 7. Decisions

The ADR index and the decisions too small for an ADR, under the same names, are in [decisions.md](decisions.md).

## 8. Main flows

### Publishing a change

1. The owner edits content or code and runs the quality gate, through `/suggest-commits`.
2. Pushes the branch from their own terminal and opens the PR, through `/suggest-prs`; CI runs the same gate.
3. With the gate green, the PR enters the protected main branch.
4. CI runs the publication build, without the escape and without cache, and publishes the immutable release with the digest of each file and the provenance attestation.
5. The server goes through the releases above the one in use, from highest to lowest, and installs the first one that passes the provenance attestation, the digests and the tag number inside `version.json`; it switches the site at once, keeping the previous one, and purges the Cloudflare cache.
6. CI reads the live site's `version.json`, which goes through the same cache as the pages, before publishing the release and, afterwards, until the new version appears.

**Failure at each step:** at 1 and 2, the failure cites the guard or the test, and nothing enters; at 3, the main branch refuses a PR without the green; at 4, the build fails with placeholder text or a number without provenance, and no release comes out; at 5, a release that fails one of the three checks is discarded, without blocking the next; if none passes, or if there is only a release older than the one in use, the live site carries on, and, if the new version has a defect, going back means switching to the previous one; if the cache purge fails, the visitor stays on the previous version, and so does `version.json`; at 6, if the new version does not appear within 30 minutes — release not pulled, or cache not purged in the datacenter the check reads from —, the workflow fails and GitHub notifies the owner.

### A visit coming from a post

1. The LinkedIn post shows the card with the page's title, description and preview image.
2. The visitor opens the page; Cloudflare delivers it from its cache, or fetches it from the server, and delivers complete HTML, in the system theme or in the one chosen earlier in that browser.
3. The motion layer runs, if the browser runs script.
4. The counter counts the visit, if the browser runs its script and is not marked as the owner's.
5. The visitor reads and, if they want, follows the contact link to LinkedIn.

**Failure at each step:** at 1, without the image, the card comes out poor, and [005 FR-038](../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements) has a test for it; at 2, with the server down, Cloudflare delivers the cached copy while it exists; with no copy, or with Cloudflare down, there is no site, and the visitor sees Cloudflare's generic error page, not the site's (`R-09`); with a URL that does not exist, the "not found" page of the language ([002 FR-044](../specs/002-commit-to-production/spec.md#functional-requirements)); at 3, without script, the page stays still and complete ([Principle III](../.specify/memory/constitution.md)); at 4, a blocked script is an uncounted visit, accepted; at 5, without the link, the success criterion has no way to happen, and [005 FR-004](../specs/005-site-layout-desktop-mobile/spec.md#functional-requirements) has a test.

### Marking the owner's browser

1. The owner opens the site's URL with the parameter that marks the browser, once in each browser, and in Safari through a bookmark of that URL.
2. The site stores the mark in that browser and, from then on, does not load the counter in it.

**Failure:** a new browser, a private window, cleared data or, in Safari, 7 days of use without interaction with the site lose the mark, and the owner's visits count again until the owner opens the URL again (`R-07`).

### Reading the count of a post

1. The owner reads Web Analytics every 7 days, within the post's 30-day window, always the period of the last 7 days, and adds up the readings.
2. Filters by the referring host LinkedIn shows, turns on the filter that excludes bots (Exclude Bots) and reads the visits and the pages opened.

**Failure:** a day that goes past 7 days without being read keeps only the sampled data, which is an estimate, not a floor; after six months, it disappears; a reading within the 7 days can also be sampled, which `sampleInterval` shows (`ADR-0005`).

## 9. Risks

The risks (`R-NN`) are in [risks.md](risks.md).
