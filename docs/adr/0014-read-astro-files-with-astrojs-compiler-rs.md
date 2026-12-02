# ADR-0014 — The naming check reads Astro files with @astrojs/compiler-rs

- **Status:** accepted
- **Date:** 2026-11-23
- **Supersedes:** none
- **Affected requirements:** [004 FR-030](../../specs/004-nothing-ships-broken/spec.md#functional-requirements), [004 FR-031](../../specs/004-nothing-ships-broken/spec.md#functional-requirements)

## Context

The gate fails a single-letter name unless it is a variable or a parameter whose scope fits in 10 lines, in every TypeScript, JavaScript and Astro file of the repository, through a check of its own over the TypeScript compiler (`decisions.md`, *Lint*). TypeScript does not read `.astro` files: `.astro` is not among its supported extensions, and parsing one as TypeScript gave 18 parse errors and wrong findings on a sample (measured on 2026-11-23 with `typescript` 6.0.3). An Astro file holds its code in three places — the frontmatter between the `---` fences, which is TypeScript; each `<script>` element of JavaScript type, TypeScript when Astro processes it; and every template expression, such as `{items.map((item) => …)}` —, and a template expression is where Astro's own documentation writes a callback over a list across lines of markup. Every dependency enters through an ADR, with the reason, the weight it adds and what the platform would do in its place ([Principle V](../../.specify/memory/constitution.md)), at an exact version ([001 FR-015](../../specs/001-repository-foundation/spec.md#functional-requirements)).

## Decision

The gate reads Astro files with [`@astrojs/compiler-rs`](https://github.com/withastro/compiler-rs), Astro's own compiler, at an exact version, the newest release at least 7 days old, the same minimum age the project applies to every pin, pinned in `package.json` as [004 research §1](../../specs/004-nothing-ships-broken/research.md) sets it, starting at 0.5.3, of 2026-11-09 (npm registry, read on 2026-11-23). It is MIT-licensed and maintained by the Astro team, and `astro` 7.4.12 already installs it, as `"@astrojs/compiler-rs": "^0.5.2"` (`node_modules/astro/package.json`). Measured on 2026-11-23, its `parse()` returns each of those three places with its offsets in the source ([004 research §16](../../specs/004-nothing-ships-broken/research.md)). The check takes each of those regions and parses it with the TypeScript compiler, which applies the same rules as to a `.ts` file, and fails, naming the line, a region the compiler cannot parse: a template expression holds Astro markup, a superset of HTML, and an HTML comment, a void element written without `/>` or an attribute such as `@click`, valid in Astro, made the compiler measure a 10-line callback as 11 lines and an 11-line one as 2 (measured on 2026-11-23). Markup inside a template expression is therefore written as TSX also accepts it, such as `<br />` and `{/* … */}`. Only `parse` is used: `convertToTSX` is declared in 0.5.3 but throws "not yet implemented" (`dist/index.mjs`, measured).

**Weight it adds:** nothing to the page; a development dependency of two packages and a binary: `@astrojs/compiler-rs` and `@astrojs/compiler-binding`, which it requires at the same exact version, take, at 0.5.3, 128 KB on disk for their JavaScript (56,349 bytes of files), and the native binary for the machine's platform (`@astrojs/compiler-binding-linux-x64-gnu`) takes 7.1 MB, which npm installs, with install scripts off, from the optional dependencies of `@astrojs/compiler-binding` — one package per platform, chosen by the `os`, `cpu` and `libc` each declares — (measured on 2026-11-23).

**What the platform would do instead:** nothing; Node and TypeScript read no Astro file, so the check would extract the TypeScript by text, as in the first rejected alternative.

## Rejected alternatives

### Extracting the frontmatter and the scripts by text

**Why it was considered:** no dependency; a regular expression takes the frontmatter and each `<script>`, and the TypeScript compiler parses them with their line offsets.
**Why it was rejected:** it does not see the template expressions, so the single-letter callback parameter of a long list in the markup passes in silence (measured on a sample); and the regular expression also matched a `<script>` inside an HTML comment.

### Importing the package without declaring it

**Why it was considered:** `astro` already installs it, so the import resolves with npm's default layout.
**Why it was rejected:** it resolves only because npm hoists it: with `--install-strategy=shallow` the same import fails with `ERR_MODULE_NOT_FOUND` (measured), and its version floats inside `astro`'s `^0.5.2` range, against the exact version [001 FR-015](../../specs/001-repository-foundation/spec.md#functional-requirements) requires of every dependency.

### `@astrojs/astro2tsx`

**Why it was considered:** it converts a whole Astro file to TSX with mappings back to the source; `@astrojs/check` uses it through the language server.
**Why it was rejected:** it reads the file with Biome's HTML parser, not with the parser `astro` builds with (`crates/astro2tsx/src/lib.rs` at 0.1.4); it is at 0.1 (0.1.4 when measured, on 2026-11-23); and the meaning of its mapping kinds is not documented (`index.d.ts`, read on 2026-11-23). It adds no package to the project, since `@astrojs/check` already installs it, and it measured every sample right, the template expressions included (measured on 2026-11-23).

### `@astrojs/compiler`

**Why it was considered:** the earlier compiler, whose `convertToTSX` works and is declared in its types, though its README documents only `transform` and `parse`.
**Why it was rejected:** it is not the compiler `astro` 7.4.12 uses, so the check would read Astro files with a parser other than the build's — a third one in the project, beside `astro`'s and the one `@astrojs/check` installs; its README warns, of the AST `parse` returns, that "position data is currently incomplete and in some cases incorrect"; and mapping its output back to the source needs a source-map decoder: Node 26.13.1 ships one, `module.SourceMap`, still marked experimental, which put the sample's callback parameter on its line and column (measured on 2026-11-23).

## Consequences

**Becomes possible:** the naming check reads every TypeScript an Astro file holds — the frontmatter, the scripts and the template expressions — with the parser Astro itself uses, reports each finding on the source line, and fails a region it cannot parse instead of measuring a guess.

**Becomes hard or impossible:** the package is at 0.x, where a minor release may change the AST, and the check depends on the shape `parse()` returns; a new version arrives in a Dependabot PR of its own, after the 7-day cooldown if it is a version update, since the cooldown does not hold a security update — the package is left out of the npm group of minor and patch versions, since Dependabot reads 0.5.3 → 0.6.0 as a minor version —, and the gate runs the check's own tests on it. Inside a template expression, markup that Astro accepts and TSX does not — an HTML comment, a void element without `/>`, an attribute such as `@click` — fails the gate and is written in the form TSX accepts. Its native binary exists only for the platforms the package lists, and at 0.5.3 the Linux x86-64 one also needs a processor with BMI1 and BMI2 ([004 research §16](../../specs/004-nothing-ships-broken/research.md)), so the gate runs where those binaries exist and the processor runs them — the owner's machine, Linux on x86-64 with both, and GitHub's runners, Linux on x86-64, whose instruction sets GitHub does not document.

**What must change with it:** `package.json` and `.github/dependabot.yml`, by [004 tasks T002 and T004](../../specs/004-nothing-ships-broken/tasks.md), and the naming check of feature 004 ([004 research §16](../../specs/004-nothing-ships-broken/research.md)); the dependency table of `docs/constraints.md` and `docs/decisions.md` — its ADR index, *Lint* and *GitHub* — cite this ADR.

## Reassessment trigger

`astro` or TypeScript gaining a stable, documented way to read the TypeScript of an Astro file with source positions — such as `@astrojs/compiler-rs` implementing `convertToTSX` or reaching 1.0 —, `astro` moving to another compiler, a release of the package that changes `parse()`'s output, or the check missing a name it should report.
