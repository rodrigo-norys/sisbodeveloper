# ADR-0015 — The language pair guard reads the content's YAML with yaml

- **Status:** accepted
- **Date:** 2026-11-25
- **Supersedes:** none
- **Affected requirements:** [006 FR-001](../../specs/006-real-content-and-translation/spec.md#functional-requirements), [006 FR-002](../../specs/006-real-content-and-translation/spec.md#functional-requirements), [006 FR-003](../../specs/006-real-content-and-translation/spec.md#functional-requirements), [006 FR-019](../../specs/006-real-content-and-translation/spec.md#functional-requirements), [006 FR-024](../../specs/006-real-content-and-translation/spec.md#functional-requirements), [006 FR-025](../../specs/006-real-content-and-translation/spec.md#functional-requirements)

## Context

Everything in a language pair that is not text — each number with its provenance and kind, each date, link, image, code block and decision mention, and the draft mark — must be identical in both files, and the build must fail a pair that differs, naming both files and the field ([006 FR-002](../../specs/006-real-content-and-translation/spec.md#functional-requirements); `decisions.md`, *Translation guards*). That data lives in the YAML frontmatter of Markdown files, in nested lists and maps, and the code blocks, links and images also in the body and the text fields ([006 research §5](../../specs/006-real-content-and-translation/research.md)). The guards that read the body text are Node scripts outside the generator, run by the build command before it, so that a change of generator leaves them intact (`ADR-0001`, `R-02`).

Comparing two data trees at any depth needs a YAML reader: the same list can be written in block or flow style, a text can be a block scalar, and `2026-11-20` is a `Date` only with the `timestamp` tag Astro adds — under YAML 1.2's core schema it is a string. Node reads no YAML. Astro parses the frontmatter with the `yaml` package, with `customTags: ['timestamp']`, `merge: true` and `schema: 'core'` (`astro` 7.4.12, `dist/vite-plugin-markdown/content-entry-type.js`, through `safeParseFrontmatter` in `dist/content/utils.js`, and `@astrojs/internal-helpers` 0.13.2, `dist/yaml.js`), so the values the schema validates are the values that package returns. Every dependency enters through an ADR ([Principle V](../../.specify/memory/constitution.md)), at an exact version ([001 FR-015](../../specs/001-repository-foundation/spec.md#functional-requirements)).

## Decision

The language pair guard reads the content's YAML with [`yaml`](https://eemeli.org/yaml/), the parser Astro reads the frontmatter with, at the exact version `package.json` pins; the first pin is 2.9.1. The guard reads each file as Astro does — the same captured text, the same options, the values `toJS()` returns —, so, while npm resolves one copy of `yaml` for both, it compares exactly the values the schema validates, and a `LineCounter` lets each finding name the field and its line in both files. The capture rule, the options and the line count are set in [006 research §2](../../specs/006-real-content-and-translation/research.md), and the pin in its §1. Measured on 2026-11-25, with `yaml` 2.9.1 on Node 22.23.2 and 26.13.1: Astro's options read a quoted `"Report #3"`, a flow map, a block scalar and a date with no error, the date as a `Date`, and the source's node at line 5 of a text starting at the first key, and at line 6, its line in the file, in the captured text, which starts right after the opening fence.

The guard stays a Node script outside the generator and imports `yaml` on its own, so a change of generator does not touch it.

**Weight it adds:** nothing to the page; one build package, ISC-licensed, maintained by Eemeli Aro, with no dependency of its own, of 686,297 bytes in 1.4 MB on disk (2.9.1, measured on 2026-11-25), which `astro` 7.4.12 already installs at the same version.

**What the platform would do instead:** nothing; Node has no YAML reader, so the guard would read the frontmatter by text.

## Rejected alternatives

### Reading the frontmatter by text

**Why it was considered:** no dependency; the guard on quoted sources already reads the frontmatter line by line ([004 research §3](../../specs/004-nothing-ships-broken/research.md)).
**Why it was rejected:** a whole tree is not one key: block and flow styles, block scalars and dates — a date, with the `timestamp` tag Astro adds — are equal only once read as YAML, so a reading by text would fail a pair that differs only in style or pass one whose values differ.

### Comparing the pair inside the generator

**Why it was considered:** Astro has already parsed each entry, validated its data and kept its body as raw text when the content layer loads it.
**Why it was rejected:** the guard reads the body text, and the guards that read the body stay outside the generator, so that a major version of Astro leaves them intact (`ADR-0001`, `R-02`).

### Importing Astro's own frontmatter reader

**Why it was considered:** `astro/markdown` and `@astrojs/internal-helpers/frontmatter` export the exact `parseFrontmatter` the content layer calls.
**Why it was rejected:** it ties the guard to the generator, and `@astrojs/internal-helpers`, a package of Astro's own the project would not declare, would float inside `astro`'s `^0.13.2` range, against the exact version of [001 FR-015](../../specs/001-repository-foundation/spec.md#functional-requirements).

### `js-yaml`

**Why it was considered:** the other widely used YAML parser for JavaScript, at 5.5.0 (npm registry, read on 2026-11-25).
**Why it was rejected:** Astro does not read the frontmatter with it, so a value the guard compares could differ from the value the schema validates — a third reading of the same file.

## Consequences

**Becomes possible:** the pair guard compares the two files of a pair as data, at any depth, with the values the schema sees, and names each differing field with its line in both files.

**Becomes hard or impossible:** the equality holds only while Astro keeps this parser and these options and one copy of `yaml` serves both; a major version of `yaml` — a 3.0 is in prerelease — arrives in a Dependabot PR of its own and is handled as a task.

**What must change with it:** `package.json` pins `yaml` at the exact version of [006 research §1](../../specs/006-real-content-and-translation/research.md); a gate check fails when `npm ls yaml` resolves more than one version ([006 FR-025](../../specs/006-real-content-and-translation/spec.md#functional-requirements)); the dependency table of `docs/constraints.md` and `docs/decisions.md`, *Translation guards*, cite this ADR.

## Reassessment trigger

Astro reading the frontmatter with another parser or other options; a major version of `yaml`; `npm ls yaml` resolving more than one version; or a difference found between what the guard compares and what the schema validates.
