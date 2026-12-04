#!/usr/bin/env bash
set -euo pipefail

if [[ $# -gt 1 || ( $# -eq 1 && "$1" != '--with-deps' ) ]]; then
  echo "usage: tools/gate/install/playwright.sh [--with-deps]" >&2
  exit 1
fi

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
playwright_cli="$project_root/node_modules/playwright/cli.js"
if [[ ! -f "$playwright_cli" ]]; then
  echo "playwright: not in node_modules; run npm ci first" >&2
  exit 1
fi

export PLAYWRIGHT_BROWSERS_PATH="$project_root/.tools/playwright"
node "$playwright_cli" install "$@" chromium
echo "playwright: Chromium installed in $PLAYWRIGHT_BROWSERS_PATH"
