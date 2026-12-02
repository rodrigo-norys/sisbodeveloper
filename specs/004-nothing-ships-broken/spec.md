# Feature Specification: Nothing ships broken

**Feature Branch**: `004-nothing-ships-broken`

**Created**: 2026-11-23

**Status**: Draft

**Input**: User description: "Turns into a failure of the build or of the gate everything that must not reach the visitor — a number without provenance, placeholder text, a draft, an image without alternative text, code shown in the text, a script the build did not produce, a published URL that no longer leads to a page and a page that some reader cannot reach — and measures the weight of each page when the owner asks. It comes before the site's form, because the form depends on these guards."

## Clarifications

### Session 2026-11-23

- Q: May a page mention an HTML entity, an HTML tag or an identifier of the plan on purpose, as a note about HTML or about the specs would? → A: Yes, only inside a code element; outside it, every occurrence fails the gate.
- Q: Is each page's weight measured and shown at every change? → A: No. Measuring it is never an obligation: a command of its own, outside the gate, measures it whenever the owner runs it, or asks the agent to, before deciding on a change; nothing runs it on its own, and no weight fails anything.
- Q: Does the site publish its own weight among its own numbers? → A: No. Measuring the weight and showing it on the site are separate orders of the owner, given case by case: the owner may order the measure without showing it, and the build writes the weight into no page.
- Q: Must a script inserted on delivery before the policy written in the page also be blocked? → A: Yes. The web server also sends the policy in the response header of each page, so the policy holds from the start of the document.
- Q: Must placeholder text written outside the content — in the interface text, in a component or in the alternative text of a layout image — also stop the publication? → A: Yes. Besides the guard over the content files, the publication build reads the text of every generated page and fails on any placeholder mark, naming the page; the gate's escape holds for both guards.
- Q: Must this feature's browser checks also run in Safari's engine (WebKit), or only in Chromium, as in feature 002? → A: The policy checks of story 2 run in Chromium and in WebKit; the other browser checks — accessibility, the page without style or font — run in Chromium only.
- Q: Which states must the gate check for a sign beyond color? → A: Every state the page marks in its code — the current page, the selected language, a pressed control such as the theme button, the active step, an expanded item — and every link inside running text; the gate compares each with its ordinary version and fails when only the color changes.
- Q: How does the policy name what may run, given that the generator's default list allows the whole site's own origin — where Cloudflare serves the scripts it injects, under `/cdn-cgi/` — and that a list of digests would change with every release and need the web server reloaded during the switch? → A: By location, not by digest: scripts only from the site's own `/_astro/` folder, the theme script's file and the counter's script, and styles only from `/_astro/`, never the whole origin; no script or style is written inside a page, so the list does not change between releases, and the web server sends it as a fixed header.

## User Scenarios & Testing *(mandatory)*

The owner is the only person who writes, maintains and publishes the site (C-02), and the texts, the numbers and the images come from the owner (C-03). The agent, Claude Code, writes the code under the permissions of feature 001. Every check of this feature runs in the one gate command, on the owner's machine before each commit is accepted and in the CI of each PR ([001 FR-001](../001-repository-foundation/spec.md#functional-requirements), [002 FR-010](../002-commit-to-production/spec.md#functional-requirements)); the content guards also fail the publication build ([002 FR-028](../002-commit-to-production/spec.md#functional-requirements)). Until the real content arrives with feature 006-real-content-and-translation, the guards are proven on sample content that no build publishes (Principle II). The checks over the generated pages guard every page that later features add.

### User Story 1 - Content that is not ready never goes live (Priority: P1)

A number without its source, method and sample size, placeholder text, a project or note marked as a draft and a content image without alternative text never reach the visitor: the build fails, naming the file. Placeholder text is also looked for in every generated page, wherever it came from — the interface text, a component — and fails the publication build, naming the page. While the owner writes, the gate lets placeholder text through and names each file and page that holds it, and the development environment shows the drafts; the publication build allows neither.

**Why this priority**: the worst damage the site can do is to show something false or provisional to whoever is assessing the owner's profile (Principle I, Principle II); the build is the one point everything passes through before reaching the visitor (Principle IV).

**Independent Test**: add to the sample content, one at a time, a number without its sample size, an unquoted `source`, placeholder text, a note marked as a draft and an image without alternative text; run the publication build and see each fail, naming the file, or leave the draft out; run the gate and the development environment and see the placeholder text named and the draft shown.

**Acceptance Scenarios**:

1. **Given** a number with its source, method and sample size, **When** the publication build runs, **Then** the number is published.
2. **Given** a number without its sample size, **When** the build runs, **Then** it fails, naming the file.
3. **Given** a `source` or a `method` written without quotes in the content's YAML, **When** the build runs, **Then** it fails, naming the file.
4. **Given** "RASCUNHO", "DRAFT", "FICTÍCIO", "FICTITIOUS" or "PLACEHOLDER" in the data or in the text of a project, a note or the profile, **When** the publication build runs, **Then** it fails, naming the file.
5. **Given** the same text, **When** the gate runs with the placeholder escape, **Then** the gate passes and names each file and page that holds placeholder text.
6. **Given** content with no placeholder text, **When** the publication build runs, **Then** it passes.
7. **Given** the word "draft" in lowercase in the running text of a note, **When** the publication build runs, **Then** it passes.
8. **Given** a note marked as a draft, **When** the publication build runs, **Then** the note is absent from the home page, from the list of notes and from its own URL, and no page links to it.
9. **Given** the same note, **When** the owner opens the development environment, **Then** the note is visible.
10. **Given** a project marked as a draft, **When** the publication build runs, **Then** it is absent from the set of projects and has no page.
11. **Given** a page that reads the content around the draft filter and lists a draft, **When** the gate runs, **Then** it fails, naming the page.
12. **Given** an image in a project's data without alternative text, **When** the build runs, **Then** it fails, naming the file.
13. **Given** an image written in a note's Markdown without alternative text, or with an empty one, **When** the build runs, **Then** it fails, naming the file.
14. **Given** an image with alternative text, **When** the build runs, **Then** it passes.
15. **Given** the sample content the guards are proven on, **When** the publication build runs, **Then** none of it is published.
16. **Given** "PLACEHOLDER" in the interface text, such as a footer label, or "FICTÍCIO" in a component, **When** the publication build runs, **Then** it fails, naming the page.
17. **Given** "PLACEHOLDER" as the alternative text of an image in a component, **When** the publication build runs, **Then** it fails, naming the page and the image.

---

### User Story 2 - Only the scripts the build produced run in the visitor's browser (Priority: P1)

Every page the build renders from a component carries a content security policy, written by the build, that lets run only the scripts and styles from the site's own `/_astro/` folder, the theme script's file and the counter's script, and loads everything else only from the site's own domain, with the counter's script and its reporting domain as the only exceptions. The web server also sends the same directives in the response header, fixed between releases, so they hold from the first line of the page. A script added to the page on delivery does not run, wherever it is inserted, even when it is served from the site's own domain. No script or style is written inside a page, the generated HTML carries no `style` attribute, and code highlighting uses classes instead of inline colors.

**Why this priority**: what the delivery adds to a page never shows in the generated site (R-05); the weekly check and the script monitor of feature 003-hardened-monitored-server only see it, and this policy is what stops it from running. It comes before the site's form, because every script and style the form adds must already pass under it.

**Independent Test**: on a built page, add a script at the start of the document, in the head and in the body, and see none run, in Chromium and in WebKit; load the page and see its own scripts and the counter run; put a `style` attribute in a page and a code block with an unknown color, and see the gate and the build fail; compare the highlighting with the default one, pixel by pixel.

**Acceptance Scenarios**:

1. **Given** a built page, **When** a script is added to it on delivery — at the very start of the document, in the head or in the body —, **Then** it does not run, in Chromium or in WebKit.
2. **Given** the scripts and styles the build produced, **When** the page loads, **Then** they run, from the site's own `/_astro/` folder.
3. **Given** the counter's script, served from its domain, **When** a page with the counter loads, **Then** it runs, by the exception.
4. **Given** a resource from another domain that is not one of the counter's, **When** a page loads it, **Then** the policy blocks it, and the gate fails, naming the page and the resource.
5. **Given** a `style` attribute in the generated HTML, **When** the gate runs, **Then** it fails, naming the page and the element.
6. **Given** a code block whose highlighting brings a color or a font style the role table does not know, **When** the build runs, **Then** it fails, naming the file and the color or the style.
7. **Given** the role tokens set to the colors of `github-dark` and `github-light`, **When** the gate compares the highlighting with the default one, **Then** they are identical, pixel by pixel, in both themes, with the policy on and no violation.
8. **Given** a violation of the policy on any page, in either engine, **When** the gate opens it, **Then** the gate fails, naming the page and the engine.
9. **Given** the live site, **When** a page with the counter is opened, **Then** the counter runs and nothing is blocked, and the proof is recorded.
10. **Given** the live site, **When** a page is requested, **Then** its response carries in the header the same directives the page holds, and the proof is recorded.
11. **Given** a script served from the site's own domain outside the allowed paths, such as one under `/cdn-cgi/`, **When** a page loads it, **Then** it does not run, in Chromium or in WebKit.
12. **Given** a script or a style written inside a generated page, or an event-handler attribute, **When** the gate runs, **Then** it fails, naming the page and the element.

---

### User Story 3 - Every reader reaches the content (Priority: P2)

Whoever reads — by keyboard, by screen reader, with low vision, with reduced motion, without the site's style or without its font — reaches the same text and the same links. The gate opens every page in a browser, with the dark and the light color preference, and checks the contrast, the keyboard path, the visible focus, the states that do not depend on color alone, the reduced motion and the page with its style and its font blocked.

**Why this priority**: every visitor must reach the same information, whatever their vision, device or motion preference (Principle VI); the checks have to exist before the site's form, so that each part of it is born passing them.

**Independent Test**: on sample pages, plant a text below the minimum contrast, a link the keyboard cannot reach, an element focused with no visible focus, a state shown only by color, content shown only on hover, an animation that ignores reduced motion and content that disappears without the style; see the gate fail on each, naming the page and the element; with everything in order, see it pass in both color preferences.

**Acceptance Scenarios**:

1. **Given** every pair of text and background color, in both color preferences, **When** the gate checks the page, **Then** ordinary text reaches a contrast of 4.5:1 and large text 3:1, and a pair below its minimum fails the gate, naming the page and the element.
2. **Given** navigation by keyboard only, **When** the gate goes through a page, **Then** it reaches every link and every control, in the visual order, with visible focus on each; a link or control missed, out of order or focused with no visible focus fails the gate.
3. **Given** a state the page marks in its code — the current page in the menu, the selected language, the pressed theme button, the active step —, **When** the gate compares it with its ordinary version, **Then** something besides the color changes, such as an underline, the weight, a bar, an outline, a marker or a text; when only the color changes, the gate fails, naming the page and the element.
4. **Given** content that appears on hover, **When** its element receives keyboard focus, **Then** the same content appears.
5. **Given** the reduced-motion preference on, **When** any page loads, **Then** no animation or transition runs, and each piece appears in its final state.
6. **Given** the site's style blocked, **When** any page loads, **Then** it shows the same text and the same links as with the style, in reading order.
7. **Given** the site's own font blocked, **When** any page loads, **Then** the text appears at once, in the system font.
8. **Given** a font face declared without `font-display: swap`, **When** the gate runs, **Then** it fails, naming the file.
9. **Given** an item the accessibility check returns for review, such as text over an image, **When** the gate runs, **Then** the item appears in the gate's result for the editor's review, without failing it.
10. **Given** a link inside running text that differs from the text around it only by color, **When** the gate checks the page, **Then** it fails, naming the page and the link.
11. **Given** the current item marked by a filled background that contrasts with the background around it by at least 3:1, **When** the gate checks it, **Then** it passes, because the fill is a shape.

---

### User Story 4 - A published URL keeps leading to a page (Priority: P2)

A URL that changes or goes away enters the redirects the build generates, and the old URL leads, with no wait, to the new page or to the closest one. The gate compares the pages of the highest-numbered release with those of the build and fails a URL that disappeared without a redirect.

**Why this priority**: the link of each post stays on LinkedIn after the page changes; a link that leads nowhere loses the visit it brought.

**Independent Test**: with a published release, rename a page with a redirect and see the old URL lead to the new one; rename or remove another without a redirect and see the gate fail, naming the old URL; move the "latest" mark to an old release and see the comparison ignore it.

**Acceptance Scenarios**:

1. **Given** a published page that changes its URL, with a redirect, **When** the old URL is opened, **Then** it leads to the new one, with no wait.
2. **Given** a published page that changes its URL or goes away, without a redirect, **When** the gate runs, **Then** it fails, naming the old URL.
3. **Given** no published release yet, **When** the gate runs, **Then** there is no URL to compare, and the check passes.
4. **Given** the "latest" mark on an old release, **When** the gate compares the URLs, **Then** it uses the highest-numbered release.
5. **Given** a redirect whose target page does not exist in the build, **When** the gate runs, **Then** it fails, naming the redirect and its target.
6. **Given** GitHub unreachable or answering with an error, **When** the check tries to read the releases, **Then** it fails, naming the cause, and never passes for lack of an answer.
7. **Given** a published redirect that is later removed, **When** the gate runs, **Then** it fails, naming the old URL, because that URL belongs to the release.
8. **Given** a redirect whose target is itself a redirect, **When** the gate runs, **Then** it fails, naming the redirect and its target.

---

### User Story 5 - No code shows in the text (Priority: P2)

The reader never sees an HTML entity, an HTML tag or an internal identifier of the plan where the text should be. The gate reads the text of every generated page — what a reader sees and what a screen reader reads — and fails, naming the page and the text. Inside a code element, the same text is a deliberate mention and passes.

**Why this priority**: code shown in place of the text — an apostrophe escaped twice and shown as "&apos;", an identifier of the plan in a heading — is a defect the reader sees and the build does not catch on its own.

**Independent Test**: plant, one at a time, an apostrophe escaped twice, a tag escaped into the text and an identifier of the plan in a heading and in an alternative text; see the gate fail on each, naming the page; write an "&" in the text and the same entity, tag and identifier inside a code element, and see them pass.

**Acceptance Scenarios**:

1. **Given** an apostrophe escaped twice, `&amp;apos;` in the HTML, **When** the gate reads the page, **Then** it fails, naming the page and the text.
2. **Given** an internal identifier of the plan in the visible text, **When** the gate reads the page, **Then** it fails, naming the page and the identifier.
3. **Given** an HTML tag shown as text, **When** the gate reads the page, **Then** it fails, naming the page and the text.
4. **Given** an entity or an identifier in an alternative text or in an accessible name, **When** the gate reads the page, **Then** it fails, naming the page.
5. **Given** the character "&" written in the text, **When** the page is generated, **Then** it shows as "&", and the gate passes.
6. **Given** a note that shows `&apos;`, `<meta>` or `FR-001` inside a code element, **When** the gate reads the page, **Then** it passes.
7. **Given** the same text in the running text of the note, outside a code element, **When** the gate reads the page, **Then** it fails, naming the page and the text.

---

### User Story 6 - The weight of each page, measured when the owner asks (Priority: P3)

A command of its own, outside the gate, measures each page's weight — the HTML, the styles, the scripts, the fonts and the images a browser loads when it opens the page at phone width — and shows it separated by file type. The owner runs it, or asks the agent to run it, before deciding on a change; nothing runs it on its own, and no weight fails anything. The result stays with the owner: showing it on the site is a separate order.

**Why this priority**: performance is the quality this site sacrifices on purpose (`docs/architecture.md` §3; R-06); the number serves the owner's decision at a given moment, not a rule, so measuring it is never an obligation and costs nothing at each change.

**Independent Test**: run the command and read each page's weight by file type; add a script to one page, run it again and see that page's weight grow; load one file from two pages and see it counted in both; run the gate and see no weight measured.

**Acceptance Scenarios**:

1. **Given** the generated site, **When** the owner runs the weight command, **Then** it shows the weight of each page, separated by file type.
2. **Given** a script added to one page, **When** the command runs again, **Then** the measured weight of that page grows.
3. **Given** a file loaded by two pages, **When** the command measures them, **Then** it counts in the weight of each.
4. **Given** an image with several sizes, **When** the command measures its page, **Then** only the size the browser picks at phone width counts.
5. **Given** the counter's script, served from Cloudflare's domain, **When** the command measures a page with it, **Then** it lists the script by address, outside the sum.
6. **Given** the gate, the pre-commit hook and CI, **When** any of them runs, **Then** none measures the weight, and no weight fails anything.
7. **Given** the publication build, **When** it runs, **Then** no page holds the weight.

---

### User Story 7 - The code's names say what they hold (Priority: P3)

The code names everything in English, descriptively and briefly, and uses a single-letter name only for a variable or a parameter whose scope fits in 10 lines. A check of its own fails any other single-letter name, naming the file, the line and how many lines it lives.

**Why this priority**: one person maintains the code (C-02), and a name that hides what it holds costs the next reading; the rule touches the code, not the reader, and is the only lint rule the project keeps (`docs/decisions.md`, *Lint*).

**Independent Test**: plant each of the samples below in a file the check reads and see each give its expected result.

**Acceptance Scenarios**:

1. **Given** `for (let i = 0; …)` in a loop of up to 10 lines, **When** the gate runs, **Then** it passes.
2. **Given** `items.sort((a, b) => a.index - b.index)`, **When** the gate runs, **Then** it passes.
3. **Given** `i` in a loop of 11 lines or more, **When** the gate runs, **Then** it fails, naming the file, the line and how many lines the name lives.
4. **Given** `const t = useTranslations(locale)` at the module level, **When** the gate runs, **Then** it fails.
5. **Given** an import, a type, a property, a class or an element `id` with a single-letter name, **When** the gate runs, **Then** it fails, whatever its scope.
6. **Given** an Astro template expression holding `<br>`, an HTML comment or an `@click` attribute, which the TypeScript compiler cannot read, **When** the gate runs, **Then** it fails, naming the line; written as `<br />` or `{/* … */}`, it passes.
7. **Given** an Astro file on which Astro's compiler throws, **When** the gate runs, **Then** it fails, naming the file.

---

### Edge Cases

- An unquoted `source` or `method` holding " #" is cut at the comment by the YAML reader, with no error, and the schema would see a shorter value; the guard over the raw file catches it before the reader (FR-003).
- The draft mark is a field of the content, not placeholder text: the placeholder guard reads the values and the text, never the field names.
- Placeholder text has two guards on purpose: the one over the content files runs before the generator and does not depend on it (ADR-0001); the one over the generated pages runs after it and catches what the content guard cannot see, the interface text and the components.
- A merge with placeholder text passes the gate, by the escape, and fails the publication build: no release comes out, and the live site stays on the previous one until the text is replaced (R-01).
- The gate's build leaves the drafts out, like the publication build, so the gate checks exactly what would be published; only the development environment shows them.
- A policy written in the page does not reach the content that precedes it, so a script inserted before it would escape; the policy in the response header (FR-011) holds from the start of the document, and story 2 proves it with the script added at the very start, the worst case.
- The policy names locations, not digests, so it does not change between releases, and the server's header needs no change at a switch; it changes only when the list itself does, through a PR and the playbook, and a gate check keeps the header's directives and those the build writes identical.
- Astro writes each redirect page — and the root page that leads to Portuguese — from a fixed template of its own, with no `<html lang>` and no policy in the page (research §14); such a page only leads elsewhere, with one link. The header covers it, and the checks of the policy in the page and of story 3 leave it out, recognizing it by its `meta refresh`.
- Cloudflare serves the scripts it injects from the site's own domain, under `/cdn-cgi/`; the policy never allows the whole origin, so those scripts stay blocked, and a Cloudflare feature the owner wants enters by its exact path, through a PR.
- Cloudflare's script monitor adds a report-only policy to a sample of the pages ([003 FR-018](../003-hardened-monitored-server/spec.md#functional-requirements)); it blocks nothing, and the site's own policy still holds alongside it.
- The motion layer writes styles by script and is not affected by the absence of `style` attributes (`docs/decisions.md`, *Content security policy (CSP)*).
- If Cloudflare moves the counter's domains, the policy blocks the counter and the count stops (R-12); the domains live in one place ([003 FR-021](../003-hardened-monitored-server/spec.md#functional-requirements)), and the fix is a single change.
- A new language or a theme update in the highlighter brings a color the role table does not know; the build fails, naming it, and the table gains the role before the code block is published.
- Before feature 005-site-layout-desktop-mobile, the site has no theme, no own font and no motion: the checks of story 3 run over the minimal page and guard each part as it arrives.
- The gate finds a state by the mark in the code; a state shown without the mark escapes the comparison, which is why FR-020 requires the mark, and the owner's look at each visual task stays the second check. Which sign each state uses — underline, weight, bar, fill, outline, marker or text — is the owner's decision (Principle VII); the gate only requires that one exists.
- The focus the gate requires may be the browser's own; the site's own focus style, when it comes, is the owner's decision (Principle VII), and the gate still requires it visible.
- The gate's WebKit is not Safari: on Linux, where the gate runs it, what depends on the platform differs from Safari's, and it is not the iPhone's Safari; the owner's check on the device stays (ADR-0007).
- The browser checks run on every page, in two color preferences, and the gate's time grows with the number of pages; ADR-0007's reassessment trigger watches it, and the motion tests run with reduced motion or wait for the final state (R-08).
- A redirect page, once published, is itself a published URL: removing it later fails the gate like any other page.
- The published-URL check needs the network, so the pre-commit hook does not run it; a commit made by hand meets it in CI.
- A number in running text and a name written in Portuguese are not recognized safely by any guard; they stay with the review of whoever edits, before the commit.

## Requirements *(mandatory)*

### Functional Requirements

**The content guards**

- **FR-001**: The site's content — projects, notes and the profile, in each language — MUST live in content collections with a schema that fails every build on an invalid data field, naming the file (ADR-0001); this feature delivers the fields its guards read — the numbers, the draft mark and the images —, and the fields of each page arrive with feature 005-site-layout-desktop-mobile.
- **FR-002**: The schema MUST require, for every number in the content, its source, its method and its sample size, and the build MUST fail on a number that lacks any of them, naming the file (Principle I; research §2).
- **FR-003**: In the content's YAML, `source` and `method` MUST be written in quotes, and a guard over the raw file MUST fail an unquoted value, naming the file, because an unquoted value with " #" is cut at the comment without an error.
- **FR-004**: The publication build MUST fail when the data or the text of a project, a note or the profile holds placeholder text — "RASCUNHO", "DRAFT", "FICTÍCIO", "FICTITIOUS" or "PLACEHOLDER", as a whole word in capitals —, naming the file; the guard is a Node script over the content files, which the build command runs before the generator (Principle II; `docs/decisions.md`, *Guards outside the generator*). The publication build MUST also fail when the text of any generated page — the visible text, the alternative texts and the accessible names, whether they came from the content, the interface text or a component — holds a placeholder mark, naming the page.
- **FR-005**: The placeholder escape MUST hold only in the gate, for both guards of FR-004: with it, the gate passes and names each file and page that holds placeholder text; the publication build MUST run without it (`docs/decisions.md`, *Placeholder escape*; [002 FR-028](../002-commit-to-production/spec.md#functional-requirements)).
- **FR-006**: Projects and notes MUST carry a draft mark. While an item is marked as a draft, every build except the development environment MUST leave it out: no page of its own, no listing on any page and no link to it; the development environment MUST show it.
- **FR-007**: The gate MUST fail when the generated site holds a draft's page or a link to one, naming the page (§6, *Build guards*).
- **FR-008**: Every content image MUST have alternative text: the schema MUST require it for an image in the data, and a Node script over the content files MUST fail an image written in Markdown, the HTML written inside Markdown included, without it; an empty or blank alternative text counts as missing, and the build MUST fail, naming the file (Principle IV; `docs/decisions.md`, *Guards outside the generator*).
- **FR-009**: The guards MUST be proven on sample content kept apart from the site's content, which no build publishes (Principle II).

**Code shown in the text**

- **FR-010**: The gate MUST read, on every generated page, the text a reader sees and the text a screen reader reads — the visible text, the alternative texts and the accessible names — and fail, naming the page and the text, on an HTML entity shown as text, such as the "&apos;" left on the page by an apostrophe escaped twice; on an HTML tag shown as text; and on an internal identifier of the plan — `FR-NNN`, `SC-NNN`, `TNNN`, `C-NN`, `R-NN` or `ADR-NNNN`. Inside a code element, the same text is a deliberate mention and MUST pass; outside it, every occurrence fails. A character "&" written in the text MUST show as "&".

**The content security policy**

- **FR-011**: Every page the build renders from a component MUST carry a content security policy, written by the build, that lets run only the scripts from the site's own `/_astro/` folder, the theme script's file — from feature 005-site-layout-desktop-mobile on — and the counter's script, and only the styles from `/_astro/`; it MUST NOT allow the site's whole origin; and it loads everything else only from the site's own domain, with exactly two exceptions, the counter's script and its reporting domain, read from the one place of [003 FR-021](../003-hardened-monitored-server/spec.md#functional-requirements) (`docs/decisions.md`, *Content security policy (CSP)*; ADR-0005). Because a policy written in the page does not reach what precedes it, the web server MUST also send the same directives, without the hashes Astro adds in the page, in the response header of every response, the "not found" pages and the redirect pages Astro writes included — these carry no policy of their own; the policy does not change between releases, and a gate check MUST fail when the directives the server's configuration sends differ from those the build writes.
- **FR-012**: A script added to a page after the build — on delivery, anywhere in the page, the very start of the document included — MUST NOT run in the browser; the gate MUST prove it by adding scripts to a built page, in Chromium and in WebKit (R-05).
- **FR-013**: The gate MUST open every generated page in Chromium and in WebKit, Safari's engine, and fail on any violation of the policy, naming the page, the engine and the blocked resource (ADR-0007). The other browser checks of this feature run in Chromium only.
- **FR-014**: The generated HTML MUST NOT carry a `style` attribute, a script or style written inside the page — a data block that no browser runs, such as `application/json`, excepted — or an event-handler attribute; every script and style comes from a file. The gate MUST fail each, naming the page and the element.
- **FR-015**: Code highlighting MUST move every color and font style of the theme to a role class — such as keyword, constant and comment — and the build MUST fail on a color or a font style the role table does not know, naming the file and the color or the style; the color shown is each role's token, in both themes, and changes only in the style (`docs/decisions.md`, *Code block*).
- **FR-016**: A gate test, with the role tokens set to the colors of `github-dark` and `github-light`, MUST find the highlighting identical, pixel by pixel, to the default highlighting, in both themes, with the policy on.
- **FR-017**: Once the policy is live, it MUST be proven on the live site — a page's response carries in the header the same directives the page holds; a page with the counter loads it; and nothing on the page is blocked — and the proof MUST be recorded as FR-033 sets.

**Every reader reaches the content**

- **FR-018**: The gate MUST check every generated page in the browser with axe-core, with the dark and with the light color preference, and fail on every violation, naming the page, the rule and the element; ordinary text MUST reach a contrast of 4.5:1 and large text 3:1 (WCAG 2.2, level AA). The items the check returns for review MUST appear in the gate's result, for the editor's review (ADR-0007; Principle VI). The checks of FR-018 to FR-023 leave out the redirect pages Astro writes, which only lead elsewhere (edge cases).
- **FR-019**: By keyboard only, every page MUST let the reader reach every link and every control, in the visual order, with visible focus on every focusable element; the gate MUST fail a link or a control missed, reached out of order or focused with no visible focus, naming the page and the element.
- **FR-020**: A page MUST NOT show information by color alone, by hover alone or by motion alone: a state shown by color MUST also be shown by text or shape, and content that appears on hover MUST also appear on keyboard focus; the gate MUST fail each case, naming the page and the element (Principle VI). Every state a page shows MUST be marked in its code with the standard state attributes of HTML and ARIA, which screen readers also announce, and the gate MUST fail a link to the page itself inside a navigation without `aria-current="page"`, the part of the marking it can tell; the gate MUST compare each marked state — the current page, the selected language, a pressed control, the active step, an expanded item — and each link inside running text with its ordinary version, and fail when only the color changes. A filled background counts as shape when it contrasts with the background around it by at least 3:1 (WCAG 2.2, 1.4.11).
- **FR-021**: While the reduced-motion preference is on, an animation or a transition MUST NOT run on any page, and each piece MUST appear in its final state; the gate MUST fail otherwise, naming the page and the element.
- **FR-022**: With the site's style blocked, every page MUST show the same text and the same links as with it, in reading order; the gate MUST fail a difference, naming the page and the text or the link.
- **FR-023**: With the site's own font blocked, the text MUST appear at once, in the system font; every font face the site declares MUST use `font-display: swap`, and the gate MUST fail one without it, naming the file (`docs/decisions.md`, *Fonts*).

**Published URLs**

- **FR-024**: A URL that changes or goes away MUST enter the redirects the build generates, and the old URL MUST lead, with no wait, to the new page or to the closest one (research §14).
- **FR-025**: The gate MUST compare the pages of the highest-numbered release — never the one marked as latest —, read from the digest file attached to it ([002 FR-030](../002-commit-to-production/spec.md#functional-requirements)), with those of the build, and fail each URL that disappeared without a redirect, naming it; with no published release, there is nothing to compare, and the check passes.
- **FR-026**: The gate MUST fail a redirect whose target page does not exist in the build, or is itself a redirect, naming the redirect and its target.
- **FR-027**: The published-URL check reads the releases from GitHub, so it MUST run in `/suggest-commits` and in CI, and not in the pre-commit hook ([001 FR-002](../001-repository-foundation/spec.md#functional-requirements)); when the releases cannot be read, it MUST fail, naming the cause, and only a successful read that finds no release passes as before the first publication.

**The weight of each page**

- **FR-028**: A command of its own, outside the gate, MUST measure and show, when run, the weight of each generated page — the HTML, the styles, the scripts, the fonts and the images a browser loads when it opens the page at phone width, each file at the size the build writes it —, separated by file type; a file loaded by two pages counts in the weight of each (`docs/architecture.md` §3; R-06).
- **FR-029**: The weight command MUST run only when the owner runs it, or asks the agent to; the gate, the pre-commit hook and CI MUST NOT run it, and no weight fails anything. A build MUST NOT write the weight into a page: showing it on the site is a separate order of the owner, case by case (`docs/decisions.md`, *The site's own numbers*). The weight MUST count the site's own files; a file from another domain, such as the counter's script, MUST be listed by address, outside the sum.

**The code's names**

- **FR-030**: The code MUST name every variable, constant, parameter, function, type, property, class and `id` in English, descriptively and briefly, and MUST NOT use a single-letter name, except for a variable or a parameter whose scope — the loop, the function or the block that declares it — fits in 10 lines (`docs/decisions.md`, *Project language*, *Lint*).
- **FR-031**: A gate test of its own, over the TypeScript compiler, MUST measure the scope of each single-letter name in every TypeScript, JavaScript and Astro file of the repository and fail one that lives more than 10 lines, naming the file, the line and how many lines it lives; an import, a type, a property, a class — in the code or in the markup — or an element `id` with a single-letter name MUST fail whatever its scope. In an Astro file, a template expression the TypeScript compiler cannot parse MUST fail, naming its line, so markup inside a template expression is written as TSX also accepts it, and an Astro file Astro's compiler cannot parse MUST fail, naming the file (ADR-0014). No other lint rule enters without a measured defect it would catch (`docs/decisions.md`, *Lint*).

**The gate**

- **FR-032**: Every check this feature adds — not the weight command of FR-028, which stays outside the gate — MUST enter the one gate command ([001 FR-001](../001-repository-foundation/spec.md#functional-requirements)) and run on the owner's machine and in CI ([002 FR-010](../002-commit-to-production/spec.md#functional-requirements)); those that need no network MUST also run in the pre-commit hook ([001 FR-002](../001-repository-foundation/spec.md#functional-requirements)); a check MUST NOT be downgraded to a warning (Principle IV).

**The records**

- **FR-033**: Every scenario proven by a command outside the gate's own tests, such as the live proof of FR-017, MUST be recorded with the command and its result, versioned in this feature's folder, as [002 FR-052](../002-commit-to-production/spec.md#functional-requirements) sets for a check made from outside.

### Key Entities

- **Number with provenance**: a value published by the site, with its source, its method and its sample size; in the content's YAML, the source and the method are quoted.
- **Content item**: a project, a note or the profile, in one language, with its data, its text and its images, each image with alternative text; projects and notes also carry the draft mark.
- **Draft mark**: the field that keeps a project or a note out of every build except the development environment.
- **Placeholder mark**: one of "RASCUNHO", "DRAFT", "FICTÍCIO", "FICTITIOUS" and "PLACEHOLDER", as a whole word in capitals, in the data or the text of a content item, or in the text of a generated page.
- **Content security policy**: the places scripts and styles may come from — the site's `/_astro/` folder, the theme script's file and the counter's script —, the site's own domain for everything else and the counter's two domains; the same for every page and every release, written in the page by the build and sent by the web server in the response header.
- **Highlight role table**: each color and font style of the highlighting theme, mapped to a role class; an entry missing from it fails the build.
- **Published URL set**: the pages of the highest-numbered release, read from the digest file attached to it.
- **Redirect**: an old URL and the page it leads to, generated by the build.
- **Page weight**: per page, measured only when the weight command runs, the bytes of each file type a browser loads at phone width, the files counted and the files from other domains listed apart.
- **Gate finding**: what failed, with the file and the line, or the page and the element, and the text, the identifier, the URL or the name involved.
- **Verification record**: a scenario proven by a command outside the gate's tests, with the command and its result, in the place FR-033 sets.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of the forbidden samples in stories 1, 2, 3, 4, 5 and 7 fail the build or the gate, naming the file, the page, the URL or the line; 100% of the allowed samples pass.
- **SC-002**: A publication build that completes holds 0 pages with placeholder text, a number without provenance or a content image without alternative text, 0 draft pages and 0 links to a draft.
- **SC-003**: On 100% of the generated pages, no script runs beyond those the build produced and the counter's, and there are 0 policy violations, in the gate and in the live proof.
- **SC-004**: 100% of the generated pages pass story 3 in both color preferences: 0 accessibility violations, 100% of the links and controls reached by keyboard with visible focus, and the same text and links with the style blocked.
- **SC-005**: 100% of the URLs of the highest-numbered release lead, in the new build, to a page, directly or through a redirect with no wait.
- **SC-006**: Each run of the weight command shows the weight of 100% of the generated pages, by file type, and no run of the gate measures the weight.
- **SC-007**: The code the naming check reads holds 0 single-letter names outside a variable or a parameter whose scope fits in 10 lines.
- **SC-008**: 100% of the scenarios proven by a command outside the gate's tests have a record in the place FR-033 sets.

## Assumptions

- The owner is the only editor and holds every account involved (C-01, C-02); the agent is Claude Code, under the permissions of feature 001.
- Features 002 and 003 are implemented: the gate in CI, the publication build without the escape, the release with the digest file attached, the minimal page, and the counter, with its two domains in one place.
- The real texts, numbers and images come from the owner with feature 006-real-content-and-translation (C-03); until then, the guards are proven on sample content apart from the site's.
- The named tools — the content collections and the content security policy of the generator, its code highlighter, the TypeScript compiler, and the HTML and browser checks — come from ADR-0001, ADR-0007 and `docs/decisions.md`; they are constraints of this feature, not choices of it.
- The placeholder marks are matched as whole words in capitals, as they are written to stand out; "FICTITIOUS" joins the list as the English counterpart of "FICTÍCIO", since every page exists in both languages, and the word "draft" in lowercase running text, as in a note about writing specs, passes.
- The naming check reads every TypeScript, JavaScript and Astro file of the repository — the site's code and the gate's own scripts and tests; the Python of the server's release pull lies outside the TypeScript compiler and stays with the editor's review. A type parameter, such as `<T>`, is a parameter and follows the scope rule; a function, a method and an enum and its members are named like a function, a type and a property; an export alias of one letter fails, like an import; a label, which the rule does not list, and `_` and `$`, which are not letters, are outside it; and a property whose name an outside library's type imposes, such as `{ x, y }` for a browser library's coordinates, is not the code's to name.
- **Scope boundary — feature 002**: feature 002 delivers the valid HTML, the internal links and the page without script ([002 FR-007](../002-commit-to-production/spec.md#functional-requirements), [002 FR-008](../002-commit-to-production/spec.md#functional-requirements)); this feature adds the other checks over the generated pages. It also adds the fixed policy header to the web server's configuration.
- **Scope boundary — feature 003**: feature 003 looks for added script on the live site, every week, and watches it at the edge; this feature stops it from running in the browser. Feature 003's counter, planned as a script written inside the page, becomes a script file under this feature's policy, with its token in a data block of the page.
- **Scope boundary — feature 005**: the pages that show a number show its source, method and sample size on the page or one link away from it; the theme tokens, with the contrast test of the interface components over the token pairs (WCAG 1.4.11, which axe-core does not check, ADR-0007); the theme script, as a file of its own at the path the policy names; each role's highlighting color (Principle VII); and the motion layer and the fonts, which the checks of story 3 guard — all belong to feature 005-site-layout-desktop-mobile. The site's own numbers, also in feature 005, leave the weight out (`docs/decisions.md`, *The site's own numbers*).
- **Scope boundary — feature 006**: the real numbers, texts and images, and the draft mark identical in each language pair (`docs/decisions.md`, *Translation guards*), belong to feature 006-real-content-and-translation.
- **Out of scope**: a weight limit, which the owner sets after the owner's own tests (`docs/architecture.md` §3); another lint rule, which enters only with a measured defect; a number in running text and a name in Portuguese, which stay with the editor's review; code drawn inside an image, which stays with the review.
