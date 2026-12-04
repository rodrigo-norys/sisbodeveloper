#!/usr/bin/env bash
# branch-guard: keeps every Spec Kit feature on its own branch, created from an
# up-to-date main, and blocks writes to another feature's specs. See README.md.
set -euo pipefail

GUARD_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=lib.sh
source "$GUARD_DIR/lib.sh"

GUARD_COMMAND_START='(^|[;&|(`]|\$\()[[:space:]]*([A-Za-z_][A-Za-z0-9_]*=[^[:space:]]*[[:space:]]+)*'
GUARD_SCRIPT_PREFIX='((ba)?sh[[:space:]]+)?([^[:space:]]*/)?\.specify/'

deny() {
  printf 'branch-guard: %s\n' "$*" >&2
  exit 2
}

starts_command() {
  grep -Eq -- "${GUARD_COMMAND_START}$2" <<<"$1"
}

die() {
  printf 'branch-guard: %s\n' "$*" >&2
  exit 1
}

require_verified() {
  guard_is_verified "$1" && return 0
  deny "Spec Kit or the guard changed since the last verification (project at Spec Kit $(guard_speckit_version "$1")). Spec Kit commands, feature scripts and writes in specs/ stay blocked until 'tools/branch-guard/guard.sh verify' passes"
}

check_pin() {
  local pinned
  pinned="$(guard_pinned_branch "$1" "$2")"
  [[ -z "$pinned" || "$pinned" == "$3" ]] && return 0
  deny "this Spec Kit command started on branch '$pinned' but the current branch is '${3:-detached HEAD}'. Switch back, or run the command again"
}

commit_skips_hooks() {
  local -a words
  local position=0 skip_next=false word
  read -r -a words <<<"$1"
  while (( position < ${#words[@]} )); do
    if [[ "${words[position]}" == commit ]]; then
      for word in "${words[@]:position+1}"; do
        if $skip_next; then
          skip_next=false
          continue
        fi
        case "$word" in
          \;*|\&*|\|*) return 1 ;;
          -m|-F|-C|-c|-t|--message|--file|--author|--date|--template|--fixup|--squash) skip_next=true ;;
          --*) ;;
          -*n*) return 0 ;;
        esac
      done
      return 1
    fi
    position=$((position + 1))
  done
  return 1
}

check_branch_creation() {
  local root="$1" branch
  branch="$(guard_current_branch "$root")"
  [[ "$branch" == "$GUARD_MAIN_BRANCH" ]] \
    || deny "new features start from $GUARD_MAIN_BRANCH, and the current branch is '${branch:-detached HEAD}'. Ask the owner to switch to $GUARD_MAIN_BRANCH first"
  [[ -z "$(git -C "$root" status --porcelain --untracked-files=all)" ]] \
    || deny "the working tree is not clean. Commit or stash the pending changes, with the owner's acceptance, before a feature branch is created"
  if git -C "$root" remote get-url origin >/dev/null 2>&1; then
    git -C "$root" fetch --quiet origin "$GUARD_MAIN_BRANCH" \
      || deny "could not fetch origin/$GUARD_MAIN_BRANCH to confirm that the base is current"
    [[ "$(git -C "$root" rev-parse "$GUARD_MAIN_BRANCH")" == "$(git -C "$root" rev-parse "origin/$GUARD_MAIN_BRANCH")" ]] \
      || deny "$GUARD_MAIN_BRANCH differs from origin/$GUARD_MAIN_BRANCH. The owner updates $GUARD_MAIN_BRANCH before the feature branch is created"
  fi
}

check_feature_script() {
  local root="$1" command="$2" session="$3" branch binding resolved
  [[ ! "$command" =~ SPECIFY_FEATURE(_DIRECTORY)?= ]] \
    || deny "SPECIFY_FEATURE and SPECIFY_FEATURE_DIRECTORY cannot be set inline: the feature comes from the branch binding"
  branch="$(guard_current_branch "$root")"
  check_pin "$root" "$session" "$branch"
  binding="$(guard_binding_of "$root" "$branch")"
  [[ -n "$binding" ]] \
    || deny "branch '${branch:-detached HEAD}' has no feature bound. Feature commands run only on a feature branch created by speckit-specify"
  resolved="$(guard_resolved_feature_dir "$root")" \
    || deny "Spec Kit could not resolve the active feature. Run 'tools/branch-guard/guard.sh sync'"
  [[ "$resolved" == "$binding" ]] \
    || deny "the active feature is '$resolved', but branch '$branch' is bound to '$binding'. Run 'tools/branch-guard/guard.sh sync'"
}

check_bash() {
  local command="$1" cwd="$2" session="$3" root
  root="$(guard_root_of "$cwd")" || return 0
  guard_is_project "$root" || return 0
  if starts_command "$command" 'git([[:space:]]+-[Cc][[:space:]]+[^[:space:]]+)*[[:space:]]+(checkout|switch)([[:space:]]|$)'; then
    deny "the agent does not change branches (git checkout/switch). Ask the owner to run it in a terminal"
  fi
  if starts_command "$command" 'git[[:space:]][^;&|]*(--no-verify|core\.hooksPath)' || commit_skips_hooks "$command"; then
    deny "the agent cannot bypass the git hooks (--no-verify, -n, core.hooksPath)"
  fi
  if starts_command "$command" "${GUARD_SCRIPT_PREFIX}extensions/git/scripts/bash/create-new-feature-branch\\.sh"; then
    require_verified "$root"
    check_branch_creation "$root"
  fi
  if starts_command "$command" "${GUARD_SCRIPT_PREFIX}scripts/bash/(check-prerequisites|setup-plan|setup-tasks)\\.sh"; then
    require_verified "$root"
    check_feature_script "$root" "$command" "$session"
  fi
}

check_specs_write() {
  local root="$1" branch="$2" relative="$3" session="$4" rest feature_dir binding owner
  require_verified "$root"
  guard_is_feature_branch "$branch" \
    || deny "specs/ changes only on a feature branch, and '${branch:-detached HEAD}' is not one"
  rest="${relative#specs/}"
  [[ "$rest" == */* ]] || deny "files directly under specs/ belong to no feature. Write inside specs/<feature>/"
  feature_dir="specs/${rest%%/*}"
  binding="$(guard_binding_of "$root" "$branch")"
  if [[ -z "$binding" ]]; then
    if owner="$(guard_branch_bound_to "$root" "$feature_dir")"; then
      deny "'$feature_dir' already belongs to branch '$owner'"
    fi
    [[ -z "$(git -C "$root" ls-tree -d --name-only "$GUARD_MAIN_BRANCH" -- "$feature_dir" 2>/dev/null)" ]] \
      || deny "'$feature_dir' already exists on $GUARD_MAIN_BRANCH. A new feature needs a new directory"
    guard_set_binding "$root" "$branch" "$feature_dir"
    guard_set_pin "$root" "$session" "$branch"
    return 0
  fi
  [[ "$feature_dir" == "$binding" ]] \
    || deny "branch '$branch' is bound to '$binding', so writing in '$feature_dir' is refused"
}

check_feature_json_write() {
  local input="$1" tool="$2" root="$3" branch="$4" binding target
  require_verified "$root"
  binding="$(guard_binding_of "$root" "$branch")"
  [[ -n "$binding" ]] || deny ".specify/feature.json is written only on a bound feature branch"
  [[ "$tool" == Write ]] || deny "rewrite .specify/feature.json whole, or run 'tools/branch-guard/guard.sh sync'"
  target="$(jq -r '.tool_input.content // empty' <<<"$input" | jq -r '.feature_directory // empty' 2>/dev/null)" \
    || deny "the new .specify/feature.json is not valid JSON"
  target="$(guard_normalize_dir "${target#"$root"/}")"
  [[ "$target" == "$binding" ]] \
    || deny ".specify/feature.json must point to '$binding', the feature bound to branch '$branch', and not to '$target'"
}

check_write() {
  local input="$1" tool="$2" session="$3" path cwd root relative branch
  path="$(jq -r '.tool_input.file_path // .tool_input.notebook_path // empty' <<<"$input")"
  [[ -n "$path" ]] || return 0
  cwd="$(jq -r '.cwd // empty' <<<"$input")"
  [[ "$path" == /* ]] || path="${cwd:-$PWD}/$path"
  path="$(realpath -m -- "$path")"
  root="$(guard_root_of "$(dirname -- "$path")")" || return 0
  guard_is_project "$root" || return 0
  root="$(realpath -m -- "$root")"
  relative="${path#"$root"/}"
  [[ "$relative" != "$path" ]] || return 0
  branch="$(guard_current_branch "$root")"
  check_pin "$root" "$session" "$branch"
  case "$relative" in
    .specify/feature.json) check_feature_json_write "$input" "$tool" "$root" "$branch" ;;
    specs/*) check_specs_write "$root" "$branch" "$relative" "$session" ;;
  esac
}

check_speckit_command() {
  local name="$1" cwd="$2" session="$3" root branch
  name="${name#/}"
  name="${name##*:}"
  [[ "$name" == speckit-* ]] || return 0
  root="$(guard_root_of "$cwd")" || return 0
  guard_is_project "$root" || return 0
  require_verified "$root"
  case "$name" in
    speckit-specify)
      guard_clear_pin "$root" "$session"
      ;;
    speckit-clarify|speckit-plan|speckit-tasks|speckit-implement|speckit-analyze|speckit-checklist|speckit-converge)
      branch="$(guard_current_branch "$root")"
      [[ -n "$(guard_binding_of "$root" "$branch")" ]] \
        || deny "$name runs only on a bound feature branch, and '${branch:-detached HEAD}' has none"
      guard_set_pin "$root" "$session" "$branch"
      ;;
  esac
}

session_start() {
  local cwd="$1" root branch binding message cli_version project_version pending
  root="$(guard_root_of "$cwd")" || return 0
  guard_is_project "$root" || return 0
  find "$(guard_state_dir "$root")/sessions" -type f -mtime +2 -delete 2>/dev/null || true
  project_version="$(guard_speckit_version "$root")"
  if guard_is_verified "$root"; then
    message="branch-guard: guards verified for Spec Kit $project_version."
  else
    message="branch-guard: BLOCKING. Spec Kit or the guard changed since the last verification (last verified: $(guard_verified_field "$root" speckit_version || true), now: $project_version). Spec Kit commands, feature scripts and writes in specs/ are blocked until 'tools/branch-guard/guard.sh verify' passes."
  fi
  if command -v specify >/dev/null 2>&1; then
    cli_version="$(timeout 10 specify --version 2>/dev/null | grep -Eo '[0-9]+\.[0-9]+\.[0-9]+' | head -1 || true)"
    if [[ -n "$cli_version" && "$cli_version" != "$project_version" ]]; then
      message+=" The specify CLI is at $cli_version and the project at $project_version: run 'specify integration upgrade claude' and 'specify extension update', then verify."
    fi
  fi
  branch="$(guard_current_branch "$root")"
  binding="$(guard_binding_of "$root" "$branch")"
  if [[ -n "$binding" ]]; then
    message+=" Branch '$branch' is bound to '$binding'."
  fi
  pending="$(git -C "$root" for-each-ref --format='%(refname:short)' --no-merged="$GUARD_MAIN_BRANCH" refs/heads/ 2>/dev/null | grep -E '^([0-9]{3,}|[0-9]{8}-[0-9]{6})-' | paste -sd' ' - || true)"
  if [[ -n "$pending" ]]; then
    message+=" Feature branches not merged into $GUARD_MAIN_BRANCH: $pending."
  fi
  printf '%s\n' "$message"
}

hook_claude() {
  local input event cwd session
  input="$(cat)"
  event="$(jq -r '.hook_event_name // empty' <<<"$input")"
  cwd="$(jq -r '.cwd // empty' <<<"$input")"
  cwd="${cwd:-$PWD}"
  session="$(jq -r '.session_id // empty' <<<"$input")"
  case "$event" in
    PreToolUse)
      case "$(jq -r '.tool_name // empty' <<<"$input")" in
        Bash) check_bash "$(jq -r '.tool_input.command // empty' <<<"$input")" "$cwd" "$session" ;;
        Write|Edit|MultiEdit|NotebookEdit) check_write "$input" "$(jq -r '.tool_name' <<<"$input")" "$session" ;;
        Skill) check_speckit_command "$(jq -r '.tool_input.skill // empty' <<<"$input")" "$cwd" "$session" ;;
      esac
      ;;
    UserPromptExpansion)
      check_speckit_command "$(jq -r '.command_name // empty' <<<"$input")" "$cwd" "$session"
      ;;
    UserPromptSubmit)
      local root
      if [[ "$(jq -r '.prompt // empty' <<<"$input")" != /speckit-* ]] && root="$(guard_root_of "$cwd")" && guard_is_project "$root"; then
        guard_clear_pin "$root" "$session"
      fi
      ;;
    SessionStart)
      session_start "$cwd"
      ;;
  esac
  exit 0
}

check_staged_specs() {
  local root="$1" branch binding file
  local -a staged outside
  mapfile -t staged < <(git -C "$root" diff --cached --name-only --no-renames -- specs/)
  (( ${#staged[@]} )) || return 0
  branch="$(guard_current_branch "$root")"
  binding="$(guard_binding_of "$root" "$branch")"
  outside=()
  for file in "${staged[@]}"; do
    [[ -n "$binding" && "$file" == "$binding/"* ]] || outside+=("$file")
  done
  (( ${#outside[@]} )) || return 0
  {
    if [[ -n "$binding" ]]; then
      printf 'branch-guard: branch %s is bound to %s, but these staged files belong to other specs:\n' "$branch" "$binding"
    else
      printf 'branch-guard: branch %s has no feature bound, so it cannot commit changes in specs/:\n' "${branch:-HEAD}"
    fi
    printf '  %s\n' "${outside[@]}"
    printf 'Unstage them (git restore --staged <path>) or commit them on their own branch.\n'
  } >&2
  return 1
}

run_staged_gate() {
  local root="$1" gate="$1/tools/gate/cli.mjs"
  if ! command -v node >/dev/null 2>&1; then
    printf 'branch-guard: node is not on PATH, so the gate cannot check this commit; use the Node that .node-version names\n' >&2
    return 1
  fi
  if [[ ! -f "$gate" ]]; then
    printf 'branch-guard: the gate tools/gate/cli.mjs is missing, so this commit cannot be checked\n' >&2
    return 1
  fi
  (cd "$root" && node "$gate" --staged)
}

hook_pre_commit() {
  local root
  root="$(git rev-parse --show-toplevel)"
  if [[ ! -f "$(git rev-parse --git-dir)/MERGE_HEAD" ]]; then
    check_staged_specs "$root" || exit 1
  fi
  run_staged_gate "$root" || exit 1
  exit 0
}

hook_post_checkout() {
  local root branch binding line path
  [[ "${3:-0}" == 1 ]] || exit 0
  root="$(git rev-parse --show-toplevel)"
  branch="$(guard_current_branch "$root")"
  binding="$(guard_binding_of "$root" "$branch")"
  guard_write_feature_json "$root" "$binding" || true
  while IFS= read -r line; do
    path="${line:3}"
    [[ -n "$binding" && "$path" == "$binding/"* ]] && continue
    printf 'branch-guard: warning: %s is uncommitted and does not belong to this branch'"'"'s feature\n' "$path" >&2
  done < <(git -C "$root" status --porcelain --untracked-files=all -- specs/ 2>/dev/null)
  exit 0
}

project_root() {
  local root
  root="$(git rev-parse --show-toplevel 2>/dev/null)" || die "run this inside the repository"
  guard_is_project "$root" || die "$root is not a branch-guard project"
  printf '%s\n' "$root"
}

command_status() {
  local root branch binding
  root="$(project_root)"
  branch="$(guard_current_branch "$root")"
  binding="$(guard_binding_of "$root" "$branch")"
  printf 'branch:        %s\n' "${branch:-detached HEAD}"
  printf 'bound feature: %s\n' "${binding:-none}"
  printf 'feature.json:  %s\n' "$(jq -r '.feature_directory // empty' "$root/.specify/feature.json" 2>/dev/null || echo absent)"
  if guard_is_verified "$root"; then
    printf 'verification:  ok for Spec Kit %s (%s)\n' "$(guard_verified_field "$root" speckit_version)" "$(guard_verified_field "$root" verified_at)"
  else
    printf 'verification:  BLOCKING, run tools/branch-guard/guard.sh verify\n'
  fi
  session_start "$root" | sed -n 's/.*Feature branches not merged/Feature branches not merged/p'
}

command_bind() {
  local root branch feature_dir owner
  root="$(project_root)"
  [[ $# -eq 1 ]] || die "usage: guard.sh bind specs/<feature>"
  feature_dir="$(guard_normalize_dir "$1")"
  branch="$(guard_current_branch "$root")"
  guard_is_feature_branch "$branch" || die "'${branch:-detached HEAD}' is not a feature branch"
  [[ -z "$(guard_binding_of "$root" "$branch")" ]] || die "branch '$branch' is already bound to '$(guard_binding_of "$root" "$branch")'"
  [[ "$feature_dir" =~ ^specs/[^/]+$ && -d "$root/$feature_dir" ]] || die "'$feature_dir' is not a directory under specs/"
  if owner="$(guard_branch_bound_to "$root" "$feature_dir")"; then
    die "'$feature_dir' already belongs to branch '$owner'"
  fi
  guard_set_binding "$root" "$branch" "$feature_dir"
  guard_write_feature_json "$root" "$feature_dir"
  printf 'branch-guard: %s is bound to %s\n' "$branch" "$feature_dir"
}

command_sync() {
  local root branch binding
  root="$(project_root)"
  branch="$(guard_current_branch "$root")"
  binding="$(guard_binding_of "$root" "$branch")"
  guard_write_feature_json "$root" "$binding"
  if [[ -n "$binding" ]]; then
    printf 'branch-guard: feature.json now points to %s\n' "$binding"
  else
    printf 'branch-guard: branch %s has no feature bound, so feature.json was removed\n' "${branch:-HEAD}"
  fi
}

confirm() {
  local answer=""
  ( : </dev/tty ) 2>/dev/null || die "prune asks for confirmation, so run it in a terminal"
  printf '%s [y/N] ' "$1" > /dev/tty
  read -r answer </dev/tty || true
  [[ "$answer" == y || "$answer" == Y ]]
}

command_prune() {
  local root current branch
  root="$(project_root)"
  current="$(guard_current_branch "$root")"
  if [[ $# -eq 0 ]]; then
    while IFS= read -r branch; do
      guard_is_feature_branch "$branch" && [[ "$branch" != "$current" ]] || continue
      if confirm "delete merged branch $branch?"; then
        git -C "$root" branch -d -- "$branch"
      fi
    done < <(git -C "$root" for-each-ref --format='%(refname:short)' --merged="$GUARD_MAIN_BRANCH" refs/heads/)
    while IFS= read -r branch; do
      guard_is_feature_branch "$branch" || continue
      printf 'not merged: %s (archive and delete it with: guard.sh prune %s)\n' "$branch" "$branch"
    done < <(git -C "$root" for-each-ref --format='%(refname:short)' --no-merged="$GUARD_MAIN_BRANCH" refs/heads/)
    return 0
  fi
  branch="$1"
  guard_is_feature_branch "$branch" || die "'$branch' is not a feature branch"
  [[ "$branch" != "$current" ]] || die "'$branch' is the current branch"
  git -C "$root" rev-parse --verify --quiet "refs/heads/$branch" >/dev/null || die "branch '$branch' does not exist"
  ! git -C "$root" rev-parse --verify --quiet "refs/tags/archive/$branch" >/dev/null || die "tag archive/$branch already exists"
  if confirm "archive $branch as tag archive/$branch and delete the branch?"; then
    git -C "$root" tag "archive/$branch" "$branch"
    git -C "$root" branch -D -- "$branch"
    printf 'branch-guard: restore it with: git branch %s archive/%s\n' "$branch" "$branch"
  fi
}

command_install() {
  local root
  root="$(project_root)"
  guard_install_git_hooks "$root"
  printf 'branch-guard: git hooks installed in %s/hooks\n' "$(git -C "$root" rev-parse --path-format=absolute --git-common-dir)"
  exec "$GUARD_DIR/verify.sh"
}

case "${1:-}" in
  hook-claude) hook_claude ;;
  hook-pre-commit) shift; hook_pre_commit "$@" ;;
  hook-post-checkout) shift; hook_post_checkout "$@" ;;
  install) command_install ;;
  verify) exec "$GUARD_DIR/verify.sh" ;;
  status) command_status ;;
  bind) shift; command_bind "$@" ;;
  sync) command_sync ;;
  prune) shift; command_prune "$@" ;;
  *)
    printf 'usage: guard.sh install | verify | status | bind specs/<feature> | sync | prune [branch]\n' >&2
    exit 1
    ;;
esac
