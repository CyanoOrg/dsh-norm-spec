#!/bin/bash
# Rebuild the local real-host E2E scaffold that the dsh-e2e-*.mjs suites and
# dsh-e2e-p4.mjs expect under /tmp (lost on every reboot). Idempotent.
#
#   /tmp/dsh-e2e/node_modules/@deepseek-ai/dsh        the host package
#   /tmp/dsh-e2e/dshhome/profiles/headless/            the headless profile:
#     package.json          bundles: dsh-base, dsh-headless, dsh-norm-spec
#     pnpm-workspace.yaml   allowBuilds placeholders set false (pnpm 11 exits 1
#                           on unapproved build scripts; the profile runs none)
#     node_modules/dsh-norm-spec -> ~/dsh-dev/plugin (build-plugin-lib.sh)
#   /tmp/cordis-smoke/sample-project/.norm              description ROOT-ONLY-MARKER
#                           (dsh-e2e-postedit overwrites it; P4 asserts the
#                           marker, so re-run this script before P4)
#
# Usage: bash scripts/dsh-e2e-scaffold.sh [host-version]   (default 0.2.2-rc.5)
# Then: node --experimental-strip-types scripts/dsh-e2e-<suite>.mjs
#       node --experimental-strip-types scripts/dsh-e2e-p4.mjs <version> --layout-probe
set -euo pipefail

repo="$(cd "$(dirname "$0")/.." && pwd)"
host_version="${1:-0.2.2-rc.5}"
scaffold=/tmp/dsh-e2e
profile="$scaffold/dshhome/profiles/headless"
plugin="$HOME/dsh-dev/plugin"

echo "==> building the dev plugin bundle at $plugin"
bash "$repo/scripts/build-plugin-lib.sh" "$plugin" | tail -1

echo "==> host @deepseek-ai/dsh@$host_version"
mkdir -p "$scaffold/dshhome/node_modules" "$profile" /tmp/cordis-smoke/sample-project/docs
cd "$scaffold"
[ -f package.json ] || printf '{"name":"dsh-e2e","private":true}\n' > package.json
npm install --no-audit --no-fund --silent "@deepseek-ai/dsh@$host_version"
echo "    installed: $(node -p "require('$scaffold/node_modules/@deepseek-ai/dsh/package.json').version")"

ln -sfn "$plugin" "$scaffold/dshhome/node_modules/dsh-norm-spec"
cat > "$profile/package.json" <<EOF
{
  "name": "dsh-profile-headless",
  "private": true,
  "dependencies": { "dsh-norm-spec": "file:$plugin" },
  "dsh": { "profile": { "bundles": ["@deepseek-ai/dsh-base", "@deepseek-ai/dsh-headless", "dsh-norm-spec"] } }
}
EOF
cat > "$profile/pnpm-workspace.yaml" <<'EOF'
allowBuilds:
  '@deepseek-ai/dsh-subprocess-local': false
  koffi: false
  node-pty: false
  protobufjs: false
EOF
echo "[]" > "$profile/cordis.yml"

echo "==> sample project (ROOT-ONLY-MARKER)"
cat > /tmp/cordis-smoke/sample-project/.norm <<'EOF'
---
metadata:
  layer: root
  profile: root
  scope: ./
  version: "1.0"
  description: ROOT-ONLY-MARKER
---
# Sample
EOF
printf '# Guide\nRead me.\n' > /tmp/cordis-smoke/sample-project/docs/guide.md

echo "scaffold ready: $scaffold (profile bundles include dsh-norm-spec -> $plugin)"
