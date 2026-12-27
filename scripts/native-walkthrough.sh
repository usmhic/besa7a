#!/usr/bin/env bash
# For .github/workflows/native.yml: walks through the app on the simulator that is running and keeps
# the pictures in walkthrough/. Both walks run, so one problem does not hide another.
set -uo pipefail
cd "$(dirname "$0")/.."
curl --silent --show-error --fail --location --output "$RUNNER_TEMP/maestro.zip" \
  "https://github.com/mobile-dev-inc/maestro/releases/download/cli-$MAESTRO_VERSION/maestro.zip"
unzip -q "$RUNNER_TEMP/maestro.zip" -d "$RUNNER_TEMP"
mkdir -p walkthrough && cd walkthrough
# A busy emulator reports its own home screen as frozen, over the app. That is not about the app.
[ "$(uname)" = Linux ] && adb shell settings put global hide_error_dialogs 1
# Maestro can miss its first launch while a phone that just started is still busy, so it warms up first.
printf 'appId: ma.besa7a.app\n---\n- launchApp\n' > warm-up.yaml
for try in 1 2 3; do
  "$RUNNER_TEMP/maestro/bin/maestro" test --debug-output "debug-warm-up-$try" --flatten-debug-output \
    warm-up.yaml && break
  tail -n 30 "debug-warm-up-$try/maestro.log" | cut -c 1-400
  sleep 15
done
failed=0
for walk in new member; do
  # The home screen may have frozen before that setting; closing it takes its message away.
  [ "$(uname)" = Linux ] && adb shell am force-stop com.google.android.apps.nexuslauncher
  "$RUNNER_TEMP/maestro/bin/maestro" test --env PASSWORD="$SEED_DEMO_PASSWORD" \
    --debug-output "debug-$walk" --flatten-debug-output "../apps/mobile/walkthrough/$walk.yaml" || failed=1
done
# Why the app closed, if it did.
if [ "$(uname)" = Linux ]; then
  adb logcat -b crash -d | tail -n 150
else
  find ~/Library/Logs/DiagnosticReports -name '*.ips' -exec head -c 6000 {} \; 2> /dev/null
fi
# A small contact sheet in the log, for those who cannot download the artifact.
python3 -m venv "$RUNNER_TEMP/py" && "$RUNNER_TEMP/py/bin/pip" install --quiet pillow
"$RUNNER_TEMP/py/bin/python" ../scripts/contact-sheet.py . || true
exit $failed
