#!/usr/bin/env bash
# Installs the test builds on a running emulator, checks both kinds of phone, and saves screenshots to build/shots.
set -uo pipefail
APP=com.edunest.app
RUNNER=$APP.test/androidx.test.runner.AndroidJUnitRunner
OUT=build/shots
mkdir -p "$OUT"
failed=0

run() {
    adb shell am instrument -w -e class "$APP.$1" "$RUNNER" | tee "$OUT/$1.txt"
    grep -q '^OK (' "$OUT/$1.txt" || failed=1
}

adb install -r -t app/build/outputs/apk/debug/app-debug.apk
adb install -r -t app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
adb install -r -t testapps/fakesocial/build/outputs/apk/debug/fakesocial-debug.apk

# The very first start, before anything is allowed. A new emulator is still busy, so it gets time to settle.
adb shell am start -W -n "$APP/.MainActivity"
sleep 30

adb shell appops set $APP GET_USAGE_STATS allow
adb shell appops set $APP SYSTEM_ALERT_WINDOW allow
adb shell cmd notification allow_dnd $APP
adb shell pm grant $APP android.permission.POST_NOTIFICATIONS
# YouTube would otherwise open behind its own notification prompt. It is missing on some emulator images.
adb shell pm grant com.google.android.youtube android.permission.POST_NOTIFICATIONS || true
# The first start of an app right after installing it can take longer than a test waits.
adb shell am start -W -n com.instagram.android/com.edunest.fakesocial.FakeActivity
adb shell input keyevent KEYCODE_HOME
run StudentPhoneTest

# The caller who has to wait is in the contacts, because Android treats contacts differently.
adb shell pm grant $APP android.permission.READ_CONTACTS
adb shell cmd role add-role-holder android.app.role.CALL_SCREENING $APP
adb shell content insert --uri content://com.android.contacts/raw_contacts --bind account_type:n: --bind account_name:n:
contact=$(adb shell content query --uri content://com.android.contacts/raw_contacts --projection _id | tr -d '\r' | sed -n 's/.*_id=//p' | tail -1)
adb shell content insert --uri content://com.android.contacts/data --bind "raw_contact_id:i:$contact" \
    --bind mimetype:s:vnd.android.cursor.item/phone_v2 --bind data1:s:9000000001
adb shell content query --uri content://com.android.contacts/phone_lookup/9000000001 --projection number
run CallsTest &
calls=$!
for _ in $(seq 60); do
    adb shell dumpsys activity services $APP | grep -q FocusService && break
    sleep 1
done
sleep 3
adb emu gsm call 9000000001
sleep 6
adb emu gsm cancel 9000000001
adb emu gsm call 9876511111
sleep 15
adb emu gsm cancel 9876511111
wait $calls
# "run" noted a failure in its own background shell only.
grep -q '^OK (' "$OUT/CallsTest.txt" || failed=1

adb shell dpm set-device-owner "$APP/.focus.SchoolAdminReceiver"
run SchoolPhoneTest

for shot in $(adb shell ls /data/local/tmp/ | tr -d '\r' | grep '^shot-.*png$'); do
    adb pull "/data/local/tmp/$shot" "$OUT/${shot#shot-}"
done
adb logcat -d -t 3000 > "$OUT/logcat.txt"
[ $failed = 0 ] || adb logcat -d -s EduNestTest AndroidRuntime:E
exit $failed
