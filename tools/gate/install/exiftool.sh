#!/usr/bin/env bash
set -euo pipefail

readonly VERSION='13.63'
readonly TAG_COMMIT='1da714924f67763b6a8a7013dd2aa1983a16f87b'
readonly REPOSITORY='https://github.com/exiftool/exiftool.git'

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
target="$project_root/.tools/exiftool"
work_directory="$(mktemp -d)"
trap 'rm -rf "$work_directory"' EXIT

git -c advice.detachedHead=false clone --quiet --depth 1 --branch "$VERSION" \
  "$REPOSITORY" "$work_directory/exiftool"

actual_commit="$(git -C "$work_directory/exiftool" rev-parse HEAD)"
if [[ "$actual_commit" != "$TAG_COMMIT" ]]; then
  echo "exiftool: tag $VERSION resolves to $actual_commit, expected $TAG_COMMIT; nothing installed" >&2
  exit 1
fi

mkdir -p "$(dirname "$target")"
rm -rf "$target"
mv "$work_directory/exiftool" "$target"
echo "exiftool: $(perl "$target/exiftool" -config '' -ver) installed in $target"
