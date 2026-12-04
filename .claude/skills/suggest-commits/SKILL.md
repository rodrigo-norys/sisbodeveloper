---
name: suggest-commits
description: Runs the quality gate and, only when it is green, shows a commit plan — each commit's paths and message — and runs it as one compound command, all or nothing, whose permission prompt is the owner's one acceptance.
when_to_use: When the owner types /suggest-commits or asks for the commits of the current work to be planned and made.
disable-model-invocation: true
---

# Suggest commits

The contract is [the commit plan](../../../specs/001-repository-foundation/contracts/commit-plan.md), section *`/suggest-commits`*, and the requirement is [001 FR-011](../../../specs/001-repository-foundation/spec.md#functional-requirements). This skill is the procedure that applies them. Talk to the owner in the conversation's language; everything the skill writes into git is in English.

## 1. The gate first

Run `npm run verify`. With any finding, or any exit other than 0, show the findings as the gate printed them and stop: no plan. The owner fixes them, or asks for the fix, and calls the skill again.

## 2. What changed

Read `git status --porcelain=v1 -uall` and the diffs (`git diff`, `git diff --cached`). Two kinds of path never enter a plan:

- the paths `.gitignore` ignores, which git does not list;
- inside Claude Code's sandbox, the empty mount points it shows for protected paths that do not exist on disk — such as `.bashrc`, `.bash_profile`, `.profile`, `.zshrc`, `.zprofile`, `.gitconfig`, `.gitmodules`, `.ripgreprc`, `.mcp.json`, `.idea`, `.vscode`, and `.claude/commands`, `.claude/hooks`, `.claude/launch.json`, `.claude/loop.md`, `.claude/output-styles`, `.claude/routines`, `.claude/scheduled_tasks.json`, `.claude/workflows` — an untracked path of that list with no content is one of them.

## 3. The plan

Group the changes into commits by logical unit: one change a reviewer reads as a whole, its tests with it. Order them so that every commit, on its own, leaves the gate green.

Each message:

- in English, the header `<type>(<scope>): <description>`, the type one of `feat`, `fix`, `chore`, `refactor`, `docs`, `style`, `perf`, the scope the area changed;
- the header at most 72 characters, aiming for about 50 when the scope allows: the 50/72 convention of Git's own documentation and its classic guides, and the width at which GitHub's interface truncates a subject;
- a body of `-` items when the change is not obvious from the header, saying what changed and, when it matters, why, with every line wrapped at 72 characters — a wrapped item's continuation lines indented by two spaces;
- no co-authorship trailer and no tool signature, whatever the agent's default is.

Show the plan in the conversation: for each commit, its number, its paths and its whole message. Then run it; no question in the chat comes before the run, since the permission prompt on the command is the owner's acceptance.

## 4. The run

Run the plan as one Bash call, in exactly this form, with one `printf … && git add -- … && git commit …` line per commit:

```bash
start=$(git rev-parse HEAD) && (
  printf 'commit 1 of 2\n' && git add -- <paths of commit 1> && git commit -m "<header 1>" -m "<body 1>" &&
  printf 'commit 2 of 2\n' && git add -- <paths of commit 2> && git commit -m "<header 2>" -m "<body 2>"
) || { git reset --quiet "$start"; printf 'rolled back to %s\n' "$start" >&2; false; }
```

- Paths are listed one by one, quoted when they hold spaces; never `git add -A`, `git add .` or a glob.
- In a message, escape `"`, `$` and the backtick, since it sits in double quotes.
- Never `--no-verify`, `-n`, `--amend`, a rebase or a forced push: the `pre-commit` hook runs the gate's staged checks on each commit, and the branch guard blocks skipping it.

## 5. The outcome

- **Refused at the prompt:** nothing ran; say so in one line.
- **Every commit made:** show `git log --oneline -<number of commits>`.
- **A step failed:** the branch is back at `start` and every change is still in the working tree. Name the commit that failed from the last `commit N of M` line, and show what refused it, such as the hook's findings.
