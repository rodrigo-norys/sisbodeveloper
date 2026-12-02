# Data model: Nothing ships broken

Phase 1 of [plan.md](plan.md). The entities of [spec.md](spec.md), with their fields, rules and states. The content collections hold only the fields this feature's guards read; feature 005-site-layout-desktop-mobile adds each page's fields.

## Number with provenance

The one shape of a number a page shows (FR-002; Principle I).

| Field | Type | Rule |
|---|---|---|
| `value` | number | required |
| `unit` | string | optional; trimmed, non-empty when present |
| `source` | string | required; trimmed, non-empty; written in quotes in YAML (FR-003) |
| `method` | string | required; trimmed, non-empty; written in quotes in YAML (FR-003) |
| `sampleSize` | integer | required; positive |

A collection declares no other numeric field a page shows; a site test walks each collection's schema and fails one (research §2).

## Content collections

`src/content.config.ts`, each with the `glob()` loader, never `file()` (research §2).

| Collection | Folder | Fields this feature delivers |
|---|---|---|
| `projects` | `src/content/projects/<language>/` | `draft`, `numbers`, `images` |
| `notes` | `src/content/notes/<language>/` | `draft`, `numbers`, `images` |
| `profile` | `src/content/profile/<language>/` | `numbers`, `images` |

| Field | Type | Rule |
|---|---|---|
| `draft` | boolean | required in `projects` and `notes` (FR-006) |
| `numbers` | list of Number with provenance | optional; empty when the item shows no number |
| `images` | list of `{ src: image(), alt: string }` | optional; `alt` trimmed and non-empty (FR-008) |

`<language>` is one of the list feature 002 keeps in `src/i18n/languages.ts`. An item's identifier is its file path inside the folder, as the `glob()` loader gives it.

**Draft states**

| `draft` | Development environment | Gate's build and publication build |
|---|---|---|
| `true` | listed and with its page | absent: no page, no listing, no link (FR-006, FR-007) |
| `false` | listed and with its page | listed and with its page |

The environment is told by `import.meta.env.DEV`, which follows `NODE_ENV`; the gate's and the publication's build commands set `NODE_ENV=production` (research §5).

## Placeholder mark

`RASCUNHO`, `DRAFT`, `FICTÍCIO`, `FICTITIOUS`, `PLACEHOLDER`: case-sensitive, a whole word with Unicode-aware boundaries, over text normalized to NFC (research §4).

| Where it is found | Build with `SITE_VERSION` set (publication) | Any other build (gate, owner) |
|---|---|---|
| a content file | fails, `<file>:<line>` | passes; `pending` notice |
| the text of a generated page | fails, `<page>` | passes; `pending` notice |

## Content security policy

One policy for every page and every release ([contracts/content-security-policy.md](contracts/content-security-policy.md)).

| Directive | Sources |
|---|---|
| `default-src` | `'self'` |
| `script-src` | `<site>/_astro/`, `<site>/theme.js`, the counter's script URL |
| `style-src` | `<site>/_astro/` |
| `connect-src` | `'self'`, the counter's reporting origin |
| `object-src`, `base-uri`, `form-action` | `'none'` |

`<site>` is `https://sisbodeveloper.com.br`, from Astro's `site`; the counter's values come from `src/analytics/counter.ts` (feature 003). Never `'self'` in `script-src` or `style-src` (FR-011).

| Copy | Where | Written by |
|---|---|---|
| in the page | `<meta http-equiv="content-security-policy">`, in every page rendered from a component; the redirect pages Astro writes carry none | Astro's `security.csp`, from `src/security/csp.ts`; Astro adds its client-directive hashes to `script-src` |
| in the header | every response, "not found" pages included | the web server role's defaults; `csp-sync` fails when its directives differ from the page's, Astro's hash tokens aside |

## Highlight role table

`src/highlight/roles.ts`: each entry maps a key to a role class.

| Field | Rule |
|---|---|
| key | the light theme's color, the dark theme's color and the font style, as a token's `htmlStyle` holds them |
| role | a class name, such as `hl-keyword`, `hl-constant`, `hl-comment` |

A key missing from the table fails the build, naming the file and the colors (FR-015). Each role's color is a token in both themes; its value is the owner's (Principle VII).

## Published URL set

| Field | Source |
|---|---|
| release | the highest `v<N>` among the published releases, never the "latest" mark |
| pages | each `.html` path of its `SHA256SUMS`, as a URL: `a/index.html` → `/a/` |

**States of a read**

| Read | Result |
|---|---|
| succeeded, with a published release | compare its pages with the build's |
| succeeded, with no published release | pass: nothing to compare |
| failed: no network, an error status, a rate limit | a finding naming the cause |

## Redirect

| Field | Rule |
|---|---|
| from | an old URL, a key of Astro's `redirects` |
| to | a page of the build that is not itself a redirect (FR-026) |

The build writes it as a page with `<meta http-equiv="refresh" content="0;url=…">`, `noindex` and the absolute canonical (research §14); once published, it is a published URL like any page.

## Page weight

Printed by the weight command only (FR-028, FR-029).

| Field | Rule |
|---|---|
| page | its URL |
| per type | bytes of `document`, `stylesheet`, `script`, `font`, `image`, `other`, at the size the build wrote each file |
| total | the sum of the site's own files |
| other origins | each file's address, outside the sum |
| method | the first line: the viewport, the scale factor and the browser |

## Name declarations (the naming check)

From `typescript.d.ts` 6.0.3 (research §16).

| Declaration | Node | Rule |
|---|---|---|
| variable, destructured variable | `VariableDeclaration`, `BindingElement` | scope rule |
| parameter, destructured parameter, type parameter | `ParameterDeclaration`, `BindingElement`, `TypeParameterDeclaration` | scope rule |
| catch variable | `CatchClause.variableDeclaration` | scope rule |
| function, method, accessor | `FunctionDeclaration`, `FunctionExpression`, `MethodDeclaration`, `MethodSignature`, `GetAccessor`, `SetAccessor` | fails at one letter |
| class, interface, type alias, enum | `ClassDeclaration`, `ClassExpression`, `InterfaceDeclaration`, `TypeAliasDeclaration`, `EnumDeclaration` | fails at one letter |
| property, enum member | `PropertyDeclaration`, `PropertySignature`, `PropertyAssignment`, `ShorthandPropertyAssignment`, `EnumMember`, a parameter property, an assignment `x.k = …` | fails at one letter, unless an outside library's type imposes the name |
| import, export alias | `ImportClause`, `NamespaceImport`, `ImportSpecifier`, `ImportEqualsDeclaration`, `ExportSpecifier` | fails at one letter |
| class token, element `id` | parse5 attributes of a generated page | fails at one letter |
| label; `_`, `$` | `LabeledStatement`; non-letters | outside the rule |

Scope rule: passes when the declaring scope spans 10 lines or fewer, from `getStart` without trivia to the end; the scope of a frontmatter name is the whole Astro file.

## Gate finding and gate notice

| Kind | Line | Effect |
|---|---|---|
| finding | `<check>  <location>  <detail>` | the run fails |
| notice | `<check>  <location>  pending: <detail>` or `review: <detail>` | none on the exit code; counted apart in the summary |

## Verification record

A scenario proven by a command outside the gate's tests, with the command and its result, in [verification.md](verification.md) (FR-033).
