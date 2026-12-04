# Quickstart: Repository foundation

Phase 1 of [plan.md](plan.md): what the owner sets up once, and the scenarios that prove the feature end to end. Commands only; the implementation lives in `tasks.md`.

## Prerequisites on the owner's machine

| Item | Check |
|---|---|
| Node at the version `.node-version` names | `node --version` prints `v26.13.1`; install it with the machine's version manager, such as `nvm install 26.13.1` |
| npm 11.15 or newer | `npm --version`; Node 26.13.1 ships 11.20.0 |
| Perl, for ExifTool (ADR-0012) | `perl -v` |
| git and `gh` | `git --version`, `gh --version` |
| bubblewrap and socat, for the sandbox | `bwrap --version`, `command -v socat` |

## The owner's one-time steps

1. **Tools**: `bash tools/gate/install/betterleaks.sh` and `bash tools/gate/install/exiftool.sh`. Each refuses to install when the integrity differs from the recorded one.
2. **Hooks**: `tools/branch-guard/guard.sh install`, which installs the `pre-commit` hook that runs the gate's staged checks, then `tools/branch-guard/guard.sh verify`.
3. **Repository** (FR-014): the owner creates the GitHub repository, private, in their own name, with their own login, outside the agent.
4. **Token** (FR-025): the owner creates a fine-grained token limited to this repository, with an expiration date and only Contents (read), Pull requests (read and write) and Metadata (read); exports it as `GH_TOKEN` in the environment Claude Code starts from; and adds the masking to their user-level settings, `~/.claude/settings.json`: a `sandbox.credentials.envVars` entry for `GH_TOKEN` with `"mode": "mask"` and `injectHosts` for `api.github.com` and `github.com`, plus `sandbox.network.tlsTerminate`. The gate does not read this file.
5. **Permissions of the `adr-fact-check` subagent**: the owner writes its rules in `.claude/settings.json`, from their own analysis.

## Runs

| Command | Expected |
|---|---|
| `npm run verify` | exit 0 on a clean tree; one line per finding otherwise ([contracts/gate-cli.md](contracts/gate-cli.md)) |
| `npm run verify -- --staged` | the checks that need no network, over what is staged |
| `npm run verify -- --history` | once, before the repository goes public: exit 0 is the condition for going public (FR-008) |
| `npm test` | every suite of `tools/gate/test/` passes |

## Validation scenarios

Each scenario runs in a temporary copy of the repository built by the tests, never in the project itself.

| Story | Scenario | Expected |
|---|---|---|
| 1 | an allow rule of each too-broad shape in `.claude/settings.json` | the gate fails on each, citing the rule |
| 1 | `Bash(npm run verify)` allowed, and a broad deny | the gate passes |
| 1 | `sandbox.allowUnsandboxedCommands` set to `true` | the gate fails, citing the setting |
| 1 | a too-broad allow saved in `.claude/settings.local.json` | the gate fails, citing the rule |
| 1 | in a session, `cat .env`, the Read tool on `.env`, and a script whose command text does not name the file | all three denied, the script by the sandbox |
| 1 | in a session, a command that prints `GH_TOKEN` | only the placeholder appears |
| 2 | one sample of each forbidden kind: environment file, build folder, each Tunnel form, a GitHub token, the two OAuth tokens of a Claude subscription, a private key, a user-name path, one address per range, a JPEG with GPS, a PDF with an author, a PDF whose author ExifTool deleted, an SVG with an export path | the gate fails on each, citing the file and the line or the field |
| 2 | the allowed look-alikes: `TunnelSecret` named with no value, each range in CIDR, `127.0.0.1`, `::1`, an address shape in `package-lock.json`, the GitHub profile address, an image with no metadata | the gate passes |
| 2 | a secret added in one commit and removed in the next, another introduced in a merge, and another in a commit that only a ref not checked out reaches | `--history` fails on each, citing the commit, the file and the line |
| 3 | `/suggest-commits` with a finding | no plan |
| 3 | a plan of three commits whose second fails in `pre-commit` | the branch back at its start, the changes kept, commit 2 named |
| 3 | a plan's compound command in Claude Code's `dontAsk` mode | denied, nothing committed or opened |
| 3 | a hand commit with a staged secret | the `pre-commit` hook refuses it, citing the file and the line |
| 4 | a dependency with `^`, Node different from `.node-version`, npm 11.14, a dependency no ADR cites | the gate fails on each, citing what failed |
| 4 | a registry package whose registry signature does not verify, served by a local registry with its own signing key (changing the integrity in the lock file does not make the audit fail: [research.md](research.md) §8) | `npm audit signatures` fails, and so does the gate |
| 4 | a file saved with CRLF, committed | `git ls-files --eol` shows `i/lf` |
| 5 | a removed requirement still cited, a nonexistent ADR, an ignored path, a principle numeral the constitution lacks, a link whose spec number differs from its folder | the gate fails on each, naming the file and the identifier |
| 6 | a new session in the repository | the constitution in context through `CLAUDE.md`'s import |
