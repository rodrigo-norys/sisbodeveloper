# branch-guard

Keeps every Spec Kit feature on its own branch, created from an up-to-date
`main`, and stops any write from landing in another feature's specs. The
guards are machine-enforced: Claude Code hooks block the tool call, and git
hooks block the commit. They do not rely on the model following instructions.

## Setup, once per clone

```bash
tools/branch-guard/guard.sh install
```

This installs the `pre-commit` and `post-checkout` hooks in `.git/hooks`, sets
`fetch.prune`, and runs the contract test. The verification is recorded per
clone in `.git/branch-guard/verified.json` and is never committed.

## After upgrading Spec Kit

```bash
git ls-remote https://github.com/github/spec-kit.git 'refs/tags/<tag>^{}'   # the tag's commit; record it in README.md
uv tool install --force specify-cli --from git+https://github.com/github/spec-kit.git@<commit>
specify integration upgrade claude
specify extension update
tools/branch-guard/guard.sh verify
```

The guards fingerprint every Spec Kit file they depend on. When any of them
changes (an upgrade, a manual edit, a change to the guard itself), Spec Kit
commands, feature scripts and writes in `specs/` stay blocked until `verify`
passes. Ordinary work is not blocked. If `verify` fails, it names the broken
item and changes nothing: adapt the guard, then run it again.

## How a feature is bound to its branch

`speckit-specify` runs on a clean `main`. The git extension creates the
feature branch, and the first write in `specs/<feature>/` on that branch binds
the two in `git config branch.<branch>.specifyFeature`. The binding follows a
`git branch -m` and disappears with the branch. From then on, the branch can
only touch its own `specs/<feature>/`, and `.specify/feature.json` must point
to it.

## What is blocked

| Situation | Where |
|---|---|
| Creating a feature branch away from `main`, with a dirty tree, or with `main` behind `origin/main` | Claude Code hook |
| Spec Kit feature commands on a branch with no feature bound | Claude Code hook |
| Feature scripts when the active feature differs from the binding, or with `SPECIFY_FEATURE*` set inline | Claude Code hook |
| Writes in another feature's `specs/`, or in `specs/` on `main` | Claude Code hook |
| Any write after the branch changed under a running Spec Kit command | Claude Code hook |
| `git checkout`, `git switch` and hook bypasses (`--no-verify`, `-n`, `core.hooksPath`) by the agent | Claude Code hook |
| Committing staged files of another feature's `specs/` | git `pre-commit` |
| Committing when the gate's staged checks fail, or when Node or the gate is missing (`node tools/gate/cli.mjs --staged`) | git `pre-commit` |

`git commit` and `git push` always ask the owner (`permissions.ask`).

## Commands

| Command | Does |
|---|---|
| `guard.sh install` | Installs the git hooks and runs `verify` |
| `guard.sh verify` | Runs the contract test and records the verification |
| `guard.sh status` | Shows the branch, its binding, `feature.json` and the verification |
| `guard.sh bind specs/<feature>` | Binds the current feature branch by hand |
| `guard.sh sync` | Rewrites `.specify/feature.json` from the binding |
| `guard.sh prune [branch]` | Deletes merged feature branches; with a branch, archives it as tag `archive/<branch>` first. Asks in the terminal |

## Limits

- **Shell writes:** a write made through the shell (`sed -i`, `cat >`) escapes
  the Write and Edit guard. In `specs/`, the `pre-commit` hook still catches it
  at commit time; outside `specs/`, nothing does.
- **The owner's terminal:** only the git hooks apply there.
- **Fail-closed:** if the guard itself cannot run, every agent action in the
  project is blocked. Fix it from a terminal; `/hooks` or renaming
  `.claude/settings.json` disables the hooks in an emergency.
- **Worktrees:** optional. Create them with `git worktree add` and not with
  `claude --worktree`, whose exit prompt can delete uncommitted work.
- **Remote:** once the repository has a remote, enable "Automatically delete
  head branches" on GitHub.
