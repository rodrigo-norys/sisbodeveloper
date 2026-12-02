# Contract: the checks this feature adds to the gate

The gate's interface — modes, output, exit codes — is feature 001's, in [its contract](../../001-repository-foundation/contracts/gate-cli.md), and does not change. This feature adds checks to it, and CI runs the same command from now on (FR-010).

## Checks added

| Check | Requirement | full | staged | history | What fails |
|---|---|---|---|---|---|
| `site-build` | FR-001 | yes | yes | no | the build of the site |
| `types` | FR-001 | yes | yes | no | any error, warning or hint of `astro check` |
| `html` | FR-007 | yes | yes | no | a built page that is not valid by `html-validate:standard` |
| `links` | FR-007 | yes | yes | no | an internal link to a missing page; a fragment with no matching `id` |
| `no-script` | FR-008 | yes | yes | no | text or a link missing with script off, or with every script request aborted |
| `site-tests` | FR-002 to FR-005 | yes | yes | no | a failing suite of `tests/site/` |
| `workflows` | FR-015 | yes | yes | no | a zizmor finding over `.github/`, run offline |
| `ansible-lint` | FR-032, FR-033 | yes | yes | no | an ansible-lint finding; a profile missing or below `shared` |
| `galaxy-pins` | FR-024 | yes | yes | no | a collection in `ansible/requirements.yml` without an exact version, an image in a Quadlet file or a `Containerfile` without a tag or without a digest, other than an `Image=` naming a `.build` unit, or an `ADD` of a URL without its checksum |
| `python-requirements` | FR-021 | yes | yes | no | a header flag missing or different; pip below 26.1 |
| `server-scripts` | FR-038 to FR-042 | yes | yes | no | a failing unit test of `site-release` |

`adr-dependencies`, from feature 001, also reads `requirements/tools.in` and `requirements/pip.in` (FR-025). None of the new checks needs the network, so all of them run in the `pre-commit` hook ([001 FR-002](../../001-repository-foundation/spec.md#functional-requirements)).

## How the site checks read the site

One build per run, into a temporary folder; in `staged` mode, built from an export of the index (research §3). When `site-build` fails, `types` still runs, and `html`, `links`, `no-script` and `site-tests` each report that they could not run, which fails the run.

## Output

The same line as every check: `<check>  <location>  <detail>`. Locations:

| Check | Location |
|---|---|
| `types` | `<file>:<line>` |
| `html` | `<page>:<line>` |
| `links` | `<page>  <link>` |
| `no-script` | `<page>` |
| `site-tests` | `<suite file>` |
| `workflows`, `ansible-lint`, `galaxy-pins` | `<file>:<line>` |
| `python-requirements` | `<file>` |
| `server-scripts` | `<test name>` |

Examples, with placeholders:

```text
types  src/pages/en/index.astro:12  'site' is declared but its value is never read
links  pt-br/index.html  /en/missing/
no-script  en/index.html  text missing without script: "<text>"
workflows  .github/workflows/verify.yml:21  unpinned-uses: action pinned by tag, not by SHA
python-requirements  requirements/tools.txt  --python-version 3.13 differs from .python-version 3.14
```

## Tools it calls

| Tool | How | Pinned by |
|---|---|---|
| Astro | `astro build --outDir <temp>`; `astro check --minimumFailingSeverity hint` | ADR-0001 |
| html-validate | the Node API, preset `html-validate:standard` | ADR-0007 |
| parse5 | the Node API | ADR-0007 |
| Playwright | Chromium from `.tools/playwright/` | ADR-0007 |
| zizmor | `.tools/python/bin/zizmor --offline .github/` | ADR-0009 |
| ansible-lint | `.tools/python/bin/ansible-lint --offline` | ADR-0008 |
| pip | `.tools/python/bin/pip --version` | ADR-0010 |
| Python | `.tools/python/bin/python -m unittest` for `site-release` | ADR-0010 |
| Python 3.12, in `verify.yml`'s job `server-python` only | `python -m unittest` for `site-release`, on the server's Python | research §15 |
