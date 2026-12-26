#!/usr/bin/env bash
# Checks accounts, content and progress on a running emulator, using a Supabase running on this machine.
set -uo pipefail
APP=com.edunest.app
OUT=build/shots
mkdir -p "$OUT"
adb reverse tcp:54321 tcp:54321
adb install -r -t app/build/outputs/apk/debug/app-debug.apk
adb install -r -t app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
adb shell appops set $APP GET_USAGE_STATS allow
adb shell appops set $APP SYSTEM_ALERT_WINDOW allow
adb shell cmd notification allow_dnd $APP
adb shell pm grant $APP android.permission.POST_NOTIFICATIONS
adb shell settings put secure autofill_service null
adb shell am instrument -w -e class $APP.AccountTest $APP.test/androidx.test.runner.AndroidJUnitRunner | tee "$OUT/AccountTest.txt"
adb exec-out screencap -p > "$OUT/last.png"
for shot in $(adb shell ls /data/local/tmp/ | tr -d '\r' | grep '^shot-.*png$'); do
    adb pull "/data/local/tmp/$shot" "$OUT/${shot#shot-}"
done
adb logcat -d -t 1500 | grep -E "EduNest|AndroidRuntime|TestRunner" | tail -60
grep -q '^OK (' "$OUT/AccountTest.txt"
