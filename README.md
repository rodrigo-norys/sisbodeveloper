# sisbodeveloper

The portfolio of Rodrigo Norys: a static site in English and Portuguese, to be published at <https://sisbodeveloper.com.br>.

## Why it exists

People who assess technical profiles — in development, in systems analysis and, above all, in segments focused on artificial intelligence — need to know how far Rodrigo Norys goes as a developer and in the command of AI. A professional profile, code repositories and a résumé show what was done; they do not show the decisions made while working with Claude, nor how the reasoning reached each result. The site shows that, and this repository shows how the site itself is specified and built.

Success is measured outside the code: within 30 days after each announcement of the site, at least one person who assesses technical profiles gets in touch citing the site or something on it ([feature 001](specs/001-repository-foundation/spec.md)).

## Status

Every feature below is specified, planned and broken into tasks. Implementation has not started, and the site is not live yet.

## How it is built

The project follows [GitHub Spec Kit](https://github.com/github/spec-kit) ([ADR-0006](docs/adr/0006-use-github-spec-kit-for-spec-driven-development.md)).

- **[The constitution](.specify/memory/constitution.md)**: eight principles that bind every spec, plan and task — among them, every published number carries its source, method and sample size; nothing simulated is published silently; content and navigation live in the HTML, and script only adds motion; the build fails rather than publish something wrong.
- **The features**, each with its spec, plan, research, data model, contracts and tasks:

  | Feature | What it delivers |
  |---|---|
  | [001 Repository foundation](specs/001-repository-foundation/) | The repository with the quality gate, the guards and the agent's permissions |
  | [002 Commit to production](specs/002-commit-to-production/) | A minimal page that travels the whole path: the gate in CI, the signed release, the pull by the server, the edge |
  | [003 Hardened and monitored server](specs/003-hardened-monitored-server/) | The server closed to inbound connections, the owner warned when the site goes down, the visit count, the server rebuilt from scratch |
  | [004 Nothing ships broken](specs/004-nothing-ships-broken/) | Whatever must not go live fails the build or the gate |
  | [005 The site's shape](specs/005-site-layout-desktop-mobile/) | Every page in both languages, on the computer and on the phone, in the form the owner decides after seeing and testing it |
  | [006 Real content and translation](specs/006-real-content-and-translation/) | The owner's content in both languages, under the language pair guards |

- **[The architecture overview](docs/architecture.md), its records — [constraints](docs/constraints.md), [decisions](docs/decisions.md) and [risks](docs/risks.md) — and [the ADRs](docs/adr/)**: twenty-three decisions, seven of them superseded, each with the alternatives it rejected, its consequences and the fact that would reopen it.
- **[adr-fact-check](.claude/agents/adr-fact-check.md)**: a subagent that checks each ADR claim by claim against primary sources and reproducible tests; the owner decides every finding before the ADR changes.
- **[The branch guard](tools/branch-guard/README.md)**: keeps each feature on its own branch, writing only its own specs.

## Stack

> **The site is moving to Cloudflare Workers** ([ADR-0022](docs/adr/0022-host-the-site-on-cloudflare-workers.md), [ADR-0023](docs/adr/0023-publish-from-github-actions-with-a-token-for-one-worker.md)). Until the move is done, what this section says about the server describes what serves the site today, not what new work follows.

- **The site**: Astro, with static output ([ADR-0001](docs/adr/0001-generate-the-site-with-astro-static-output.md)); Motion for the animations ([ADR-0002](docs/adr/0002-animate-with-motion.md)); TypeScript; in-house CSS.
- **Serving**: Caddy ([ADR-0013](docs/adr/0013-serve-the-site-with-caddy.md)) on a dedicated server running AlmaLinux 10, with every process of the site in a rootless Podman container ([ADR-0020](docs/adr/0020-run-the-server-on-almalinux-10.md), [ADR-0021](docs/adr/0021-run-the-servers-processes-in-rootless-podman-containers.md)), that accepts no connection from the internet and is reached only through Cloudflare ([ADR-0003](docs/adr/0003-serve-the-site-from-a-dedicated-server-through-cloudflare.md)); the server pulls each release from GitHub and installs it only if its signed provenance attestation and digests hold ([ADR-0004](docs/adr/0004-publish-by-pull.md)).
- **The quality gate**: one command, run before each commit is accepted and in the CI of each PR, with the HTML checked by html-validate and parse5, the browser behavior by Playwright and axe-core ([ADR-0007](docs/adr/0007-check-the-html-and-the-browser-in-the-gate.md)), the workflows by zizmor ([ADR-0009](docs/adr/0009-check-the-workflows-with-zizmor.md)), the secrets by Betterleaks ([ADR-0011](docs/adr/0011-recognize-secrets-with-betterleaks.md)) and the file metadata by ExifTool ([ADR-0012](docs/adr/0012-read-file-metadata-with-exiftool.md)).
- **Provisioning**: Ansible, with the roles in this repository ([ADR-0008](docs/adr/0008-provision-the-server-with-ansible.md)) and its Python tools pinned by uv ([ADR-0010](docs/adr/0010-generate-the-python-requirements-file-with-uv.md)).
- **The visit count**: Cloudflare Web Analytics ([ADR-0005](docs/adr/0005-count-visits-with-cloudflare-web-analytics.md)).
- **Monitoring**: a check on the server compares, every 5 minutes, the tunnel's connectors with the server's own, and Healthchecks.io e-mails the owner when one is foreign, or when the check cannot read its sources or stops running ([ADR-0018](docs/adr/0018-notify-a-foreign-tunnel-connector-through-healthchecks-io.md)).

## Running it

Nothing runs yet: feature 001 sets up the quality gate, `npm run verify`, and the later features add the site. To work on the specs today, with Claude Code:

```bash
uv tool install specify-cli --from git+https://github.com/github/spec-kit.git@1e421b58805e33507258d917a16e4d2a403e8358   # v1.4.2
tools/branch-guard/guard.sh install
```

## License

The code will be released under the MIT license, and the content — texts, photos and case studies — will keep all rights reserved; both notices enter before the repository goes public ([002 FR-017](specs/002-commit-to-production/spec.md#functional-requirements)).
