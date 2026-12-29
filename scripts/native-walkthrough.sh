#!/usr/bin/env bash
# For .github/workflows/native.yml: walks through the app on the simulator that is running and keeps
# the pictures in walkthrough/. All walks run, so one problem does not hide another.
set -uo pipefail
cd "$(dirname "$0")/.."
curl --silent --show-error --fail --location --output "$RUNNER_TEMP/maestro.zip" \
  "https://github.com/mobile-dev-inc/maestro/releases/download/cli-$MAESTRO_VERSION/maestro.zip"
unzip -q "$RUNNER_TEMP/maestro.zip" -d "$RUNNER_TEMP"
mkdir -p walkthrough && cd walkthrough
# A busy emulator reports its own home screen as frozen, over the app. That is not about the app.
[ "$(uname)" = Linux ] && adb shell settings put global hide_error_dialogs 1
# A simulator that has just started keeps the Mac busy for minutes, and then no app answers a tap in time.
settle() {
  [ "$(uname)" = Linux ] && return
  for _ in $(seq 20); do
    load=$(sysctl -n vm.loadavg | awk '{ print int($2) }')
    [ "$load" -lt 8 ] && break
    sleep 15
  done
  echo "The Mac's load is $load."
}
# Maestro can miss its first launch while a phone that just started is still busy, so it warms up first.
printf 'appId: ma.besa7a.app\n---\n- launchApp\n' > warm-up.yaml
settle
for try in 1 2 3; do
  "$RUNNER_TEMP/maestro/bin/maestro" ${DEVICE:+--device "$DEVICE"} test --debug-output "debug-warm-up-$try" --flatten-debug-output \
    warm-up.yaml && break
  tail -n 30 "debug-warm-up-$try/maestro.log" | cut -c 1-400
  sleep 15
done
failed=0
walk() { # name, file, extra options of maestro
  if [ "$(uname)" = Linux ]; then
    # A busy emulator can drop its connection for a moment, and with it the way to the server.
    timeout 60 adb wait-for-device
    adb reverse tcp:4000 tcp:4000 > /dev/null
    # The home screen may have frozen before that setting; closing it takes its message away.
    adb shell am force-stop com.google.android.apps.nexuslauncher
  fi
  "$RUNNER_TEMP/maestro/bin/maestro" ${DEVICE:+--device "$DEVICE"} test --env PASSWORD="$SEED_DEMO_PASSWORD" \
    --debug-output "$PWD/debug-$1" --flatten-debug-output "${@:3}" "../apps/mobile/walkthrough/$2.yaml" && return
  tail -n 30 "$PWD/debug-$1/maestro.log" | cut -c 1-400
  # The connection to the emulator broke, which says nothing about the app: again from the start, twice at most.
  if [ "${again:-0}" -lt 2 ] && grep -q 'device offline' "$PWD/debug-$1/maestro.log"; then
    sleep 5
    again=$((${again:-0} + 1)) walk "$@"
    return
  fi
  failed=1
}
walk new new
walk member member
# The same screens on other sizes: a small phone, a phone on its side, and a tablet both ways up.
if [ "$(uname)" = Linux ]; then
  size() { # name, pixels, density, night
    adb shell wm size "$2" && adb shell wm density "$3" && adb shell cmd uimode night "$4" && sleep 5
    walk "$1" sizes --env NAME="$1" --env ORIENTATION=
  }
  size small 720x1280 320 no
  size side 2400x1080 420 yes
  size tablet 1600x2560 320 yes
  size wide 2560x1600 320 no
  adb shell wm size reset && adb shell wm density reset && adb shell cmd uimode night no
elif [ -n "${TABLET:-}" ]; then
  walk side sizes --env NAME=side --env ORIENTATION=landscape
  # One simulator at a time: two make the Mac crawl.
  xcrun simctl shutdown "$DEVICE"
  xcrun simctl boot "$TABLET" && xcrun simctl bootstatus "$TABLET" && xcrun simctl install "$TABLET" "$APP"
  settle
  xcrun simctl ui "$TABLET" appearance dark
  for way in portrait landscape; do
    DEVICE=$TABLET walk "ipad-$way" sizes --env NAME="ipad-$way" --env ORIENTATION="$way"
  done
fi
# What the server said, and whether it is still there.
curl --silent --show-error --max-time 5 http://localhost:4000/healthz && echo
grep -vE '"level":(10|20|30)' "$RUNNER_TEMP/api.log" | tail -n 40 | cut -c 1-300
tail -n 15 "$RUNNER_TEMP/api.log" | cut -c 1-300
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
