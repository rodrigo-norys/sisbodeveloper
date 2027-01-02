# Feature Specification: Monitored live site

**Feature Branch**: `003-hardened-monitored-server`

**Created**: 2026-11-22

**Status**: Draft

**Input**: User description: "Closes the server to every incoming connection, warns the owner when the site goes down, checks the live site every week, limits each visitor's request rate and watches the scripts at the edge, counts the visits without the owner's, and proves that the server is recreated from scratch and comes back from its backup. It comes right after feature 002-commit-to-production, with the site already live, and before any post that announces the site."

**Changed on 2027-01-02**: the site left the server for Cloudflare Workers (ADR-0022, ADR-0023). What closed, watched and recreated the server ended that day; the folder keeps its first name, because other documents link to it.

## Clarifications

### Session 2026-11-22

- Q: Beyond the firewall and the containers, what does the hardening cover? → A: The system's security updates, installed on their own, with a restart in a fixed window after each update it installs; any other hardening control enters by a decision of its own.
- Q: How does the drill stay apart from the live site, since the test machine, with the real secrets, would join the same tunnel? → A: The recreation from scratch runs on a temporary test machine, with a tunnel of its own and a test hostname, removed when the drill ends; the restore from the backup runs in place of the live server.
- Q: How far may the server's configuration reach? → A: Only the server itself, and this is the server's overriding rule: every rule and limit lives in the server, its outgoing connections reach no private or internal network beyond the destinations the inventory names, and its services run within fixed limits of memory, processor and disk, so that a fault or an attack stays inside it.
- Q: When the hourly check reaches the server, what answer proves the site is live? → A: Status 200 with a valid `version.json`, carrying a release's tag number, answered by the server and not by the cache; any other answer, or none, fails.
- Q: How do the programs the roles install outside the system — the web server, the tunnel and GitHub's command line — receive their new versions? → A: Through a versioned change: the weekly check also fails when a newer version of any of them — or, for the web server's and the tunnel's images, the same tag rebuilt — published at least 7 days ago exists; the owner raises the pinned version through a PR and applies the playbook.
- Q: After the first drill, how often are the recreation and the restore rehearsed again? → A: The restore every 3 months, recorded in the private inventory repository; the recreation again only on a trigger — a new major release of the server's system, a new major version of Podman installed by the automatic updates, or a role rewritten —, and the restore also when the backup's setup changes.
- Q: How many requests does the hourly check make before it fails? → A: Three in total: the normal one; a second, 60 seconds later, when the first fails; and a third, 60 seconds after that, to confirm. Only three failures in a row fail the check.

### Session 2026-11-28

- Q: How does the owner learn that a connector other than the server's joined the site's tunnel, since anyone holding the tunnel's credential can run it and Cloudflare sends no notice of a new connector? → A: The connector is detected, and the owner is notified within 15 minutes of it joining; where the check runs is the plan's to decide, with no secret in the repository or in CI.

### Session 2026-11-29

- Q: How fast must the site come back from the server after the server fails? → A: Within 24 hours, the recovery time objective of [`architecture.md`](../../docs/architecture.md) §3, *Reliability*: the restore, from the server's stop to the site answering from the server, fits within it, and the drill records whether the recreation from scratch does too.
- Q: How does the owner learn that a Cloudflare setting changed in the dashboard, since the settings live outside the repository? → A: The weekly check also checks, from outside and with no secret, what the edge's settings produce on the live site and in public DNS, and fails naming the setting that differs; a setting seen only in the dashboard stays the owner's to check there.
- Q: What does the owner do when a notice arrives, or when a secret leaks with no notice? → A: Each notice that reaches the owner, and each incident no notice reports — a leaked purge token, an account taken over —, has a runbook in the owner's private repository, with the same fields in each: what starts it, the impact, the steps, how to confirm it is over and what to record; the template is versioned here with no value, and each runbook is reviewed once a year, with the threat model's review, and after each use.

### Session 2027-01-02

- Q: With the site on Cloudflare Workers and no server of the owner's (ADR-0022), what stays in this feature? → A: The hourly check that the site is up, the weekly check without the part on the server's pinned programs, the rate limit, the script monitor, the visit count without the owner's, and the runbooks without the server's. The firewall, the containers, the server's updates, the tunnel alert, the connector check, and the recreation and restore drills end, and their 16 requirements are struck through.
- Q: What does the hourly check read, with no server behind the cache? → A: The live site's `version.json`, as a visitor would; an answer from Cloudflare's cache passes, because Cloudflare is the host. The cache state is recorded and decides nothing.
- Q: When does the implementation start? → A: Later, by the owner's order; until then this feature stays specified, planned and broken into tasks.

The answers of the earlier sessions about the server, its backup, its programs and its tunnel's connectors stay as the record of what was decided then, and bind nothing any more.

## User Scenarios & Testing *(mandatory)*

The owner is the only person who writes, maintains and publishes the site (C-02) and holds every account (C-01). The agent, Claude Code, writes the code under the permissions of feature 001 and has no administration permission on GitHub ([001 FR-025](../001-repository-foundation/spec.md#functional-requirements)). The Cloudflare settings live in the Cloudflare dashboard and are the owner's (`docs/decisions.md`, *Cloudflare, what stays off*). A step that needs the owner blocks only what depends on it, and the rest goes on (Principle VIII).

### User Story 1 - The server answers only through the tunnel (ended)

**Ended on 2027-01-02**: no server of the owner's serves the site (ADR-0022). The number is not used again.

---

### User Story 2 - The owner learns when the site goes down (Priority: P1)

Every hour, a check asks the live site for its version, as a visitor would. When the site does not answer, or answers without the site, the check fails, and GitHub notifies the owner.

**Why this priority**: the site depends on Cloudflare alone, and disappears when Cloudflare goes down or blocks the account (R-09); without a warning, the owner learns it from a visitor.

**Independent Test**: point the check at a stand-in that answers as the site does and see it pass; make the stand-in fail, answer another body or not answer, and see the check fail after three requests; run the check on the live site and see it pass.

**Acceptance Scenarios**:

1. **Given** the site up, **When** the check runs, **Then** it passes, and no one is notified.
2. **Given** the site down or not answering, **When** the next hourly check runs, **Then** it fails, and GitHub notifies the owner.
3. **Given** an address that answers with something other than the site, so that `version.json` does not answer with status 200 and a release's tag number, **When** the check runs, **Then** it fails, and GitHub notifies the owner.
4. **Given** one or two failed requests followed by one that passes, **When** the check runs, **Then** it passes, and no one is notified.
5. **Given** any answer, **When** the check reads it, **Then** it records the time, the status, the version, the datacenter and the cache state.
6. **Given** the check's schedule, **Then** it runs every hour, off the zero minute.

---

### User Story 3 - The live site is checked every week (Priority: P2)

Once a week, a check outside the gate reads the live site: it follows the external links, compares each live page with the same page of the release in use, looking for script the build did not produce, and compares the live version with the highest-numbered release. It reads, with no token, what the edge's settings produce on the live site and in public DNS, and compares it with the settings the owner applied. A failure in any of them notifies the owner.

**Why this priority**: what the delivery adds to a page shows only on the live site, an external link breaks without any change in the repository, a setting changed in the dashboard leaves no trace in the repository, and a rollback the owner forgets leaves the site behind; the check after each publication ([002 FR-051](../002-commit-to-production/spec.md#functional-requirements)) sees only the moment of each release.

**Independent Test**: plant, one at a time, a broken external link, a script added on delivery, a live site behind the highest-numbered release and an edge setting that differs, and see the weekly check fail on each, naming it; move the "latest" mark to an old release and see the comparison ignore it; with everything in order, see it pass.

**Acceptance Scenarios**:

1. **Given** a live page with an external link to a page that no longer exists, **When** the weekly check runs, **Then** it fails, naming the page and the link, and GitHub notifies the owner.
2. **Given** a live page carrying a script that the build did not produce, added on delivery, **When** the check runs, **Then** it fails, naming the page and the script.
3. **Given** the live site behind the highest-numbered release for more than 30 minutes, **When** the check runs, **Then** it fails, naming both versions.
4. **Given** the "latest" mark moved to an old release, **When** the check compares the versions, **Then** it uses the highest-numbered release.
5. **Given** a release published less than 30 minutes before the check, **When** the live site has not reached it yet, **Then** the check does not fail for it.
6. **Given** everything in order, **When** the check runs, **Then** it passes, and no one is notified.
7. **Given** the main branch with no commit for 45 days, **When** the check runs, **Then** it fails, naming the date of the last commit.
8. **Given** the hourly check disabled, **When** the weekly check runs, **Then** it fails, naming the hourly check's state.
9. **Given** an edge setting changed in the Cloudflare dashboard so that the live site or public DNS no longer shows it — HSTS off, a TLS 1.1 connection accepted, DNSSEC off, a mail record removed —, **When** the check runs, **Then** it fails, naming the setting and what it found.

---

### User Story 4 - The edge limits each visitor's rate and watches the scripts (Priority: P2)

Whoever exceeds the request rate limit, per IP, receives status 429 for a few seconds, with Cloudflare's default page; several people behind the same IP, at the highest projected legitimate use, never do. Between the weekly checks, Cloudflare's script monitor shows the scripts that ran in the browsers of a sample of the visits; on the Free plan it raises no alert, so the owner reads it in the dashboard, and the warning stays with the weekly check.

**Why this priority**: a static site with no form or login has little to protect beyond its availability, and the limit keeps a single address from emptying it; the monitor sees, as it happens, the script the weekly check would only catch days later (R-05).

**Independent Test**: from one address, send requests above the limit and see status 429; send a burst at the projected legitimate use and see none; over several browser visits, run a script the build did not produce and see it in the monitor.

**Acceptance Scenarios**:

1. **Given** the rate limit rule, **When** one IP sends requests above the limit, **Then** they receive status 429 with Cloudflare's default page (error 1015), for a few seconds.
2. **Given** several people behind the same IP, **When** they make the highest projected legitimate use, **Then** none receives status 429.
3. **Given** the script monitor on, **When** a script that the build did not produce runs in the browser of a visit the monitor samples, **Then** it shows in the monitor.
4. **Given** the edge, **When** pages are delivered to browsers, **Then** a sample of them carries the report-only content security policy header, and nothing on the page is blocked by it.

---

### User Story 5 - Visits are counted, without the owner's (Priority: P2)

The site counts visits by page, by referring host and by day. The owner opens the site's URL with a marking parameter, once in each browser and, in Safari, through a bookmark of that URL, and from then on that browser does not load the counter. Within the 30 days of a post, the owner reads how many visits came from LinkedIn and which pages were opened.

**Why this priority**: the count separates "nobody arrived" from "they arrived and did not look" after the first post (ADR-0005); it has to be live before that post, because a period without counting is not recovered.

**Independent Test**: visit the site from an ordinary browser and see the visit in the count with its page, referring host and day; mark a browser and see its next visits stay out; open a private window and see the counter load; read a 30-day window filtered by the referring host LinkedIn shows.

**Acceptance Scenarios**:

1. **Given** an ordinary visit, **When** the page loads, **Then** the visit is counted, with the page, the referring host and the day.
2. **Given** a browser where the owner opened the marking URL once, **When** it visits the site again, **Then** the counter does not load, and the visit is not counted.
3. **Given** a private window of that browser, **When** it visits the site, **Then** the mark is absent and the counter loads.
4. **Given** a browser that does not run script, **When** it opens a page, **Then** it shows the whole page, and the visit is not counted, as ADR-0005 accepts.
5. **Given** the 30-day window of a post, **When** the owner reads the count every 7 days with bots excluded, **Then** the owner learns how many visits came from LinkedIn and which pages were opened.
6. **Given** the site's code, **When** the counter's domains are looked for, **Then** they are written in one place only.

---

### User Story 6 - The server is recreated from scratch and comes back from its backup (ended)

**Ended on 2027-01-02**: there is no server to recreate or restore (ADR-0022); the site is rebuilt from the repository, and every release stays on GitHub. The number is not used again.

---

### User Story 7 - The owner learns when another connector joins the tunnel (ended)

**Ended on 2027-01-02**: there is no tunnel (ADR-0022). The number is not used again.

---

### Edge Cases

- Cloudflare's cache may answer the hourly check: Cloudflare is the host, so that answer is the site answering, and it passes.
- GitHub and Cloudflare can be down together; the hourly check then warns nobody until GitHub runs it again.
- GitHub may delay a scheduled run when its load is high; the hourly check runs off the zero minute, and a delayed run still fails when the site is down.
- GitHub disables the scheduled workflows of a repository with no activity for a while; the checks must not stop without the owner knowing (FR-016).
- After the owner's rollback ([002 FR-055](../002-commit-to-production/spec.md#functional-requirements)), the live site stays behind the highest-numbered release on purpose; the weekly check fails until the next publication, and that failure is the reminder that the fix is pending.
- An external site that refuses automated requests cannot be checked; it is listed as not checked, apart from the broken links, and does not fail the check (FR-014).
- The counter's script comes from a Cloudflare domain and changes when Cloudflare updates it, recorded afterwards in its changelog (ADR-0005); if Cloudflare moves its domains, the content security policy of feature 004-nothing-ships-broken blocks the counter, and the count stops, which the reading of each post shows (R-12).
- The marking parameter is public in the code: a visitor who opens the URL with it marks only their own browser and leaves the count, an accepted loss.
- A new browser, a private window, cleared data or, in Safari, 7 days of use without interaction with the site lose the owner's mark, and the owner's visits count again until the owner opens the marking URL again (R-07).
- The rate limit test blocks the owner's own address for a few seconds; its record shows the 429 and not the rate.

## Requirements *(mandatory)*

### Functional Requirements

**The server closed** (ended on 2027-01-02)

- ~~**FR-001**: The server MUST refuse, by its own firewall (nftables), every incoming connection beyond the administration path the private inventory names, none by default; the site MUST reach it only through the tunnel, which the server opens from the inside out (ADR-0003, ADR-0008).~~ Removed on 2027-01-02: no server of the owner's serves the site (ADR-0022).
- ~~**FR-002**: The firewall MUST be set up by an Ansible role of this repository, generic like every role; every value that names the machine or its network — the administration path, the private destinations the server needs — MUST come from the private inventory.~~ Removed on 2027-01-02: no server of the owner's serves the site (ADR-0022).
- ~~**FR-003**: The server MUST open outgoing connections to the internet only on the ports and protocols its services use — the release pull, to GitHub's API, the release files and Sigstore's trusted root; the cache purge, to Cloudflare's API; the connector check, to Cloudflare's API and Healthchecks.io's ping host (ADR-0018); the tunnel, on port 7844, TCP and UDP; the images, from Docker Hub, and the jobs' image's build (ADR-0021); the system's updates, the time and the name resolution —, and MUST refuse every other outgoing connection and every one to a range reserved for private and internal networks that the inventory does not name (ADR-0003).~~ Removed on 2027-01-02: no server of the owner's serves the site (ADR-0022).
- ~~**FR-004**: Every service of the site — the web server, the release pull, the tunnel and the connector check — MUST run in a rootless container with a read-only image, no capability, no new privileges and no root inside, under SELinux in enforcing mode (ADR-0020, ADR-0021), with write access only where it needs, and a write outside it MUST be denied; this feature adds the connector check's container to those of feature 002, and the proof of each.~~ Removed on 2027-01-02: no server of the owner's serves the site (ADR-0022).
- ~~**FR-005**: The server MUST install the system's security updates on its own and restart in a fixed window after each run that installed one, so the containers' runtime takes its fixes too; beyond these, the firewall and the containers, any other hardening control enters by a decision of its own.~~ Removed on 2027-01-02: no server of the owner's serves the site (ADR-0022).
- ~~**FR-006**: Everything the server's configuration does MUST stay inside the server: every rule and limit lives in the server itself; its outgoing connections reach no range reserved for private and internal networks beyond the destinations the inventory names; and its services run within fixed limits of memory, processor and disk, so that a fault or an attack on the server stays inside it.~~ Removed on 2027-01-02: no server of the owner's serves the site (ADR-0022).
- ~~**FR-007**: The roles this feature adds MUST keep feature 002's rule: a second application of the playbook changes nothing, and a check run without applying shows what would change.~~ Removed on 2027-01-02: no server of the owner's serves the site (ADR-0022).
- ~~**FR-053**: The playbook's smoke check MUST run after the firewall and also see `nftables.service` active with its rules loaded, the connector check's timer active and, once a release is installed, `/_health` answering through the domain, requested from the owner's machine, with status 200, the `version.json` of the release in use and a cache state that shows the answer came from the server.~~ Removed on 2027-01-02: no server of the owner's serves the site (ADR-0022).

**The alert when the site goes down**

- ~~**FR-008**: Cloudflare's tunnel health alert MUST notify the owner by e-mail when the tunnel changes state (`docs/decisions.md`, *Cloudflare, tunnel alert*; R-09).~~ Removed on 2027-01-02: the site has no tunnel (ADR-0022).
- **FR-009**: A scheduled workflow MUST run every hour, off the zero minute, request the live site's `version.json` at the site's address, and pass only when the answer has status 200 and a valid `version.json`, carrying a release's tag number; any other answer, or none, is asked a second time 60 seconds later and, if that fails too, a third time 60 seconds after it, to confirm; only three failures in a row MUST fail the check. Each answer MUST be recorded with its status, its version, its datacenter and its cache state, and the cache state decides nothing. GitHub notifies the owner of the failure (`docs/decisions.md`, *Availability check*; R-09).
- ~~**FR-010**: The availability check's answer MUST come from the server and never from the cache; the check MUST record the cache state of each answer and fail on an answer served from the cache.~~ Removed on 2027-01-02: with the site on Cloudflare Workers there is no server behind the cache to tell apart from it (ADR-0022).

**The tunnel's connectors** (ended on 2027-01-02)

- ~~**FR-030**: A connector other than the server's joining the site's tunnel MUST be detected, and the owner MUST be notified within 15 minutes of it joining, and the same way when the check cannot read the tunnel's connectors; Cloudflare's notifications cover the tunnel's creation, deletion and health, not a new connector, and the check keeps the secret it needs out of the repository and out of CI (§3).~~ Removed on 2027-01-02: the site has no tunnel (ADR-0022).

**The weekly check**

- **FR-011**: A scheduled workflow, outside the gate, MUST run once a week and check the live site: every external link of the live pages; every live page against the same page of the release in use, for script the build did not produce; the live `version.json` against the highest-numbered release, never the one marked as latest (`docs/decisions.md`, *Weekly check*; ADR-0023); and the edge's settings as the live site and public DNS show them — the root's redirect, HTTP sent to HTTPS, a TLS 1.1 connection refused, the `Strict-Transport-Security` and `X-Content-Type-Options` headers, `robots.txt` equal to the release's, DNSSEC validated, the CAA, the null MX, SPF and DMARC, DNS read through a validating resolver outside Cloudflare (ADR-0019) —, against [002 contracts/platform-settings.md](../002-commit-to-production/contracts/platform-settings.md) ([002 FR-045](../002-commit-to-production/spec.md#functional-requirements) to [002 FR-047](../002-commit-to-production/spec.md#functional-requirements), [002 FR-049](../002-commit-to-production/spec.md#functional-requirements)).
- **FR-012**: IF an external link is broken, a live page carries script the build did not produce, the live site is behind the highest-numbered release, or an edge setting differs from what the live site or public DNS should show, THEN the weekly check MUST fail, naming the link, the page, the versions or the setting, and GitHub notifies the owner. The check MUST never block a publication.
- **FR-013**: A release published less than 30 minutes before the weekly check MUST NOT count as the live site behind: that window belongs to the check after each publication ([002 FR-051](../002-commit-to-production/spec.md#functional-requirements)).
- **FR-014**: An external link MUST count as broken when its site answers that the page does not exist or is gone, when its name does not resolve or when the connection fails; a site that refuses automated requests MUST be listed in the check's output as not checked, without failing it.

**The scheduled checks**

- **FR-015**: The scheduled workflows MUST follow [002 FR-014](../002-commit-to-production/spec.md#functional-requirements) and pass the gate's workflow check of [002 FR-015](../002-commit-to-production/spec.md#functional-requirements).
- **FR-016**: The scheduled checks MUST NOT stop without the owner knowing. GitHub's documentation defines neither the repository activity that keeps a public repository's scheduled workflows on nor a warning before it disables them (R-16), so the weekly check MUST fail when the main branch has had no commit for 45 days, and when the hourly check is not active.

**The edge**

- **FR-017**: A per-IP request rate limit rule MUST answer whoever exceeds it with status 429 and Cloudflare's default page (error 1015), with the limit above the highest projected legitimate use, including several people behind the same IP; the limit's value MUST live only in the Cloudflare dashboard and in no versioned file (`docs/decisions.md`, *Cloudflare, rate limit*).
- **FR-018**: Client-Side Security MUST watch the scripts that run in visitors' browsers, through the report-only content security policy header Cloudflare adds to a sample of the HTML responses, blocking nothing, and show them in its dashboard; on the Free plan it raises no alert, so the weekly check stays the warning (`docs/decisions.md`, *Cloudflare, script monitor*; R-05).

**The visit count**

- **FR-019**: The site MUST count visits by page, by referring host and by day with Cloudflare Web Analytics, registered as its own site for `sisbodeveloper.com.br` only, with the counting script included by the build and Cloudflare's automatic injection off ([002 FR-049](../002-commit-to-production/spec.md#functional-requirements); ADR-0005).
- **FR-020**: Opening the site's URL with the owner's marking parameter MUST store the mark in that browser, and the site MUST NOT load the counter in a marked browser; without the mark — a new browser, a private window, cleared data, Safari after 7 days of use without interaction with the site — the counter loads (ADR-0005; §8, *Marking the owner's browser*; R-07).
- **FR-021**: The counter's two domains — the script's and the reporting one — MUST be written in one place only, from which the content security policy of feature 004-nothing-ships-broken reads them (`docs/decisions.md`, *Content security policy (CSP)*; R-12).
- **FR-022**: The pages with the counter MUST keep passing the content-without-script check of [002 FR-008](../002-commit-to-production/spec.md#functional-requirements); a browser that does not run script shows the whole page, and its visit goes uncounted, as ADR-0005 accepts.
- **FR-023**: Within the 30-day window of a post, the owner MUST be able to read how many visits came from LinkedIn and which pages were opened, reading every 7 days the last 7 days, with the filter that excludes bots (ADR-0005; §8, *Reading the count of a post*).

**The recreation drill** (ended on 2027-01-02)

- ~~**FR-024**: The server MUST be recreatable from scratch with the system installation — which leaves only the administration user and the access —, the secrets in place and the playbook, with no step done by hand (ADR-0008).~~ Removed on 2027-01-02: no server of the owner's serves the site (ADR-0022).
- ~~**FR-025**: The recreation MUST be rehearsed once every role of the server exists, on a temporary test machine with a tunnel, a test hostname, a cache purge token and a connector check read token and ping URLs of its own, never the site's, so that the test machine's pings never stand for the server's (ADR-0018); the test hostname MUST answer with the site on the latest published release, and the test machine, its tunnel, its tokens and its ping URLs MUST be removed when the drill ends. The recreation MUST be rehearsed again before a new major release of the server's system or a rewritten role reaches the server, and after a new major version of Podman reaches it.~~ Removed on 2027-01-02: no server of the owner's serves the site (ADR-0022).
- ~~**FR-026**: A step done by hand during the drill MUST become a role before the drill closes, and the drill MUST run again.~~ Removed on 2027-01-02: no server of the owner's serves the site (ADR-0022).
- ~~**FR-027**: The server MUST come back from its backup, restored in its own place, as on the day it fails: once restored, the site MUST answer, and the release pull MUST resume installing the new releases. The restore MUST be rehearsed again every 3 months, and whenever the backup's setup changes. The backup is the owner's, made outside this repository.~~ Removed on 2027-01-02: no server of the owner's serves the site (ADR-0022).
- ~~**FR-028**: The time of each stage of the drill and of the restore MUST be recorded, with each one's total compared with the recovery time objective of 24 hours (`architecture.md` §3, *Reliability*; research §13): the restore, from the server's stop to the site answering from it, MUST fit within it, and whether the recreation fits within it MUST be recorded.~~ Removed on 2027-01-02: no server of the owner's serves the site (ADR-0022).

**The records**

- **FR-029**: Every scenario proven by a command MUST be recorded with the command and its result, versioned in this feature's folder, as [002 FR-052](../002-commit-to-production/spec.md#functional-requirements) sets, with no token, account identifier or zone identifier in it. The record of the rate limit MUST show the result and not the rate.

**The incident runbooks**

- **FR-031**: Each notice that reaches the owner — the hourly check (FR-009), each part of the weekly check (FR-011, FR-016), the check after each publication ([002 FR-051](../002-commit-to-production/spec.md#functional-requirements)), Dependabot's high or critical vulnerability alerts (`R-04`) and its malware alert (`R-15`) — and each incident no notice reports — a leaked deploy token (`R-17`) and an account taken over — MUST have a runbook in the owner's private repository, from the template `tools/runbooks/template.md`, with what starts it, the impact, the steps, how to confirm it is over and what to record afterwards; each runbook MUST be reviewed once a year, with the review of the [threat model](../../docs/threat-model.md), and after each use (research §18).

### Key Entities

- **Availability check run**: hourly; the time, the answer's status, the version read, the datacenter and the cache state; passes only on status 200 with a valid `version.json`, and fails on any other answer or on none, three times in a row.
- **Weekly check run**: the external links, broken or not checked; the pages compared and any script the build did not produce; the live version against the highest-numbered release; the last commit on the main branch and the hourly check's state; each edge setting against what the live site or public DNS shows.
- **Owner's browser mark**: stored in a browser by the marking URL; while present, the counter does not load there.
- **Visit count**: visits by page, by referring host and by day, read as a floor, with bots excluded, within 7 days of each period (ADR-0005).
- **Verification record**: a scenario proven by a command, with the command and its result, in this feature's [verification.md](verification.md).
- **Runbook**: one per notice or incident of FR-031, kept only in the owner's private repository: what starts it, the impact, the steps, how to confirm it is over, what to record, and the date of its last review.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- ~~**SC-001**: 100% of the server's ports, probed from another machine and from an external network, outside the tunnel and the administration path, give no answer, while the site answers through the tunnel; on the test machine, with the rules removed, the service opened on purpose answers the same probe.~~ Removed on 2027-01-02: no server of the owner's serves the site (ADR-0022).
- **SC-002**: 100% of the outages that last through one hourly check, its three requests included, reach the owner at that check, and no run fails for one or two failed requests followed by one that passes.
- **SC-003**: The weekly check fails on 100% of the defects planted in story 3, naming each, and passes with everything in order.
- **SC-004**: 100% of the request bursts above the limit receive status 429, and none of the bursts at the highest projected legitimate use does.
- **SC-005**: No visit from a marked browser enters the count, and the owner reads, for a post's 30-day window, the visits from LinkedIn and the pages opened.
- ~~**SC-006**: The drill rebuilds the server from scratch with no step done by hand, without touching the live site, and leaves no test machine behind; the restore from the backup, in the server's own place, brings the site back within the 24-hour recovery time objective and the pull resumes; the time of each stage is recorded, and whether the recreation fits within the objective; and no restore record is older than 3 months.~~ Removed on 2027-01-02: no server of the owner's serves the site (ADR-0022).
- **SC-007**: 100% of the scenarios proven by a command have a record in this feature's folder; no record names an account identifier, a zone identifier or the rate limit's value.
- ~~**SC-008**: 100% of the connections from the server to a range reserved for private and internal networks, beyond the destinations the inventory names, are refused, and no service of the site goes past its limits of memory and processor.~~ Removed on 2027-01-02: no server of the owner's serves the site (ADR-0022).
- ~~**SC-009**: 100% of the connectors joined to the test tunnel reach the owner within 15 minutes, and none of the server's own reconnections does.~~ Removed on 2027-01-02: the site has no tunnel (ADR-0022).
- **SC-010**: 100% of the notices and incidents FR-031 lists have a runbook in the template's form, and none was last reviewed more than a year ago.

## Assumptions

- The owner is the only editor and holds every account involved (C-01, C-02); the agent is Claude Code, under the permissions of feature 001.
- Feature 002 is implemented: the release, its deploy to the site's Worker, the edge and the check after each publication; the repository is public, so the scheduled workflows run there.
- The named tools and services — the rate limit, Client-Side Security, Web Analytics and Google Public DNS — come from ADR-0005, ADR-0019 and `docs/decisions.md`; they are constraints of this feature, not choices of it.
- **Scope boundary — feature 002**: feature 002 delivers the version mark, the release check before the deploy and the check after each publication; this feature adds the hourly and the weekly checks.
- **Scope boundary — feature 004**: the content security policy that blocks scripts, with the counter's two exceptions, belongs to feature 004-nothing-ships-broken; this feature keeps the counter's domains in one place for it.
- **Out of scope**: the review of the rate limit after the first post, which becomes its own task then (`docs/decisions.md`, *Cloudflare, rate limit*); the fix of a broken link the weekly check finds, which becomes a task when it appears; a second host for the site, which Reliability would require (`architecture.md` §3).
