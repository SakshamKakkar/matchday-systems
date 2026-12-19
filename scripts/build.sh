#!/usr/bin/env bash
set -euo pipefail

project_root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
dist_root="$project_root/dist"

python3 package_kit.py
rm -rf "$dist_root"
mkdir -p "$dist_root/server" "$dist_root/.openai"
cp "$project_root/worker/index.js" "$dist_root/server/index.js"
if test -f .openai/hosting.json; then cp .openai/hosting.json dist/.openai/hosting.json; else echo "{}" > dist/.openai/hosting.json; fi

echo "Built $dist_root"
