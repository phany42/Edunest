#!/usr/bin/env bash
# Installs the test builds on a running emulator, checks both kinds of phone, and saves screenshots to build/shots.
set -uo pipefail
APP=com.edunest.app
RUNNER=$APP.test/androidx.test.runner.AndroidJUnitRunner
OUT=build/shots
mkdir -p "$OUT"
failed=0

# Shows the app a server on the machine that runs the emulator, when there is one.
adb reverse tcp:54321 tcp:54321

run() {
    adb shell am instrument -w -e class "$APP.$1" "$RUNNER" | tee "$OUT/$1.txt"
    grep -q '^OK (' "$OUT/$1.txt" || failed=1
}

adb install -r -t app/build/outputs/apk/debug/app-debug.apk
adb install -r -t app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
adb install -r -t testapps/fakesocial/build/outputs/apk/debug/fakesocial-debug.apk

# The setup screen, before anything is allowed.
adb shell am start -W -n "$APP/.MainActivity"
sleep 4
adb exec-out screencap -p > "$OUT/setup.png"

adb shell appops set $APP GET_USAGE_STATS allow
adb shell appops set $APP SYSTEM_ALERT_WINDOW allow
adb shell cmd notification allow_dnd $APP
adb shell pm grant $APP android.permission.POST_NOTIFICATIONS
# YouTube would otherwise open behind its own notification prompt. It is missing on some emulator images.
adb shell pm grant com.google.android.youtube android.permission.POST_NOTIFICATIONS || true
run StudentPhoneTest

adb shell dpm set-device-owner "$APP/.focus.SchoolAdminReceiver"
run SchoolPhoneTest

for shot in $(adb shell ls /data/local/tmp/ | tr -d '\r' | grep '^shot-.*png$'); do
    adb pull "/data/local/tmp/$shot" "$OUT/${shot#shot-}"
done
adb logcat -d -t 3000 > "$OUT/logcat.txt"
exit $failed
