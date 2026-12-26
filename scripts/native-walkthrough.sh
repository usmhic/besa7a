#!/usr/bin/env bash
# For .github/workflows/native.yml: walks through the app on the simulator that is running and keeps
# the pictures in walkthrough/. Both walks run, so one problem does not hide another.
set -uo pipefail
cd "$(dirname "$0")/.."
curl --silent --show-error --fail --location --output "$RUNNER_TEMP/maestro.zip" \
  "https://github.com/mobile-dev-inc/maestro/releases/download/cli-$MAESTRO_VERSION/maestro.zip"
unzip -q "$RUNNER_TEMP/maestro.zip" -d "$RUNNER_TEMP"
mkdir -p walkthrough && cd walkthrough
failed=0
for walk in new member; do
  "$RUNNER_TEMP/maestro/bin/maestro" test --env PASSWORD="$SEED_DEMO_PASSWORD" \
    --debug-output "debug-$walk" --flatten-debug-output "../apps/mobile/walkthrough/$walk.yaml" || failed=1
done
exit $failed
