# Feature Specification: Commit to production

**Feature Branch**: `002-commit-to-production`

**Created**: 2026-11-21

**Status**: Draft

**Input**: User description: "The walking skeleton: by the end of this feature, a minimal page travels the whole path — the quality gate in CI, the immutable release with its provenance attestation, the pull by the server, the tunnel and the edge cache. It comes before the site's form because it is the path most likely to fail, and a failure in it would only show at the end. From the moment the server serves the site through the tunnel, the domain shows this page — the brand "Rodrigo Norys", the contact link to LinkedIn and the language switch —, with no style of its own and no placeholder text (Principle II), until feature 005-site-layout-desktop-mobile gives the site its form."

## Clarifications

### Session 2026-11-21

- Q: How often must the server look for new releases on GitHub? → A: Every 5 minutes: 12 of the 60 requests per hour that GitHub's public API allows per IP address without a token, leaving about 25 of the post-publication check's 30 minutes for the install and the cache purge.
- Q: For how long must Cloudflare's edge treat the HTML and `version.json` as fresh before asking the server again? → A: 1 year, like the files with a digest in their name; the cache is purged at each release switch and also when the playbook changes the web server's configuration, because the cached copy keeps the headers the server sent, and a header change is not a release switch.
- Q: If an npm package of the site, direct or indirect, does not work without its own install script, how does it enter? → A: `ignore-scripts=true` stays the only rule, and no package's install script runs; a package that only works with its script needs a new decision from the owner, through an ADR that changes [001 FR-017](../001-repository-foundation/spec.md#functional-requirements). No per-package allowlist: in npm 11.20, `ignore-scripts` overrides npm's `allowScripts` list.
- Q: Where do the records of the scenarios proven by a command on GitHub, on the server and on the live site live? → A: Split by where the command runs: the checks made from outside — on GitHub and on the live site — are versioned in this feature's folder, since their output shows only what the public repository and domain already show; the checks made inside the server live only in the owner's private inventory repository, with the whole output, and never in this repository.
- Q: When the owner rolls back on the server, must the automatic pull stop reinstalling the release the owner took down? → A: Yes: the rollback marks the release it left as withdrawn, and the pull never installs a withdrawn release; a release with a higher number, the fix, comes in as usual.

### Session 2026-11-29

- Q: How does the owner get back into the Cloudflare, GitHub and Registro.br accounts if the security key is lost? → A: Each of them, and each e-mail account their recovery goes through, has two physical security keys and its recovery codes on paper, kept apart from the keys; once a year, with the review of the [threat model](../../docs/threat-model.md), the owner signs in to each with the second key and confirms the codes are where they are kept. Where the keys and the codes are kept, and each account's recovery steps, live only in the owner's private repository. (The requirement that carried it was removed on 2026-12-29.)

### Session 2026-12-04

- Q: When the owner asks the server to roll back and no previous release is kept, what should the rollback do? → A: Refuse: the live site stays as it is, nothing is marked withdrawn or purged, and the command fails with a message saying no previous release is kept.

## User Scenarios & Testing *(mandatory)*

The owner is the only person who writes, maintains and publishes the site (C-02) and holds every account involved (C-01); the agent, Claude Code, writes the code under the permissions of feature 001. The agent never reaches the server, because opening SSH and running the playbook are denied to it ([001 FR-022](../001-repository-foundation/spec.md#functional-requirements), ADR-0008), and its GitHub token has no administration permission ([001 FR-025](../001-repository-foundation/spec.md#functional-requirements)). So the owner applies the playbook from the owner's machine, the repository settings on GitHub and the Cloudflare configuration in its dashboard (`docs/decisions.md`, *Cloudflare, what stays off*). A step that waits for the owner blocks only what depends on it, and the rest goes on (Principle VIII).

The visitor is whoever opens the site, expected to arrive mostly from a LinkedIn post, often on a phone.

### User Story 1 - A minimal page is built and checked by the gate (Priority: P1)

The site is generated as static files: a minimal page in Portuguese and in English, a page at the root that leads to Portuguese, and a "not found" page per language. Before any of it goes anywhere, the gate checks the types, the HTML, the internal links and the page without script.

**Why this priority**: every later step publishes what this step builds, and the checks added here guard every page that later features add.

**Independent Test**: build the site on the owner's machine and run the gate; then break each rule with a sample — a type error, an unclosed tag, a broken link, content that only script shows — and see the gate fail on each, naming the file or the page.

**Acceptance Scenarios**:

1. **Given** a global variable without a declared type, **When** the gate runs, **Then** it fails, citing the file and the line.
2. **Given** a call to a deprecated API, which the editor shows struck through, **When** the gate runs, **Then** it fails, citing the file and the line.
3. **Given** code with no diagnostic from the type checker, **When** the gate runs, **Then** the type check passes.
4. **Given** an unclosed tag or an invalid attribute on a page, **When** the gate runs, **Then** it fails, citing the page.
5. **Given** a link to a nonexistent page, **When** the gate runs, **Then** it fails, citing the page and the link.
6. **Given** an anchor `#id` whose `id` does not exist at the target, **When** the gate runs, **Then** it fails, citing the page and the anchor.
7. **Given** any generated page opened with script turned off, **When** the gate compares it with the same page with script on, **Then** it shows the same text and the same links, missing only the controls that script creates.
8. **Given** a page whose script fails to load, **When** the gate opens it, **Then** no content stays hidden.
9. **Given** two inline elements written on separate lines of the code, **When** the site is built, **Then** the HTML separates them with a space.
10. **Given** the generated page at the root, **When** it is opened, **Then** it leads to the Portuguese home, is not indexable and declares the Portuguese home as canonical.
11. **Given** the Portuguese home, **When** the visitor looks for the other language, **Then** a link named "English" leads to the English home; **Given** the English home, **Then** a link named "Português" leads back.
12. **Given** the build, **When** it finishes, **Then** there is a "not found" page for each language, whose brand leads to that language's home.
13. **Given** a clean install of the site's dependencies with npm's install scripts off, **When** the site is built, **Then** the dependencies install and the build passes.

---

### User Story 2 - Only a PR with the gate green reaches the main branch (Priority: P1)

The repository moves to GitHub's second layer of checks: the same gate runs in the CI of every PR, the main branch accepts nothing else, and GitHub's own guards watch dependencies, secrets and workflows. The Python tools the gate runs — zizmor on the workflows, ansible-lint on the server roles — come from a hashed file, installed the same way on the machine and in CI. With all of it in place and the history scan passed, the repository goes public.

**Why this priority**: the first layer, on the owner's machine ([001 FR-011](../001-repository-foundation/spec.md#functional-requirements) to [001 FR-014](../001-repository-foundation/spec.md#functional-requirements)), can be skipped by hand; this layer cannot, and the repository only goes public with it (C-06).

**Independent Test**: on GitHub, open a PR with the gate red, push straight to the main branch, open a PR that brings a vulnerable dependency, push a secret, and commit a workflow with an action pinned by tag; see each refused, and a green PR merged by squash.

**Acceptance Scenarios**:

1. **Given** a PR whose gate is red in CI, **When** the owner tries to merge it, **Then** the merge is refused.
2. **Given** the main branch, **When** anyone pushes to it directly, the owner included, **Then** the push is refused.
3. **Given** a PR that introduces a dependency with a known vulnerability, **When** the dependency review runs, **Then** the PR is rejected.
4. **Given** a push that carries a secret, **When** it reaches GitHub, **Then** push protection blocks it.
5. **Given** a workflow with an action pinned by tag and not by SHA, **When** the gate runs, **Then** it fails, citing the workflow.
6. **Given** a workflow with an expression inside `run:` of a context an attacker can control, **When** the gate runs, **Then** it fails, citing the workflow.
7. **Given** a PR from a fork, **When** its workflows would run, **Then** they run only after the owner's approval.
8. **Given** a commit made by hand with the pre-commit hook skipped, **When** its PR runs the gate in CI, **Then** the same checks fail it.
9. **Given** the Python requirements file with a header missing `--no-python-downloads` or `--exclude-newer P7D`, or with a `--python-version` different from `.python-version`, **When** the gate runs, **Then** it fails.
10. **Given** pip below 26.1, **When** the gate runs, **Then** it fails.
11. **Given** a package in the Python file published less than 7 days ago, **When** CI installs the file, **Then** the installation refuses it.
12. **Given** a uv binary whose attestation does not match, **When** it is about to be installed, **Then** it is not installed.
13. **Given** a Python dependency that no accepted ADR cites, **When** the gate runs, **Then** it fails, citing the dependency; **Given** one cited in an accepted ADR, **Then** it passes.
14. **Given** the history scan of [001 FR-008](../001-repository-foundation/spec.md#functional-requirements) not yet passed, or a guard a private repository runs not yet in place, **When** the owner is about to make the repository public, **Then** it stays private; **Given** the pass that makes it public, **When** it ends, **Then** dependency review, push protection, private vulnerability reporting, CodeQL and the main branch's protections are on.

---

### User Story 3 - Each merge becomes an immutable, attested release (Priority: P2)

Every merge into the main branch produces a release: built in CI from scratch, carrying the site, the digest of each file, the version mark and the provenance attestation, and locked once published.

**Why this priority**: the release is the only thing the server accepts; without it nothing reaches the domain.

**Independent Test**: merge two PRs in a row and inspect the two releases — order, numbers, attachments, `version.json` — and verify each attestation; try to replace an attachment and to run the publication workflow from another branch.

**Acceptance Scenarios**:

1. **Given** a merge into the main branch, **When** the publication workflow finishes, **Then** a new release exists, with a number higher than the previous one.
2. **Given** two merges in a row, **When** both publication runs finish, **Then** there are two releases, in order, and neither run was cancelled.
3. **Given** a published release, **When** anyone tries to replace one of its attachments, **Then** it is refused.
4. **Given** a release, **When** its `version.json` is read, **Then** it carries the release's tag number.
5. **Given** a release, **When** its attestation is verified, **Then** it confirms the repository, by its name and by the numeric identifiers of the repository and of its owner, the publication workflow, the main branch and a GitHub-hosted runner.
6. **Given** the publication workflow dispatched from a branch other than the main one, **When** it is triggered, **Then** it does not run.
7. **Given** a publication run, **When** it installs the dependencies, **Then** no cache is restored.

---

### User Story 4 - The server installs only a release that proves its origin (Priority: P2)

The server is provisioned by versioned roles, from a private inventory. On a schedule, it looks for releases newer than the one in use, checks each one, installs the first that passes and switches the site at once, keeping the previous one.

**Why this priority**: a release that cannot prove where it came from must never go live, and a refused fake release must not block the legitimate one.

**Independent Test**: on the server, offer releases that fail each check — another workflow, one extra byte, a wrong number in `version.json`, the "latest" mark on an old release — alongside a legitimate one, and see only the legitimate one installed; apply the playbook twice and see no change in the second pass.

**Acceptance Scenarios**:

1. **Given** a role with `command` and no `changed_when`, `creates` or `removes`, **When** the gate runs, **Then** it fails on `no-changed-when`.
2. **Given** a role with `command` where a known module does the same, **When** the gate runs, **Then** it fails on `command-instead-of-module`.
3. **Given** a private-network address written in a role, **When** the gate runs, **Then** the sensitive-data guard fails, citing the file and the line.
4. **Given** an Ansible Galaxy collection without a fixed version, a container image without a digest or with a digest and no tag, or a file a `Containerfile` downloads without its checksum, **When** the gate runs, **Then** it fails.
5. **Given** a secret about to be committed to the owner's private inventory repository, **When** the commit runs, **Then** its hook refuses it.
6. **Given** the playbook applied once, **When** it is applied again, **Then** the second pass changes nothing.
7. **Given** a check run without applying, **When** the owner runs it, **Then** it shows what would change in the tasks that support it.
8. **Given** a release from a workflow that is not the publication one, **When** the server checks it, **Then** it is discarded, and the next legitimate release is installed.
9. **Given** a release with one extra byte in a file, **When** the server checks it, **Then** it is discarded.
10. **Given** a release whose `version.json` carries a number different from its tag, **When** the server checks it, **Then** it is discarded.
11. **Given** the "latest" mark moved to an old release, **When** the server looks for releases, **Then** the mark is ignored, and the highest number wins.
12. **Given** only releases older than the one in use, **When** the server looks for releases, **Then** nothing changes.
13. **Given** no release that passes, **When** the server looks for releases, **Then** the live site carries on.
14. **Given** the owner's rollback request on the server, **When** it runs, **Then** the previous release comes back, at once.
15. **Given** a request made during a switch, **When** it is answered, **Then** the response comes whole from one release, never mixed.
16. **Given** the owner's rollback away from a release, **When** the pull runs again, **Then** it does not reinstall that release, and a release with a higher number is installed as usual.
17. **Given** a service of the site that does not come up after the playbook is applied, **When** the playbook ends, **Then** the run fails, naming the unit.
18. **Given** no previous release kept on the server, **When** the owner requests a rollback, **Then** it fails, saying no previous release is kept, and the release in use, the withdrawn releases and the cache stay as they were.

---

### User Story 5 - The domain serves the page through the tunnel and the edge (Priority: P2)

The visitor who opens `https://sisbodeveloper.com.br` reaches the server only through Cloudflare and the tunnel, over HTTPS, and gets the Portuguese home; a URL that does not exist gets the "not found" page of its language with status 404.

**Why this priority**: this is where the visitor first sees the site, and every later feature is reviewed live through it.

**Independent Test**: from outside, request the root, the homes, nonexistent URLs with each prefix and without one, `http://`, an old TLS version, and the DNS records; read the status, the headers and the body of each answer.

**Acceptance Scenarios**:

1. **Given** `https://sisbodeveloper.com.br/`, **When** the visitor opens it, **Then** the edge answers with a 301 to the Portuguese home, which comes over HTTPS.
2. **Given** a nonexistent URL with the Portuguese prefix, **When** it is opened, **Then** the answer is 404 with the Portuguese "not found" page, whose brand leads to the Portuguese home.
3. **Given** a nonexistent URL with the English prefix, **When** it is opened, **Then** the answer is 404 with the English "not found" page, whose brand leads to the English home.
4. **Given** a nonexistent URL with no language prefix, **When** it is opened, **Then** the answer is 404 with the Portuguese "not found" page.
5. **Given** a page that exists only in Portuguese, **When** it is opened with the English prefix, **Then** the answer is 404 with the English "not found" page.
6. **Given** any nonexistent URL, **When** it is opened, **Then** it never answers 200.
7. **Given** any page, **When** it is answered, **Then** it carries `Referrer-Policy: strict-origin-when-cross-origin` and a `Permissions-Policy` that denies camera, microphone and geolocation, and its `Cache-Control` has no `must-revalidate`, `proxy-revalidate` or `s-maxage`.
8. **Given** the web server, **When** it tries to write in the site's files, **Then** the read-only mount denies it; **When** its admin API is looked for, **Then** it is not listening.
9. **Given** `http://sisbodeveloper.com.br/`, **When** it is opened, **Then** it redirects to HTTPS.
10. **Given** a connection with TLS 1.1, **When** it is attempted, **Then** it is refused.
11. **Given** a DNSSEC validator, **When** it checks the domain, **Then** the chain is valid.
12. **Given** the MX and CAA queries, **When** they are answered, **Then** the MX is the null MX, and the CAA allows only the certificate authorities Cloudflare uses.
13. **Given** the `Strict-Transport-Security` header, **When** it is read, **Then** it holds 6 months, without preload.
14. **Given** the same URL requested twice with different query parameters, **When** the second answer arrives, **Then** it comes from the cache, with no trip to the server.
15. **Given** a delivered page, **When** it is compared with the build's file, **Then** it is identical, with no script added at the edge.
16. **Given** `robots.txt`, **When** it is requested, **Then** it is the build's, with no Cloudflare rules.
17. **Given** the bot that builds the LinkedIn card, **When** it requests a page, **Then** it receives the page, with no challenge.
18. **Given** the server down and the page in the cache, **When** the visitor opens it, **Then** Cloudflare delivers the cached copy.

---

### User Story 6 - Each publication is confirmed on the live site (Priority: P3)

After each switch, the server purges the edge cache, and the publication workflow watches the live site until the new version appears, failing and notifying the owner when it does not.

**Why this priority**: a server that stops pulling, or a purge that fails, leaves the site behind without a warning; this check closes the path from the merge to the visitor.

**Independent Test**: publish a change and watch the workflow read the live version until it matches; then make the purge fail, or stop the pull, and see the workflow fail and GitHub notify the owner.

**Acceptance Scenarios**:

1. **Given** a normal publication, **When** the check reads the live `version.json`, **Then** the new version appears, and the workflow passes.
2. **Given** a new version absent from the live site 30 minutes after the publication, **When** the check ends, **Then** the workflow fails, and GitHub notifies the owner.
3. **Given** a cache purge that fails, **When** the check reads the live site, **Then** the live `version.json` stays on the previous version, and the check fails.
4. **Given** the purge token, **When** it is used for a Cloudflare action that changes anything other than the cache, or to read the DNS records or the zone's settings, **Then** it is refused. The zone's own details stay readable: Cloudflare accepts the Cache Purge permission for that read ([Zone Details](https://developers.cloudflare.com/api/resources/zones/methods/get/), read on 2026-12-29).
5. **Given** a nonexistent URL on the live site, **When** the check requests it, **Then** the answer is 404 with the "not found" page.

---

### Edge Cases

- A forged release with a number higher than the legitimate one is discarded, and the legitimate one below it is installed: the server goes from the highest number down, and a refusal does not change the reference.
- Two merges close together produce two releases, and the server installs the highest one that passes, skipping none of the checks.
- A publication whose release passes but whose cache purge fails leaves the visitor on the previous version; the post-publication check catches it through `version.json`, which goes through the same cache as the pages.
- A change to the web server's headers, applied by the playbook, is not a release switch; the purge that follows it (FR-042) keeps the cached pages from carrying the old headers for up to the 1-year cache time.
- The server down, with no copy in the cache, shows Cloudflare's generic error page, not the site's (R-09); the alert and the availability check for that case belong to feature 003-hardened-monitored-server.
- A branch that changes a workflow needs the owner's push credential to be able to change workflow files; without it, GitHub refuses the push.
- A step that waits for the owner — the Cloudflare configuration, a repository setting, the playbook, an account setting — blocks only the scenarios that depend on it (Principle VIII).
- The minimal page holds no placeholder text: the brand, the contact link and the language link are real content (Principle II).

## Requirements *(mandatory)*

### Functional Requirements

**The site and the minimal page**

- **FR-001**: The site MUST be generated as static files, and the gate MUST fail on any error, warning or hint of the type checker, citing the file and the line (`docs/decisions.md`, *Types*; ADR-0001).
- **FR-002**: The generated HTML MUST keep a space between two inline elements written on separate lines of the code (research §2).
- **FR-003**: The minimal page MUST exist in Portuguese and in English, each language under its own URL prefix, with the list of languages kept in one place; each version MUST hold the brand "Rodrigo Norys", the link to the owner's LinkedIn profile labeled as contact, and the link to the other language, named in that language ("English", "Português"), with no style of its own and no placeholder text (Principle II).
- **FR-004**: The build MUST generate a page at the root that leads to the Portuguese home, is not indexable and declares the Portuguese home as canonical, as the fallback of the edge redirect of FR-045 (`docs/decisions.md`, *Languages and routes*).
- **FR-005**: The build MUST generate a "not found" page for each language, saying in that language that the URL was not found, with the brand leading to that language's home.
- **FR-006**: The site's dependencies MUST enter at exact versions, each cited by an accepted ADR ([001 FR-015](../001-repository-foundation/spec.md#functional-requirements), [001 FR-019](../001-repository-foundation/spec.md#functional-requirements)), and MUST install and build from a clean install with npm's install scripts off ([001 FR-017](../001-repository-foundation/spec.md#functional-requirements)); no install script of a package, direct or indirect, runs. A package that only works with its install script MUST NOT enter without a new decision from the owner, through an ADR that changes [001 FR-017](../001-repository-foundation/spec.md#functional-requirements).

**The gate over the generated site**

- **FR-007**: The gate MUST fail on HTML that is not valid according to the WHATWG HTML Living Standard, citing the page; on an internal link to a nonexistent page, citing the page and the link; and on an anchor whose `id` does not exist at the target (ADR-0007).
- **FR-008**: The gate MUST open every generated page in a browser with script on and with script off, and fail when the page without script lacks text or a link that the page with script shows, other than the controls that only script creates; it MUST also fail when a page whose script fails to load leaves content hidden (Principle III, ADR-0007).
- **FR-009**: The time of the first browser test in the gate MUST be measured, and ADR-0007 MUST cite the measure.

**The second layer of the check on every change**

- **FR-010**: The gate MUST run in the CI of every PR with the same command as on the owner's machine, with the Node pinned in `.node-version` ([001 FR-016](../001-repository-foundation/spec.md#functional-requirements)), and including the registry-signature check ([001 FR-002](../001-repository-foundation/spec.md#functional-requirements)).
- **FR-011**: The main branch MUST accept a change only through a PR whose gate, the `server-python` job and dependency review passed in CI, with the branch up to date; merge by squash only, with the message taken from the PR's title and description, and linear history; a CodeQL alert of high severity or above MUST block the merge; a direct push MUST be refused; no exception, the owner included (`docs/decisions.md`, *GitHub*).
- **FR-012**: The dependency review MUST reject a PR that introduces a dependency with a known vulnerability.
- **FR-013**: Secret scanning with push protection MUST block a push that carries a secret; private vulnerability reporting MUST be on, with a `SECURITY.md`.
- **FR-014**: Every workflow MUST have read-only permissions, actions pinned by SHA — only GitHub's own and those of an explicit list —, credentials not persisted, no event expression inside `run:` — the gate fails one of a context an attacker can control (FR-015), and review covers the rest —, and a timeout on each job; a PR's gate run MUST cancel the previous run of the same PR; a workflow from a fork PR MUST run only with the owner's approval (`docs/decisions.md`, *GitHub*).
- **FR-015**: The gate MUST check the workflows with zizmor, with no network, and fail an action pinned by tag and an expression inside `run:` of a context an attacker can control, citing the workflow (ADR-0009); the zizmor run time MUST be measured, and ADR-0009 MUST cite the measure.
- **FR-016**: CodeQL MUST run in the extended suite for JavaScript, TypeScript and Actions; Dependabot MUST run weekly, with a 7-day cooldown, for npm, the actions, the Python file and the base image of the jobs' `Containerfile`, grouped as `docs/decisions.md`, *GitHub* decides, with vulnerability and malware alerts and security updates.
- **FR-017**: The repository MUST go public only after the history scan of [001 FR-008](../001-repository-foundation/spec.md#functional-requirements) passes and with FR-010, FR-014, FR-015, the Dependabot part of FR-016, the `LICENSE` (MIT) at the root and a separate notice that the content keeps all rights reserved in place (`docs/decisions.md`, *License*); in the same pass that makes it public, the guards a private repository of a personal account cannot run — the dependency review of FR-012, the push protection and the private vulnerability reporting of FR-013, and CodeQL of FR-016 — and the main branch's protections MUST turn on (C-06).
- **FR-018**: The agent's GitHub token ([001 FR-025](../001-repository-foundation/spec.md#functional-requirements)) MUST gain no permission in this feature: the owner pushes every branch with their own login ([001 FR-012](../001-repository-foundation/spec.md#functional-requirements)), so the credential of that push MUST be able to add and update the workflow files — the `workflow` scope of an OAuth or classic token, or the Workflows permission of a fine-grained one; the repository settings are applied by the owner.
- **FR-019**: The owner's account MUST use GitHub's `noreply` address in the commits and refuse a push that exposes the personal e-mail (`docs/decisions.md`, *Accounts*).

**The Python tools**

- **FR-020**: The Python tools — `ansible-core`, `ansible-lint` and `zizmor` — MUST come from a hashed requirements file, complete with the indirect dependencies, generated by uv for the Python pinned in `.python-version`, with no package published less than 7 days ago (`docs/decisions.md`, *Versions*; ADR-0010).
- **FR-021**: The gate MUST fail when the file's header lacks `--no-python-downloads` or `--exclude-newer P7D`, or carries a `--python-version` different from `.python-version`, and when pip is below 26.1.
- **FR-022**: CI MUST install the file with pip 26.1 or newer, requiring the hashes, wheels only and the same 7-day minimum age, refusing a package published less than 7 days ago.
- **FR-023**: uv MUST be pinned at an exact version and installed from the release binary only after its attestation is verified; a binary whose attestation does not match MUST NOT be installed.
- **FR-024**: Every Ansible Galaxy collection MUST be pinned at an exact version, every container image the roles name by its tag and its digest, and every file a `Containerfile` downloads by its checksum; the gate MUST fail one that is not (ADR-0021).
- **FR-025**: The gate MUST fail when a Python dependency has no accepted ADR that cites it, citing the dependency (Principle V), as [001 FR-019](../001-repository-foundation/spec.md#functional-requirements) does for `package.json`.

**The release**

- **FR-026**: Immutable releases MUST be turned on before the first release.
- **FR-027**: Each merge into the main branch MUST produce a release through the publication workflow, the only workflow with write permission — limited, on its job, to creating the release and signing its attestation —, which runs in the `production` environment, from the main branch only, queued and never cancelling a previous run (ADR-0004; `docs/decisions.md`, *GitHub*).
- **FR-028**: The publication workflow MUST install everything from scratch, restoring no cache, not even what the Node setup turns on by itself, and MUST run the publication build without the placeholder escape.
- **FR-029**: The publication build MUST write the release's tag number into the site's `version.json`, which carries nothing else (research §2).
- **FR-030**: The release MUST be born as a draft, receive the site, the digest of each file and the provenance attestation bundle, and only then be published; its tag MUST follow a number that only grows and never repeats (`docs/decisions.md`, *Release provenance*).
- **FR-031**: The attestation MUST be verifiable with `gh attestation verify` through the attached bundle, confirming the repository, by its name and by the numeric identifiers of the repository and of its owner, the publication workflow, the main branch and a GitHub-hosted runner.

**The server**

- **FR-032**: The server MUST be provisioned by Ansible roles versioned in this repository, generic — with no address, machine name, identifier of the infrastructure or secret; the numeric identifiers of this repository and of its owner that FR-031 checks are public and name no infrastructure, so they stay in the roles —, written with modules that check the state before changing it, and with `command` or `shell` only where there is no module, carrying `creates`, `removes` or `changed_when` (ADR-0008; `docs/decisions.md`, *Server*).
- **FR-033**: The gate MUST run ansible-lint on the roles, with no profile or with `shared` or a stricter one.
- **FR-034**: A second application of the playbook MUST change nothing, and a check run without applying MUST show what would change in the tasks that support it.
- **FR-035**: The base role MUST set up, on top of the system installation, AlmaLinux 10 (ADR-0020), which leaves only the administration user and the access: the system's packages and time, Podman, the administration user's key and the unprivileged users that run the site's containers, each with linger (ADR-0021), and SSH with key-only login and no root login.
- **FR-036**: The inventory MUST live in the owner's private repository, which pulls the roles pinned by commit and has, in its first commit, a `.gitignore` for secrets and a sensitive-data hook that refuses a commit carrying a secret (ADR-0008).
- **FR-037**: The playbook MUST be applied only by the owner, from the owner's machine; the agent never reaches the server ([001 FR-022](../001-repository-foundation/spec.md#functional-requirements)).
- **FR-053**: The playbook MUST end with a smoke check, after every role and its handlers, that fails the run naming what failed: each unit of the site's services active, one run of the release pull that ends in success and, once a release is installed, the web server answering inside the pod; the check MUST report no change, so FR-034's second pass stays clean, and MUST be skipped in a check run, when nothing was applied.

**The pull of each release**

- **FR-038**: A scheduled service on the server, run every 5 minutes, in a rootless container with a read-only image, no capability, no new privileges and no root inside (ADR-0021), and with no GitHub credential, MUST list the releases through GitHub's public API, with no token, and go through those numbered above the one in use, from highest to lowest; the "latest" mark is never read (ADR-0004).
- **FR-039**: For each release, the service MUST verify the attestation through the attached bundle, as FR-031 states, the digest of each file and the tag number in `version.json`, and discard the release on any mismatch, without blocking the next one.
- **FR-040**: The service MUST install the first release that passes, switch the site at once, so that a request is always answered whole from one release, and keep the previous release.
- **FR-041**: The service MUST never move to an older release on its own: with no release that passes, or only older ones, the live site carries on. The rollback the owner requests on the server MUST switch to the previous release at once and mark the release it left as withdrawn; the service MUST never install a withdrawn release. With no previous release kept, the rollback MUST fail, saying no previous release is kept, and change nothing: no switch, no release marked withdrawn and no purge.
- **FR-042**: After each switch, and after each application of the playbook that changes the web server's configuration, the server MUST purge the zone's Cloudflare cache with a token that only has permission to purge the cache, stored only on the server; the zone identifier, which is not a secret, comes from the private inventory (`docs/decisions.md`, *Cloudflare, edge cache*).

**Serving the site**

- **FR-043**: The web server MUST listen only on the server's local address, with no automatic HTTPS and no admin API, and run in a rootless container with a read-only image, no capability, no new privileges and no root inside (ADR-0021), with the site mounted read-only; it MUST set `Referrer-Policy: strict-origin-when-cross-origin`, a `Permissions-Policy` denying camera, microphone and geolocation, and each file type's `Cache-Control`, never with `must-revalidate`, `proxy-revalidate` or `s-maxage` (ADR-0003; `docs/decisions.md`, *Web server*).
- **FR-044**: The web server MUST answer a nonexistent URL with status 404 and the "not found" page of the language of the URL's prefix, the Portuguese one when there is no prefix; no nonexistent URL answers 200.
- **FR-045**: The site MUST be published at `https://sisbodeveloper.com.br`, reached only through Cloudflare and the tunnel, whose credential is stored only on the server (ADR-0003); the root MUST answer, at the edge, with a permanent redirect (301) to the Portuguese home (`docs/decisions.md`, *Languages and routes*).
- **FR-046**: The edge MUST serve HTTPS only, with TLS 1.2 at minimum, TLS 1.3 with 0-RTT, the Full (strict) mode, HSTS at 6 months without preload, and the No-Sniff header (`docs/decisions.md`, *Cloudflare, HTTPS*).
- **FR-047**: The domain MUST have DNSSEC on, with the DS record published at Registro.br and the chain checked by a validator; a CAA record that allows only the certificate authorities Cloudflare uses; and SPF `v=spf1 -all`, DMARC with `p=reject` and the null MX (`docs/decisions.md`, *Cloudflare, DNS*).
- **FR-048**: The edge MUST cache the HTML, `version.json`, `/theme.js`, `/icon.svg`, every `preview.png` and the files with a digest in their name for 1 year, renewed only by the purges of FR-042; strip the query string before the cache, with the proof that the rewrite applies before it; pass the web server's `Cache-Control` to the browser, with the Browser Cache TTL at Respect Existing Headers and no cache rule overriding the browser TTL; and keep Tiered Cache with the Smart topology, Speed Brain, HTTP/3 and Zstandard compression on (`docs/decisions.md`, *Cloudflare, edge cache*, *Cloudflare, performance*).
- **FR-049**: The edge MUST keep off Rocket Loader, e-mail obfuscation, the automatic counter injection, Zaraz, Bot Fight Mode, Browser Integrity Check, Automatic HTTPS Rewrites, Always Online and the managed `robots.txt`, and allow search bots and agents in AI Crawl Control, so that a delivered page is identical to the build's file (`docs/decisions.md`, *Cloudflare, what stays off*, *Cloudflare, AI bots*).
- ~~**FR-050**: The Cloudflare, GitHub and Registro.br accounts, and each e-mail account their recovery goes through, MUST each have two physical security keys as second factors — on GitHub, beside the TOTP app GitHub requires before them — and their recovery codes on paper, kept apart from the keys; once a year, with the review of the [threat model](../../docs/threat-model.md), the owner MUST sign in to each with the second key and confirm the codes are where they are kept. Where the keys and the codes are kept, and each account's recovery steps, MUST live only in the owner's private repository (`docs/decisions.md`, *Accounts*; research §22).~~ Removed on 2026-12-29: the owner decided not to add physical security keys to the accounts, and accepted the risks THR-12 and THR-13 of the [threat model](../../docs/threat-model.md).

**The check after each publication**

- **FR-051**: The publication workflow MUST read the live site's `version.json` before publishing the release and, afterwards, for up to 30 minutes, recording at each read the datacenter (`cf-ray`) and the cache state (`cf-cache-status`); if the new version does not appear, the workflow MUST fail, and GitHub notifies the owner. In the same check, a nonexistent URL MUST answer with status 404 and the "not found" page (`docs/decisions.md`, *Post-publication check*; ADR-0004).

**The records**

- **FR-052**: Every scenario proven by a command MUST be recorded with the command and its result. A check made from outside — on GitHub or on the live site — MUST be versioned in this feature's folder; a check made inside the server MUST be recorded only in the owner's private inventory repository, with the whole output, and never in this repository.

### Key Entities

- **Release**: the published version of the site, with a tag number that only grows, the site's files, the digest of each file and the provenance attestation bundle; born as a draft, immutable once published.
- **Version mark**: the site's `version.json`, holding only the release's tag number; public, and read by the server and by the post-publication check.
- **Server role**: a versioned, generic unit of the server's provisioning, with no address, machine name, identifier or secret.
- **Private inventory**: the owner's private repository that names the server and pulls the roles pinned by commit; never part of this repository.
- **Publication check**: each read of the live `version.json` after a publication, with the version found, the datacenter and the cache state.
- **Verification record**: a scenario proven by a command, with the command and its result; versioned in this feature's folder when the check is made from outside (GitHub, the live site), and kept only in the private inventory repository when it is made inside the server.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every acceptance scenario that the gate checks, in stories 1, 2 and 4, gives its expected result: 100% of the forbidden samples fail, naming what failed, and 100% of the allowed ones pass.
- **SC-002**: A change merged into the main branch shows on the live site within 30 minutes, confirmed by the post-publication check, with no action from the owner after the merge.
- **SC-003**: 100% of the forged releases in story 4 are discarded, and the legitimate release among them is installed.
- **SC-004**: 100% of the nonexistent URLs in story 5, in each prefix form, answer 404 with the "not found" page of the right language; none answers 200.
- **SC-005**: From the moment the repository goes public, no change reaches the main branch except through a PR with the gate green.
- **SC-006**: 100% of the scenarios proven by a command have a record with the command and the result, in the place FR-052 sets; no record of a check made inside the server is versioned in this repository.

## Assumptions

- The owner is the only editor and holds every account involved (C-01, C-02); the agent is Claude Code, under the permissions of feature 001.
- The named files and tools — the generator, the type checker, the HTML and browser checks, the workflows' checks, the Python file and its installers, the server's roles, the web server, the tunnel and the edge settings — come from the binding decisions in `docs/decisions.md` and the ADRs cited above; they are constraints of this feature, not choices of it.
- The server exists, with the system installed, the administration user and the access (ADR-0008); everything that names it lives only in the owner's private inventory.
- The link to the owner's LinkedIn profile comes from the owner (C-03).
- The releases come after the repository is public, since the server reads them through GitHub's public API with no token; until then, the live proofs of stories 3 to 6 wait, while their code and stories 1 and 2 go on.
- **Scope boundary — feature 001**: this feature completes the check on every change with the second layer, whose first layer is [001 FR-011](../001-repository-foundation/spec.md#functional-requirements) to [001 FR-014](../001-repository-foundation/spec.md#functional-requirements); runs the history scan of [001 FR-008](../001-repository-foundation/spec.md#functional-requirements) as the condition for going public; keeps the token of [001 FR-025](../001-repository-foundation/spec.md#functional-requirements) as it is, the workflow files going through the owner's own push (FR-018); and delivers the guard additions feature 001 left here: the hook of the private inventory repository, the install scripts proven with the site's real dependencies, and the hashed Python file with its dependencies.
- **Scope boundary — two languages**: this feature delivers the root, the minimal page in both languages and the "not found" page per language; every page existing in both languages, with the language link on every page, belongs to feature 005-site-layout-desktop-mobile, and the guards of each language pair to feature 006-real-content-and-translation.
- **Scope boundary — the "not found" page**: this feature delivers the page per language and the 404; the shared parts on it — skip link, navigation and footer — arrive with feature 005-site-layout-desktop-mobile.
- **Scope boundary — the live site's checks**: this feature delivers the version mark, the check after each publication and an edge that adds no script; the weekly check — external links, script added on delivery, and the live version behind the highest-numbered release — belongs to feature 003-hardened-monitored-server.
- **Out of scope, by feature**: the firewall, the hardening and the server closed to incoming connections, the alert when the site goes down, the rate limit and the script monitor at the edge, the weekly check, the visit count and the server recreation drill → feature 003-hardened-monitored-server; the content security policy, the page weight, the published URLs kept, accessibility and the page without style and font → feature 004-nothing-ships-broken; the site's form, the full metadata and the language link on every page → feature 005-site-layout-desktop-mobile; the real content and the translation guards → feature 006-real-content-and-translation; HSTS at 12 months and the browsers' preload list → later, by the owner's decision, once the site is stable (`docs/decisions.md`, *Cloudflare, HTTPS*).
