# ADR-0003 — The site is served by a dedicated server, which receives visits only through Cloudflare

- **Status:** superseded by [ADR-0022](../0022-host-the-site-on-cloudflare-workers.md)
- **Date:** 2026-10-20
- **Supersedes:** none
- **Affected requirements:** [002 FR-045](../../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-046](../../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-047](../../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-048](../../../specs/002-commit-to-production/spec.md#functional-requirements), [002 FR-049](../../../specs/002-commit-to-production/spec.md#functional-requirements), [003 FR-001](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-003](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements), [003 FR-018](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements)

## Context

The site is static (`ADR-0001`) and goes live at `https://sisbodeveloper.com.br`, whose DNS is on Cloudflare, in the owner's name (`C-01`). The owner runs a server dedicated to the site (`C-08`), and one person maintains everything (`C-02`). Serving static files asks little of the server; what calls for care is the way in: a server that accepts connections coming from the internet needs a certificate, access rules and watch over everything left exposed.

## Decision

The site is served from the dedicated server through a Cloudflare Tunnel: a service on the server, `cloudflared`, opens the connection to Cloudflare, from the inside out, and Cloudflare delivers the site to the visitor, with its own certificate. The server accepts no connection coming from the internet beyond the administration path the private inventory may name, none by default ([003 FR-001](../../../specs/003-hardened-monitored-server/spec.md#functional-requirements)), and delivers only the files of the release in use (`ADR-0004`).

## Rejected alternatives

### Managed static-site hosting (Cloudflare Workers or Pages, Netlify, GitHub Pages)

**Why it was considered:** no server to maintain and, on Cloudflare and Netlify, a preview of each PR at its own URL.
**Why it was rejected:** the owner decided to publish on a self-administered server (`C-08`).

### Exposing the server directly to the internet, with its own certificate

**Why it was considered:** the path to the visitor would not depend on Cloudflare.
**Why it was rejected:** it opens a way into the server, exposes its address and puts the certificate and the protection against attacks on the owner.

## Consequences

**Becomes possible:** the server having no port open to the internet — it is the server that calls Cloudflare, and visits arrive through that connection —; its address not appearing in the domain's DNS nor in the responses to the visitor, because the domain points to Cloudflare; the HTTPS certificate and the protection against overload attacks staying with Cloudflare, which renews and maintains them with no work from the owner; and the edge cache, which, with the HTML cache rule (`decisions.md`, *Cloudflare, edge cache*), delivers the page from the datacenter serving the visitor and, with the server down, delivers the copy that datacenter, or the upper-tier one it asks, still has; each datacenter has its own cache and discards what is rarely requested, and on a low-traffic site the copy may already be gone.

**Becomes hard or impossible:** reaching the visitor without Cloudflare. The site goes through its proxy, which has features that inject script into the page, change the page it delivers or challenge bots, and those stay off, Under Attack Mode outside an ongoing attack (`decisions.md`, *Cloudflare, what stays off*, [002 FR-049](../../../specs/002-commit-to-production/spec.md#functional-requirements)). With the server or the tunnel service stopped, a page with no copy in the cache gets Cloudflare's generic error page, not the site's (`R-09` in `risks.md`).

**What must change with it:** the domain record points to the tunnel; the tunnel service restarts on its own and starts with the server; the tunnel credential is stored only on the server, and Cloudflare's dashboard shows it again to the account (`C-01`); the server's own firewall (nftables), set up by the Ansible roles (`ADR-0008`), refuses every incoming connection beyond the administration path the private inventory may name, none by default, and lets out only the ports and protocols the server's services use, to any address outside the reserved ranges — among them the tunnel's, port 7844, TCP and UDP —, which, for the containers' traffic, holds once the owner's measurement of `ADR-0021` passes; the web server configuration is versioned in the repository, with no secret and no address other than the loopback one; and the Cloudflare configuration — HTTPS, DNS, cache, performance, script monitor, AI bots and what stays off — follows the *Cloudflare* entries of `decisions.md`.

## Reassessment trigger

The site coming to need a second server; or Cloudflare changing what the Tunnel needs from the server — the outgoing ports, the protocols, the token —, taking the Tunnel or the edge cache off the Free plan, or changing its terms of use for them.
