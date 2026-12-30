# Feature Specification: Hardened and monitored server

**Feature Branch**: `003-hardened-monitored-server`

**Created**: 2026-11-22

**Status**: Draft

**Input**: User description: "Closes the server to every incoming connection, warns the owner when the site goes down, checks the live site every week, limits each visitor's request rate and watches the scripts at the edge, counts the visits without the owner's, and proves that the server is recreated from scratch and comes back from its backup. It comes right after feature 002-commit-to-production, with the site already live, and before any post that announces the site."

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

## User Scenarios & Testing *(mandatory)*

The owner is the only person who writes, maintains and publishes the site (C-02) and holds every account (C-01). The agent, Claude Code, writes the code under the permissions of feature 001; it never reaches the server ([001 FR-022](../001-repository-foundation/spec.md#functional-requirements)) and has no administration permission on GitHub ([001 FR-025](../001-repository-foundation/spec.md#functional-requirements)). The playbook, the probes of the server's ports, the drill and the restore are the owner's, and so are the Cloudflare settings, which live in the Cloudflare dashboard (`docs/decisions.md`, *Cloudflare, what stays off*). A step that needs the owner blocks only what depends on it, and the rest goes on (Principle VIII).

### User Story 1 - The server answers only through the tunnel (Priority: P1)

The server refuses, by its own rules, every incoming connection beyond the administration path: the site reaches it only through the tunnel, which the server opens from the inside out, and the administration only through the server's administration path. Outgoing, the server opens connections only on the ports and protocols its services use. Each service of the site runs in a rootless container, writing only where it needs, within fixed limits of memory, processor and disk, and the system installs its security updates on its own. Everything configured on the server stays inside it.

**Why this priority**: without its own rules, a service started on the server by mistake answers whoever reaches its address, and the edge protects only what goes through Cloudflare (ADR-0003); this closes the way in before any post brings visitors.

**Independent Test**: from another machine, outside the tunnel and the administration path, probe every port of the server, then do the same from an external network, and see no answer; on a test machine, remove the rules and see a service opened on purpose answer, then put them back and see it stop; from the server, open a connection off the list and see it refused; make each service of the site write outside its place and see its container deny it.

**Acceptance Scenarios**:

1. **Given** the server with the firewall role applied, **When** each of its ports, TCP and UDP, is probed from another machine, outside the tunnel and the administration path, **Then** none answers.
2. **Given** the same server, **When** each port is probed from an external network, **Then** none answers.
3. **Given** a test machine provisioned by the same roles, with a service opened on purpose, **When** its firewall rules are removed, **Then** the service answers the probe; **When** the rules come back, **Then** it does not.
4. **Given** the server closed, **When** the site is requested through the domain, **Then** it answers through the tunnel.
5. **Given** the owner, **When** the owner administers the server through the administration path, **Then** the access works.
6. **Given** the server, **When** a process on it opens a connection to the internet on a port off the list, or to a range reserved for private and internal networks that the inventory does not name, **Then** the firewall refuses it.
7. **Given** the server closed, **When** the release pull, the cache purge, the connector check, the tunnel, the image pulls and the jobs' image's build, the system's updates, the time sync and the name resolution run, **Then** each one works.
8. **Given** each service of the site — the web server, the release pull, the tunnel and the connector check —, **When** it tries to write outside what it needs, **Then** its container denies it.
9. **Given** the server provisioned, **When** the playbook is applied again, **Then** nothing changes.
10. **Given** a security update published for a package installed on the server, **When** the next update run comes, **Then** the server installs it with no action from the owner and restarts in the fixed window after the run.
11. **Given** a service of the site, **When** it tries to use more memory or processor than its limit, **Then** the limit holds it inside the server.
12. **Given** the playbook applied, **When** its smoke runs after the firewall, **Then** `/_health` answers through the tunnel, and a unit that is not active fails the run, naming it.

---

### User Story 2 - The owner learns when the site goes down (Priority: P1)

When the tunnel stops, Cloudflare's tunnel health alert sends the owner an e-mail. When the web server stops with the tunnel up, or answers without the site, a check that runs every hour, through a URL the edge cache never answers, fails, and GitHub notifies the owner — even while Cloudflare still delivers the cached pages.

**Why this priority**: the edge keeps delivering the cached copy while the server is down ([002 FR-048](../002-commit-to-production/spec.md#functional-requirements)), so the site can look live while the server is not, and a page with no copy shows Cloudflare's generic error page (R-09); without an alert, the owner learns it from a visitor.

**Independent Test**: stop the tunnel and receive the alert's e-mail; with the tunnel up, stop the web server and see the next hourly check fail and GitHub notify the owner; repeat with the pages in the edge cache.

**Acceptance Scenarios**:

1. **Given** the tunnel health alert on, **When** the tunnel stops, **Then** the owner receives the alert's e-mail; **When** it comes back, **Then** the owner receives the change of state too.
2. **Given** the tunnel up, **When** the web server stops, **Then** the next hourly availability check fails, and GitHub notifies the owner.
3. **Given** the server down and the pages in the edge cache, **When** the hourly check runs, **Then** it fails all the same.
4. **Given** the availability check's URL, **When** the check requests it, **Then** the answer comes from the server and not from the cache, and the check records the cache state.
5. **Given** the check's schedule, **Then** it runs every hour, off the zero minute.
6. **Given** the server and the tunnel up, **When** the check runs, **Then** it passes, and no one is notified.
7. **Given** the web server up but the site missing or broken, so that `version.json` does not answer with status 200 and a release's tag number, **When** the hourly check runs, **Then** it fails, and GitHub notifies the owner.

---

### User Story 3 - The live site is checked every week (Priority: P2)

Once a week, a check outside the gate reads the live site: it follows the external links, compares each live page with the same page of the release in use, looking for script the build did not produce, and compares the live version with the highest-numbered release. It reads, with no token, what the edge's settings produce on the live site and in public DNS, and compares it with the settings the owner applied. It also compares the versions of the web server, the tunnel and GitHub's command line, which the roles pin on the server, with the newest version of each published at least 7 days ago. A failure in any of them notifies the owner.

**Why this priority**: what the delivery adds to a page shows only on the live site, an external link breaks without any change in the repository, and a server that stops pulling leaves the site behind without a warning; the check after each publication ([002 FR-051](../002-commit-to-production/spec.md#functional-requirements)) sees only the moment of each release.

**Independent Test**: plant, one at a time, a broken external link, a script added on delivery, a live site behind the highest-numbered release and an edge setting that differs, and see the weekly check fail on each, naming it; move the "latest" mark to an old release and see the comparison ignore it; with everything in order, see it pass.

**Acceptance Scenarios**:

1. **Given** a live page with an external link to a page that no longer exists, **When** the weekly check runs, **Then** it fails, naming the page and the link, and GitHub notifies the owner.
2. **Given** a live page carrying a script that the build did not produce, added on delivery, **When** the check runs, **Then** it fails, naming the page and the script.
3. **Given** the live site behind the highest-numbered release for more than 30 minutes, **When** the check runs, **Then** it fails, naming both versions.
4. **Given** the "latest" mark moved to an old release, **When** the check compares the versions, **Then** it uses the highest-numbered release.
5. **Given** a release published less than 30 minutes before the check, **When** the live site has not reached it yet, **Then** the check does not fail for it.
6. **Given** everything in order, **When** the check runs, **Then** it passes, and no one is notified.
7. **Given** a newer version of the web server's or the tunnel's image or of GitHub's command line, or the pinned image tag rebuilt on another digest, published 7 days ago or more, **When** the check runs, **Then** it fails, naming the program, the pinned version and the newer one.
8. **Given** a newer version published less than 7 days ago, **When** the check runs, **Then** it does not fail for it.
9. **Given** the main branch with no commit for 45 days, **When** the check runs, **Then** it fails, naming the date of the last commit.
10. **Given** the hourly check disabled, **When** the weekly check runs, **Then** it fails, naming the hourly check's state.
11. **Given** an edge setting changed in the Cloudflare dashboard so that the live site or public DNS no longer shows it — HSTS off, a TLS 1.1 connection accepted, DNSSEC off, a mail record removed —, **When** the check runs, **Then** it fails, naming the setting and what it found.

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

### User Story 6 - The server is recreated from scratch and comes back from its backup (Priority: P3)

Once every role of the server exists, the owner rehearses, on a temporary test machine with a tunnel, a test hostname, a cache purge token and a connector check read token and ping URLs of its own, the server's recreation from scratch: the system installation, which leaves only the administration user and the access; the secrets in place; and the playbook, with no step done by hand. The test machine is removed when the drill ends. Then the server is restored from its backup, in its own place, as it would be on the day it fails. The time of each stage is recorded. Afterwards, the restore comes back every 3 months, because a backup fails silently; the recreation comes back only when a new major release of the system, a new major version of Podman or a rewritten role changes what it proves.

**Why this priority**: one person maintains everything (C-02), and a server that only comes back by memory does not come back on the day it is needed (ADR-0008); the drill comes last because it needs every role of this feature and of feature 002.

**Independent Test**: on a new temporary test machine, with a tunnel of its own, install the system, place the secrets and apply the playbook; see the test hostname answer with the site on the latest published release, with no step done by hand; apply the playbook again and see no change; remove the test machine; restore the server from its backup in its own place and see the site answer and the pull resume.

**Acceptance Scenarios**:

1. **Given** a new temporary test machine with a tunnel of its own, the system installation, the secrets in place and the playbook, **When** the playbook is applied, **Then** the test hostname answers with the site on the latest published release, with no step done by hand, and the live site is not touched.
2. **Given** the rebuilt machine, **When** the playbook is applied again, **Then** no task changes.
3. **Given** the drill's end, **When** it closes, **Then** the test machine, its tunnel, its tokens and its connector check's ping URLs are removed.
4. **Given** the server restored from its backup in its own place, **When** it starts, **Then** the site answers, and the pull resumes installing the new releases.
5. **Given** a step done by hand during the drill, **When** the drill closes, **Then** that step has become a role, and the drill has run again without it.
6. **Given** the drill and the restore, **When** they end, **Then** the time of each stage is recorded, the restore's total, from the server's stop to the site answering from it, is within the 24-hour recovery time objective, and whether the recreation's total is within it is recorded.
7. **Given** 3 months since the last restore, or a change in the backup's setup, **When** the owner restores the server again in its own place, **Then** the site answers, the pull resumes, and the restore is recorded.
8. **Given** a new major release of the server's system or a role rewritten, **When** the change is ready, **Then** the recreation is rehearsed again before it reaches the server; **Given** a new major version of Podman installed by the automatic updates, **Then** the recreation is rehearsed again after it.

---

### User Story 7 - The owner learns when another connector joins the tunnel (Priority: P2)

Anyone holding the tunnel's credential can run a connector, and Cloudflare forwards each visitor to the closest one, so a copy of the credential outside the server would serve its own pages under the site's name to the visitors near it. Cloudflare sends no notice of a new connector; a check reads the tunnel's connectors and notifies the owner within 15 minutes when one is not the server's.

**Why this priority**: the credential lives only on the server, so a copy outside it is unlikely, but a foreign connector would put pages that are not the site's in front of whoever is assessing, with nothing else to show it (§1).

**Independent Test**: on a test tunnel of its own, never the site's, with the check pointed at it, join a second connector and receive the notice within 15 minutes; remove it and see the check pass.

**Acceptance Scenarios**:

1. **Given** only the server's connector on the tunnel, **When** the check runs, **Then** it passes, and no one is notified.
2. **Given** a connector other than the server's joins the tunnel, **When** 15 minutes pass, **Then** the owner has been notified.
3. **Given** the server restarts the tunnel service, or comes back from its backup or from scratch (FR-027, FR-024), **When** its connector joins again, **Then** no one is notified.
4. **Given** the check cannot read the tunnel's connectors, **When** it runs, **Then** the owner is notified, as for a foreign connector.

---

### Edge Cases

- A rule change that would cut the administration path shows in the check run without applying, before it is applied; the machine's console, which does not depend on the network, is the way back in.
- The addresses behind GitHub's, Sigstore's and Cloudflare's services are many and change over time; the outgoing rule works by port and protocol, so the pull, the purge and the tunnel keep working through those changes.
- The availability URL goes past the cache for every requester, not only for the check; a flood on it meets the rate limit of story 4.
- GitHub may delay a scheduled run when its load is high; the hourly check runs off the zero minute, and a delayed run still fails when the server is down.
- GitHub disables the scheduled workflows of a repository with no activity for a while; the checks must not stop without the owner knowing (FR-016).
- After the owner's rollback ([002 FR-041](../002-commit-to-production/spec.md#functional-requirements)), the live site stays behind the highest-numbered release on purpose; the weekly check fails until a higher release goes live, and that failure is the reminder that the fix is pending.
- An external site that refuses automated requests cannot be checked; it is listed as not checked, apart from the broken links, and does not fail the check (FR-014).
- The counter's script comes from a Cloudflare domain and changes when Cloudflare updates it, recorded afterwards in its changelog (ADR-0005); if Cloudflare moves its domains, the content security policy of feature 004-nothing-ships-broken blocks the counter, and the count stops, which the reading of each post shows (R-12).
- The marking parameter is public in the code: a visitor who opens the URL with it marks only their own browser and leaves the count, an accepted loss.
- A new browser, a private window, cleared data or, in Safari, 7 days of use without interaction with the site lose the owner's mark, and the owner's visits count again until the owner opens the marking URL again (R-07).
- The rate limit test blocks the owner's own address for a few seconds; its record shows the 429 and not the rate.
- A probe of the server's ports names its address; its record goes only to the private inventory repository (FR-029).
- A restart for an update falls in the fixed window, away from the minute of the hourly check, so it raises no false alarm.
- The drill's test machine purges the zone's cache with its own temporary token when it installs a release; the edge fills again from the live server, and no page changes.
- While the server is being restored in its own place, the edge delivers the pages that have a copy in the cache, and a page with none shows Cloudflare's generic error page until the server is back (R-09).
- The drill's test machine has a tunnel of its own (FR-025), so its connector never joins the site's tunnel and raises no notice.
- Whatever lets the connector check recognize the server's connector names no address in a versioned file (FR-029).

## Requirements *(mandatory)*

### Functional Requirements

**The server closed**

- **FR-001**: The server MUST refuse, by its own firewall (nftables), every incoming connection beyond the administration path the private inventory names, none by default; the site MUST reach it only through the tunnel, which the server opens from the inside out (ADR-0003, ADR-0008).
- **FR-002**: The firewall MUST be set up by an Ansible role of this repository, generic like every role ([002 FR-032](../002-commit-to-production/spec.md#functional-requirements)); every value that names the machine or its network — the administration path, the private destinations the server needs — MUST come from the private inventory.
- **FR-003**: The server MUST open outgoing connections to the internet only on the ports and protocols its services use — the release pull, to GitHub's API, the release files and Sigstore's trusted root; the cache purge, to Cloudflare's API; the connector check, to Cloudflare's API and Healthchecks.io's ping host (ADR-0018); the tunnel, on port 7844, TCP and UDP; the images, from Docker Hub, and the jobs' image's build (ADR-0021); the system's updates, the time and the name resolution —, and MUST refuse every other outgoing connection and every one to a range reserved for private and internal networks that the inventory does not name (ADR-0003).
- **FR-004**: Every service of the site — the web server, the release pull, the tunnel and the connector check — MUST run in a rootless container with a read-only image, no capability, no new privileges and no root inside, under SELinux in enforcing mode (ADR-0020, ADR-0021), with write access only where it needs, and a write outside it MUST be denied; this feature adds the connector check's container to those of feature 002 ([002 FR-038](../002-commit-to-production/spec.md#functional-requirements), [002 FR-043](../002-commit-to-production/spec.md#functional-requirements), [002 FR-045](../002-commit-to-production/spec.md#functional-requirements)), and the proof of each.
- **FR-005**: The server MUST install the system's security updates on its own and restart in a fixed window after each run that installed one, so the containers' runtime takes its fixes too; beyond these, the firewall and the containers, any other hardening control enters by a decision of its own.
- **FR-006**: Everything the server's configuration does MUST stay inside the server: every rule and limit lives in the server itself; its outgoing connections reach no range reserved for private and internal networks beyond the destinations the inventory names (FR-003); and its services run within fixed limits of memory, processor and disk, so that a fault or an attack on the server stays inside it.
- **FR-007**: The roles this feature adds MUST keep [002 FR-034](../002-commit-to-production/spec.md#functional-requirements): a second application of the playbook changes nothing, and a check run without applying shows what would change.
- **FR-053**: The playbook's smoke check ([002 FR-053](../002-commit-to-production/spec.md#functional-requirements)) MUST run after the firewall and also see `nftables.service` active with its rules loaded, the connector check's timer active and, once a release is installed, `/_health` answering through the domain, requested from the owner's machine, with status 200, the `version.json` of the release in use and a cache state that shows the answer came from the server.

**The alert when the site goes down**

- **FR-008**: Cloudflare's tunnel health alert MUST notify the owner by e-mail when the tunnel changes state (`docs/decisions.md`, *Cloudflare, tunnel alert*; R-09).
- **FR-009**: A scheduled workflow MUST run every hour, off the zero minute, request through a URL that a Cloudflare cache rule sends straight to the server the site's `version.json`, and pass only when the server answers with status 200 and a valid `version.json`, carrying a release's tag number; any other answer, or none, is asked a second time 60 seconds later and, if that fails too, a third time 60 seconds after it, to confirm; only three failures in a row MUST fail the check, even with the pages in the edge cache; GitHub notifies the owner of the failure (`docs/decisions.md`, *Availability check*; R-09).
- **FR-010**: The availability check's answer MUST come from the server and never from the cache; the check MUST record the cache state of each answer and fail on an answer served from the cache.

**The tunnel's connectors**

- **FR-030**: A connector other than the server's joining the site's tunnel MUST be detected, and the owner MUST be notified within 15 minutes of it joining, and the same way when the check cannot read the tunnel's connectors; Cloudflare's notifications cover the tunnel's creation, deletion and health, not a new connector, and the check keeps the secret it needs out of the repository and out of CI (§3).

**The weekly check**

- **FR-011**: A scheduled workflow, outside the gate, MUST run once a week and check the live site: every external link of the live pages; every live page against the same page of the release in use, for script the build did not produce; the live `version.json` against the highest-numbered release, never the one marked as latest (`docs/decisions.md`, *Weekly check*; ADR-0004); and the web server's and the tunnel's images and the version of GitHub's command line, pinned by the roles, against the newest version of each, and each image's tag against its current digest, published at least 7 days ago; and the edge's settings as the live site and public DNS show them — the root's redirect, HTTP sent to HTTPS, a TLS 1.1 connection refused, the `Strict-Transport-Security` and `X-Content-Type-Options` headers, `robots.txt` equal to the release's, DNSSEC validated, the CAA, the null MX, SPF and DMARC, DNS read through a validating resolver outside Cloudflare (ADR-0019) —, against [002 contracts/platform-settings.md](../002-commit-to-production/contracts/platform-settings.md) ([002 FR-045](../002-commit-to-production/spec.md#functional-requirements) to [002 FR-047](../002-commit-to-production/spec.md#functional-requirements), [002 FR-049](../002-commit-to-production/spec.md#functional-requirements)).
- **FR-012**: IF an external link is broken, a live page carries script the build did not produce, the live site is behind the highest-numbered release, a program pinned by the roles has a newer version, or an image's tag a new digest, published at least 7 days ago, or an edge setting differs from what the live site or public DNS should show, THEN the weekly check MUST fail, naming the link, the page, the versions, the program or the setting, and GitHub notifies the owner; the owner raises the pinned version through a PR and applies the playbook. The check MUST never block a publication.
- **FR-013**: A release published less than 30 minutes before the weekly check MUST NOT count as the live site behind: that window belongs to the check after each publication ([002 FR-051](../002-commit-to-production/spec.md#functional-requirements)).
- **FR-014**: An external link MUST count as broken when its site answers that the page does not exist or is gone, when its name does not resolve or when the connection fails; a site that refuses automated requests MUST be listed in the check's output as not checked, without failing it.

**The scheduled checks**

- **FR-015**: The scheduled workflows MUST follow [002 FR-014](../002-commit-to-production/spec.md#functional-requirements) and pass the gate's workflow check of [002 FR-015](../002-commit-to-production/spec.md#functional-requirements).
- **FR-016**: The scheduled checks MUST NOT stop without the owner knowing. GitHub's documentation defines neither the repository activity that keeps a public repository's scheduled workflows on nor a warning before it disables them (R-16), so the weekly check MUST fail when the main branch has had no commit for 45 days, and when the hourly check is not active; the quarterly restore MUST also read and record both workflows' state.

**The edge**

- **FR-017**: A per-IP request rate limit rule MUST answer whoever exceeds it with status 429 and Cloudflare's default page (error 1015), with the limit above the highest projected legitimate use, including several people behind the same IP; the limit's value MUST live only in the Cloudflare dashboard and in no versioned file (`docs/decisions.md`, *Cloudflare, rate limit*).
- **FR-018**: Client-Side Security MUST watch the scripts that run in visitors' browsers, through the report-only content security policy header Cloudflare adds to a sample of the HTML responses, blocking nothing, and show them in its dashboard; on the Free plan it raises no alert, so the weekly check stays the warning (`docs/decisions.md`, *Cloudflare, script monitor*; R-05).

**The visit count**

- **FR-019**: The site MUST count visits by page, by referring host and by day with Cloudflare Web Analytics, registered as its own site for `sisbodeveloper.com.br` only, with the counting script included by the build and Cloudflare's automatic injection off ([002 FR-049](../002-commit-to-production/spec.md#functional-requirements); ADR-0005).
- **FR-020**: Opening the site's URL with the owner's marking parameter MUST store the mark in that browser, and the site MUST NOT load the counter in a marked browser; without the mark — a new browser, a private window, cleared data, Safari after 7 days of use without interaction with the site — the counter loads (ADR-0005; §8, *Marking the owner's browser*; R-07).
- **FR-021**: The counter's two domains — the script's and the reporting one — MUST be written in one place only, from which the content security policy of feature 004-nothing-ships-broken reads them (`docs/decisions.md`, *Content security policy (CSP)*; R-12).
- **FR-022**: The pages with the counter MUST keep passing the content-without-script check of [002 FR-008](../002-commit-to-production/spec.md#functional-requirements); a browser that does not run script shows the whole page, and its visit goes uncounted, as ADR-0005 accepts.
- **FR-023**: Within the 30-day window of a post, the owner MUST be able to read how many visits came from LinkedIn and which pages were opened, reading every 7 days the last 7 days, with the filter that excludes bots (ADR-0005; §8, *Reading the count of a post*).

**The recreation drill**

- **FR-024**: The server MUST be recreatable from scratch with the system installation — which leaves only the administration user and the access —, the secrets in place and the playbook, with no step done by hand (ADR-0008).
- **FR-025**: The recreation MUST be rehearsed once every role of the server exists, on a temporary test machine with a tunnel, a test hostname, a cache purge token and a connector check read token and ping URLs of its own, never the site's, so that the test machine's pings never stand for the server's (ADR-0018); the test hostname MUST answer with the site on the latest published release, and the test machine, its tunnel, its tokens and its ping URLs MUST be removed when the drill ends. The recreation MUST be rehearsed again before a new major release of the server's system or a rewritten role reaches the server, and after a new major version of Podman reaches it.
- **FR-026**: A step done by hand during the drill MUST become a role before the drill closes, and the drill MUST run again.
- **FR-027**: The server MUST come back from its backup, restored in its own place, as on the day it fails: once restored, the site MUST answer, and the release pull MUST resume installing the new releases. The restore MUST be rehearsed again every 3 months, and whenever the backup's setup changes. The backup is the owner's, made outside this repository.
- **FR-028**: The time of each stage of the drill and of the restore MUST be recorded, with each one's total compared with the recovery time objective of 24 hours (`architecture.md` §3, *Reliability*; research §13): the restore, from the server's stop to the site answering from it, MUST fit within it, and whether the recreation fits within it MUST be recorded.

**The records**

- **FR-029**: Every scenario proven by a command MUST be recorded with the command and its result, as [002 FR-052](../002-commit-to-production/spec.md#functional-requirements) sets: a check made from outside — on GitHub or on the live site — versioned in this feature's folder; a check made inside the server or on the test machine, and every check whose command or output names the server or its network, as a probe of its ports does, recorded only in the owner's private inventory repository. The record of the rate limit MUST show the result and not the rate.

**The incident runbooks**

- **FR-031**: Each notice that reaches the owner — Cloudflare's tunnel alert (FR-008), the hourly check (FR-009), each part of the weekly check (FR-011, FR-016), the check after each publication ([002 FR-051](../002-commit-to-production/spec.md#functional-requirements)), the two Healthchecks.io checks (FR-030), Dependabot's high or critical vulnerability alerts (`R-04`) and its malware alert (`R-15`) — and each incident no notice reports — a leaked cache purge token and an account taken over — MUST have a runbook in the owner's private repository, from the template `tools/inventory-repo/runbook.md`, with what starts it, the impact, the steps, how to confirm it is over and what to record afterwards; each runbook MUST be reviewed once a year, with the review of the [threat model](../../docs/threat-model.md), and after each use (research §18).

### Key Entities

- **Firewall ruleset**: what enters — nothing from outside beyond the administration path the inventory names, none by default; the replies to the server's own connections and the server's local traffic — and what leaves — the ports and protocols of FR-003; generic in the role, with the values of the private inventory.
- **Availability check run**: hourly; the time, the answer's status, the version read and the cache state; passes only on status 200 with a valid `version.json` from the server, and fails on any other answer, on none, or on an answer from the cache.
- **Weekly check run**: the external links, broken or not checked; the pages compared and any script the build did not produce; the live version against the highest-numbered release; each pinned program's version against its newest one, and each image's tag against its current digest, published at least 7 days ago.
- **Owner's browser mark**: stored in a browser by the marking URL; while present, the counter does not load there.
- **Visit count**: visits by page, by referring host and by day, read as a floor, with bots excluded, within 7 days of each period (ADR-0005).
- **Drill record**: the stages and their times, the manual steps found and the roles they became, for the first drill and for each rehearsal after it — the restore every 3 months, the recreation on its triggers; kept only in the private inventory repository.
- **Verification record**: a scenario proven by a command, with the command and its result, in the place FR-029 sets.
- **Runbook**: one per notice or incident of FR-031, kept only in the owner's private repository: what starts it, the impact, the steps, how to confirm it is over, what to record, and the date of its last review.
- **Connector check run**: the time, the tunnel's connectors read, those that are not the server's, and the notice sent; a run that cannot read the connectors notifies the owner too.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of the server's ports, probed from another machine and from an external network, outside the tunnel and the administration path, give no answer, while the site answers through the tunnel; on the test machine, with the rules removed, the service opened on purpose answers the same probe.
- **SC-002**: 100% of the stops in story 2 reach the owner: the tunnel's by e-mail, and the web server's at the first hourly check after it, with or without the pages in the cache.
- **SC-003**: The weekly check fails on 100% of the defects planted in story 3, naming each, and passes with everything in order.
- **SC-004**: 100% of the request bursts above the limit receive status 429, and none of the bursts at the highest projected legitimate use does.
- **SC-005**: No visit from a marked browser enters the count, and the owner reads, for a post's 30-day window, the visits from LinkedIn and the pages opened.
- **SC-006**: The drill rebuilds the server from scratch with no step done by hand, without touching the live site, and leaves no test machine behind; the restore from the backup, in the server's own place, brings the site back within the 24-hour recovery time objective and the pull resumes; the time of each stage is recorded, and whether the recreation fits within the objective; and no restore record is older than 3 months.
- **SC-007**: 100% of the scenarios proven by a command have a record in the place FR-029 sets; no versioned record names the server, its network or the rate limit's value.
- **SC-008**: 100% of the connections from the server to a range reserved for private and internal networks, beyond the destinations the inventory names, are refused, and no service of the site goes past its limits of memory and processor.
- **SC-009**: 100% of the connectors joined to the test tunnel reach the owner within 15 minutes, and none of the server's own reconnections does.
- **SC-010**: 100% of the notices and incidents FR-031 lists have a runbook in the template's form, and none was last reviewed more than a year ago.

## Assumptions

- The owner is the only editor and holds every account involved (C-01, C-02); the agent is Claude Code, under the permissions of feature 001.
- Feature 002 is implemented: the roles, the release pull, the tunnel, the edge and the check after each publication; the repository is public, so the scheduled workflows run there.
- The administration path, the backup and the test machine are the owner's and live outside this repository; everything that names them lives only in the private inventory.
- The outgoing rule works by port and protocol, not by address, because the addresses behind GitHub's, Sigstore's and Cloudflare's services are many and change over time; the private and internal ranges are refused, except those the inventory names.
- The named tools and services — the firewall, the containers, the tunnel alert, the cache rule, the rate limit, Client-Side Security, Web Analytics and Healthchecks.io — come from ADR-0003, ADR-0005, ADR-0008, ADR-0018, ADR-0020, ADR-0021 and `docs/decisions.md`; they are constraints of this feature, not choices of it.
- **Scope boundary — feature 002**: feature 002 delivers the version mark and the check after each publication; this feature adds the weekly check. Feature 002 sets the containers of the web server, the tunnel and the release pull; this feature adds the connector check's, the limits and the proof of each.
- **Scope boundary — feature 004**: the content security policy that blocks scripts, with the counter's two exceptions, belongs to feature 004-nothing-ships-broken; this feature keeps the counter's domains in one place for it.
- **Out of scope**: the review of the rate limit after the first post, which becomes its own task then (`docs/decisions.md`, *Cloudflare, rate limit*); the fix of a broken link the weekly check finds, which becomes a task when it appears; a second server, which is ADR-0003's reassessment trigger.
