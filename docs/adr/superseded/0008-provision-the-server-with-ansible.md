# ADR-0008 — The server is provisioned by Ansible, with the roles in this repository and the inventory outside it

- **Status:** superseded by [ADR-0022](../0022-host-the-site-on-cloudflare-workers.md)
- **Date:** 2026-10-21
- **Supersedes:** none
- **Affected requirements:** [001 FR-003](../../../specs/001-repository-foundation/spec.md#functional-requirements), [002 FR-032](../../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-036](../../../specs/002-commit-to-production/spec.md#functional-requirements), [001 FR-001](../../../specs/001-repository-foundation/spec.md#functional-requirements), [002 FR-010](../../../specs/002-commit-to-production/spec.md#functional-requirements), [001 FR-015](../../../specs/001-repository-foundation/spec.md#functional-requirements), [002 FR-020](../../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-025](../../../specs/002-commit-to-production/spec.md#functional-requirements), [001 FR-022](../../../specs/001-repository-foundation/spec.md#functional-requirements), [001 FR-023](../../../specs/001-repository-foundation/spec.md#functional-requirements), [002 FR-034](../../../specs/002-commit-to-production/spec.md#functional-requirements), [003 FR-024](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-025](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [002 FR-033](../../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-037](../../../specs/002-commit-to-production/spec.md#functional-requirements)

## Context

The server delivers only the files of the release in use, and nothing reaches it through a manual change: the site enters by pulling the release (`ADR-0004`). The provisioning of the server itself — the system, the users, the firewall, SSH, the sandboxed services and the hardening — also needs to be recreatable from scratch and checkable, because one person maintains everything (`C-02`) and the content is rebuilt from the repository (`R-09` in `risks.md`). The repository becomes public once its guards are in place (`C-06`; [002 FR-017](../../../specs/002-commit-to-production/spec.md#functional-requirements)): what describes how the server is hardened may stay in view ([002 FR-032](../../../specs/002-commit-to-production/spec.md#functional-requirements)), but what says which machine it is, and with which values, may not ([002 FR-036](../../../specs/002-commit-to-production/spec.md#functional-requirements)). CI has no access to the server, by decision (`ADR-0004`). Every dependency enters through an ADR, with the reason, the weight it adds and what the platform would do in its place ([Principle V](../../../.specify/memory/constitution.md)).

## Decision

The server is provisioned with [Ansible](https://docs.ansible.com/): the system installation leaves only the administration user and access, and everything else comes from Ansible roles, which bring the server to the described state, written with modules that check the state before changing it — `command` and `shell` only where there is no module, and then with `creates` or `removes`, or with `changed_when` on a command that changes nothing when repeated —, so that running again leads to the same state; the gate's `ansible-lint`, with no profile or with the `shared` profile or stricter, fails `command` and `shell` without `changed_when`, `creates` or `removes`, outside an `async` task with `poll: 0` (rule `no-changed-when`) and flags a command that has an equivalent module in a known list (rule `command-instead-of-module`); the rest is left to review. The roles, generic — with no address, host name, identifier or secret —, live in this repository. The inventory, with the machine and its values, lives in a private repository of the owner, which pulls the roles from this repository pinned by commit. Secrets are not kept even in the inventory: when the server lacks one, the role asks the owner for it at application time.

Ansible runs only from the owner's machine, through the server's administration path; CI never applies anything to the server, and only checks the roles with `ansible-lint`, inside the quality gate. In come `ansible-core` and `ansible-lint`, at exact versions in a hashed requirements file ([001 FR-015](../../../specs/001-repository-foundation/spec.md#functional-requirements) and [002 FR-020](../../../specs/002-commit-to-production/spec.md#functional-requirements)).

**Weight it adds:** nothing to the page. Both tools run on the owner's machine and in CI; on the server, Ansible runs its modules with the system's Python, and the tasks it runs as the containers' users need the `acl` package, which the base role installs.

**What the platform would do instead:** the system installation sets up the machine once, and shell scripts apply the rest — with no guarantee that running again leads to the same state, and with no check of what would change before applying.

## Rejected alternatives

### Shell scripts in this repository

**Why it was considered:** no new dependency.
**Why it was rejected:** they are not idempotent by construction — running again on a server already provisioned requires handling each case by hand —, and they do not show beforehand what they will change.

### The system installation alone

**Why it was considered:** it already sets up the machine at installation, with no extra tool.
**Why it was rejected:** it runs once, at creation; changing the server afterwards would require recreating it or touching it by hand, which the publication already forbids for the site (`ADR-0004`).

### Everything in a private repository, roles included

**Why it was considered:** nothing of the provisioning stays in view.
**Why it was rejected:** the generic roles show how the server is provisioned, not what gives access to it — security does not depend on the secrecy of the provisioning (NIST SP 800-123, *Open Design*), and the hardening's sources are public documentation ([003 research](../../../specs/003-hardened-monitored-server/research.md)) —; and they are part of what this repository shows to whoever assesses the work.

### The inventory in this repository

**Why it was considered:** a single repository, with no dependency between two.
**Why it was rejected:** the inventory says which machine the server is, and with which values, which must not stay in view (Context).

## Consequences

**Becomes possible:** recreating the server from scratch: the system installation, the secrets in place and the Ansible playbook — which the rehearsal on a test machine, once all the roles are written, proves; seeing, before applying, what would change in the tasks that accept checking without applying (`--check --diff`) — an unsupported module, `command` and `shell` without `creates` or `removes`, and a task that depends on another's result are left out —; reviewing the provisioning in the PR, like the site's code; applying the same hardening to another machine with just a new inventory.

**Becomes hard or impossible:** changing the server without going through a role; and, since CI applies nothing, the server only receives a change when the owner runs the playbook — if the owner does not run it, the server falls behind the code, and the check without applying (`--check`) shows that difference in the tasks that accept it. Switching tools costs rewriting the roles.

**What must change with it:** the quality gate runs `ansible-lint` on the roles, with no profile or with `shared` or stricter; the sensitive-data guard covers the roles like every versioned file ([001 FR-003](../../../specs/001-repository-foundation/spec.md#functional-requirements)); the agent's settings deny it running the playbook on the server, along with all remote access ([001 FR-022](../../../specs/001-repository-foundation/spec.md#functional-requirements) and [001 FR-023](../../../specs/001-repository-foundation/spec.md#functional-requirements)).

## Reassessment trigger

The site coming to need more than one server; the server coming to be provisioned from a ready-made image, replaced whole at each change; or a major Ansible version changing the modules the roles use.
