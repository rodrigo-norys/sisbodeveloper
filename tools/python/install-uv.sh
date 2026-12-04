#!/usr/bin/env bash
set -euo pipefail

readonly VERSION='0.13.10'
readonly ARCHIVE='uv-x86_64-unknown-linux-gnu.tar.gz'
readonly URL="https://github.com/astral-sh/uv/releases/download/${VERSION}/${ARCHIVE}"

if [[ "$(uname -s)" != 'Linux' || "$(uname -m)" != 'x86_64' ]]; then
  echo "uv: the pinned archive is for Linux x86_64 only; nothing installed" >&2
  exit 1
fi

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
target_directory="$project_root/.tools/uv"
work_directory="$(mktemp -d)"
trap 'rm -rf "$work_directory"' EXIT

archive="${1:-}"
if [[ -z "$archive" ]]; then
  archive="$work_directory/$ARCHIVE"
  curl --fail --location --silent --show-error --proto '=https' --tlsv1.2 --output "$archive" "$URL"
fi

if ! XDG_CACHE_HOME="$work_directory/cache" gh attestation verify "$archive" --repo astral-sh/uv >"$work_directory/verify.log" 2>&1; then
  cat "$work_directory/verify.log" >&2
  echo "uv: the archive's attestation does not verify for astral-sh/uv; nothing installed" >&2
  exit 1
fi

tar -xzf "$archive" -C "$work_directory"
mkdir -p "$target_directory"
install -m 0755 "$work_directory/uv-x86_64-unknown-linux-gnu/uv" "$target_directory/uv"
echo "uv: $("$target_directory/uv" --version) installed in $target_directory"
