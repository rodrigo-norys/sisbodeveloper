---
name: suggest-prs
description: Checks the GitHub token's expiration, shows the pull request plan — branch, title and description, plus the push the owner runs from their own terminal — and opens the PR as one compound command, whose permission prompt is the owner's one acceptance.
when_to_use: When the owner types /suggest-prs or asks for the current branch's pull request to be opened.
disable-model-invocation: true
---

# Suggest a pull request

The contract is [the commit plan](../../../specs/001-repository-foundation/contracts/commit-plan.md), section *`/suggest-prs`*, and the requirements are [001 FR-012](../../../specs/001-repository-foundation/spec.md#functional-requirements) and [001 FR-013](../../../specs/001-repository-foundation/spec.md#functional-requirements). This skill is the procedure that applies them. Talk to the owner in the conversation's language; the PR is in English.

## 1. The branch

The current branch must not be `main`, must have commits that `main` lacks (`git log --oneline main..HEAD`), and the working tree must hold no change a commit would take — the sandbox's empty mount points aside (see `/suggest-commits`, step 2). If any of these fails, say which and stop.

## 2. The token's expiration

Read `owner` and `repository` from `git remote get-url origin`, then run:

```bash
gh api --include repos/<owner>/<repository>
```

Take the `GitHub-Authentication-Token-Expiration` header, whatever its letter case. It gives a date and time in UTC.

- **The call fails with `401` and `Bad credentials`:** GitHub refuses an expired token outright, with no expiration header ([research §12](../../../specs/001-repository-foundation/research.md#12-the-two-skills-fr-011-fr-012-fr-013)); stop before the plan and say that the token is expired or no longer valid and must be renewed.
- **The call succeeds and the header does not come:** stop. The token is not the fine-grained one with an expiration date this project uses, or GitHub no longer sends the header; say so, since the task goes back to the owner.
- **The date is 14 days away or fewer:** the plan shows it.

Then look for a PR already open for the branch:

```bash
gh pr list --head <branch> --state open --json number,url --jq '.[] | "#\(.number) \(.url)"'
```

- **One is open:** stop, with no plan; show its number and address. Commits pushed to the branch join it, so nothing needs opening.

## 3. The plan

Show the branch, the base `main`, the title and the description:

- the title in English and in Conventional Commits, `<type>(<scope>): <description>`, since it becomes the commit message on `main`;
- the description in English: what the change does and why, then how it was checked, such as the gate and the tests; no tool signature, whatever the agent's default is.

The agent does not push: git over HTTPS cannot carry the token masked inside the sandbox ([research §12](../../../specs/001-repository-foundation/research.md#12-the-two-skills-fr-011-fr-012-fr-013)). Compare `git rev-parse HEAD` with `git rev-parse --verify --quiet origin/<branch>`; when they differ, the plan also shows the command the owner runs in their own terminal before accepting, with the repository's absolute path:

```bash
git -C <repository path> push --set-upstream origin <branch>
```

Then run it; no question in the chat comes before the run, since the permission prompt on the command is the owner's acceptance.

## 4. The run

Run the plan as one Bash call, in exactly this form:

```bash
[ "$(git rev-parse HEAD)" = "$(git rev-parse --verify --quiet origin/<branch>)" ] && gh pr create --base main --head <branch> --title "<type>(<scope>): <description>" --body-file - <<'EOF'
<description>
EOF
```

- In the title, escape `"`, `$` and the backtick, since it sits in double quotes; the description needs no escaping inside the quoted heredoc.
- The test opens nothing unless the branch on GitHub, as the owner's push left `origin/<branch>`, stands at `HEAD`.

## 5. The outcome

- **Refused at the prompt:** nothing was opened; say so in one line.
- **Opened:** show the PR's address that `gh pr create` printed.
- **`origin/<branch>` not at `HEAD`:** nothing was opened; say that the branch must be pushed from the owner's terminal, with the command, and that `/suggest-prs` can run again after it.
- **`gh pr create` failed:** the branch is on GitHub with no PR; show the error, and that the PR can be opened again once it is fixed.
