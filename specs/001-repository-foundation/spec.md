# Feature Specification: Repository foundation

**Feature Branch**: `001-repository-foundation`

**Created**: 2026-11-19

**Status**: Draft

**Input**: User description: "Deliver the repository with the agent's permissions analyzed, the guards and the quality gate, still private (C-06). It comes first because the repository only goes public with the guards in place, and the analysis of the agent's permissions is among the first pieces by the owner's decision."

## Product Context

This is the project's first feature, so it records the problem and the success criterion of the whole site. They are context for every feature, not acceptance criteria of this one.

- **Problem**: people who assess technical profiles — in development, in systems analysis and, above all, in segments focused on artificial intelligence — need to know how far Rodrigo Norys goes as a developer and in the command of AI. The usual sources (professional profile, code repositories and résumé) show what was done; the rest is left to the interview. What they do not show is the lived experience of use: the decisions made while using Claude and how the reasoning reached each result.
- **Success criterion of the site**: people who assess technical profiles contact Rodrigo Norys because of the site; within 30 days after each announcement of the site, at least one person gets in touch citing the site or something on it.

## Clarifications

### Session 2026-11-19

- Q: When the agent tries to read an environment or secret file through a terminal command, and not through its file tools, must the access also be denied? → A: Yes, by any route: the file-read deny rules, plus Claude Code's sandbox around the terminal commands, with no retry outside the sandbox, no session without the sandbox, and the mode that skips permission prompts disabled in the project.
- Q: Besides the versioned files, must the sensitive-data guard read the files about to enter the next commit and every commit of the history? → A: The versioned files and the new files that `.gitignore` does not ignore, on every run; every commit of the history only once, before the repository goes public. Once that scan passes, the old history is not read again.
- Q: Besides the three forms of the Cloudflare Tunnel credential, must the guard recognize the common kinds of secret through a ruleset maintained by a secret-scanning tool? → A: Yes: a maintained ruleset plus the Cloudflare Tunnel forms as the project's own rules, with Betterleaks on its stable v1 line as the tool, entering through its ADR.
- Q: Besides the three private ranges, must the private-address check cover the other ranges reserved for internal networks? → A: Yes: `100.64.0.0/10`, `169.254.0.0/16`, `fc00::/7` and `fe80::/10` join the three; each range written exactly in CIDR notation passes, and so do `127.0.0.1` and `::1`.
- Q: Which permission rules count as too broad for the gate to fail? → A: An allow rule that grants arbitrary code execution or reaches outside the repository: the rules Claude Code drops on entering auto mode, a wildcard before the subcommand, an environment runner with a wildcard, `Edit` or `WebFetch` with no scope, and `Read` or `Edit` outside the repository. Deny and ask rules are never too broad, and an exact rule passes.
- Q: How must the project keep the owner's personal agent settings, which Claude Code merges into every session, from widening what the project's agent settings decide? → A: The project denies and asks by category, never naming a server or an address, which prevails over any personal allow; the gate also reads the project's local agent settings on the owner's machine and fails on a too-broad allow there; and the owner moves the personal allows that serve other projects to those projects' local settings, so the gate never reads the personal file.
- Q: With which GitHub identity must the agent push the branch and open the PR? → A: A fine-grained token limited to this repository, with an expiration date and only the Contents, Pull requests and Metadata permissions, masked inside the sandbox; the commands that show or change the GitHub credential are denied; the owner creates the private repository with their own login, outside the agent, and that login stays out of the agent's reach. The `/suggest-prs` skill reminds of the token's expiration: with 14 days or fewer left, the plan shows the date; with the token expired, the skill stops before the push (push and stop superseded by the session of 2026-12-03).
- Q: Where does the owner's one acceptance happen, and what happens when a commit in the middle of the plan fails? → A: The acceptance is Claude Code's permission prompt on the plan, run as one compound command that matches an ask rule of the project, with no confirmation in the chat before it; the plan is all or nothing: when any step fails, the branch returns to where it stood before the plan, every change kept in the working tree, and the skill names the commit that failed.
- Q: Must the git pre-commit hook also run the gate's checks, so that a commit made by hand, outside `/suggest-commits`, passes the same checks? → A: Yes: over the staged content, every check of the gate that needs no network; the registry-signature check stays in `/suggest-commits` and in CI.
- Q: In which format must a versioned file outside a spec cite a functional requirement, given that the numbering restarts in every spec? → A: A link with the spec number in the text, pointing to the spec's requirements section, such as `[001 FR-011](../../specs/001-repository-foundation/spec.md#functional-requirements)`; inside the spec itself, the bare `FR-NNN` still holds.
- Q: Must the project's npm configuration also refuse dependencies from git and from tarball URLs, as npm 12 does by default, with the gate requiring npm 11.15 or newer? → A: Yes: `allow-git=none` and `allow-remote=none` in the npm configuration, and the gate's floor goes from npm 11.10 to 11.15; the per-package script allowlist stays for feature `002-commit-to-production`.
- Q: Must the metadata check also cover PDF and SVG files, besides images? → A: Yes: in a PDF, author or path in the document information or in the XMP fails; in an SVG, author in the metadata or a path in the editor's attributes fails; visible content, such as the owner's name and contact, is not read.

### Session 2026-12-03

- Q: Git over HTTPS cannot carry the token masked inside the sandbox: the proxy swaps only a token written as is, git sends it base64-encoded, and GitHub's git endpoint refuses a bearer token (research §12). How does the branch reach GitHub? → A: The owner pushes it from their own terminal, with their own login; `/suggest-prs` checks that the branch on GitHub stands at the local branch's last commit and opens the PR with `gh pr create`, whose permission prompt is the owner's one acceptance; with the token expired, the skill stops before opening the PR.

## User Scenarios & Testing *(mandatory)*

The owner is the only person who writes, maintains and publishes the site (C-02); the agent, Claude Code, writes the code. Every story below is a check that the quality gate runs, or a piece the owner and the agent use on every change.

### User Story 1 - The agent acts only within analyzed permissions (Priority: P1)

Before the agent writes anything else, every command and every file access it can make has been analyzed and declared as allowed, asked or denied in the project's agent settings, and the gate refuses a permission that is too broad.

**Why this priority**: the owner decided that the security of the agent's permissions comes among the first pieces; every later feature is written by the agent under these permissions.

**Independent Test**: declare an allow rule of each too-broad kind, run the gate, and see it fail on each, citing the permission; then try each minimum case and see the declared decision applied.

**Acceptance Scenarios**:

1. **Given** the declared permissions, **When** the agent tries to read an environment or secret file, through its file tools or through a terminal command, **Then** the access is denied.
2. **Given** the declared permissions, **When** the agent tries to push a branch to the remote repository, **Then** it asks the owner for confirmation.
3. **Given** the declared permissions, **When** the agent tries to force-rewrite the remote branch's history, **Then** it is denied.
4. **Given** the declared permissions, **When** the agent lists, searches and reads the project's files, **Then** it is allowed with no question.
5. **Given** the declared permissions, **When** the agent tries to open SSH or run the playbook against a server, **Then** it is denied (ADR-0008).
6. **Given** an allow rule of each kind FR-021 calls too broad, **When** the gate runs, **Then** it fails on each, citing the permission; **Given** an exact rule such as `Bash(npm run verify)`, or a broad deny or ask rule, **Then** it passes.
7. **Given** an allow in the owner's user-level agent settings for an action the project's settings deny, such as opening SSH, **When** the agent tries it in the repository, **Then** it is denied.
8. **Given** an allow rule that FR-021 calls too broad, saved in the project's local agent settings, **When** the gate runs on the owner's machine, **Then** it fails, citing the rule.
9. **Given** the GitHub token masked inside the sandbox, **When** a command of the agent tries to print it, **Then** it sees only the placeholder.
10. **Given** the declared permissions, **When** the agent tries to show or change the GitHub credential, **Then** it is denied.
11. **Given** agent settings that turn off the sandbox, allow a retry outside it, or enable the mode that skips permission prompts, **When** the gate runs, **Then** it fails, citing the setting.
12. **Given** the declared permissions, **When** the agent tries to edit a hook script or the agent settings, **Then** it asks the owner for confirmation.
13. **Given** the `adr-fact-check` subagent, **When** it checks an ADR, **Then** it writes only its proof report and decisions file, in `.fact-checks/`, and the project's files stay unchanged.

---

### User Story 2 - Nothing sensitive enters the repository (Priority: P1)

The repository is meant to become public. Before that, and on every change after it, the gate refuses any versioned file that carries a secret, an environment file, a build artifact, an absolute path with the system user name, a private-network address or an image, a PDF or an SVG with author, path or location metadata, and it names the file and the line.

**Why this priority**: the repository only goes public with the guards in place (C-06), and a secret or an address that reaches the history stays there.

**Independent Test**: add one sample of each forbidden kind to a scratch copy of the repository, run the gate and see it fail on each, citing the file and the line; add each allowed look-alike and see it pass.

**Acceptance Scenarios**:

1. **Given** an environment file staged, **When** the gate runs, **Then** it fails.
2. **Given** a file with the whole Cloudflare Tunnel token, **When** the gate runs, **Then** it fails, citing the file and the line.
3. **Given** a credentials file with the `TunnelSecret` field filled, or a `cert.pem` with the `BEGIN ARGO TUNNEL TOKEN` block filled, **When** the gate runs, **Then** it fails.
4. **Given** a document that only names `TunnelSecret`, with no value, **When** the gate runs, **Then** it passes.
5. **Given** an absolute path with the system user name in a code or configuration file, **When** the gate runs, **Then** it fails.
6. **Given** one address from each range of FR-005 in a versioned file, **When** the gate runs, **Then** it fails, citing the file and the line.
7. **Given** an image with a GPS coordinate, **When** the gate runs, **Then** it fails.
8. **Given** a build folder staged, **When** the gate runs, **Then** it fails.
9. **Given** a new environment file, not yet added to git and not ignored by `.gitignore`, **When** the gate runs, **Then** it fails.
10. **Given** a secret that entered an old commit and left in a later one, **When** the history scan runs, **Then** it fails, citing the commit, the file and the line.
11. **Given** a PDF with the author filled in its document information, **When** the gate runs, **Then** it fails, citing the file and the field.
12. **Given** an SVG with an absolute path in an attribute its editor wrote, such as the export file name, **When** the gate runs, **Then** it fails, citing the file and the attribute.
13. **Given** a file with a common kind of secret, such as a GitHub or an npm token, a private key or the OAuth token of a Claude subscription, **When** the gate runs, **Then** it fails, citing the file and the line.

---

### User Story 3 - Every change passes the gate before the owner accepts it (Priority: P2)

The owner asks for a commit, and the agent runs the gate first. Only with the gate green does the owner see the commit plan — the messages and the literal commands — and nothing is committed without one acceptance. The same holds for the PR: the owner pushes the branch from their own terminal, and one acceptance opens it. The owner creates the GitHub repository in this feature, private.

**Why this priority**: it is the first layer of the check on every change; the guards of stories 1, 2, 4 and 5 only protect the repository if the gate runs before each commit.

**Independent Test**: propose a commit with the gate red and see no plan; propose one with the gate green, refuse the plan and see nothing committed; accept a plan and check the message format; open a PR and check its title.

**Acceptance Scenarios**:

1. **Given** the gate is red, **When** a commit is proposed, **Then** no commit plan is shown.
2. **Given** the gate is green and the owner refuses the plan at the permission prompt, **When** the skill ends, **Then** nothing is committed.
3. **Given** a commit plan, **When** the owner reads it, **Then** each message is in English, in the format `<type>(<scope>): <description>`, with no co-authorship trailer and no tool signature.
4. **Given** the owner accepts a PR, **When** the skill opens it, **Then** its title is in English, in Conventional Commits.
5. **Given** a GitHub token that expires in 14 days or fewer, **When** `/suggest-prs` shows its plan, **Then** the plan shows the expiration date.
6. **Given** an expired GitHub token, **When** `/suggest-prs` runs, **Then** it stops before opening the PR and says the token must be renewed.
7. **Given** a plan of several commits in which a middle commit fails, **When** the plan runs, **Then** the branch returns to where it stood before the plan, every change kept in the working tree, and the skill names the commit that failed.
8. **Given** a secret staged in a commit the owner makes by hand, outside `/suggest-commits`, **When** the git pre-commit hook runs, **Then** the commit is refused, citing the file and the line.

---

### User Story 4 - The build is reproducible, and each dependency has a reason (Priority: P2)

The same code gives the same result on the owner's machine and in CI: every dependency is pinned to an exact version, Node is pinned to one version, and npm refuses install scripts, packages published less than 7 days ago and dependencies from git or from a tarball URL. A dependency only enters with an accepted ADR that cites it.

**Why this priority**: a floating version makes the same code behave differently on the machine, in CI and on the server; and every dependency is one more piece to maintain, which Principle V only admits with a recorded reason.

**Independent Test**: declare a dependency with a range, run with a Node different from the pinned one, run with npm 11.14, declare a dependency from a git repository, and declare a dependency no ADR cites; see the gate fail on each, citing what failed; then run with exact versions, the pinned Node, npm 11.15 and a dependency an accepted ADR cites, and see it pass.

**Acceptance Scenarios**:

1. **Given** a dependency declared with `^` or `~`, **When** the gate runs, **Then** it fails, citing the dependency.
2. **Given** a Node in use different from the pinned version, **When** the gate runs, **Then** it fails.
3. **Given** npm 11.14, **When** the gate runs, **Then** it fails; **Given** npm 11.15, **Then** it passes.
4. **Given** a registry signature that does not match, **When** the gate runs, **Then** it fails.
5. **Given** a file saved with CRLF line endings, **When** it is committed, **Then** it enters the repository with LF.
6. **Given** a new dependency that no accepted ADR cites, **When** the gate runs, **Then** it fails, citing the dependency; **Given** a dependency cited in an accepted ADR, **Then** it passes.
7. **Given** a dependency declared from a git repository or from a tarball URL, **When** npm installs, **Then** it refuses the dependency.

---

### User Story 5 - Every cited identifier resolves (Priority: P3)

The ADRs, the architecture overview, the constitution and the specs cite each other by identifier. The gate checks that every identifier cited in a versioned file resolves to a versioned file in the repository, so a citation never points to something a reader cannot consult. This is the guard of the constitution's "Stable identifiers" rule: it fails, it never only warns (Principle IV).

**Why this priority**: the citations already exist and are correct today; the check keeps them correct as specs and ADRs change.

**Independent Test**: remove a functional requirement that another file cites, cite a nonexistent ADR, cite an ignored path and cite a principle numeral the constitution does not have; see the gate fail on each, naming the file and the identifier.

**Acceptance Scenarios**:

1. **Given** a functional requirement removed from a spec and still cited elsewhere, **When** the gate runs, **Then** it fails, naming the file and the identifier.
2. **Given** a citation of a nonexistent ADR, **When** the gate runs, **Then** it fails.
3. **Given** a citation of a non-versioned path, such as an ignored folder, **When** the gate runs, **Then** it fails.
4. **Given** a citation of a principle numeral the constitution does not have, **When** the gate runs, **Then** it fails.
5. **Given** a citation such as `[001 FR-011](../../specs/001-repository-foundation/spec.md#functional-requirements)` in an ADR, with that requirement in force, **When** the gate runs, **Then** it passes.
6. **Given** a requirement citation whose spec number in the text differs from the spec folder of its link, **When** the gate runs, **Then** it fails.
7. **Given** a citation of a requirement identifier that no versioned file defines, **When** the gate runs, **Then** it fails.

---

### User Story 6 - Every session starts with the project's rules (Priority: P3)

Any session of the agent in the repository, including one that runs no Spec Kit command, starts with the constitution in context, knows the gate command and knows where the architecture and the ADRs are, without the owner pasting them.

**Why this priority**: the Spec Kit commands already read the constitution; this covers the sessions outside them, such as a quick fix, for the rules no guard checks (research §14).

**Independent Test**: start a new session in the repository and see the constitution loaded through the import, the gate command on the **Quality gate:** line and the pointers to `docs/architecture.md` and `docs/adr/`, with no ADR imported.

**Acceptance Scenarios**:

1. **Given** a new session in the repository, **When** it starts, **Then** the constitution is in context through the import.
2. **Given** the project instructions, **When** the owner reads them, **Then** the **Quality gate:** line names the gate command.
3. **Given** the project instructions, **When** the owner reads them, **Then** `docs/architecture.md` and the ADRs are pointed to and not imported, and no principle or decision is copied.

---

### Edge Cases

- Each range of FR-005 written exactly in CIDR notation, such as `10.0.0.0/8` or `fc00::/7`, passes; any other address in those ranges, with or without mask, fails.
- `127.0.0.1` and `::1`, the machine's own addresses, pass.
- A package version shaped like an address in `package-lock.json` passes: the address check leaves that file out.
- The address of the owner's public GitHub profile passes the user-name check.
- An image with its metadata removed passes, whatever it shows: the guard reads the metadata, not the picture.
- A PDF whose author ExifTool removed still holds it in the file, since ExifTool edits a PDF by an incremental update, and fails (FR-003, FR-007). A PDF another program updated incrementally may keep an earlier author that the reader does not show; that case is outside SC-001's samples, and the owner's practice of exporting a PDF whole, never editing it in place, covers it (docs/decisions.md, *Sensitive-data guard*).
- The owner's name and contact in a page, or in the visible text of a PDF or an SVG, pass: the metadata check reads the hidden fields the editor writes, not the visible content.
- Client data drawn inside an image passes every guard: no guard recognizes it, and it stays with the owner's review.
- A citation inside a fenced code block or quoted as an example is still a citation; whether the identifier check reads it is decided in the plan.
- A script or a program started by a terminal command that opens a secret file by itself is blocked by the sandbox, not by the deny rules, which only match the command text.
- A hook script or an MCP server runs outside the sandbox: an edit to a hook script or to the agent settings is asked, and an MCP server with file access does not enter.
- A session started outside the repository does not load the project's agent settings, and none of this feature's protections apply to it.
- In CI the project's local agent settings do not exist, and the check of FR-024 has nothing to read.
- The owner can skip the git pre-commit hook on a commit made by hand, since git allows it; the agent cannot, because the branch guard blocks it. What passes this way is caught by the gate in CI, from feature `002-commit-to-production` on, while it is still in the PR's files, and by the history scan before the repository goes public. Once the repository is public, a secret added and removed inside a PR whose commits skipped the hook reaches neither: CI reads the PR's files as merged, and the history scan does not run again; GitHub's push protection, which feature 002 turns on when the repository goes public, blocks the types it covers at the push (ADR-0011; research §21 of feature 002).
- In Claude Code's `dontAsk` mode, a call that matches an ask rule is denied, not prompted: the compound command of a `/suggest-commits` or `/suggest-prs` plan is refused, and nothing is committed or opened.

## Requirements *(mandatory)*

### Functional Requirements

**Quality gate**

- **FR-001**: The repository MUST have one quality gate command (docs/decisions.md, *Quality gate*) that runs every check of this feature on the owner's machine before each commit is accepted, and fails when any check fails; a check MUST NOT be downgraded to a warning (Principle IV).
- **FR-002**: The git pre-commit hook MUST run, over the staged content, every check of the gate that needs no network, so that a commit made by hand, outside `/suggest-commits`, passes the same checks; the registry-signature check, which needs the network, runs in `/suggest-commits` and, from feature `002-commit-to-production` on, in CI.

**Sensitive data**

- **FR-003**: The gate MUST fail when a versioned file, or a new file that `.gitignore` does not ignore, is a secret, an environment file or a build artifact, or contains an absolute path with the system user name, a private-network IP address, or, for an image, a PDF or an SVG, author, path or location metadata; it MUST cite the file and, for text, the line (docs/decisions.md, *Sensitive-data guard*).
- **FR-004**: The gate MUST recognize the Cloudflare Tunnel credential by its real form — the whole token, base64 text starting with `eyJhIjoi`; the credentials file with the `TunnelSecret` field filled; and `cert.pem` with the `BEGIN ARGO TUNNEL TOKEN` block filled — and MUST pass a file that only names them (ADR-0003).
- **FR-005**: The private-address check MUST fail on any address, with or without mask, in the ranges reserved for private and internal networks: `10.0.0.0/8`, `172.16.0.0/12` and `192.168.0.0/16` (private use), `100.64.0.0/10` (shared address space), `169.254.0.0/16` (link-local), `fc00::/7` (IPv6 unique-local) and `fe80::/10` (IPv6 link-local). It MUST pass each of these ranges written exactly in that notation and the loopback addresses `127.0.0.1` and `::1`, and MUST leave `package-lock.json` out.
- **FR-006**: The user-name check MUST pass the address of the owner's public GitHub profile.
- **FR-007**: The metadata check MUST read, besides images, the document information, the XMP and the images a PDF embeds, and the metadata element and the editor's attributes of an SVG; it MUST fail on author, path or location found there, citing the file and the field, and MUST NOT read the visible content.
- **FR-008**: The sensitive-data guard MUST be able to read every commit of the history, merge commits included, with the checks of FR-003 to FR-006, FR-009 and FR-007, citing the commit, the file and the line. This history scan runs once, before the repository goes public, and the repository MUST NOT go public until it passes; after it passes, the old history is not read again.
- **FR-009**: The guard MUST recognize the common kinds of secret — private keys and cloud, API, GitHub, npm and Cloudflare tokens, among others — through a ruleset maintained by a secret-scanning tool, with the Cloudflare Tunnel forms of FR-004 and the two OAuth tokens of a Claude subscription added as the project's own rules. The tool is Betterleaks, on its stable v1 line, pinned to an exact version, entering through ADR-0011 (Principle V).

**Cited identifiers**

- **FR-010**: The gate MUST fail when an identifier cited in a versioned file — a principle numeral, a functional requirement of a spec, an ADR, a constraint `C-NN` or a risk `R-NN` — does not resolve to a versioned file in this repository, or when a citation points to a non-versioned path; it MUST name the file and the identifier. Outside its own spec, a functional requirement MUST be cited as a link with the spec number in the text, pointing to the spec's requirements section, such as `[001 FR-011](../../specs/001-repository-foundation/spec.md#functional-requirements)`; inside its own spec, the bare `FR-NNN` refers to that spec. Such a citation resolves only when the linked spec is versioned, its requirements section exists, the requirement exists there and is not marked as removed, and the number in the text matches the linked spec folder. A citation of a requirement identifier that no versioned file defines MUST fail.

**Commit and PR — first layer**

- **FR-011**: The `/suggest-commits` skill MUST run the gate and show a commit plan only when the gate passes; the plan MUST show each message in English, in Conventional Commits with scope (`<type>(<scope>): <description>`), with no co-authorship trailer and no tool signature, and the literal commands; nothing MUST be committed without one acceptance from the owner (research §12). The acceptance is Claude Code's permission prompt: the plan runs as one compound command that matches an ask rule of the project, with no confirmation in the chat before it. The plan MUST be all or nothing: when any step fails, the branch returns to where it stood before the plan, every change kept in the working tree, and the skill names the commit that failed.
- **FR-012**: The `/suggest-prs` skill MUST open the PR only after one acceptance from the owner, given at Claude Code's permission prompt on one compound command that matches an ask rule of the project, and only when the branch on the remote repository, as the owner's push left the remote-tracking branch `origin/<branch>`, stands at the local branch's last commit, and no PR is already open for the branch — with one open, the skill shows it and opens nothing; the owner pushes the branch from their own terminal, since git over HTTPS cannot carry the token masked inside the sandbox (research §12); the PR MUST be in English, with the title in Conventional Commits, which becomes the commit message on the main branch.
- **FR-013**: The `/suggest-prs` skill MUST read the token's expiration date from the `GitHub-Authentication-Token-Expiration` header of the GitHub response it already receives; with 14 days or fewer left, the plan MUST show the expiration date, and with the token expired, which GitHub refuses with `401` and no such header (research §12), the skill MUST stop before opening the PR, saying the token must be renewed. If that header does not come in a successful response with the fine-grained token of FR-025, the task is blocked and goes back to the owner (Principle VIII).
- **FR-014**: The GitHub repository MUST be created private (C-06), in the owner's name (C-01), by the owner with their own login, outside the agent; from then on, each change reaches the main branch through a PR.

**Versions and dependencies**

- **FR-015**: The project MUST declare every dependency at an exact version; the gate MUST fail on a version range, citing the dependency.
- **FR-016**: The project MUST pin one exact Node version — major, minor and patch —, the active LTS on the day of the work, read by the owner's machine and by CI; the gate MUST fail when the Node in use diverges from it.
- **FR-017**: The project's npm configuration MUST turn off dependency install scripts, refuse a version published less than 7 days ago, and refuse a dependency from a git repository or from a tarball URL (`allow-git=none`, `allow-remote=none`); the gate MUST fail on an npm older than 11.15 and MUST run the registry signature check, failing on a signature that does not match (docs/decisions.md, *Versions*).
- **FR-018**: Every text file MUST enter the repository with LF line endings, whatever line ending the editor saved.
- **FR-019**: The gate MUST fail when a dependency declared in `package.json`, for runtime or for development, has no accepted ADR that cites it, citing the dependency (Principle V).

**Agent permissions**

- **FR-020**: Every command and every file access the agent can make MUST be declared as allowed, asked or denied in the project's agent settings, decided by the principle of least privilege and the industry's established security practices for AI agents, such as OWASP's excessive agency risk for LLM applications and the [OWASP Top 10 for Agentic Applications for 2026](https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/) (docs/decisions.md, *Agent permissions*); the settings MUST cover the permissions that already exist, the branch guard's included, the `gh` token on the owner's machine, and the permissions the `/suggest-commits` and `/suggest-prs` skills and the `adr-fact-check` subagent ask for.
- **FR-021**: The gate MUST fail, citing the permission, when a declared allow rule is too broad. An allow rule is too broad when it grants arbitrary code execution or reaches outside the repository:
  - the whole terminal: `Bash` or `Bash(*)`;
  - an interpreter with a wildcard, such as `Bash(python*)` or `Bash(node *)`;
  - a package manager's script-running command with a wildcard, such as `Bash(npm run *)`;
  - a wrapper followed only by a wildcard, such as `Bash(timeout *)`;
  - a rule that starts with a wildcard, such as `Bash(* --version)`;
  - `Agent` or `Monitor`;
  - a wildcard before the subcommand, such as `Bash(git * main)`;
  - an environment runner with a wildcard, such as `Bash(npx *)` or `Bash(docker exec *)`;
  - `Edit` with no path, or `WebFetch` with no domain;
  - a `Read` or `Edit` rule for a path outside the repository, such as `Read(//**)` or `Edit(~/**)`.

  Deny and ask rules are never too broad, since they only add a refusal or a prompt; an exact rule, such as `Bash(npm run verify)`, passes.
- **FR-022**: The project's agent settings MUST reach at least these decisions, without being limited to them: reading an environment or secret file, through the file tools or through a terminal command, denied; pushing a branch to the remote repository, asked; force-rewriting the remote branch's history, denied; listing, searching and reading the project's files, allowed; opening SSH or running the playbook against any server, denied (ADR-0008).
- **FR-023**: The project's agent settings MUST express each deny and each ask by category of command or path, never naming a server, a host or an address, so that it prevails over any allow in the owner's user-level agent settings, which Claude Code merges into every session. This includes denying the remote-access commands, such as `ssh`, `scp`, `rsync` and `ansible-playbook`, and reading credential files outside the repository, such as `~/.ssh/**` and `~/.claude/.credentials.json`.
- **FR-024**: On the owner's machine, the gate MUST also read the project's local agent settings (`.claude/settings.local.json`, not versioned), where the answer "Yes, and don't ask again" saves rules, and fail on an allow rule there that FR-021 calls too broad, citing the rule. The gate MUST NOT read the owner's user-level agent settings.
- **FR-025**: The agent MUST act on GitHub only through a fine-grained token limited to this repository, with an expiration date and only these permissions: Contents read, Pull requests read and write, and Metadata read. Inside the sandbox the token MUST be masked: the agent's commands see only a placeholder, and the sandbox proxy sends the real value only to GitHub. The commands that show or change the GitHub credential MUST be denied, and the owner's own GitHub login MUST stay out of the agent's reach.

**Project instructions**

- **FR-026**: The repository MUST have a `CLAUDE.md` of under 200 lines that imports the constitution, holds the gate command on its **Quality gate:** line and points to `docs/architecture.md` and to the ADRs in `docs/adr/`, which the agent reads before changing anything they decide (research §14).
- **FR-027**: The `CLAUDE.md` MUST NOT copy a principle or a decision, and MUST NOT import the ADRs or any file of `docs/`.
- **FR-028**: The repository MUST version the `adr-fact-check` subagent in `.claude/agents/`, which checks the ADRs claim by claim against primary sources, never edits a project file and writes its proof report and decisions file only in `.fact-checks/`, a folder git ignores; its tools are declared in the project's agent settings (FR-020).

**Agent sandbox**

- **FR-029**: The agent's terminal commands MUST run inside Claude Code's sandbox, which blocks at the operating-system level: reading the owner's home folder, except the repository and the paths the tools need; reading the environment and secret files inside the repository; and network access outside a list of domains.
- **FR-030**: A command MUST NOT be retried outside the sandbox, a session MUST NOT start without the sandbox, and the mode that skips permission prompts MUST be disabled in the project's agent settings; the gate MUST fail when the agent settings turn any of these off.
- **FR-031**: Because hooks and MCP servers run outside the sandbox, an edit to a hook script or to the agent settings MUST be asked, and an MCP server with file access MUST NOT be declared in the project.

### Key Entities

- **Quality gate**: the one command that runs every check and passes only when all of them pass; each failure names what failed.
- **Gate finding**: one failure of a check, with the file, the line or the identifier, and what was found.
- **Permission**: a command or a file access of the agent, with its decision: allowed, asked or denied.
- **Cited identifier**: a principle numeral, a functional requirement, an ADR, a constraint or a risk cited in a versioned file, and the file it resolves to.
- **Commit plan**: the messages and the literal commands the owner accepts or refuses, in one permission prompt, before anything is committed; it applies all or nothing.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every acceptance scenario and edge case of stories 1, 2, 4 and 5 gives its expected result when run through the gate: 100% of the forbidden samples fail, naming what failed, and 100% of the allowed look-alikes pass.
- **SC-002**: No allow rule of the agent's settings is too broad, and the five minimum cases behave as declared.
- **SC-003**: No commit is made from a plan shown with the gate red, and no commit is made without the owner's acceptance, across every acceptance scenario of story 3.
- **SC-004**: A new session in the repository has the constitution in context with no action from the owner.
- **SC-005**: The repository stays private from its creation to the end of this feature.

## Assumptions

- The owner is the only editor and holds every account involved (C-01, C-02); the agent is Claude Code.
- The named files and tools — the gate command, the npm configuration, the pinned Node version, the line-ending setting and the agent settings — come from the binding decisions in `docs/decisions.md` (*Quality gate*, *Sensitive-data guard*, *Versions*, *Agent permissions*, *Agent sandbox*, *Agent's GitHub token*), in research §12 and §14, and in the ADRs; they are constraints of this feature, not choices of it.
- **Scope boundary — the second layer of the check on every change**: the main branch accepting only a PR with the gate green in CI, direct push refused, and the dependency review rejecting a PR that brings a known vulnerability are delivered by feature `002-commit-to-production`, which completes the requirement whose first layer is FR-011 to FR-014 and turns on the main branch's protections when the repository goes public, and keeps the GitHub token of FR-025 as it is, since the owner's own push carries the workflow files. The history scan of FR-008 is delivered here and runs there, as the condition for going public.
- **Scope boundary — later additions to the guards**: the hook of the private inventory repository, the install scripts proven with the site's real dependencies, and the hashed Python requirements file (ADR-0010) with its dependencies are delivered by feature `002-commit-to-production`.
- Client data drawn inside an image is outside every guard and stays with the owner's review.
- The owner's user-level agent settings hold no allow that FR-021 calls too broad: the allows that serve other projects live in those projects' local settings. The gate does not read the user-level settings, and FR-023 keeps the project's denies and asks in force whatever they hold.
- The masking of the GitHub token lives in the owner's user-level agent settings, since Claude Code honors masking only from user settings, managed settings or the `--settings` flag, never from a repository's settings; the gate does not check it, and scenario 9 of story 1 proves it.
- The gate runs in CI from feature `002-commit-to-production` on; in this feature it runs on the owner's machine.
