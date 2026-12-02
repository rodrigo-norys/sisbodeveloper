# Contract: the language pair guard

What `tools/content-guards/pairs.mjs` compares in each pair, and what it never compares (FR-001 to FR-003, FR-019). The decisions and their sources are in [research.md](../research.md) §2 to §6; the entities in [data-model.md](../data-model.md).

## What it reads

| Read | Not read |
|---|---|
| every `.md`, `.yaml` and `.yml` file under `src/content/projects/<language>/`, `src/content/notes/<language>/`, `src/content/profile/<language>/` and `src/content/privacy/<language>/` | `src/content/links/`, `src/content/drawings/`, files outside a language folder — the photo —, `tests/fixtures/` |
| a Markdown file's frontmatter, as Astro's reader captures it — from right after the opening `---` to the first line after it starting with `---` or `+++` —, and its body | any other frontmatter fence: fails, naming the file |
| `src/i18n/languages.ts`, `src/i18n/routes.ts`, `src/content/text-fields.ts`, `src/site/repository.ts` | `src/content.config.ts`, which imports `astro:content` |

## The rules, in order

| # | Rule | Fails, naming |
|---|---|---|
| 1 | every folder under a collection is a language of `src/i18n/languages.ts` | the folder |
| 2 | every identifier has a file in every language | the file that exists and the path expected |
| 3 | every field outside the text-field table is equal in both files: scalars by value, dates by time, maps key by key, lists item by item and in order | both files, the field and its line in each |
| 4 | in each text field and in the body, the code blocks are equal and in the same order | both files, the field and the block's position |
| 5 | in each text field and in the body, the links and the images are the same multiset, a site link counted by the page it leads to | both files, the field and the address |
| 6 | a site link of a file leads to a page in that file's language | the file, the field and the address |
| 7 | the whole text differs between the two files, with the code blocks, the link and image destinations and every whitespace character removed | both files |
| 8 | each date is written in its form, read from its written text: every value read as a date, a note's `date` and the privacy notice's `updated` among them, as `YYYY-MM-DD`; the profile's `experience[].start`, `experience[].end` and `education[].end` as `YYYY-MM` (FR-024) | the file, the field and its line |

Rules 3 to 8 run on drafts too: a draft is still a pair.

## Text and data

The text fields are those of `src/content/text-fields.ts` ([research.md](../research.md) §4); everything else is data.

| Kind | Examples | Rule |
|---|---|---|
| text | `title`, `need`, `decisions[].text`, `subjects[]`, `explanation.steps[].caption`, `images[].alt`, `photo.alt`, `focus`, `tools[]`, the body | free to differ; read for code blocks, links and images (rules 4 to 6) and for the whole text (rule 7) |
| a number | `numbers[].value`, `unit`, `source`, `method`, `sampleSize`, `kind` | equal |
| a date | `date`, `updated`, `experience[].start`, `experience[].end`, `education[].end` | equal |
| a mark or an identifier | `draft`, `order`, `decisions[].id`, a note's `decisions`, `explanation.drawing`, `hiring.timeZone` | equal |
| a file or an address | `images[].src`, `photo.src`, `repository`, `decisions[].documents`, `ownNumbers` | equal |

## Site links

| Address in the file | Read as |
|---|---|
| `/<language>/` | the home |
| `/<language>/<segment>/<id>/`, with an optional `#fragment` | a project or a note, its identifier and the fragment, the segment read through `src/i18n/routes.ts` |
| `/<language>/<privacy segment>/` | the privacy page, the segment read through `src/i18n/routes.ts` |
| `/<language>/404/` | the "not found" page |
| the same, after `https://sisbodeveloper.com.br` | the same |
| any other site address | compared as it is |

A pair passes rule 5 when each file's site link leads to the same page, kind, identifier and fragment, and passes rule 6 when each starts with its own language's prefix and uses its own language's segment.

## Findings

| Rule | Location | Detail |
|---|---|---|
| 1 | `<folder>` | `not a language of src/i18n/languages.ts` |
| 2 | `<file>` | `no counterpart at <path>` |
| 3 | `<file>:<line>` | `<field> differs from <counterpart>:<line>`, or `<file>`, `<field> missing; present in <counterpart>:<line>` |
| 4 | `<file>:<line>` | `<field>: code block <n> not in <counterpart>` |
| 5 | `<file>:<line>` | `<field>: link <address> not in <counterpart>`, `<field>: image <source> not in <counterpart>`, or `<field>: link <address> leads to <page>, the counterpart leads to <page>` |
| 6 | `<file>:<line>` | `<field>: link <address> is not in <language>` |
| 7 | `<file>` | `same text as <counterpart>: not translated` |
| 8 | `<file>:<line>` | `<field>: <text> is not YYYY-MM-DD` or `<field>: <text> is not YYYY-MM` |
| — | `<file>:<line>` or `<file>` | `frontmatter does not parse: <message>`, or `opened by +++: Astro reads it as TOML` |

Every finding fails the build and the gate; none is a notice (Principle IV).

## Samples

Under `tests/fixtures/content/pairs/`, one folder per case, each a small content tree that no build publishes ([004 FR-009](../../004-nothing-ships-broken/spec.md#functional-requirements); FR-005).

| Fails | Passes |
|---|---|
| a file removed from a pair, in each language | a pair differing only in text fields and body prose |
| in one file: a number's value, unit, source, method, sample size and kind, one at a time | each file linking to the same site page in its own language |
| a date, an image file, a code block, a decision mention and the draft mark, one at a time | the tools, a name and a quote in English, the rest translated |
| an external link changed | a link moved inside its paragraph |
| a site link to the counterpart's address, in each language | a date written the same in both files |
| the English file copied over the Portuguese one | a paragraph left in English inside a translated text |
| a folder named for a language not in the list | a draft pair, translated |
| a note's date written `2026-1-5`, the privacy notice's `updated` written `2026-11-5` and a profile's month written `2024-3`, in both files | each file linking to the privacy page in its own language |
