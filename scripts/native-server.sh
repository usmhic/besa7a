#!/usr/bin/env bash
# For .github/workflows/native.yml: a server with the demo account, for the simulators.
set -euo pipefail
cd "$(dirname "$0")/.."
SEED_DEMO_PASSWORD=$(openssl rand -hex 12)
echo "::add-mask::$SEED_DEMO_PASSWORD"
echo "SEED_DEMO_PASSWORD=$SEED_DEMO_PASSWORD" >> "$GITHUB_ENV"
SEED_DEMO_PASSWORD=$SEED_DEMO_PASSWORD pnpm --filter @besa7a/api seed > /dev/null
nohup pnpm --filter @besa7a/api start > "$RUNNER_TEMP/api.log" 2>&1 &
for _ in $(seq 30); do
  curl --silent --fail http://localhost:4000/healthz && exit 0
  sleep 1
done
cat "$RUNNER_TEMP/api.log"
exit 1
