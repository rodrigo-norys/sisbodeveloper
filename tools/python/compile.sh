#!/usr/bin/env bash
set -euo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$project_root"

uv="$project_root/.tools/uv/uv"
if [[ ! -x "$uv" ]]; then
  echo "compile: uv is not installed; run tools/python/install-uv.sh" >&2
  exit 1
fi

python_version="$(tr -d '[:space:]' < .python-version)"
export UV_CACHE_DIR="$project_root/.tools/uv/cache"

for name in pip tools; do
  "$uv" pip compile --no-python-downloads --generate-hashes --universal \
    --python-version "$python_version" --exclude-newer P7D \
    "requirements/$name.in" --output-file "requirements/$name.txt"
done
