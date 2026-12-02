# Contract: the checks this feature adds to the gate

The gate's interface — modes, exit codes — is feature 001's, in [its contract](../../001-repository-foundation/contracts/gate-cli.md), with the site checks of [feature 002](../../002-commit-to-production/contracts/gate-checks.md). This feature adds checks and one kind of output line, the notice.

## Checks added

| Check | Requirement | full | staged | history | What fails |
|---|---|---|---|---|---|
| `content-schema` | FR-001, FR-002, FR-008 | yes | yes | no | an invalid data field, a number without source, method or sample size, an image without alternative text — the collection sync of the site build; a `file()` loader; a numeric field outside the number with provenance |
| `yaml-quotes` | FR-003 | yes | yes | no | an unquoted `source` or `method` in the content's YAML |
| `placeholder` | FR-004, FR-005 | yes | yes | no | in the publication build only: a placeholder mark in a content file or in a generated page's text |
| `drafts` | FR-006, FR-007 | yes | yes | no | a draft's page or a link to it in the generated site |
| `content-access` | FR-007 | yes | yes | no | a module other than `src/content/published.ts` importing a reader of `astro:content` |
| `markdown-images` | FR-008 | yes | yes | no | an image in the content's Markdown without alternative text, or with a blank one |
| `exposed-code` | FR-010 | yes | yes | no | an entity, a tag or an identifier of the plan shown as text, outside a code element |
| `inline-code` | FR-014 | yes | yes | no | a script or a style written inside a page, an import map, a `style` attribute, an `on*` attribute |
| `csp-static` | FR-011 | yes | yes | no | a page without the policy, or with another; `'self'` in `script-src` or `style-src`; the redirect pages Astro writes are left out |
| `csp-sync` | FR-011 | yes | yes | no | the web server's header differing from the page's policy, Astro's hash tokens aside; a Caddyfile template that does not import the security headers snippet both in the site and in `handle_errors` |
| `csp-browser` | FR-011 to FR-013 | yes | yes | no | in Chromium or in WebKit: a policy violation on any page; an added script that runs; the site's own script or the counter's stub that does not |
| `highlight` | FR-015, FR-016 | yes | yes | no | a code token whose colors the role table does not know; highlighting that differs from the default by one pixel |
| `a11y` | FR-018 to FR-023 | yes | yes | no | in Chromium, on every page but the redirect pages Astro writes: an axe violation in either color preference; the keyboard path; a state shown only by color; a link to the page itself in a navigation without `aria-current="page"`; content shown only on hover; motion with reduced motion on; a difference without the style; text invisible without the font; a font face without `font-display: swap` |
| `published-urls` | FR-024 to FR-027 | yes | no | no | a URL of the highest-numbered release missing from the build; a redirect to a missing page or to another redirect; a failed read of the releases |
| `naming` | FR-030, FR-031 | yes | yes | no | a one-letter name outside a scope of 10 lines; a one-letter import, type, property, function or class; a one-letter class token or `id` in a generated page; a region of an Astro file the TypeScript compiler cannot parse; an Astro file on which `@astrojs/compiler-rs`'s `parse()` throws |

Only `published-urls` needs the network, so every other check runs in the `pre-commit` hook too ([001 FR-002](../../001-repository-foundation/spec.md#functional-requirements)). The content guards — `content-schema`, `yaml-quotes`, `placeholder`, `markdown-images` — also run inside the build command, so the publication build fails by itself. In the gate, they and `highlight` report what the run's shared build found — its guards, its schema and its highlighting transformer — without running again, so a defect is one finding and a placeholder one notice. A redirect page Astro writes is recognized by the `meta refresh` in its head. The weight command is not a check and runs in no mode (FR-029).

## How the browser checks see the site

One build per run, as feature 002 set. `csp-browser`, `a11y`, `highlight` and feature 002's `no-script` serve it under `https://sisbodeveloper.com.br/`, with `route.fulfill()` from the build folder and the same policy header the server sends; requests to the counter's origin get a stub, and every other request is aborted, so no check reaches the network (research §10).

## Output

Findings keep feature 001's line. This feature adds notices, which never change the exit code; the summary line counts them apart from the findings.

| Check | Location of a finding | Notices |
|---|---|---|
| `content-schema` | `<file>` | — |
| `yaml-quotes`, `markdown-images`, `content-access` | `<file>:<line>` | — |
| `placeholder` | `<file>:<line>` or `<page>` | `pending`: each file or page with placeholder text, in every build but the publication's |
| `drafts`, `exposed-code`, `inline-code`, `csp-static` | `<page>` | — |
| `csp-sync` | `<role defaults file>` or `<Caddyfile template>` | — |
| `csp-browser` | `<page>  <engine>` | — |
| `highlight` | `<file>` | — |
| `a11y` | `<page>  <scheme>` | `review`: each item axe returns as incomplete |
| `published-urls` | `<URL>` | — |
| `naming` | `<file>:<line>`, `<file>` when `parse()` throws, or `<page>` | — |

Examples, with placeholders:

```text
yaml-quotes  src/content/projects/en/<project>.yaml:14  source is not quoted
placeholder  src/content/notes/pt-br/<note>.md:22  pending: PLACEHOLDER
exposed-code  en/notes/<note>/index.html  identifier FR-007 in the text
inline-code  pt-br/index.html  <script> without src
csp-browser  en/index.html  webkit  script-src blocked https://sisbodeveloper.com.br/cdn-cgi/<path>
a11y  pt-br/index.html  dark  color-contrast  <selector>
a11y  pt-br/index.html  light  review: color-contrast  <selector>  background image
published-urls  /pt-br/<old path>/  not in the build and not redirected
naming  src/components/<Component>.astro:31  'p' parameter lives 14 lines
```

## Tools it calls

| Tool | How | Pinned by |
|---|---|---|
| Astro | the site build, with `NODE_ENV=production`; `security.csp`, `vite.build.assetsInlineLimit: 0`, `build.inlineStylesheets: 'never'` | ADR-0001 |
| parse5 | the Node API, `scriptingEnabled: false` | ADR-0007 |
| Playwright | Chromium and WebKit from `.tools/playwright/` | ADR-0007 |
| `@axe-core/playwright` | `AxeBuilder.withTags([...])` | ADR-0007 |
| TypeScript | the compiler API | ADR-0001 |
| `@astrojs/compiler-rs` | `parse()` over `.astro` files | ADR-0014 |
| GitHub's API | `GET /repos/<owner>/<repo>/releases`, then the `SHA256SUMS` asset | ADR-0004 |
