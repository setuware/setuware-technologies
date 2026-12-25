#!/usr/bin/env bash
# Production deploy for the pm2 setup on the Oracle VM. GitHub Actions runs
# this after it has fetched the new commit and the checks (types, lint, tests)
# have passed, so the server only installs what changed, builds and restarts.
#
#   bash deploy/deploy-pm2.sh          (from /home/ubuntu/setuware-technologies)
set -euo pipefail

APP_DIR="${APP_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
PM2_NAME="${PM2_NAME:-setuware}"
PORT="${PORT:-3000}"
cd "$APP_DIR"

# Non-interactive SSH shells may not have nvm's node on PATH.
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
# shellcheck disable=SC1091
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

started=$(date +%s)
commit="$(git log -1 --format='%h %s' | cut -c1-120)"
# Deploy result to the Slack #site-alerts channel (silent when Slack is not set up).
slack() { node scripts/slack.mjs post alerts "$1" >/dev/null 2>&1 || true; }
trap 'status=$?; [ "$status" -ne 0 ] && slack ":x: *Deploy failed* on setuware.in at \`${commit}\` (exit ${status}). Check: pm2 logs ${PM2_NAME}"' EXIT
step() { echo "[$(( $(date +%s) - started ))s] $*"; }

echo "=================================="
echo "Starting Setuware deployment ($(git rev-parse --short HEAD))"
echo "=================================="

# 1. Dependencies: only when package-lock.json changed (saves ~3 minutes).
lock_hash=$(sha256sum package-lock.json | cut -d' ' -f1)
mkdir -p .deploy
if [ ! -d node_modules ] || [ "$(cat .deploy/lock-hash 2>/dev/null || true)" != "$lock_hash" ]; then
  step "Installing dependencies (package-lock.json changed)"
  npm ci --no-audit --no-fund --prefer-offline
  echo "$lock_hash" > .deploy/lock-hash
else
  step "Dependencies unchanged, skipping install"
fi

# 2. Build into the folder the live site is not using. If the build fails, the
#    script stops here and the live site carries on untouched. Each folder
#    keeps its own cache, so unchanged code still compiles faster. Types were
#    already checked in GitHub Actions.
ACTIVE_FILE=.deploy/active-build
previous="$(cat "$ACTIVE_FILE" 2>/dev/null || echo .next)"
if [ "$previous" = ".next-b" ]; then next_build=".next"; else previous=".next"; next_build=".next-b"; fi
step "Building into ${next_build} (live site stays on ${previous})"
NEXT_DIST_DIR="$next_build" SKIP_BUILD_TYPECHECK=1 \
  NODE_OPTIONS="--max-old-space-size=${BUILD_MEMORY_MB:-1536}" npm run build

# next.config.ts reads this file at start-up, also after a crash or reboot.
activate() {
  echo "$1" > "$ACTIVE_FILE.tmp" && mv "$ACTIVE_FILE.tmp" "$ACTIVE_FILE"
  pm2 restart "$PM2_NAME" --update-env || pm2 start npm --name "$PM2_NAME" -- start
}
healthy() {
  for _ in $(seq 1 20); do
    curl -fsS "http://127.0.0.1:${PORT}/api/health" >/dev/null 2>&1 && return 0
    sleep 1
  done
  return 1
}

# 3. Switch over (start pm2 the first time) and save the process list.
step "Switching to ${next_build}"
activate "$next_build" || true
sleep 2

# 4. Health check, going back to the previous build if the new one is not well.
if healthy; then
  pm2 save >/dev/null
  step "Healthy"
  node scripts/slack.mjs setup >/dev/null 2>&1 || true
  slack ":rocket: *Deployed* to https://setuware.in in $(( $(date +%s) - started ))s: \`${commit}\`"
  echo "=================================="
  echo "Setuware deployment successful!"
  echo "=================================="
  exit 0
fi

echo "New build did not answer /api/health; check: pm2 logs ${PM2_NAME}" >&2
if [ -f "$previous/BUILD_ID" ]; then
  step "Going back to ${previous}"
  activate "$previous" || true
  sleep 2
  if healthy; then echo "Previous version is live again." >&2; else echo "Previous version is not answering either." >&2; fi
fi
exit 1
