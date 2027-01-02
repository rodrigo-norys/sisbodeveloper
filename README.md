# sisbodeveloper

The portfolio of Rodrigo Norys: a static site in English and Portuguese, at <https://sisbodeveloper.com.br>.

## Why it exists

People who assess technical profiles — in development, in systems analysis and, above all, in segments focused on artificial intelligence — need to know how far Rodrigo Norys goes as a developer and in the command of AI. A professional profile, code repositories and a résumé show what was done; they do not show the decisions made while working with Claude, nor how the reasoning reached each result. The site shows that, and this repository shows how the site itself is specified and built.

Success is measured outside the code: within 30 days after each announcement of the site, at least one person who assesses technical profiles gets in touch citing the site or something on it ([feature 001](specs/001-repository-foundation/spec.md)).

## Status

Features 001 and 002 are implemented: a minimal page is live, and each merge into `main` is checked, signed and published by the workflow. Feature 003 is in progress on its own branch; 004 to 006 are specified, planned and broken into tasks.

## How it is built

The project follows [GitHub Spec Kit](https://github.com/github/spec-kit) ([ADR-0006](docs/adr/0006-use-github-spec-kit-for-spec-driven-development.md)).

- **[The constitution](.specify/memory/constitution.md)**: eight principles that bind every spec, plan and task — among them, every published number carries its source, method and sample size; nothing simulated is published silently; content and navigation live in the HTML, and script only adds motion; the build fails rather than publish something wrong.
- **The features**, each with its spec, plan, research, data model, contracts and tasks:

  | Feature | What it delivers |
  |---|---|
  | [001 Repository foundation](specs/001-repository-foundation/) | The repository with the quality gate, the guards and the agent's permissions |
  | [002 Commit to production](specs/002-commit-to-production/) | A minimal page that travels the whole path: the gate in CI, the signed release, its deploy to Cloudflare Workers |
  | [003 Hardened and monitored server](specs/003-hardened-monitored-server/) | The owner warned when the site goes down, the visit count, the weekly check of the live site; its spec still describes the server the site left on 2027-01-02 |
  | [004 Nothing ships broken](specs/004-nothing-ships-broken/) | Whatever must not go live fails the build or the gate |
  | [005 The site's shape](specs/005-site-layout-desktop-mobile/) | Every page in both languages, on the computer and on the phone, in the form the owner decides after seeing and testing it |
  | [006 Real content and translation](specs/006-real-content-and-translation/) | The owner's content in both languages, under the language pair guards |

- **[The architecture overview](docs/architecture.md), its records — [constraints](docs/constraints.md), [decisions](docs/decisions.md) and [risks](docs/risks.md) — and [the ADRs](docs/adr/)**: twenty-three decisions, seven of them superseded, each with the alternatives it rejected, its consequences and the fact that would reopen it.
- **[adr-fact-check](.claude/agents/adr-fact-check.md)**: a subagent that checks each ADR claim by claim against primary sources and reproducible tests; the owner decides every finding before the ADR changes.
- **[The branch guard](tools/branch-guard/README.md)**: keeps each feature on its own branch, writing only its own specs.

## Stack

- **The site**: Astro, with static output ([ADR-0001](docs/adr/0001-generate-the-site-with-astro-static-output.md)); Motion for the animations ([ADR-0002](docs/adr/0002-animate-with-motion.md)); TypeScript; in-house CSS.
- **Serving**: Cloudflare Workers static assets, files only, with no code and no server of the owner's ([ADR-0022](docs/adr/0022-host-the-site-on-cloudflare-workers.md)).
- **Publishing**: GitHub Actions turns each merge into an immutable release with a signed provenance attestation, verifies it and deploys its files with `wrangler` and a token limited to one Worker ([ADR-0023](docs/adr/0023-publish-from-github-actions-with-a-token-for-one-worker.md)).
- **The quality gate**: one command, run before each commit is accepted and in the CI of each PR, with the HTML checked by html-validate and parse5, the browser behavior by Playwright and axe-core ([ADR-0007](docs/adr/0007-check-the-html-and-the-browser-in-the-gate.md)), the workflows by zizmor ([ADR-0009](docs/adr/0009-check-the-workflows-with-zizmor.md)), pinned by uv ([ADR-0010](docs/adr/0010-generate-the-python-requirements-file-with-uv.md)), the secrets by Betterleaks ([ADR-0011](docs/adr/0011-recognize-secrets-with-betterleaks.md)) and the file metadata by ExifTool ([ADR-0012](docs/adr/0012-read-file-metadata-with-exiftool.md)).
- **The visit count**: Cloudflare Web Analytics ([ADR-0005](docs/adr/0005-count-visits-with-cloudflare-web-analytics.md)).

## Running it

With the Node of `.node-version` and the Python of `.python-version`:

```bash
npm ci
tools/python/install.sh             # zizmor
tools/gate/install/betterleaks.sh
tools/gate/install/exiftool.sh
tools/gate/install/playwright.sh    # Chromium
npm run verify                      # the quality gate
npm run build                       # the site, into dist/
node_modules/.bin/wrangler dev      # the built site, answered as Cloudflare answers it
```

To work on the specs with Claude Code:

```bash
uv tool install specify-cli --from git+https://github.com/github/spec-kit.git@1e421b58805e33507258d917a16e4d2a403e8358   # v1.4.2
tools/branch-guard/guard.sh install
```

## License

The code is under the [MIT license](LICENSE); the content — texts, photos and case studies — keeps all rights reserved ([content notice](CONTENT-NOTICE.md)).
