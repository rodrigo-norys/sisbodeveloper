# shellcheck shell=bash
# Shared helpers for branch-guard, sourced by guard.sh and verify.sh.

GUARD_MAIN_BRANCH="main"
GUARD_MARKER="# branch-guard"
GUARD_MIN_CLAUDE_VERSION="2.1.295"

guard_root_of() {
  local start="$1"
  while [[ -n "$start" && "$start" != "/" && ! -d "$start" ]]; do
    start="$(dirname -- "$start")"
  done
  git -C "$start" rev-parse --show-toplevel 2>/dev/null
}

guard_is_project() {
  [[ -n "$1" && -f "$1/tools/branch-guard/lib.sh" && -d "$1/.specify" ]]
}

guard_state_dir() {
  printf '%s/branch-guard\n' "$(git -C "$1" rev-parse --path-format=absolute --git-common-dir)"
}

guard_current_branch() {
  git -C "$1" symbolic-ref --quiet --short HEAD 2>/dev/null || true
}

guard_is_feature_branch() {
  [[ "$1" =~ ^([0-9]{3,}|[0-9]{8}-[0-9]{6})- ]]
}

guard_binding_of() {
  [[ -n "$2" ]] || return 0
  git -C "$1" config --get "branch.$2.specifyFeature" 2>/dev/null || true
}

guard_set_binding() {
  git -C "$1" config "branch.$2.specifyFeature" "$3"
}

guard_branch_bound_to() {
  local root="$1" wanted="$2" key value
  while read -r key value; do
    if [[ "$value" == "$wanted" ]]; then
      key="${key#branch.}"
      printf '%s\n' "${key%.specifyfeature}"
      return 0
    fi
  done < <(git -C "$root" config --get-regexp '^branch\..*\.specifyfeature$' 2>/dev/null || true)
  return 1
}

guard_normalize_dir() {
  local value="${1%/}"
  printf '%s\n' "${value#./}"
}

guard_write_feature_json() {
  local root="$1" binding="$2" feature_json="$1/.specify/feature.json"
  if [[ -n "$binding" ]]; then
    jq -n --arg dir "$binding" '{feature_directory: $dir}' > "$feature_json"
  else
    rm -f -- "$feature_json"
  fi
}

guard_resolved_feature_dir() {
  local root="$1" output dir
  output="$(cd "$root" && SPECIFY_FEATURE_NO_PERSIST=1 .specify/scripts/bash/check-prerequisites.sh --json --paths-only 2>/dev/null)" || return 1
  dir="$(jq -r '.FEATURE_DIR // empty' <<<"$output" 2>/dev/null)" || return 1
  [[ -n "$dir" ]] || return 1
  guard_normalize_dir "${dir#"$root"/}"
}

guard_contract_files() {
  (
    cd "$1" || exit 1
    printf '%s\n' \
      .specify/init-options.json \
      .specify/extensions.yml \
      .specify/extensions/.registry \
      .specify/scripts/bash/common.sh \
      .specify/scripts/bash/check-prerequisites.sh \
      .specify/scripts/bash/setup-plan.sh \
      .specify/scripts/bash/setup-tasks.sh \
      .specify/extensions/git/scripts/bash/create-new-feature-branch.sh \
      .claude/settings.json \
      tools/branch-guard/lib.sh \
      tools/branch-guard/guard.sh \
      tools/branch-guard/verify.sh
    find .claude/skills -path '.claude/skills/speckit-*/SKILL.md' -type f | LC_ALL=C sort
  )
}

guard_fingerprint() {
  local root="$1" file
  (
    cd "$root" || exit 1
    while IFS= read -r file; do
      if [[ -f "$file" ]]; then
        sha256sum -- "$file"
      else
        printf 'missing  %s\n' "$file"
      fi
    done < <(guard_contract_files "$root")
  ) | sha256sum | cut -d' ' -f1
}

guard_speckit_version() {
  jq -r '.speckit_version // "unknown"' "$1/.specify/init-options.json" 2>/dev/null || echo unknown
}

guard_verified_field() {
  local state
  state="$(guard_state_dir "$1")/verified.json"
  [[ -f "$state" ]] || return 0
  jq -r --arg field "$2" '.[$field] // empty' "$state" 2>/dev/null || true
}

guard_is_verified() {
  local recorded
  recorded="$(guard_verified_field "$1" fingerprint)"
  [[ -n "$recorded" && "$recorded" == "$(guard_fingerprint "$1")" ]]
}

guard_record_verified() {
  local root="$1" state_dir
  state_dir="$(guard_state_dir "$root")"
  mkdir -p -- "$state_dir"
  jq -n \
    --arg fingerprint "$(guard_fingerprint "$root")" \
    --arg speckit_version "$(guard_speckit_version "$root")" \
    --arg cli_version "${2:-unknown}" \
    --arg claude_version "${3:-unknown}" \
    --arg verified_at "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
    '{fingerprint: $fingerprint, speckit_version: $speckit_version, cli_version: $cli_version, claude_version: $claude_version, verified_at: $verified_at}' \
    > "$state_dir/verified.json"
}

guard_forget_verified() {
  rm -f -- "$(guard_state_dir "$1")/verified.json"
}

guard_pin_file() {
  [[ "$2" =~ ^[A-Za-z0-9_-]+$ ]] || return 1
  printf '%s/sessions/%s\n' "$(guard_state_dir "$1")" "$2"
}

guard_set_pin() {
  local file
  file="$(guard_pin_file "$1" "$2")" || return 0
  mkdir -p -- "$(dirname -- "$file")"
  printf '%s\n' "$3" > "$file"
}

guard_clear_pin() {
  local file
  file="$(guard_pin_file "$1" "$2")" || return 0
  rm -f -- "$file"
}

guard_pinned_branch() {
  local file
  file="$(guard_pin_file "$1" "$2")" || return 0
  [[ -f "$file" ]] && cat -- "$file"
  return 0
}

guard_hook_wrapper() {
  local name="$1" missing_exit=1
  [[ "$name" == post-checkout ]] && missing_exit=0
  cat <<EOF
#!/bin/sh
$GUARD_MARKER
root=\$(git rev-parse --show-toplevel) || exit 1
guard="\$root/tools/branch-guard/guard.sh"
if [ ! -x "\$guard" ]; then
  echo "branch-guard: \$guard is missing on this branch" >&2
  exit $missing_exit
fi
exec "\$guard" hook-$name "\$@"
EOF
}

guard_install_git_hooks() {
  local root="$1" hooks_dir name target
  hooks_dir="$(git -C "$root" rev-parse --path-format=absolute --git-common-dir)/hooks"
  mkdir -p -- "$hooks_dir"
  for name in pre-commit post-checkout; do
    target="$hooks_dir/$name"
    if [[ -e "$target" ]] && ! grep -qxF "$GUARD_MARKER" "$target"; then
      printf 'branch-guard: %s is a hook that branch-guard did not install; merge it by hand\n' "$target" >&2
      return 1
    fi
    guard_hook_wrapper "$name" > "$target"
    chmod +x -- "$target"
  done
  git -C "$root" config fetch.prune true
}
