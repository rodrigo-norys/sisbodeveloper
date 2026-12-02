# Contract: the pages, their frame and what they declare

What every page of the site holds and where each part comes from (FR-001 to FR-007, FR-021 to FR-031, FR-036 to FR-040). The look of every part is the owner's (Principle VII); this contract fixes the markup the checks read and the files that own each value. Entities and rules: [data-model.md](../data-model.md).

## Where each page comes from

| File | Owns |
|---|---|
| `src/i18n/languages.ts` | the languages and each one's own name, "Português", "English" (feature 002) |
| `src/i18n/routes.ts` | each section's route segment, per language |
| `src/i18n/interface-text.ts` | every label, heading and accessible name that is not content, per language |
| `src/site/pages.ts` | the page list: every page, its path and its counterpart |
| `src/content/published.ts` | the only reader of `astro:content` (feature 004); also builds the decision index and fails a mention of a missing decision |
| `src/content/links/<id>.yaml` | each link of the profile, the LinkedIn one included |

| Route file | Pages |
|---|---|
| `src/pages/index.astro` | the root, which Astro replaces with the page leading to `/pt-br/` (feature 002) |
| `src/pages/[lang]/index.astro` | the home of each language |
| `src/pages/[lang]/[projectsSegment]/[project].astro` | each published project |
| `src/pages/[lang]/[notesSegment]/[note].astro` | each published note |
| `src/pages/[lang]/[privacySegment].astro` | the privacy page of each language (FR-046) |
| `src/pages/[lang]/404.astro` | the "not found" page of each language, built as `<language>/404/index.html` |
| `src/pages/theme.js.ts` | `/theme.js` ([design-tokens.md](design-tokens.md)) |
| `src/pages/icon.svg.ts` | `/icon.svg` ([design-tokens.md](design-tokens.md)) |
| `src/pages/preview-template/[...page].astro` | one preview template per page; captured, then removed from the build |

Each `getStaticPaths` reads `src/site/pages.ts`, so a page exists only through the list, and the list is what the count of pages and the preview images read. Feature 002's `src/pages/pt-br/` and `src/pages/en/` move into `src/pages/[lang]/` (research §2).

## The frame of every page

Every page of the list, the "not found" pages included, holds, in this order of focus:

| Part | Markup the checks read | Value from |
|---|---|---|
| skip link | the first focusable element of `<body>`: `<a href="#main">`, leading to `<main id="main">` | interface text |
| brand | `<a href="/<language>/">Rodrigo Norys</a>` inside `<header>` | fixed |
| main navigation | `<nav aria-label="…">` with one link per section that has a published item; the section holding the page marked `aria-current="true"`, a link to the page itself `aria-current="page"` | route table, interface text |
| folded navigation, on a phone profile | the list inside an element with the `popover` attribute, opened by a `<button popovertarget="…">`, with no script (research §13) | — |
| contact link | `<a href="<linkedin url>">`, labeled as contact in the page's language | `src/content/links/linkedin.yaml`, interface text |
| language link | `<a href="<the page's languageLink>" hreflang="<other language>" lang="<other language>">` named in that language: the counterpart, or the other language's home on a "not found" page; the checks compare language tags without regard to case, since `pt-br` and `pt-BR` are the same tag (RFC 5646 §2.1.1) | the page list, `src/i18n/languages.ts` |
| theme control slot | an empty element with `data-theme-control` and the control's labels in `data-*` attributes; the button is created by script | interface text |
| footer | `<footer>`, holding `<a href="/<language>/<privacy segment>/">` labeled in the page's language (FR-047) | the owner's form; the link's label from interface text |

Every `href` and `src` the frame writes starts with `/`, `#` or `https://`, so the "not found" page works at any depth (FR-006). A section with no published item renders nothing — no heading, no navigation link (FR-007).

## The home

| Place | Rule |
|---|---|
| the hero and the profile | present only with a published profile (FR-029, FR-031) |
| the projects | every published project, by `order`, each linking to its page; the place does not grow with the number of projects; absent with none (FR-021) |
| the notes | every published note, the most recent first, then by identifier; the place does not grow with the number of notes; absent with none (FR-024) |
| the site's own numbers | each with its source, method and sample ([data-model.md](../data-model.md), *Site's own number*) |

The order of the sections is the owner's.

## A project's page and a note's page

| Page | Holds |
|---|---|
| project | the need, what was built, each decision under `<section id="<decision id>">` with the notes that mention it, and, with numbers, the results, each with its source, method and sample size on the page or one link away (FR-022, FR-023) |
| note | the title, the date as `<time datetime>`, in the page's language's form (*Dates shown*), the subjects, the text, the drawn explanation as a `<figure>` holding the drawing, hidden from assistive technologies, and an ordered list of the captions, and a link to each decision it mentions (FR-025 to FR-028) |

## Dates shown

A date is written once in the content, in its ISO form, and each page shows it in its own language's form; the `datetime` attribute of its `<time>` keeps the ISO value.

| Language | A note's `date` or the privacy notice's `updated`, `2026-11-20` | A month of the profile, `2024-03` |
|---|---|---|
| pt-br | `20/11/2026` | `03/2024` |
| en | `Nov 20, 2026` | `Mar 2024` |

The build formats them with `Intl.DateTimeFormat`: `pt-BR` with `{ day: '2-digit', month: '2-digit', year: 'numeric' }` and `{ month: '2-digit', year: 'numeric' }`; `en-US` with `{ dateStyle: 'medium' }` and `{ month: 'short', year: 'numeric' }`; always with `timeZone: 'UTC'`, since the content's date is midnight in UTC and, formatted in the machine's zone, `2026-11-20` showed as `19/11/2026` under `America/Sao_Paulo` (Node 26.13.1, tested on 2026-11-25). A month of the profile is formatted as the first day of that month, in UTC. The forms are the owner's (Principle VII), confirmed with the notes and the profile (FR-020).

## What every page declares

In `<head>`, from `src/components/PageHead.astro`, in this order: charset and viewport; the two `theme-color` metas; `<script src="/theme.js">`, a classic script; the title, the description, the canonical, the alternates and the share preview; the stylesheets; and feature 003's counter, `src/components/Counter.astro`, its data block and its processed script ([003 contract](../../003-hardened-monitored-server/contracts/counter.md)). Astro's policy element follows them ([004 research §9](../../004-nothing-ships-broken/research.md)).

```html
<meta name="theme-color" media="(prefers-color-scheme: light)" content="<light page background>">
<meta name="theme-color" content="<dark page background>">
<script src="/theme.js"></script>
<title><title></title>
<meta name="description" content="<description>">
<link rel="canonical" href="https://sisbodeveloper.com.br<path>">
<link rel="alternate" hreflang="pt-BR" href="https://sisbodeveloper.com.br<Portuguese path>">
<link rel="alternate" hreflang="en" href="https://sisbodeveloper.com.br<English path>">
<link rel="alternate" hreflang="x-default" href="https://sisbodeveloper.com.br<Portuguese path>">
<meta property="og:title" content="<title>">
<meta property="og:description" content="<description>">
<meta property="og:url" content="https://sisbodeveloper.com.br<path>">
<meta property="og:type" content="website | article">
<meta property="og:image" content="https://sisbodeveloper.com.br<path>preview.png">
<meta property="og:image:alt" content="<alternative text>">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="627">
<meta property="og:image:type" content="image/png">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
```

The component writes the theme script as `<script is:inline src="/theme.js">`, so Astro leaves it as a classic script (research §10), and fails the build on an empty title or description, naming the page (FR-037).

## The preview images

| Step | What happens |
|---|---|
| Astro build | `src/pages/preview-template/[...page].astro` writes one template page per page, with its title and description, the tokens and the site's fonts |
| capture | `tools/preview-images/capture.mjs`, run by the build command after Astro, serves the build under the `site` it was built for, opens each template in Chromium at 1200 × 627 with a device scale factor of 1, and writes `<path>preview.png` |
| cleanup | the same script removes `preview-template/` from the build, so no template is published or checked as a page |

The template's form is the owner's. In the publication build, the browser is installed from scratch, like everything that build installs ([002 FR-028](../../002-commit-to-production/spec.md#functional-requirements)).

## The phone preview

`npm run preview:phone` runs `tools/preview/phone.mjs`, by the owner, for the phone step of FR-020:

| Step | What happens |
|---|---|
| address | reads the machine's address on the local network at run time; nothing is written to a file |
| build | builds into a temporary folder, with `NODE_ENV=production` and `PREVIEW_ORIGIN` set to that address, so Astro's `site`, the policy and the links name the preview's origin |
| serve | answers on that address only, with the same rules as the server — the "not found" page by prefix with status 404, the same headers, the policy naming the preview's origin —, through `tools/gate/site-answers.mjs`, which the gate's serving also uses |
| stop | on Ctrl+C; nothing is published |

The publication build fails when `PREVIEW_ORIGIN` is set (Principle IV).
