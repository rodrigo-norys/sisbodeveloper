#!/usr/bin/env bash
# Contract test for branch-guard: confirms that the Spec Kit pieces the guards
# depend on still behave as expected, replays the guard scenarios in a
# throwaway repository, and records the verification for this clone.
set -euo pipefail

GUARD_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=lib.sh
source "$GUARD_DIR/lib.sh"

root="$(git rev-parse --show-toplevel)"
guard_is_project "$root" || { printf 'branch-guard: %s is not a branch-guard project\n' "$root" >&2; exit 1; }
failures=0

pass() { printf '  ok    %s\n' "$1"; }
fail() { printf '  FAIL  %s\n' "$1"; failures=$((failures + 1)); }
section() { printf '\n%s\n' "$1"; }

check() {
  local description="$1"
  shift
  if "$@" >/dev/null 2>&1; then pass "$description"; else fail "$description"; fi
}

version_at_least() {
  [[ "$(printf '%s\n%s\n' "$2" "$1" | sort -V | head -1)" == "$2" ]]
}

skill_calls() {
  grep -qF -- "$2" "$root/.claude/skills/$1/SKILL.md"
}

hook_registered() {
  awk -v event="  $1:" -v command="$2" '
    $0 == event { inside = 1; next }
    inside && /^  [a-z_]+:/ { inside = 0 }
    inside && index($0, "command: " command) { found = 1 }
    END { exit found ? 0 : 1 }
  ' "$root/.specify/extensions.yml"
}

settings_hook() {
  jq -e --arg event "$1" --arg tools "$2" --arg block "$3" '
    [ .hooks[$event] // [] | .[]
      | select(($tools == "") or ((.matcher // "") | split("|") as $listed | $tools | split(" ") | all(. as $tool | $listed | index($tool))))
      | .hooks[]
      | select((.command // "") | test("tools/branch-guard/guard\\.sh"))
      | select(($block == "no") or (.onFailure == "block")) ] | length > 0
  ' "$root/.claude/settings.json"
}

section "Environment"
for tool in git jq sha256sum realpath awk; do
  check "$tool is installed" command -v "$tool"
done
check "bash is 4 or newer" test "${BASH_VERSINFO[0]}" -ge 4
check "core.hooksPath is unset, so the hooks in .git/hooks run" test -z "$(git -C "$root" config --get core.hooksPath || true)"
claude_version="$(claude --version 2>/dev/null | grep -Eo '[0-9]+\.[0-9]+\.[0-9]+' | head -1 || true)"
if [[ -n "$claude_version" ]]; then
  check "Claude Code $claude_version supports onFailure (needs $GUARD_MIN_CLAUDE_VERSION or newer)" version_at_least "$claude_version" "$GUARD_MIN_CLAUDE_VERSION"
else
  fail "Claude Code is not on PATH, so its hook support cannot be confirmed"
fi
project_version="$(guard_speckit_version "$root")"
cli_version="$(specify --version 2>/dev/null | grep -Eo '[0-9]+\.[0-9]+\.[0-9]+' | head -1 || true)"
if [[ -n "$cli_version" && "$cli_version" != "$project_version" ]]; then
  printf '  note  the specify CLI is at %s and the project at %s: run specify integration upgrade claude and specify extension update\n' "$cli_version" "$project_version"
fi

section "Spec Kit contract (project at $project_version)"
for script in common check-prerequisites setup-plan setup-tasks; do
  check ".specify/scripts/bash/$script.sh exists" test -f "$root/.specify/scripts/bash/$script.sh"
done
for script in check-prerequisites setup-plan setup-tasks; do
  check ".specify/scripts/bash/$script.sh is executable" test -x "$root/.specify/scripts/bash/$script.sh"
done
check "the git extension branch script is executable" test -x "$root/.specify/extensions/git/scripts/bash/create-new-feature-branch.sh"
check "speckit-git-feature calls create-new-feature-branch.sh" skill_calls speckit-git-feature 'scripts/bash/create-new-feature-branch.sh'
check "speckit-plan calls setup-plan.sh" skill_calls speckit-plan '.specify/scripts/bash/setup-plan.sh'
check "speckit-tasks calls setup-tasks.sh" skill_calls speckit-tasks '.specify/scripts/bash/setup-tasks.sh'
for skill in speckit-clarify speckit-analyze speckit-checklist speckit-implement speckit-converge; do
  check "$skill calls check-prerequisites.sh" skill_calls "$skill" '.specify/scripts/bash/check-prerequisites.sh'
done
check "speckit-specify persists feature_directory in .specify/feature.json" skill_calls speckit-specify '"feature_directory"'
check "speckit-specify creates the feature under specs/" skill_calls speckit-specify 'auto-generate it under `specs/`'
check "before_specify runs speckit.git.feature" hook_registered before_specify speckit.git.feature
check ".specify/feature.json is ignored by git" git -C "$root" check-ignore -q .specify/feature.json

section "Claude Code settings"
check ".claude/settings.json is valid JSON" jq -e . "$root/.claude/settings.json"
check "PreToolUse guards Bash, Write, Edit, MultiEdit, NotebookEdit and Skill, blocking on failure" settings_hook PreToolUse "Bash Write Edit MultiEdit NotebookEdit Skill" yes
check "UserPromptExpansion guards typed Spec Kit commands, blocking on failure" settings_hook UserPromptExpansion "" yes
check "UserPromptSubmit releases the session pin" settings_hook UserPromptSubmit "" no
check "SessionStart reports the guard state" settings_hook SessionStart "" no
check "git commit always asks the owner" jq -e '(.permissions.ask // []) | index("Bash(git commit *)")' "$root/.claude/settings.json"
check "git push always asks the owner" jq -e '(.permissions.ask // []) | index("Bash(git push *)")' "$root/.claude/settings.json"

section "Git hooks"
hooks_dir="$(git -C "$root" rev-parse --path-format=absolute --git-common-dir)/hooks"
for name in pre-commit post-checkout; do
  check "$name is installed and current (tools/branch-guard/guard.sh install)" cmp -s <(guard_hook_wrapper "$name") "$hooks_dir/$name"
  check "$name is executable" test -x "$hooks_dir/$name"
done

sandbox="$(realpath "$(mktemp -d "${TMPDIR:-/tmp}/branch-guard-verify.XXXXXX")")"
trap 'rm -rf -- "$sandbox"' EXIT
git -C "$sandbox" init -q --template= -b "$GUARD_MAIN_BRANCH"
git -C "$sandbox" config user.name "branch-guard verify"
git -C "$sandbox" config user.email "verify@branch-guard.invalid"
git -C "$sandbox" config commit.gpgsign false
cp -R "$root/.specify" "$sandbox/.specify"
rm -rf -- "$sandbox/.specify/feature.json" "$sandbox/.specify/extensions/.cache"
mkdir -p "$sandbox/.claude" "$sandbox/tools" "$sandbox/specs/001-alpha" "$sandbox/specs/002-beta"
cp -R "$root/.claude/skills" "$sandbox/.claude/skills"
cp "$root/.claude/settings.json" "$sandbox/.claude/settings.json"
cp -R "$root/tools/branch-guard" "$sandbox/tools/branch-guard"
mkdir -p "$sandbox/tools/gate"
cat > "$sandbox/tools/gate/cli.mjs" <<'EOF'
import { appendFileSync } from 'node:fs';
if (process.env.GATE_STUB_LOG) appendFileSync(process.env.GATE_STUB_LOG, `${process.argv.slice(2).join(' ')}\n`);
process.exit(Number(process.env.GATE_STUB_EXIT ?? 0));
EOF
[[ ! -f "$root/.gitignore" ]] || cp "$root/.gitignore" "$sandbox/.gitignore"
printf '# Alpha\n' > "$sandbox/specs/001-alpha/spec.md"
printf '# Beta\n' > "$sandbox/specs/002-beta/spec.md"
git -C "$sandbox" add -A
git -C "$sandbox" commit -q -m "chore: sandbox"

resolved_in_sandbox() {
  (cd "$sandbox" && env "$@" .specify/scripts/bash/check-prerequisites.sh --json --paths-only) | jq -r '.FEATURE_DIR'
}

new_branch_in_sandbox() {
  (cd "$sandbox" && .specify/extensions/git/scripts/bash/create-new-feature-branch.sh --json --short-name "$1" "$1 feature" 2>/dev/null) \
    | jq -r '.BRANCH_NAME // empty' 2>/dev/null || true
}

section "Spec Kit behaviour (throwaway repository)"
printf '{"feature_directory": "specs/001-alpha"}\n' > "$sandbox/.specify/feature.json"
check "feature.json selects the active feature through feature_directory" test "$(resolved_in_sandbox SPECIFY_FEATURE_NO_PERSIST=1)" = "$sandbox/specs/001-alpha"
check "SPECIFY_FEATURE_DIRECTORY wins over feature.json" test "$(resolved_in_sandbox SPECIFY_FEATURE_NO_PERSIST=1 SPECIFY_FEATURE_DIRECTORY=specs/002-beta)" = "$sandbox/specs/002-beta"
check "SPECIFY_FEATURE_NO_PERSIST leaves feature.json untouched" test "$(jq -r .feature_directory "$sandbox/.specify/feature.json")" = specs/001-alpha
rm -f -- "$sandbox/.specify/feature.json"
probe_branch="$(new_branch_in_sandbox probe)"
check "the branch script reports BRANCH_NAME as NNN-<short-name>" grep -Eq '^[0-9]{3}-probe$' <<<"$probe_branch"
check "the branch script switches to the new branch" test "$(guard_current_branch "$sandbox")" = "$probe_branch"
git -C "$sandbox" checkout -q "$GUARD_MAIN_BRANCH"
[[ -z "$probe_branch" ]] || git -C "$sandbox" branch -q -D "$probe_branch"

guard="$sandbox/tools/branch-guard/guard.sh"
guard_install_git_hooks "$sandbox"
guard_record_verified "$sandbox" verify verify

event() { jq -n --arg cwd "$sandbox" "$@"; }
bash_event() { event --arg command "$1" '{hook_event_name: "PreToolUse", session_id: "verify", cwd: $cwd, tool_name: "Bash", tool_input: {command: $command}}'; }
write_event() { event --arg path "$sandbox/$1" --arg content "${2:-x}" '{hook_event_name: "PreToolUse", session_id: "verify", cwd: $cwd, tool_name: "Write", tool_input: {file_path: $path, content: $content}}'; }
skill_event() { event --arg skill "$1" '{hook_event_name: "PreToolUse", session_id: "verify", cwd: $cwd, tool_name: "Skill", tool_input: {skill: $skill}}'; }
expansion_event() { event --arg name "$1" '{hook_event_name: "UserPromptExpansion", session_id: "verify", cwd: $cwd, expansion_type: "slash_command", command_name: $name, prompt: ("/" + $name)}'; }
submit_event() { event --arg prompt "$1" '{hook_event_name: "UserPromptSubmit", session_id: "verify", cwd: $cwd, prompt: $prompt}'; }

expect() {
  local wanted="$1" description="$2" payload="$3" status=0
  "$guard" hook-claude <<<"$payload" >/dev/null 2>&1 || status=$?
  if [[ "$status" == "$wanted" ]]; then pass "$description"; else fail "$description (exit $status, expected $wanted)"; fi
}
allows() { expect 0 "allows $1" "$2"; }
blocks() { expect 2 "blocks $1" "$2"; }

commit_is_refused() { ! git -C "$sandbox" commit -q -m "docs: mixed specs"; }
session_reports() { "$guard" hook-claude <<<"$(event '{hook_event_name: "SessionStart", session_id: "verify", cwd: $cwd}')" | grep -q "$1"; }

branch_script='.specify/extensions/git/scripts/bash/create-new-feature-branch.sh --json --short-name gamma "gamma feature"'

section "Guard scenarios on $GUARD_MAIN_BRANCH (throwaway repository)"
blocks "git checkout from the agent" "$(bash_event 'git checkout -b other')"
blocks "git switch from the agent" "$(bash_event 'cd docs && git switch main')"
blocks "git commit --no-verify" "$(bash_event 'git commit --no-verify -m "chore: skip"')"
blocks "git commit -n" "$(bash_event 'git commit -nm "chore: skip"')"
allows "a plain commit" "$(bash_event 'git commit -m "feat: add guard"')"
allows "reading a Spec Kit script" "$(bash_event 'grep -n FEATURE_DIR .specify/scripts/bash/setup-plan.sh')"
blocks "writes in specs/ on $GUARD_MAIN_BRANCH" "$(write_event specs/001-alpha/spec.md)"
blocks "speckit-plan on $GUARD_MAIN_BRANCH" "$(skill_event speckit-plan)"
blocks "a typed /speckit-plan on $GUARD_MAIN_BRANCH" "$(expansion_event speckit-plan)"
blocks "a feature script on $GUARD_MAIN_BRANCH" "$(bash_event '.specify/scripts/bash/setup-plan.sh --json')"
printf 'pending\n' > "$sandbox/scratch.txt"
blocks "creating a feature branch with a dirty tree" "$(bash_event "$branch_script")"
rm -f -- "$sandbox/scratch.txt"
allows "creating a feature branch from a clean $GUARD_MAIN_BRANCH" "$(bash_event "$branch_script")"
allows "speckit-specify on $GUARD_MAIN_BRANCH" "$(skill_event speckit-specify)"

feature_branch="$(new_branch_in_sandbox gamma)"
section "Guard scenarios on feature branch ${feature_branch:-?} (throwaway repository)"
check "the feature branch exists" test -n "$feature_branch"
blocks "creating a feature branch away from $GUARD_MAIN_BRANCH" "$(bash_event "$branch_script")"
blocks "a feature script before the feature is bound" "$(bash_event '.specify/scripts/bash/setup-plan.sh --json')"
blocks "a feature directory that already exists on $GUARD_MAIN_BRANCH" "$(write_event specs/001-alpha/plan.md)"
allows "the first write of a new feature, which binds it" "$(write_event specs/003-gamma/spec.md)"
check "the branch is bound to specs/003-gamma" test "$(guard_binding_of "$sandbox" "$feature_branch")" = specs/003-gamma
blocks "writes in another feature's specs" "$(write_event specs/002-beta/spec.md)"
blocks "feature.json pointing to another feature" "$(write_event .specify/feature.json '{"feature_directory": "specs/001-alpha"}')"
allows "feature.json pointing to the bound feature" "$(write_event .specify/feature.json '{"feature_directory": "specs/003-gamma"}')"
mkdir -p "$sandbox/specs/003-gamma"
printf '# Gamma\n' > "$sandbox/specs/003-gamma/spec.md"
printf '{"feature_directory": "specs/003-gamma"}\n' > "$sandbox/.specify/feature.json"
allows "a feature script on the bound feature" "$(bash_event '.specify/scripts/bash/setup-plan.sh --json')"
blocks "an inline SPECIFY_FEATURE_DIRECTORY" "$(bash_event 'SPECIFY_FEATURE_DIRECTORY=specs/001-alpha .specify/scripts/bash/setup-plan.sh --json')"
printf '{"feature_directory": "specs/001-alpha"}\n' > "$sandbox/.specify/feature.json"
blocks "a feature script when feature.json drifted" "$(bash_event '.specify/scripts/bash/check-prerequisites.sh --json --paths-only')"
(cd "$sandbox" && "$guard" sync >/dev/null)
check "guard.sh sync restores feature.json from the binding" test "$(jq -r .feature_directory "$sandbox/.specify/feature.json")" = specs/003-gamma
allows "a typed /speckit-plan on the bound feature" "$(expansion_event speckit-plan)"
allows "speckit-plan on the bound feature" "$(skill_event speckit-plan)"
git -C "$sandbox" checkout -q "$GUARD_MAIN_BRANCH" 2>/dev/null
check "post-checkout removes feature.json on a branch with no feature" test ! -e "$sandbox/.specify/feature.json"
blocks "writes after the branch changed under a running command" "$(write_event README.md)"
allows "the next prompt, which releases the session" "$(submit_event 'next request')"
allows "writes outside specs/ once released" "$(write_event README.md)"
git -C "$sandbox" checkout -q "$feature_branch" 2>/dev/null
check "post-checkout restores feature.json from the binding" test "$(jq -r .feature_directory "$sandbox/.specify/feature.json" 2>/dev/null)" = specs/003-gamma
printf 'stray\n' > "$sandbox/specs/001-alpha/stray.md"
git -C "$sandbox" add specs/001-alpha/stray.md specs/003-gamma/spec.md
check "pre-commit refuses staged specs of another feature" commit_is_refused
git -C "$sandbox" restore --staged specs/001-alpha/stray.md
rm -f -- "$sandbox/specs/001-alpha/stray.md"
check "pre-commit accepts the bound feature" git -C "$sandbox" commit -q -m "docs: add gamma spec"
gate_calls="$sandbox/.git/gate-stub-calls"
printf 'note\n' > "$sandbox/notes.md"
git -C "$sandbox" add notes.md
check "pre-commit runs the gate when nothing in specs/ is staged" env GATE_STUB_LOG="$gate_calls" git -C "$sandbox" commit -q -m "docs: add notes"
check "pre-commit runs the gate over the staged content" grep -qx -- '--staged' "$gate_calls"
printf 'more\n' >> "$sandbox/notes.md"
git -C "$sandbox" add notes.md
gate_failure_refuses() { ! env GATE_STUB_EXIT=1 git -C "$sandbox" commit -q -m "docs: refused by the gate"; }
check "pre-commit refuses a commit when the gate fails" gate_failure_refuses
mv "$sandbox/tools/gate/cli.mjs" "$sandbox/tools/gate/cli.mjs.away"
missing_gate_refuses() { ! git -C "$sandbox" commit -q -m "docs: no gate"; }
check "pre-commit fails when the gate is missing" missing_gate_refuses
mv "$sandbox/tools/gate/cli.mjs.away" "$sandbox/tools/gate/cli.mjs"

section "Verification gate (throwaway repository)"
printf '\n' >> "$sandbox/.specify/scripts/bash/setup-plan.sh"
blocks "Spec Kit commands after a contract file changed" "$(skill_event speckit-plan)"
blocks "writes in specs/ after a contract file changed" "$(write_event specs/003-gamma/plan.md)"
allows "ordinary commands after a contract file changed" "$(bash_event 'git status')"
check "SessionStart reports the blocked state" session_reports BLOCKING

printf '\n'
if (( failures )); then
  guard_forget_verified "$root"
  printf 'branch-guard: %d check(s) failed. The guards keep blocking Spec Kit commands until verify passes.\n' "$failures"
  exit 1
fi
guard_record_verified "$root" "${cli_version:-unknown}" "${claude_version:-unknown}"
printf 'branch-guard: all checks passed. Verified for Spec Kit %s on this clone.\n' "$project_version"
