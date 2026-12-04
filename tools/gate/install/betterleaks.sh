#!/usr/bin/env bash
set -euo pipefail

readonly VERSION='1.10.1'
readonly ARCHIVE_SHA256='c174b42d7aa60caf58c0c3e555c0e4bed01fe6b0d99a412bce777b5af4ce913e'
readonly ARCHIVE="betterleaks_${VERSION}_linux_x64.tar.gz"
readonly URL="https://github.com/betterleaks/betterleaks/releases/download/v${VERSION}/${ARCHIVE}"

if [[ "$(uname -s)" != 'Linux' || "$(uname -m)" != 'x86_64' ]]; then
  echo "betterleaks: the pinned archive is for Linux x86_64 only; nothing installed" >&2
  exit 1
fi

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
tools_directory="$project_root/.tools"
work_directory="$(mktemp -d)"
trap 'rm -rf "$work_directory"' EXIT

curl --fail --location --silent --show-error --proto '=https' --tlsv1.2 \
  --output "$work_directory/$ARCHIVE" "$URL"

actual_sha256="$(sha256sum "$work_directory/$ARCHIVE" | cut -d ' ' -f 1)"
if [[ "$actual_sha256" != "$ARCHIVE_SHA256" ]]; then
  echo "betterleaks: archive SHA-256 is $actual_sha256, expected $ARCHIVE_SHA256; nothing installed" >&2
  exit 1
fi

tar -xzf "$work_directory/$ARCHIVE" -C "$work_directory" betterleaks
mkdir -p "$tools_directory"
install -m 0755 "$work_directory/betterleaks" "$tools_directory/betterleaks"
echo "betterleaks: $("$tools_directory/betterleaks" version) installed in $tools_directory"
