#!/usr/bin/env bash
set -euo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$project_root"

python_version="$(tr -d '[:space:]' < .python-version)"
python="python${python_version}"
if ! command -v "$python" >/dev/null; then
  echo "python: $python not found; install the Python of .python-version" >&2
  exit 1
fi

environment="$project_root/.tools/python"
rm -rf "$environment"
"$python" -m venv "$environment"
pip="$environment/bin/pip"
export PIP_DISABLE_PIP_VERSION_CHECK=1 PIP_NO_CACHE_DIR=1

"$pip" install --quiet --require-hashes --only-binary :all: --requirement requirements/pip.txt
"$pip" install --quiet --require-hashes --only-binary :all: --uploaded-prior-to P7D --requirement requirements/tools.txt
echo "python: $("$pip" --version | cut -d ' ' -f 1-2), $("$environment/bin/ansible-lint" --version | head -1 | cut -d ' ' -f 1-2) and $("$environment/bin/zizmor" --version) installed in $environment"
