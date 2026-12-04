# Contract: the compound commands of the two skills

The commands `/suggest-commits` and `/suggest-prs` run (FR-011, FR-012, FR-013). Each plan is shown in the chat first, and then runs as one compound command; the owner's one acceptance is Claude Code's permission prompt on that command, which matches an ask rule of the project (`Bash(git commit *)` or `Bash(gh pr create *)`). No confirmation in the chat comes before it.

## `/suggest-commits`

1. Runs `npm run verify`. With a finding, it shows the findings and stops: no plan.
2. Shows the plan: for each commit, the paths and the message.
3. Runs the plan as one compound command, all or nothing:

```bash
start=$(git rev-parse HEAD) && (
  printf 'commit 1 of 2\n' && git add -- <paths of commit 1> && git commit -m "<header 1>" -m "<body 1>" &&
  printf 'commit 2 of 2\n' && git add -- <paths of commit 2> && git commit -m "<header 2>" -m "<body 2>"
) || { git reset --quiet "$start"; printf 'rolled back to %s\n' "$start" >&2; false; }
```

| Part | Why |
|---|---|
| `start=$(git rev-parse HEAD)` | records where the branch stood |
| the parentheses | one subshell, so any failing step skips the rest; the ask rule still matches the `git commit` inside it |
| `printf 'commit N of M'` | the last line printed before a failure names the commit that failed |
| `git reset --quiet "$start"` | returns the branch to `start`; without `--hard`, every change stays in the working tree |

**Messages**: English; the header `<type>(<scope>): <description>`, with the type one of `feat`, `fix`, `chore`, `refactor`, `docs`, `style` or `perf`; no co-authorship trailer and no tool signature, whatever the agent's default is.

**Outcomes**: refused at the prompt → nothing runs; every step passes → every commit made; a step fails → the branch at `start`, the changes in the working tree, and the skill names the commit from the last `commit N of M` line.

## `/suggest-prs`

1. Reads the token's expiration from the response headers of one GitHub API call:

```bash
gh api --include repos/<owner>/<repo>
```

   With the `GitHub-Authentication-Token-Expiration` header 14 days or fewer away, the plan shows the date. An expired token gets `401` and `Bad credentials`, with no header (research §12): the skill stops before opening the PR and says the token must be renewed. If the call succeeds and the header does not come with the fine-grained token, the task goes back to the owner (FR-013).
   Then it looks for a PR already open for the branch; with one open, it shows its number and address and stops, with no plan:

```bash
gh pr list --head <branch> --state open --json number,url --jq '.[] | "#\(.number) \(.url)"'
```

2. Shows the plan: the branch, the PR title and the description. The owner pushes the branch from their own terminal, since git over HTTPS cannot carry the masked token (research §12); when the remote-tracking branch `origin/<branch>` does not stand at `HEAD`, the plan also shows the push command for the owner to run before accepting:

```bash
git -C <repository path> push --set-upstream origin <branch>
```

3. Runs it as one compound command, which opens nothing unless the branch on GitHub stands at `HEAD`:

```bash
[ "$(git rev-parse HEAD)" = "$(git rev-parse --verify --quiet origin/<branch>)" ] && gh pr create --base main --head <branch> --title "<type>(<scope>): <description>" --body-file - <<'EOF'
<description>
EOF
```

**PR**: English; the title in Conventional Commits, which becomes the commit message on the main branch.
