# ADR-0021 — The server's processes run in rootless Podman containers, started by Quadlet

- **Status:** superseded by [ADR-0022](../0022-host-the-site-on-cloudflare-workers.md)
- **Date:** 2026-11-30
- **Supersedes:** none
- **Affected requirements:** [002 FR-016](../../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-024](../../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-035](../../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-038](../../../specs/002-commit-to-production/spec.md#functional-requirements) to [002 FR-043](../../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-045](../../../specs/002-commit-to-production/spec.md#functional-requirements), [003 FR-003](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-004](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-006](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-011](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-030](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements)

## Context

Four programs run on the server: the tunnel, the web server, the pull of each release and the connector check (`ADR-0003`, `ADR-0013`, `ADR-0004`, `ADR-0018`). systemd can sandbox each one as a unit; the owner wants one more layer between each program and the server. Containers share the server's kernel: SP 800-190 says "the use of a shared kernel invariably results in a larger inter-object attack surface than seen with hypervisors", and no source read states that a container adds isolation on top of a hardened unit; it does ask that a host running containers "only run containers" and that their root filesystems be read-only. A container runtime is itself privileged software: Docker's daemon "requires root privileges unless you opt-in to Rootless mode", and the `docker` group "grants root-level privileges". The firewall that lets out only the ports and protocols the server's services use belongs to the system (`ADR-0003`). The facts and sources are in [002 research §23](../../../specs/002-commit-to-production/research.md#23-the-servers-system-and-its-containers-fr-035-fr-038-to-fr-045) and, for the firewall and the connector check, in [003 research](../../../specs/003-hardened-monitored-server/research.md) §2, §3 and §17.

## Decision

Every process of the site runs in a rootless Podman container, with no daemon, started by Quadlet under unprivileged users with linger: the tunnel and the web server in one pod, talking over the pod's local address with no port published on the server; the pull and the connector check as jobs started by the user's timers, the check with `StartWithPod=false`, so the pod's start does not run it too. Every container runs with a read-only root filesystem, every capability dropped, `NoNewPrivileges=true` and a non-root user inside; every pulled image is pinned by tag and digest, and the jobs' image is built from a base pinned by tag and digest. The release stays as `ADR-0004` has it — checked and unpacked by `site-release`, then mounted read-only into the web server. Caddy's and cloudflared's images are the official ones from Docker Hub; the jobs' image is built on the server, by a Quadlet `.build` unit, from a versioned `Containerfile` that starts from AlmaLinux's minimal image and adds the `gh` release checked by its SHA-256. The tokens become Podman secrets. Owner's decisions, 2026-11-30: "D1 (a), D2 (a), D3 (a)", "E1 (a), E2 (a), E3 (a), E4 (a)" — E3, Ubuntu Pro, fell with `ADR-0020` — and "F1 (a)".

**Weight it adds:** nothing to the page. On the server, Podman and pasta from the system's repositories (`ADR-0020`); three images — Caddy's, cloudflared's and the jobs' base — pulled from Docker Hub over TCP 443, which the outbound rule already lets out, and whose documented anonymous limit is 100 pulls per 6 hours per IPv4 address or IPv6 /64 subnet; one `Containerfile` and the Quadlet files in the roles.

**What the platform would do instead:** systemd's own sandbox for each unit, which, as usually applied, keeps the programs on the host's filesystem and packages; `RootImage=` can also run a unit from its own image.

## Rejected alternatives

### systemd's sandbox alone

**Why it was considered:** no runtime to add, and no source shows a container adding isolation on top of it.
**Why it was rejected:** the owner chose the extra layer: a read-only image with no capability, separate from the host's packages, under a user with no privilege on the server.

### Docker Engine

**Why it was considered:** the best-known container runtime, with Compose.
**Why it was rejected:** its daemon runs as root, and the `docker` group "grants root-level privileges"; it writes its own firewall rules — with its nftables backend, "experimental" since 29.0.0, it "expects to have full ownership of its tables" —, its published ports bypass ufw's and firewalld's rules, and its Ubuntu and Debian install pages say "Firewall rules created with `nft` are not supported on a system with Docker installed", while the server's firewall is an nftables ruleset that starts with `flush ruleset`.

### Docker in rootless mode

**Why it was considered:** Docker without a root daemon.
**Why it was rejected:** it still runs a daemon per user, under the user's systemd, and its rootless pages do not mention SELinux, which the server runs in enforcing mode (`ADR-0020`); Podman rootless needs no daemon.

### An image per release, or the jobs' image built in CI

**Why it was considered:** one artifact attested by the publication workflow.
**Why it was rejected:** it would change `ADR-0004`'s chain, which publishes the build with its attestation's bundle on an immutable release; `gh` can check an image against a bundle on disk, though it reads the image's digest from its registry; Podman's own check at pull, a sigstore signature against a public key in `policy.json`, would need a signing key of the project's own, kept in CI or in a cloud key service, since its keyless mode matches an e-mail identity, not a workflow's; for the jobs' image, the server would also need `gh` on the host to check the image that brings `gh`.

## Consequences

**Becomes possible:** each program apart from the host's packages, in an image that cannot be written, with no capability and no root, under a user that holds no privilege on the server; Dependabot updating the jobs' base by PR, since it reads `Containerfile`s.

**Becomes hard or impossible:** knowing the firewall holds: no source states that pasta leaves the host's nftables rules untouched or that the containers' outbound traffic passes through the host's output filter — the owner measures both in feature 003, and this ADR holds only if they pass; the release folder's SELinux label: Podman's `z` gives the shared label that lets all containers read and write it, and that the pull's user can apply it and the web server's read-only mount reads it is proved on the server when the roles are applied; keeping Caddy's and cloudflared's images current, since Dependabot does not read Quadlet files — the weekly check warns when one falls behind ([003 FR-011](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements)); the secrets sit in one unencrypted `0600` file in the user's home, protected only by the file's mode; `systemd-analyze security` does not score a container's options.

**What must change with it:** the 002 roles, contract and tasks — the users, the Quadlet files, the `Containerfile`, the secrets, Caddy's reload by `ReloadSignal=SIGUSR1`; in feature 003, Docker Hub and the jobs' image's build among the outgoing needs, on ports already open, the services' isolation as container options, the connector check as a job, the weekly check of the images and the owner's measurement of the firewall ([003 FR-003](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-004](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-011](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-030](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements)); the threat model's row on a service reaching beyond itself.

## Reassessment trigger

The owner's measurement showing that the containers change the host's nftables rules, or open a connection on a port off the outbound list or to a reserved range the inventory does not name; Podman or pasta losing security support on AlmaLinux 10, or a new major version of Podman reaching it; or Docker Hub's anonymous limit failing a pull.
