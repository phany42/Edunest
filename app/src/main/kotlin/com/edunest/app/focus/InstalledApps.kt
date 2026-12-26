package com.edunest.app.focus

import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.provider.AlarmClock
import android.provider.Settings
import android.provider.Telephony
import android.telecom.TelecomManager
import com.edunest.focus.InstalledApp

object InstalledApps {
    @Suppress("DEPRECATION") // FLAG_IS_GAME covers games built before app categories existed.
    fun list(context: Context): List<InstalledApp> {
        val packages = context.packageManager
        val launchable = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        // The SMS app calls itself "social", but it receives bank and login codes, so it is not locked unless chosen.
        val smsApp = Telephony.Sms.getDefaultSmsPackage(context)
        return packages.queryIntentActivities(launchable, 0)
            .map { it.activityInfo.applicationInfo }
            .distinctBy { it.packageName }
            .filter { it.packageName != context.packageName }
            .map {
                InstalledApp(
                    packageName = it.packageName,
                    label = it.loadLabel(packages).toString(),
                    isSocialOrGame = it.packageName != smsApp && (
                        it.category == ApplicationInfo.CATEGORY_SOCIAL ||
                            it.category == ApplicationInfo.CATEGORY_GAME ||
                            it.flags and ApplicationInfo.FLAG_IS_GAME != 0
                        ),
                )
            }
            .sortedBy { it.label.lowercase() }
    }

    /** EduNest itself, the home screen, Settings, the clock and every phone app, so calls always work. */
    fun essentials(context: Context): Set<String> = buildSet {
        add(context.packageName)
        addAll(homeScreens(context))
        addAll(handlers(context, Intent(Settings.ACTION_SETTINGS)))
        addAll(handlers(context, Intent(Intent.ACTION_DIAL)))
        // A ringing alarm has to be reachable, or it could not be switched off.
        addAll(handlers(context, Intent(AlarmClock.ACTION_SHOW_ALARMS)))
        context.getSystemService(TelecomManager::class.java)?.defaultDialerPackage?.let { add(it) }
    }

    /** Android's Settings app also offers a spare home screen, used only while the phone starts. */
    fun homeScreens(context: Context): Set<String> =
        handlers(context, Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)) -
            handlers(context, Intent(Settings.ACTION_SETTINGS))

    private fun handlers(context: Context, intent: Intent): Set<String> =
        context.packageManager.queryIntentActivities(intent, 0).mapTo(mutableSetOf()) { it.activityInfo.packageName }
}
