# Feature Specification: The site's shape, on the computer and on the phone

**Feature Branch**: `005-site-layout-desktop-mobile`

**Created**: 2026-11-24

**Status**: Draft

**Input**: User description: "Gives the site the form the owner decides by seeing and testing (Principle VII): the parts every page shares, every page in Portuguese and in English, the dark and the light themes, the tokens and the fonts, the projects, the notes with their drawn explanation, the profile, the motion layer, the site's own numbers, the metadata with the share preview, and the icon and the browser bar color. It comes after the guards, so that each part of the form is born checked by them. In every visual part, the computer step comes first, in the development environment, and right after it the phone step, with the preview on the local network opened on the phone; the two close together. A section with no requirement of its own enters only as part of the profile or through a new requirement."

## Clarifications

### Session 2026-11-24

- Q: Are the phone and the computer fixed by a width and a height? → A: No. They are device profiles of an industry model, the device registry of the gate's browser, each run in the engine the registry names for it; no width, height or other measure of the layout is fixed in this spec.
- Q: Which device profiles does the gate use? → A: As a starting point, not a definition: Desktop Chrome, Galaxy S9+ in Chromium and iPhone 17 in WebKit. The owner decides the real set while the pages are developed, after as many test runs as needed, each recorded.
- Q: Which of feature 004's browser checks also run under the phone profiles? → A: Those whose result depends on the layout: the accessibility check, the keyboard path with its focus, and the states beyond color. The page without style, without the font and with reduced motion run under one profile.
- Q: Must the gate catch text drawn over other text? → A: Yes. Under every chosen profile, visible text that overlaps other visible text fails the gate, naming the page, the profile and both elements.
- Q: What is "no declared preference", when current browsers report light for a system with no setting? → A: A browser that reports no color-scheme preference gets the dark theme; a system with no setting, which current browsers report as light, gets the light theme.

### Session 2026-11-29

- Q: Does the site tell the visitor what a visit sends and where it goes? → A: Yes. A short privacy page in each language, linked from the footer of every page, says it, as the [threat model](../../docs/threat-model.md) §2, *Visitor data*, lists it; its text is the owner's, a content item under feature 006's pair guards, and its form is the owner's, decided by seeing it.

## User Scenarios & Testing *(mandatory)*

The visitors are people who assess technical profiles, arriving mostly through the link in a LinkedIn post, often on a phone (`docs/architecture.md` §1). The owner is the only person who writes, maintains and publishes the site (C-02), and the texts, the numbers and the images come from the owner (C-03); the agent, Claude Code, writes the code under the permissions of feature 001. The look — the palette, the typography, the sections and their order, the animations, the routes, the navigation items, the form of each shared part and of the theme control, the hero, the preview template, each highlighting role's color and the icon — is the owner's, decided after seeing and testing it (Principle VII; C-07): this spec fixes what each part does and guarantees, never how it looks. Until feature 006-real-content-and-translation brings the real content, the pages are built and tested on sample content that no build publishes (Principle II; [004 FR-009](../004-nothing-ships-broken/spec.md#functional-requirements)). Every check of this feature runs in the one gate command, on the owner's machine before each commit is accepted and in the CI of each PR ([001 FR-001](../001-repository-foundation/spec.md#functional-requirements), [002 FR-010](../002-commit-to-production/spec.md#functional-requirements)), next to the checks of feature 004-nothing-ships-broken, which every page this feature adds must pass.

### User Story 1 - Every page, in both languages, with the same frame (Priority: P1)

A visitor lands on any page — the home, a project, a note, the "not found" page — and finds the same frame: a skip link as the keyboard's first stop, the brand "Rodrigo Norys" leading home, the main navigation showing where they are, the contact link to LinkedIn, the footer, and the link to the same page in the other language. Every page exists in Portuguese and in English, and switching keeps the visitor on the same page.

**Why this priority**: the frame holds every other part; the contact link is the only path of the success criterion (C-05), and a visitor who does not read Portuguese needs the English page.

**Independent Test**: build the site on sample content; on each page of each language, press Tab once and follow the brand, the current navigation item, the contact link and the language link; open nonexistent URLs at several depths under each prefix and with none; search the generated site for an e-mail address and a form.

**Acceptance Scenarios**:

1. **Given** any page, **When** the visitor presses Tab for the first time, **Then** the skip link receives focus and leads to the main content.
2. **Given** a page in either language, **When** the visitor follows the brand, **Then** it leads to the home of that language.
3. **Given** a project's page, **When** it loads, **Then** the navigation item that leads to the projects is marked as current, in the code and by a sign beyond color.
4. **Given** any page, in either language, **When** it loads, **Then** it shows the link to the owner's LinkedIn profile, labeled as contact in the page's language, and the footer.
5. **Given** a project's page in Portuguese, **When** the visitor follows "English", **Then** the same project's page opens in English, and its "Português" leads back.
6. **Given** a page whose language link leads to a page that does not exist, or to a page other than its counterpart, **When** the gate runs, **Then** it fails, naming the page.
7. **Given** an interface text present in one language and missing in the other, **When** the build runs, **Then** it fails, naming the text.
8. **Given** a `mailto:` link, a form or an e-mail address in the running text of a generated page, **When** the gate runs, **Then** it fails, naming the page; the same address inside a code element passes.
9. **Given** a nonexistent URL under the Portuguese prefix, under the English prefix or with no prefix, at any depth, **When** it is opened, **Then** the "not found" page of that language — Portuguese when there is no prefix — shows with its shared parts, its style and working links, and its language link leads to the other language's home.
10. **Given** the root, **When** it is opened, **Then** it leads to the Portuguese home, is not indexable and declares the Portuguese home as canonical ([002 FR-004](../002-commit-to-production/spec.md#functional-requirements), [002 FR-045](../002-commit-to-production/spec.md#functional-requirements)).

---

### User Story 2 - The look comes from one place, in two themes (Priority: P1)

Every color, type family and spacing of the site lives in one place, as tokens, in a dark and a light theme. On the first visit, the site opens in the theme the visitor's system prefers, and in the dark when the browser reports no preference; a control on every page switches it, and the choice holds on every page and in the next visits, in that browser. Every text and interface color reaches its minimum contrast over its background, in both themes, and the site's own font never keeps the text invisible.

**Why this priority**: every visual part is built from the tokens, and the contrast must hold before the parts exist (Principle VI); a visitor who chose a theme expects it on every page they open.

**Independent Test**: on sample pages, open the site with the system in dark mode and in light mode, and read the dark default in the stylesheet, for a browser that reports no preference; switch with the control, open another page and come back later; turn the script off; refuse the browser's storage; plant a color outside the tokens and a pair below its minimum; block the site's font.

**Acceptance Scenarios**:

1. **Given** a first visit with the system in dark mode, **When** a page opens, **Then** it is in the dark theme.
2. **Given** a first visit with the system in light mode, **When** a page opens, **Then** it is in the light theme.
3. **Given** a first visit in a browser that reports no color-scheme preference, **When** a page opens, **Then** it is in the dark theme.
4. **Given** script on, **When** any page loads, **Then** it offers the theme control, with an accessible name in the page's language and its state marked.
5. **Given** the visitor chooses light on the home page, **When** they open a project's page, **Then** it opens in light.
6. **Given** the visitor chose light by the control, **When** they come back later in the same browser with the system in dark mode, **Then** the site opens in light, and no page shows the dark theme first.
7. **Given** a browser that refuses to store the choice, **When** the visitor uses the control, **Then** the open page switches with no error, and the next page follows the system.
8. **Given** script off, **When** any page loads, **Then** it follows the system's theme and shows no control.
9. **Given** the same page in each theme, **When** they are compared, **Then** they hold the same text and the same links.
10. **Given** a color value written outside the tokens — in a style, a component or a drawing —, **When** the gate runs, **Then** it fails, naming the file and the line.
11. **Given** every declared pair of a foreground token over a background token, in both themes, **When** the gate tests them, **Then** ordinary text reaches 4.5:1, and large text and interface components 3:1; a pair below its minimum fails, naming the pair and the theme.
12. **Given** the site's own font blocked, **When** a page loads, **Then** the text appears at once, in the system font.
13. **Given** a code block, in either theme, **When** the page loads, **Then** each highlighting role shows its token's color.

---

### User Story 3 - On the phone as on the computer (Priority: P1)

The visitor who opens the link from the LinkedIn app on a phone reads the same page as on the computer: the same text, links and controls, with nothing past the screen's edge, no text over other text and a navigation that opens without script. The owner sees and tests every visual part first on the computer and right after on the phone, and the part closes only when both are approved.

**Why this priority**: most visitors arrive from a LinkedIn post, often on a phone (`docs/architecture.md` §1); a page that breaks on the phone loses the visit the post brought.

**Independent Test**: run the test run of FR-017 and read what each device profile provides; open every page under each chosen phone and computer profile; plant an element wider than the screen and a text over another; fold the navigation under a phone profile and open it with script off; run the gate's browser checks under the phone profiles; open the preview on the local network on the phone.

**Acceptance Scenarios**:

1. **Given** any page under each chosen phone profile, **When** it loads, **Then** no content passes the screen's edge, neither scrolling sideways nor cut off; a code block or the place of the projects may scroll sideways inside itself and is reachable by keyboard.
2. **Given** an element wider than the profile's screen, whether the page scrolls sideways or cuts it off, **When** the gate runs, **Then** it fails, naming the page, the profile and the element.
3. **Given** a phone profile, with the navigation folded into a menu, **When** the visitor opens it with script off, **Then** it opens, and every item works.
4. **Given** the same page under a phone profile and under a computer profile, **When** they are compared, **Then** they hold the same text, links and controls.
5. **Given** the gate's browser checks named in FR-019, **When** the gate runs, **Then** they also run under the phone profiles.
6. **Given** a visual part the owner approved on the computer, **When** the pass goes on, **Then** the phone step follows at once, through the preview on the local network, and the part closes only with both approvals recorded.
7. **Given** visible text drawn over other visible text under any chosen profile, such as navigation items piled on the brand, **When** the gate runs, **Then** it fails, naming the page, the profile and both elements.
8. **Given** a profile the registry names for WebKit, such as an iPhone, **When** the gate runs it, **Then** it runs in WebKit, and a profile named for Chromium runs in Chromium.

---

### User Story 4 - The projects, in one place and each on its own page (Priority: P1)

The home page presents every published project in one place that does not grow with their number, each leading to its own page. A project's page tells the need that gave rise to it, what was built and the decisions made and, where there are any, its results, each number with its source, method and sample size at hand.

**Why this priority**: the projects are what the assessor comes to see; a page per project gives each one room for its data without lengthening the home page.

**Independent Test**: on sample content, publish two projects and a draft, then add a third; compare the home page's height under each profile; open each project's page; give one project a result in numbers and another none.

**Acceptance Scenarios**:

1. **Given** a published project, **When** the home page loads, **Then** it appears in the place of the projects and leads to its page.
2. **Given** a project marked as a draft, **When** the publication build runs, **Then** it is absent from that place ([004 FR-006](../004-nothing-ships-broken/spec.md#functional-requirements)).
3. **Given** a project added to the content, **When** the home page is built again, **Then** its height does not change, under any chosen phone or computer profile.
4. **Given** more projects than the place shows at once, **When** the visitor uses only the keyboard, or has script off, **Then** every project is reachable.
5. **Given** a project's page, **When** it loads, **Then** it shows the need, what was built and the decisions.
6. **Given** a project's content without its need, what was built or a decision, **When** the build runs, **Then** it fails, naming the file.
7. **Given** a project with a result in numbers, **When** its page loads, **Then** each number shows its source, method and sample size on the page or one link away from it.
8. **Given** a project with no result in numbers, **When** its page loads, **Then** it shows no result block.
9. **Given** no published project, **When** the home page loads, **Then** the place of the projects does not appear.

---

### User Story 5 - The notes, with the idea drawn step by step (Priority: P2)

The home page presents the published notes, newest first, in a place that does not grow with their number. Each note has its own page, with its title, date, subjects, text and a drawn explanation: the idea told in steps, with a drawing that builds up and a text caption at each step, so that a reader who is not technical can follow it. A note tied to a decision of a project leads to that decision, and the decision leads back to the note.

**Why this priority**: the notes show how the owner thinks, and the drawn explanation reaches the reader who is not technical; they add to the projects, which come first.

**Independent Test**: on sample content, publish two notes with different dates and two with the same date, then add one more; tie a note to a decision; open a note with script off, with reduced motion and by keyboard only.

**Acceptance Scenarios**:

1. **Given** two notes, **When** the home page loads, **Then** the one with the more recent date comes first.
2. **Given** two notes with the same date, **When** the site is built, **Then** they come in the same order in both languages, by their identifier.
3. **Given** a note added to the content, **When** the home page is built again, **Then** its height does not change, under any chosen phone or computer profile.
4. **Given** a note without its title, date, subjects, text or drawn explanation, **When** the build runs, **Then** it fails, naming the file.
5. **Given** a note tied to a decision of a project, **When** the pages are built, **Then** the note links to the decision, and the decision links back to the note.
6. **Given** a note tied to a decision that does not exist, **When** the build runs, **Then** it fails, naming the file and the decision.
7. **Given** a note's drawn explanation with script off, **When** the page loads, **Then** every step and its caption show, with no step buttons.
8. **Given** script on, **When** the page loads, **Then** the step buttons appear, reachable by keyboard, with visible focus, and the active step is marked in the code and by a sign beyond color.
9. **Given** reduced motion, **When** the visitor moves from step to step, **Then** each step appears directly in its final state.

---

### User Story 6 - The profile, from one place (Priority: P2)

The assessor finds who the owner is: the focus, the tools, the experience, the education and the hiring conditions — city and country, time zone, hiring formats and availability. Each link of the profile lives in one place in the content and is the same wherever the site shows it.

**Why this priority**: the assessor needs to know how far the owner's knowledge goes and whether the hiring conditions fit; the projects show the work, the profile frames it.

**Independent Test**: on sample profile content, see each field shown; remove one and build; change the LinkedIn link in its one place and see every page follow.

**Acceptance Scenarios**:

1. **Given** the profile, **When** it loads, **Then** it shows the focus, the tools, the experience, the education and the hiring conditions — city and country, time zone, hiring formats and availability.
2. **Given** the profile's content without one of them, **When** the build runs, **Then** it fails, naming the file and the field.
3. **Given** a link of the profile changed in its one place, **When** the site is built, **Then** every place that shows it — the contact link of every page included — shows the new one, with no second place edited.

---

### User Story 7 - A shared link shows a card (Priority: P2)

When the owner posts the link of any page on LinkedIn, the post shows a card with the page's title, description and preview image. Every page declares its title, description, canonical URL and languages; the browser tab shows the site's icon, distinguishable in light and dark mode; and the browser bar takes the page's background color, in the theme in use.

**Why this priority**: the post is what opens the 30-day window of the success criterion, and the card is the first thing a reader of the post sees.

**Independent Test**: build the site and read each page's declarations; remove a page's preview image and a field; switch the theme and read the bar color; measure the icon's colors against the tab backgrounds; once live, paste the link of each kind of page into a LinkedIn post.

**Acceptance Scenarios**:

1. **Given** any page, **When** it is built, **Then** it declares its title and description in its language, its canonical URL — the domain plus its path —, its own language and the same page in the other language.
2. **Given** any page, **When** it is built, **Then** it declares the preview's title, description, URL, type and image, with the image's alternative text.
3. **Given** a page without a preview image, or without any of those fields, **When** the gate runs, **Then** it fails, naming the page and the field.
4. **Given** the build, **When** it runs, **Then** it generates one preview image per page and per language, from the template the owner chose, with the site's tokens, at the size LinkedIn recommends.
5. **Given** the live site, **When** the link of the home, of a project and of a note, in each language, is pasted into a LinkedIn post, **Then** each shows a card with title, description and image, and the proof is recorded.
6. **Given** the theme in use, **When** a page loads, **Then** the browser bar's color is the page background token of that theme, and switching by the control switches it too.
7. **Given** the icon, **When** the gate checks it, **Then** every color in it is a palette token, with a contrast of at least 3:1 against the browser's tab background, in light and in dark mode.

---

### User Story 8 - Motion that never hides the content (Priority: P2)

The home page opens with the hero and the sections in the order the owner chose, and the motion layer animates over the finished page — entrance, effects on text, drawing — without ever creating or hiding content. Without script, with the script failing or with reduced motion, the page is the same, still and complete.

**Why this priority**: motion is the site's signature, not its content (Principle III); every visitor must reach the same information, whatever their motion preference (Principle VI).

**Independent Test**: load an animated page with script off, with its script blocked and with reduced motion, and compare its text and links with the page at rest; run its browser test repeatedly with no change; compare the Motion modules in the generated scripts with those of a build importing every Motion export.

**Acceptance Scenarios**:

1. **Given** an animated page with script off, **When** it loads, **Then** it shows still and complete.
2. **Given** an animated page whose script fails to load, **When** it loads, **Then** no content stays hidden.
3. **Given** reduced motion, **When** an animated page loads, **Then** no animation runs, and each piece appears in its final state.
4. **Given** a drawing made by script, **When** a screen reader reads the page, **Then** it skips the drawing as decoration, and no information lives only in it.
5. **Given** the gate's test of an animated page, **When** it runs repeatedly with no change to the code, **Then** it waits for the final state and gives the same result every time.
6. **Given** the first page with animation, **When** it is built, **Then** the generated scripts hold only the Motion modules the pages' imports reach, and the proof is recorded.

---

### User Story 9 - The site's own numbers come from the site (Priority: P3)

The site shows numbers about itself — how many tests, how many checks, how many pages —, each counted from the repository at build time, never typed, and each with where it came from: the version it was counted from, what it counts and how.

**Why this priority**: a number about the site typed by hand ages in silence; counted at build time, it follows the site (Principle I). It is proof of the method, not the content the assessor comes for.

**Independent Test**: build the site and read each number with its provenance; add a test to the gate and a page to the sample content; build again and see the numbers change with no text edited.

**Acceptance Scenarios**:

1. **Given** a test added to the gate, **When** the site is built again, **Then** the published count of tests changes, with no text edited.
2. **Given** a page added to the site, **When** the site is built again, **Then** the published count of pages changes, with no text edited.
3. **Given** any of the site's own numbers, **When** its page loads, **Then** it shows its source — the published version it was counted from —, its method — what it counts and how — and its sample — the whole repository at that version.
4. **Given** the publication build, **When** it runs, **Then** no page holds the pages' weight ([004 FR-029](../004-nothing-ships-broken/spec.md#functional-requirements)).

---

### User Story 10 - The visitor reads what a visit sends and where it goes (Priority: P3)

From the footer of any page, the visitor opens the privacy page of the page's language: what a visit sends, where it goes, what for, for how long, who controls it and how to reach the owner — the information the LGPD's art. 9 lists for whoever's data is processed.

**Why this priority**: the site sends a visit's request to Cloudflare and the counter's beacon to Web Analytics ([threat model](../../docs/threat-model.md) §2, *Visitor data*); the visitor is owed a plain account of it, and whether the LGPD binds a personal portfolio is a legal question this project does not settle (research §28). The page adds nothing the assessor comes for, so it waits for the frame.

**Independent Test**: build the site on sample content; on each page of each language, follow the footer's privacy link and see the privacy page of that language, with its shared parts and its language link; remove the sample notice of one language and see the build fail.

**Acceptance Scenarios**:

1. **Given** any page, the "not found" pages included, **When** it loads, **Then** its footer holds a link to the privacy page of its language, labeled in that language.
2. **Given** the privacy page in Portuguese, **When** the visitor follows "English", **Then** the English privacy page opens, and its "Português" leads back.
3. **Given** a page whose footer lacks the privacy link, or whose link leads to the other language's privacy page, **When** the gate runs, **Then** it fails, naming the page.
4. **Given** the privacy notice missing in one language, **When** the build runs, **Then** it fails, naming the file.

---

### Edge Cases

- A visitor who chose a theme and later changes the system's theme stays on the choice; one who never chose follows the system, also during the visit.
- If the theme script fails to load, the page follows the system's theme, as without script; the stored choice comes back on the next page that loads the script.
- The theme control has two states, dark and light; a visitor who wants the site to follow the system again clears the site's data in that browser (Assumptions).
- The "not found" page is served at whatever URL was asked, at any depth ([002 FR-044](../002-commit-to-production/spec.md#functional-requirements)), so every link and every file it loads resolves from the site's root, never from the page's own path.
- A missing URL has no counterpart in the other language, so the language link of the "not found" page leads to that language's home.
- Until feature 006 brings the real content, the publication build has no published project, note or profile: the home page shows the shared parts and no empty section (FR-007); the owner decides when that version goes live.
- With the site's style blocked, the places of the projects and of the notes grow with their number; the check of the page without style asks only for the same text and the same links ([004 FR-022](../004-nothing-ships-broken/spec.md#functional-requirements)).
- A decision's address comes from its identifier, the same in both languages, and not from its title, so the translation of the title does not break the link from a note.
- A note tied to a decision of a project marked as a draft would link to a page that is not published; the gate fails it ([004 FR-007](../004-nothing-ships-broken/spec.md#functional-requirements)), and the note waits for the project.
- An e-mail address inside a code element, as in a note about git configuration, is a mention, not a contact, and passes, as code mentions pass in [004 FR-010](../004-nothing-ships-broken/spec.md#functional-requirements); a `mailto:` link fails anywhere.
- An animation's starting state — hidden, moved, scaled — is applied by the script that runs it; written in the style, it would leave the content hidden when the script fails (Principle III).
- Reduced motion removes the animation, not the interaction: the step buttons still move from step to step, and each step appears directly in its final state.
- A drawing made by script, such as a canvas, is decoration: a text in it would exist only with script, which Principle III forbids.
- The preview image carries the page's title in the page's language, so each language has its own, and a page whose title changes gets a new image at the next build. LinkedIn may keep a card it has already read, so a changed preview shows only once LinkedIn reads the page again.
- The tab background differs between browsers and between light and dark mode; the icon is checked against the tab backgrounds of the gate's browsers in both modes, whose values the plan records.
- The gate's WebKit is not Safari — on Linux, where the gate runs it, what depends on the platform differs from Safari's — nor the iPhone's Safari, whose engine, WebKit, the LinkedIn app's browser on the iPhone also uses; the owner's look on the phone stays the check of that browser (ADR-0007).
- The phone step serves the built site to the owner's local network, only while the owner checks; nothing in it is published, and the gate's build already leaves the drafts out ([004 FR-006](../004-nothing-ships-broken/spec.md#functional-requirements)).
- The same profile breaks differently in each engine: in the owner's test run of 2026-11-24 ([verification.md](verification.md)), the same iPhone profile let the header pass the screen's edge in Chromium and piled its items on one another in WebKit, and only WebKit found targets too small to touch; that is why each profile runs in the engine its registry entry names (FR-017).
- A phone browser widens the page to fit content wider than the screen, so the page measured against its own width never seems to scroll sideways; the edge of FR-017 is the profile's screen, and content cut off past it fails as much as content that scrolls.
- A part fixed on the screen, such as a header that stays at the top, covers different text at each scroll position; the overlap check of FR-045 reads the page in its flow, at rest, and the owner's look on the phone covers the fixed part.
- Each phone profile adds to the browser checks it runs about the time of the computer's run (the owner's test run of 2026-11-24 ([verification.md](verification.md))); ADR-0007's reassessment trigger watches the gate's time.
- The weight of the first page with animation is measured only when the owner orders it ([004 FR-028](../004-nothing-ships-broken/spec.md#functional-requirements)); the proof of FR-035, that the build leaves out the Motion modules the pages' imports do not reach, stands apart from it.
- What each of the site's own counts counts — which tests, which checks, which pages — is set in the plan and shown next to the number, as its method, so the reader sees what was counted.

## Requirements *(mandatory)*

### Functional Requirements

**Every page, in both languages**

- **FR-001**: Every page MUST exist in Portuguese (pt-br) and in English (en), each language under its own URL prefix (`docs/decisions.md`, *Languages and routes*). The interface text — every label, heading and accessible name of the pages that is not content — MUST exist in both languages, kept apart from the pages, and the build MUST fail on an interface text missing in either language, naming it. The content of each page comes in language pairs, whose guards belong to feature 006-real-content-and-translation (`docs/decisions.md`, *Translation guards*).
- **FR-002**: Every page MUST offer the link to the same page in the other language, named in that language ("English", "Português"), and that page MUST offer the way back. No language link MUST lead to a nonexistent page: the gate MUST fail a page without its language link, or whose link does not lead to the same page in the other language, naming the page.
- **FR-003**: Each route name MUST be in the page's language, chosen by the owner (`docs/decisions.md`, *Languages and routes*; Principle VII). The root keeps leading to the Portuguese home, not indexable and with the Portuguese home as canonical ([002 FR-004](../002-commit-to-production/spec.md#functional-requirements), [002 FR-045](../002-commit-to-production/spec.md#functional-requirements)).
- **FR-004**: Every page, the "not found" pages included, MUST show the shared parts: a skip link, as the first focusable element, leading to the main content; the brand "Rodrigo Norys", leading to the home of the page's language; the main navigation, marking the current section, when there is one, in the code and by a sign beyond color ([004 FR-020](../004-nothing-ships-broken/spec.md#functional-requirements)); the link to the owner's LinkedIn profile, labeled as contact in the page's language; and the footer. The navigation items and the form of every shared part are the owner's (Principle VII).
- **FR-005**: The site MUST NOT publish an e-mail address or a contact form (C-05): the gate MUST fail, naming the page, a `mailto:` link, a form, or an e-mail address in the text of a generated page outside a code element.
- **FR-006**: The "not found" page of each language ([002 FR-005](../002-commit-to-production/spec.md#functional-requirements)) MUST work at any URL the web server answers with it, at any depth: its links and every file it loads MUST resolve from the site's root. Its language link MUST lead to the other language's home.
- **FR-007**: A section or block with no published item MUST NOT appear: no page shows an empty section.

**Tokens, fonts and themes**

- **FR-008**: The colors of both themes, the typography and the spacing MUST live in one place, as tokens in the site's own style, with no CSS framework (research §7; `docs/architecture.md` §6, *Design tokens*); the icon, the browser bar color, the preview image and the highlighting role colors derive from them. The gate MUST fail a color value written anywhere else in the site's source — a style, a component, a drawing —, naming the file and the line.
- **FR-009**: The tokens MUST declare which foreground colors go over which backgrounds, and a gate test MUST check every declared pair, in both themes: ordinary text at a contrast of at least 4.5:1; large text and interface components — the borders of controls, the focus indicator, the state marks, the icons — at least 3:1 (WCAG 2.2, 1.4.3 and 1.4.11). A pair below its minimum MUST fail, naming the pair and the theme. The test complements [004 FR-018](../004-nothing-ships-broken/spec.md#functional-requirements), which checks the text as rendered and not the interface components (ADR-0007).
- **FR-010**: The site's fonts MUST be files served by the site itself, versioned in the repository with their license, each font face declared with `font-display: swap`; the families are the owner's (`docs/decisions.md`, *Fonts*; Principle VII). With the font blocked, the text appears at once in the system font ([004 FR-023](../004-nothing-ships-broken/spec.md#functional-requirements)).
- **FR-011**: Every page MUST exist in a dark and in a light theme, with the same text and the same links (`docs/decisions.md`, *Theme*).
- **FR-012**: On the first visit in a browser, the site MUST open in the theme the visitor's system prefers and, in a browser that reports no color-scheme preference, in the dark theme.
- **FR-013**: Where script runs, every page MUST offer a control that switches between the two themes, created by script, with an accessible name in the page's language and its state marked in the code ([004 FR-020](../004-nothing-ships-broken/spec.md#functional-requirements)); the choice made through it MUST hold, in that browser, on every page of the same visit and of the next ones, over the system's preference. The form of the control is the owner's (Principle VII).
- **FR-014**: The stored choice MUST apply before the page appears, so no page shows the other theme first, through a short script generated by the build as a file of its own, at the path the content security policy names ([004 FR-011](../004-nothing-ships-broken/spec.md#functional-requirements)), and loaded in the head of every page.
- **FR-015**: Without script, the site MUST follow the system's theme and show no control. When the browser does not let the choice be stored, the control MUST still switch the theme of the open page, with no error, and the next page follows the system.
- **FR-016**: Each code highlighting role MUST show its token's color in both themes ([004 FR-015](../004-nothing-ships-broken/spec.md#functional-requirements)); the color of each role is the owner's (`docs/decisions.md`, *Code block*; Principle VII).

**On the phone and on the computer**

- **FR-017**: The phone and the computer MUST be represented by device profiles of an industry model — the device registry of the gate's browser (ADR-0007) —, each run in the engine the registry names for it, and never by a width, a height or another measure of the layout fixed in this spec. The starting point is Desktop Chrome, Galaxy S9+ in Chromium and iPhone 17 in WebKit; it is not a definition: the owner decides the real set while the pages are developed, after as many test runs as needed, each showing what each profile provides — the screen area, the pixel density, touch and the engine — and how the pages behave under it, and each recorded as FR-044 sets. Under every chosen profile, every page MUST hold the same text, links and controls, and no content MUST pass the screen's edge, neither scrolling sideways nor cut off; content that scrolls inside its own container, such as a code block or the place of the projects, MAY, reachable by keyboard. The gate MUST fail content past the edge, naming the page, the profile and the element.
- **FR-018**: The navigation MUST work without script under every chosen profile: a navigation folded into a menu under a phone profile MUST open, and every item work, with script off.
- **FR-019**: The gate's browser checks whose result depends on the layout — the accessibility check of [004 FR-018](../004-nothing-ships-broken/spec.md#functional-requirements), the keyboard path with its focus of [004 FR-019](../004-nothing-ships-broken/spec.md#functional-requirements) and the states beyond color of [004 FR-020](../004-nothing-ships-broken/spec.md#functional-requirements) — MUST also run under every chosen phone profile of FR-017, naming the profile in each finding; the checks of [004 FR-021](../004-nothing-ships-broken/spec.md#functional-requirements) to [004 FR-023](../004-nothing-ships-broken/spec.md#functional-requirements) — reduced motion, the page without style and the page without the font — run under one profile.
- **FR-045**: Under every chosen profile of FR-017, the gate MUST fail visible text whose area overlaps the area of other visible text, naming the page, the profile and both elements; text inside the other, as a word inside its line, does not count, and text hidden from assistive technologies as decoration is left out (FR-033).
- **FR-020**: Every visual part — the tokens, the fonts, the shared parts, the theme control, the hero and the order of the sections, the projects, the notes and the drawn explanation, the profile, the privacy page, the site's own numbers, the preview template and the icon — MUST be decided by the owner after seeing and testing it in the development environment, first on the computer and right after on the phone, through a preview of the built site on the local network; the two steps close together, and the agent MUST NOT decide or change a visual part on its own (Principle VII; C-07). Each approval MUST be recorded as FR-044 sets, with its date, the part and the two steps.

**The projects**

- **FR-021**: The home page MUST present every published project in one place that does not grow with the number of projects, each with the link to its page; with the site's style, adding a project MUST NOT change the home page's height, under any chosen profile of FR-017, and the gate MUST check it under each. Every project in that place MUST be reachable by keyboard and without script. A draft is absent ([004 FR-006](../004-nothing-ships-broken/spec.md#functional-requirements)).
- **FR-022**: Each published project MUST have its own page presenting the need that gave rise to it, what was built and the decisions made, and, where there are any, the results; the content schema MUST require the need, what was built and at least one decision, and the build MUST fail a project missing any of them, naming the file. Each decision MUST have its own address on the page, taken from its identifier, the same in both languages.
- **FR-023**: Each result shown as a number MUST show its source, method and sample size on the page or one link away from it (Principle I; [004 FR-002](../004-nothing-ships-broken/spec.md#functional-requirements)); a project with no result in numbers MUST show no result block.

**The notes**

- **FR-024**: The home page MUST present the published notes, the most recent date first and, on the same date, by their identifier, in one place that does not grow with the number of notes; with the site's style, adding a note MUST NOT change the home page's height, under any chosen profile of FR-017, and the gate MUST check it under each. Every note in that place MUST be reachable by keyboard and without script.
- **FR-025**: Each published note MUST have its own page with its title, date, subjects, text and a drawn explanation; the content schema MUST require each, and the build MUST fail a note missing any of them, naming the file.
- **FR-026**: A note tied to a decision of a project MUST link to that decision, and the decision MUST link back to the note, both generated from a single mention in the note's content; the build MUST fail a mention of a decision that does not exist, naming the file and the decision.
- **FR-027**: The drawn explanation MUST be a drawing with marked steps, each step with its caption in text, in the note's content, visible without script; the step buttons MUST be created by script, and without script every step and every caption show, with no step buttons (`docs/decisions.md`, *Drawn explanation*; Principle III).
- **FR-028**: The step buttons MUST be reachable by keyboard, with visible focus, and the active step MUST be marked in the code and by a sign beyond color ([004 FR-019](../004-nothing-ships-broken/spec.md#functional-requirements), [004 FR-020](../004-nothing-ships-broken/spec.md#functional-requirements)); with reduced motion, the buttons still move from step to step, and each step appears directly in its final state.

**The profile**

- **FR-029**: The site MUST present the owner's profile: the focus, the tools, the experience, the education and the hiring conditions — city and country, time zone, hiring formats and availability; the content schema MUST require each, and the build MUST fail a profile missing any of them, naming the file and the field.
- **FR-030**: Each link of the profile — the LinkedIn link of the shared parts included — MUST come from one place in the content, so that changing it there changes every place that shows it.
- **FR-031**: A section of the home page with no requirement of its own MUST enter only as part of the profile or through a new requirement.

**The motion layer**

- **FR-032**: The motion layer — Motion, bundled at build time and never loaded from another domain (ADR-0002) — MUST animate over the finished HTML and MUST NOT create or hide content: without script, or with the script failing to load, the page stays still and complete ([002 FR-008](../002-commit-to-production/spec.md#functional-requirements)); with reduced motion, nothing animates, and each piece appears in its final state ([004 FR-021](../004-nothing-ships-broken/spec.md#functional-requirements)). An animation's starting state MUST be applied by the script that runs it, never by the style. The hero and the order of the sections are the owner's (Principle VII).
- **FR-033**: A drawing made by script, such as a canvas, MUST carry no information the HTML lacks and MUST be hidden from assistive technologies, as decoration.
- **FR-034**: The gate's tests of an animated page MUST wait for its final state, or run with reduced motion, and give the same result at every run with no change to the code (R-08; ADR-0007).
- **FR-035**: With the first page with animation, it MUST be proven once that the generated scripts leave out the Motion modules the pages' imports do not reach, and the proof MUST be recorded as FR-044 sets (ADR-0002).

**The privacy notice**

- **FR-046**: The site MUST have a privacy page in each language, built from the privacy notice of that language (`src/content/privacy/<language>/privacy.md`), with the shared parts of FR-004 and its language link to the counterpart; its route name in each language is the owner's (FR-003). The notice MUST say what a visit sends and where it goes, as the [threat model](../../docs/threat-model.md) §2, *Visitor data*, lists it, with what for, for how long, who controls it and how to reach the owner (C-05); its text is the owner's (C-03), and the build MUST fail when the notice of either language is missing, naming the file.
- **FR-047**: The footer of every page, the "not found" pages included, MUST link to the privacy page of its language, labeled in that language; the gate MUST fail a page whose footer lacks the link, or whose link leads elsewhere, naming the page.

**The site's own numbers**

- **FR-036**: The numbers the site publishes about itself — the count of tests, of checks and of pages — MUST be computed at build time from the repository and MUST NOT be typed, so that adding a test to the gate changes the published number with no text edited (`docs/decisions.md`, *The site's own numbers*). Each MUST show, like any published number, its source — the published version it was counted from —, its method — what it counts and how — and its sample — the whole repository at that version (Principle I). The pages' weight is not among them ([004 FR-029](../004-nothing-ships-broken/spec.md#functional-requirements)).

**Metadata, share preview, icon and bar color**

- **FR-037**: Every page MUST declare its title and its description, in its language; its canonical URL, the domain `https://sisbodeveloper.com.br` plus the page's path; its own language; and the same page in the other language, as its alternate. The build MUST fail a page without a title or a description, naming it.
- **FR-038**: Every page MUST declare the data of the share preview — title, description, URL, type and image, with the image's alternative text —, and the gate MUST fail a page missing any of them, naming the page and the field.
- **FR-039**: The preview image MUST be generated at build time, one per page and per language, from an HTML template with the site's tokens, captured by the gate's browser at the size LinkedIn recommends (`docs/decisions.md`, *Preview image*; ADR-0007); the template is the owner's, chosen by seeing and testing the alternatives (Principle VII). The publication build MUST generate them too, installing the browser from scratch, like everything it installs ([002 FR-028](../002-commit-to-production/spec.md#functional-requirements)).
- **FR-040**: Once the site is live, the link of the home, of a project and of a note, in each language, pasted into a LinkedIn post, MUST show a card with the title, the description and the image, and the proof MUST be recorded as FR-044 sets.
- **FR-041**: The browser bar color MUST be the page background token of the theme in use, MUST switch with the theme control and, without script, MUST follow the system's theme (research §24).
- **FR-042**: The site's icon MUST be derived from the tokens at build time; every color in it MUST be a palette token with a contrast of at least 3:1 against the browser's tab background, in light and in dark mode (WCAG 2.2, 1.4.11), and the gate MUST fail one below it, naming the color and the mode.

**The gate and the records**

- **FR-043**: Every check this feature adds MUST enter the one gate command ([001 FR-001](../001-repository-foundation/spec.md#functional-requirements)) and run on the owner's machine and in CI ([002 FR-010](../002-commit-to-production/spec.md#functional-requirements)); those that need no network MUST also run in the pre-commit hook ([001 FR-002](../001-repository-foundation/spec.md#functional-requirements)); none MUST be downgraded to a warning (Principle IV).
- **FR-044**: Every scenario proven outside the gate's own tests — the test runs of FR-017, the LinkedIn card of FR-040, the bundling proof of FR-035 and each owner approval of FR-020 — MUST be recorded with the command or the step taken and its result, versioned in this feature's folder, as [004 FR-033](../004-nothing-ships-broken/spec.md#functional-requirements) sets for a check made from outside.

### Key Entities

- **Design token**: a named value in the one place of the site's style — a color of each theme, a type family or size, a spacing; the icon, the bar color, the preview image and the highlighting roles derive from the color tokens.
- **Token pair**: a foreground token over a background token, with its kind — ordinary text, large text or interface component — and the minimum contrast of that kind, in each theme.
- **Theme choice**: dark or light, chosen by the control and stored in one browser; absent, the system's preference rules, and with none, the dark theme.
- **Interface text**: each label, heading and accessible name of the pages that is not content, in each language.
- **Page metadata**: per page and language, the title, the description, the canonical URL, the language, the same page in the other language, and the share preview's title, description, URL, type, image and alternative text.
- **Preview image**: per page and language, captured at build time from the owner's template, with the site's tokens.
- **Project**: a published system, with the need that gave rise to it, what was built, its decisions — each with an address of its own —, its results as numbers with provenance, and the draft mark.
- **Note**: a published text, with its title, date, subjects, text, drawn explanation, the decisions it is tied to, and the draft mark.
- **Drawn explanation**: a drawing and its ordered steps, each with a caption in text.
- **Profile**: the focus, the tools, the experience, the education, the hiring conditions — city and country, time zone, hiring formats, availability — and the links, each kept in one place.
- **Privacy notice**: per language, the owner's account of what a visit sends and where it goes, with what for, for how long, who controls it and how to reach the owner; shown on the privacy page.
- **Site's own number**: the count of tests, of checks or of pages, with the published version it was counted from, what it counts and how, and the whole repository at that version as its sample.
- **Device profile**: a phone or a computer as the industry model describes it — the screen area, the pixel density, whether it is a phone, touch and the engine —, chosen by the owner, from the starting point of FR-017, after test runs.
- **Owner approval**: a visual part, approved by the owner on the computer and on the phone in the same pass, with the date.
- **Verification record**: a scenario proven outside the gate's own tests, with the command or the step and its result, in the place FR-044 sets.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of the generated pages, in both languages and the "not found" pages included, hold the shared parts, a language link to their counterpart and the complete metadata with a preview image; 0 language links lead to a nonexistent page.
- **SC-002**: The site's source holds 0 color values outside the tokens, and 100% of the declared token pairs reach their minimum contrast in both themes.
- **SC-003**: 100% of the theme scenarios of story 2 pass in the gate, and in 0 page loads does the other theme show before the chosen one.
- **SC-004**: Under every chosen phone and computer profile, 0 pages hold content past the screen's edge or text over other text, and adding a project or a note leaves the home page's height unchanged.
- **SC-005**: A visitor on a phone reaches, from the home page, every project's page, every note's page and the contact link, in both languages, with no sideways scrolling and with script on or off.
- **SC-006**: 100% of the forbidden samples of this feature fail the build or the gate, naming the file, the page, the field or the pair; 100% of the allowed samples pass.
- **SC-007**: 100% of the site's own numbers change with the repository with 0 text edits, and each shows its source, its method and its sample.
- **SC-008**: Once live, the link of each kind of page — the home, a project and a note — in each language shows, on LinkedIn, a card with the title, the description and the image, and each proof is recorded.
- **SC-009**: 100% of the visual parts close with the owner's approval on the computer and on the phone, in the same pass, and each approval is recorded.
- **SC-010**: 100% of the pages, in each language, link from their footer to the privacy page of their language, and the privacy page exists in both.

## Assumptions

- The owner is the only editor and holds every account involved (C-01, C-02); the agent is Claude Code, under the permissions of feature 001.
- Features 002, 003 and 004 are implemented: the root, the minimal page and the "not found" pages with the 404; the counter, which the pages of this feature keep, outside the owner's marked browser ([003 FR-019](../003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-020](../003-hardened-monitored-server/spec.md#functional-requirements)); the content collections with the draft mark and the numbers ([004 FR-001](../004-nothing-ships-broken/spec.md#functional-requirements)), the content security policy and the gate's browser checks.
- The real profile, the real projects and notes, the privacy notice, and the photo, if it enters (`docs/decisions.md`, *Photo*), come from the owner with feature 006-real-content-and-translation (C-03); until then, the pages are proven on sample content that no build publishes.
- The named tools — the generator, with its language routing and its content collections (ADR-0001), Motion (ADR-0002) and the gate's browser, which also captures the preview images (ADR-0007) — and the decisions of `docs/decisions.md` are constraints of this feature, not choices of it.
- The hero opens the home page and presents the owner, as part of the profile (FR-031).
- The theme control has two states, dark and light, as the control that "switches the theme" asks; following the system again, once a choice is stored, means clearing the site's data in that browser.
- Reduced motion removes the animation, not the interaction: the step buttons of the drawn explanation keep working.
- No width, height or other measure of the layout is fixed in this spec: the phone and the computer are device profiles of the industry model; the starting point of FR-017 comes from the owner's test run of 2026-11-24 ([verification.md](verification.md)) and changes, by the owner's decision, while the pages are developed. The reference tab backgrounds of the icon check are set in the plan.
- An e-mail address inside a code element passes, as the code mentions of [004 FR-010](../004-nothing-ships-broken/spec.md#functional-requirements) do; this is a default of this spec, which the owner may veto.
- Recording each owner approval (FR-020, FR-044) is an addition of this spec, so that Principle VII leaves a trace in the repository; the owner may veto it.
- An animation between pages, if the owner wants one, uses the platform's cross-document transition, which falls back to the ordinary page change, never a client-side router (`docs/architecture.md` §4).
- **Scope boundary — feature 002**: feature 002 delivers the root, the minimal page in both languages and the "not found" page per language, with the 404 ([002 FR-003](../002-commit-to-production/spec.md#functional-requirements) to [002 FR-005](../002-commit-to-production/spec.md#functional-requirements), [002 FR-044](../002-commit-to-production/spec.md#functional-requirements)); this feature replaces the minimal page with the site's form, brings every page in both languages with the language link, and adds the shared parts to the "not found" page.
- **Scope boundary — feature 004**: feature 004's checks guard every page this feature adds; this feature adds the test of the token pairs, with the interface components (WCAG 2.2, 1.4.11), the theme script at the path the policy names, each highlighting role's color, the fonts and the motion layer, and shows each number's provenance on the page.
- **Scope boundary — feature 006**: the real content, its translation and the guards of each language pair — a content file in either language without its pair fails the build, and everything in a pair that is not text is identical (`docs/decisions.md`, *Translation guards*) — belong to feature 006-real-content-and-translation.
- **Out of scope**: an icon to install the site as an app, which no requirement asks for; a weight limit, and showing the weight on the site, which are separate orders of the owner ([004 FR-029](../004-nothing-ships-broken/spec.md#functional-requirements)); a third theme option or a third language, which would enter through the configuration, the content and a change to FR-001.
