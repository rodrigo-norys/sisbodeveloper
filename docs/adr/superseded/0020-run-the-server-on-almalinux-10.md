# ADR-0020 — The server runs AlmaLinux 10

- **Status:** superseded by [ADR-0022](../0022-host-the-site-on-cloudflare-workers.md)
- **Date:** 2026-11-30
- **Supersedes:** none
- **Affected requirements:** [002 FR-035](../../../specs/002-commit-to-production/spec.md#functional-requirements), [003 FR-001](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-004](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-005](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-024](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-025](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements)

## Context

The server is dedicated to the site, reachable from the internet only through the tunnel and, when the private inventory names one, the administration path, and administered by one person (`ADR-0003`, `C-02`). Its processes run in rootless containers (`ADR-0021`), so the system has to carry a container runtime, the kernel under it and the user-namespace and network pieces rootless needs, and correct them for years with no paid subscription. NIST SP 800-123 says "The choice of server application may determine the choice of OS" and asks for staff able to run it; SP 800-40r4 asks of a vendor "For how many years are you committed to correcting vulnerabilities in the software?"; SP 800-190 encourages "the MAC technologies provided by their host OSs in all container deployments". The server has not been created yet, so the choice costs no reinstallation. The comparison and its sources are in [002 research §23](../../../specs/002-commit-to-production/research.md#23-the-servers-system-and-its-containers-fr-035-fr-038-to-fr-045).

## Decision

The server runs AlmaLinux 10, minimal installation, with SELinux in enforcing mode, the system's packages from its own repositories through `dnf`, and its security updates applied on their own, as feature 003 sets. AlmaLinux 10 ships Podman in AppStream's container-tools stream, which Red Hat lists among RHEL 10's Rolling Application Streams: "fully supported for the full life of the Red Hat Enterprise Linux major release", with each new version arriving in a minor release — Podman went from 5.8.2 in AlmaLinux 10.2 to 6.1 in 10.3. The system has security support until 31 May 2035, and it issued five Podman advisories between 2026-10-22 and 2026-11-19. The automatic updates stay on when they bring a new major version of Podman, and the recreation is rehearsed again after it ([003 FR-025](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements)). The owner has worked with AlmaLinux before. Owner's decisions: "(a) AlmaLinux 10", 2026-11-30; "A-15 (1)", 2026-12-01.

**Weight it adds:** nothing to the page. On the server, the whole system: its package manager, SELinux and the firewall service it enables by default, which the roles replace with `nftables.service` ([003 FR-001](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements)); a new major version before 31 May 2035, by recreating the server from scratch ([003 FR-024](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements)), or in place through ELevate once it offers that path.

**What the platform would do instead:** the system is the platform; the other systems weighed are below.

## Rejected alternatives

### Ubuntu Server 26.04 LTS

**Why it was considered:** the system of the owner's machine, with a long-term release.
**Why it was rejected:** Podman sits in universe, with no security notice for 26.04 and 2026 CVEs marked "needed"; without Ubuntu Pro, universe has community support only, and Pro's coverage of it needs a token on the server and more outbound destinations.

### Debian 13

**Why it was considered:** a community system with a long record on servers.
**Why it was rejected:** Podman never had a Debian security advisory, and Go packages have "limited security support", and in most cases fixes to Go libraries come only in point releases.

### Rocky Linux 10

**Why it was considered:** an Enterprise Linux like AlmaLinux, with the same Podman and the same life cycle.
**Why it was rejected:** for this server the two are close. AlmaLinux also ships an x86_64_v2 build, where Rocky Linux 10 supports x86-64-v3 only; it offers ELevate for an in-place major upgrade, though the server's path to a new major version is the recreation from scratch ([003 FR-024](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements)), the path Rocky Linux supports; and the owner has worked with AlmaLinux before.

### Fedora CoreOS or Flatcar

**Why it was considered:** systems made for containers, which SP 800-190 prefers "whenever possible".
**Why it was rejected:** Fedora CoreOS is provisioned with Ignition, installs software beyond the base system as containers and strongly discourages packages layered on the host, while the roles install the system's packages with `dnf` (`ADR-0008`); on Flatcar, Podman is an opt-in extension. Both move to each new release on their own, while AlmaLinux 10 keeps its base until 2035 and only some streams, Podman's among them, roll.

## Consequences

**Becomes possible:** a Podman with security fixes for the whole life of the system, with free security advisories; the system's mandatory access control in enforcing mode under the containers, as SP 800-190 encourages.

**Becomes hard or impossible:** reusing Debian-family steps: the roles use `dnf`, not `apt`, and the firewall service enabled by default has to be turned off; a SELinux denial is one more thing to read when a service fails; AlmaLinux aims to be "binary compatible with RHEL" ([the future of AlmaLinux](https://almalinux.org/blog/future-of-almalinux/), read on 2026-11-30), so a change in what Red Hat publishes reaches it; Podman's major version changes within AlmaLinux 10: 10.3 brought Podman 6, whose release notes list breaking changes, and its first build came in a security advisory, the kind the automatic updates install ([003 FR-005](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements)); after a new major version of Podman, the recreation is rehearsed again ([003 FR-025](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements)).

**What must change with it:** the plans' *Target Platform*, with AlmaLinux 10; the base role ([002 FR-035](../../../specs/002-commit-to-production/spec.md#functional-requirements)) and the hardening of feature 003 — firewall, SELinux under the containers, automatic security updates, installation and recreation ([003 FR-001](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-004](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-005](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-024](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-025](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements)); the threat model's server rows.

## Reassessment trigger

AlmaLinux 10 reaching the end of its security support, on 31 May 2035; AlmaLinux ceasing to issue advisories for Podman or the kernel; a new major version of Podman reaching AlmaLinux 10; or the server needing something AlmaLinux does not carry.
