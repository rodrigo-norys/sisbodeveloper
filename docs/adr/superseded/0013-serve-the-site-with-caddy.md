# ADR-0013 — The site is served by Caddy, on the server's local address

- **Status:** superseded by [ADR-0022](../0022-host-the-site-on-cloudflare-workers.md)
- **Date:** 2026-11-21
- **Supersedes:** none
- **Affected requirements:** [002 FR-043](../../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-044](../../../specs/002-commit-to-production/spec.md#functional-requirements), [003 FR-011](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements)

## Context

The site is static (`ADR-0001`) and is served from the dedicated server, which receives visits only through the Cloudflare Tunnel; the tunnel hands each request to a program on the server, at the server's local address (`ADR-0003`; `decisions.md`, *Web server*). That program delivers the files of the release in use (`ADR-0004`); TLS ends at Cloudflare. It must set the headers Cloudflare does not set — `Referrer-Policy` and `Permissions-Policy` — and each file type's `Cache-Control`, which reaches the browser with the zone's Browser Cache TTL at Respect Existing Headers and no cache rule overriding the browser TTL (by default, Cloudflare replaces a `max-age` below 4 hours with its own), answer a nonexistent URL with the "not found" page of the URL's language while keeping status 404, offer no endpoint that changes its configuration while it runs, and run in a container (`ADR-0021`), with no write permission on the site. With `cloudflared`, it is one of the two programs on the server that read each request reaching it, both written in Go; pasta, written in C, carries the pod's traffic, the tunnel's connection included, between the pod's network interface and the server's own sockets (`ADR-0021`); the edge cache answers the rest. Every dependency enters through an ADR, with the reason, the weight it adds and what the platform would do in its place ([Principle V](../../../.specify/memory/constitution.md)).

## Decision

The site is served with [Caddy](https://caddyserver.com/docs/), "written in Go", a memory-safe language ("Memory safe languages include Rust, Go, C#, Java, Swift, Python, and JavaScript", [ISRG](https://www.memorysafety.org/docs/memory-safety/), read on 2026-11-21), from its official image, pinned by tag and digest (`ADR-0021`). It listens only on the loopback address (`bind 127.0.0.1`), with automatic HTTPS off (`auto_https off`) and the admin API off (`admin off`); it sets the headers with `header`; and it answers a nonexistent URL through `handle_errors`, which serves the "not found" page of the prefix's language — "file_server preserves the error's HTTP status code when run in handle_errors" ([handle_errors](https://caddyserver.com/docs/caddyfile/directives/handle_errors), read on 2026-11-21).

**Weight it adds:** nothing to the page. On the server, Caddy's official image — 24,793,574 bytes compressed for 2.11.9 on amd64 (Docker Hub's API, read on 2026-11-30) —, run in the pod of `ADR-0021` with its Caddyfile and its Quadlet unit.

**What the platform would do instead:** the server's Python, which Ansible already needs, has `http.server`, which "is not recommended for production. It only implements basic security checks" ([Python](https://docs.python.org/3/library/http.server.html), read on 2026-11-21).

## Rejected alternatives

### nginx

**Why it was considered:** an established web server for static files, open source under the BSD-2-Clause license.
**Why it was rejected:** it is written in C, one of the languages that are not memory safe (ISRG, above), and it would answer every request that reaches the server; Caddy covers the same configuration — loopback only, no TLS, the headers, the per-language 404 — in a memory-safe language.

### Python's `http.server`

**Why it was considered:** no new program on the server.
**Why it was rejected:** Python's own documentation advises against it in production, and it has no per-path headers or per-language error pages without code of the project's own.

## Consequences

**Becomes possible:** the per-language "not found" page with status 404 in a few lines of a versioned configuration, with no address or secret; a server that keeps no runtime endpoint able to change it.

**Becomes hard or impossible:** reloading through `caddy reload`, which needs the admin API; the configuration is reloaded with the `SIGUSR1` signal instead, which Caddy 2.11 accepts when started with `caddy run --config`, as its official image does (`CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]`, [caddy-docker](https://github.com/caddyserver/caddy-docker/blob/master/2.11/alpine/Dockerfile), read on 2026-11-30), so the Quadlet unit sets `ReloadSignal=SIGUSR1`; keeping Caddy current: the image is pinned by tag and digest, Dependabot does not read Quadlet files, the weekly check warns when the image falls behind ([003 FR-011](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements)), and each update is a task.

**What must change with it:** the server's web server role, which writes the project's Caddyfile and the Quadlet unit, with the image's digest and the container's options of `ADR-0021`; the zone's Browser Cache TTL at Respect Existing Headers (`decisions.md`, *Cloudflare, edge cache*); the cache purge after each change to the configuration ([002 FR-042](../../../specs/002-commit-to-production/spec.md#functional-requirements)).

## Reassessment trigger

A requirement that serving static files with Caddy cannot meet; Caddy ceasing to be maintained; or a security advisory with no fix in Caddy's latest 2.x release, the only one its security policy supports.
