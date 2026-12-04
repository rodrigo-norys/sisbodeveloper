# Contract: the gate command

The interface of the quality gate (FR-001, FR-002, FR-008). The `pre-commit` hook, the `/suggest-commits` skill and, from feature `002-commit-to-production` on, CI call it the same way.

## Invocation

| Command | Mode | File set | Network |
|---|---|---|---|
| `npm run verify` | full | working set: versioned files plus new files `.gitignore` does not ignore | yes, for the registry signatures only |
| `npm run verify -- --staged` | staged | the index, as the next commit will hold it | no |
| `npm run verify -- --history` | history | every commit any ref reaches, merge commits included | no |

`npm run verify` runs `node tools/gate/cli.mjs`. The `pre-commit` hook calls `node tools/gate/cli.mjs --staged` directly, from `tools/branch-guard/guard.sh`.

## Checks per mode

| Check | Requirement | full | staged | history |
|---|---|---|---|---|
| `env-files` | FR-003 | yes | yes | yes |
| `build-artifacts` | FR-003 | yes | yes | yes |
| `secrets` | FR-003, FR-004, FR-009 | yes | yes | yes |
| `user-paths` | FR-003, FR-006 | yes | yes | yes |
| `addresses` | FR-005 | yes | yes | yes |
| `metadata` | FR-003, FR-007 | yes | yes | yes |
| `identifiers` | FR-010 | yes | yes | no |
| `versions` | FR-015, FR-017 | yes | yes | no |
| `npmrc` | FR-017 | yes | yes | no |
| `signatures` | FR-017 | yes | no | no |
| `adr-dependencies` | FR-019 | yes | yes | no |
| `line-endings` | FR-018 | yes | yes | no |
| `permissions` | FR-020 to FR-024 | yes | yes | no |
| `sandbox-settings` | FR-029 to FR-031 | yes | yes | no |
| `project-instructions` | FR-026, FR-027 | yes | yes | no |

In `staged` mode, a check that reads the whole repository — `identifiers`, `permissions` — reads it as the index holds it, so a commit that removes a cited requirement fails in the same commit.

## Output

One line per finding, on standard error:

```text
<check>  <location>  <detail>
```

| Location form | Used by |
|---|---|
| `<file>:<line>` | the text checks |
| `<file> [<field>]` | `metadata` |
| `<commit> <file>:<line>` | every check in `history` mode |
| `<settings file> <rule>` | `permissions`, `sandbox-settings` |
| `<file>` | `env-files`, `build-artifacts`, and a check that cannot read a file |

The detail names what was found and never repeats a secret: a secret is named by its rule, such as `github-pat`. The run ends with one summary line: the mode, the number of checks run, the number of findings and the number of notices.

A check may also print notices, which are not findings: `<check>  <location>  pending: <detail>` names what the gate lets through and the publication build refuses, such as placeholder text, and `<check>  <location>  review: <detail>` names what the editor reviews by eye, such as an accessibility item no rule can settle. A notice never changes the exit code. The checks that print them are those of feature 004-nothing-ships-broken ([its gate contract](../../004-nothing-ships-broken/contracts/gate-checks.md)).

Examples, with placeholders:

```text
secrets  scripts/deploy.sh:12  github-pat
addresses  docs/notes.md:40  private address in fc00::/7
metadata  public/resume.pdf [PDF:Author]  author field
metadata  public/resume.pdf [PDF:Author]  author field, earlier revision
identifiers  docs/architecture.md:<line>  <identifier> does not resolve
permissions  .claude/settings.json Bash(npm run *)  too broad: script runner with a wildcard
```

## Exit codes

| Code | Meaning |
|---|---|
| 0 | every check of the mode ran and found nothing; notices, if any, do not count |
| 1 | at least one finding |
| 2 | the gate itself could not run: Node different from `.node-version`, a pinned tool missing, rejected or at another version, git unavailable |

There is no warning level and no flag that turns a check off (Principle IV): a notice reports what a check, by its own requirement, lets through or leaves to the editor, never a finding downgraded.

## Tools it calls

| Tool | How | Pinned by |
|---|---|---|
| Betterleaks | `.tools/betterleaks`, with `--config .betterleaks.toml --verbose --redact` on every run | ADR-0011 |
| ExifTool | `perl .tools/exiftool/exiftool -config "" -ee -j -G … -- <files>`: read-only options, the embedded images included, JSON output; for each PDF, also `-config "" -PDF-update:all= -o - -- <file>`, whose output, written only to the gate's memory, is read the same way (research §15) | ADR-0012 |
| npm | `npm --version`; `npm audit signatures` in full mode | the floor of FR-017 |
| git | the file sets and the history | — |

`tools/gate/install/betterleaks.sh` and `tools/gate/install/exiftool.sh` install the two tools; each refuses to install when the integrity differs. Before any check runs, the gate checks each tool's version: `.tools/betterleaks version` must print `1.10.1` and `perl .tools/exiftool/exiftool -config "" -ver` must print `13.63`, the versions the install scripts pin; when either differs, the gate stops with exit 2.
