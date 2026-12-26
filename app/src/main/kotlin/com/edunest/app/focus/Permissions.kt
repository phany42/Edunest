package com.edunest.app.focus

import android.Manifest
import android.app.AppOpsManager
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Process
import android.provider.Settings
import androidx.core.net.toUri

enum class Access { USAGE, OVERLAY, DO_NOT_DISTURB, NOTIFICATIONS }

object Permissions {
    fun isGranted(context: Context, access: Access): Boolean = when (access) {
        Access.USAGE -> hasUsageAccess(context)
        Access.OVERLAY -> Settings.canDrawOverlays(context)
        Access.DO_NOT_DISTURB ->
            context.getSystemService(NotificationManager::class.java).isNotificationPolicyAccessGranted
        Access.NOTIFICATIONS -> Build.VERSION.SDK_INT < 33 ||
            context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
    }

    /** What a session cannot work without. A school-managed phone needs none of these to lock apps. */
    fun canLock(context: Context): Boolean = ManagedAppLock.isAvailable(context) ||
        listOf(Access.USAGE, Access.OVERLAY, Access.DO_NOT_DISTURB).all { isGranted(context, it) }

    /** True while the lock can still see and cover other apps. */
    fun lockStillWorks(context: Context): Boolean = ManagedAppLock.isAvailable(context) ||
        (isGranted(context, Access.USAGE) && isGranted(context, Access.OVERLAY))

    fun settingsIntent(context: Context, access: Access): Intent {
        val packageUri = "package:${context.packageName}".toUri()
        return when (access) {
            Access.USAGE -> Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)
            Access.OVERLAY -> Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, packageUri)
            Access.DO_NOT_DISTURB -> Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS)
            Access.NOTIFICATIONS -> Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
        }
    }

    fun appInfoIntent(context: Context) =
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, "package:${context.packageName}".toUri())

    @Suppress("DEPRECATION")
    private fun hasUsageAccess(context: Context): Boolean {
        val appOps = context.getSystemService(AppOpsManager::class.java)
        val mode = appOps.checkOpNoThrow(
            AppOpsManager.OPSTR_GET_USAGE_STATS,
            Process.myUid(),
            context.packageName,
        )
        return mode == AppOpsManager.MODE_ALLOWED
    }
}
