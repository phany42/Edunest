package com.edunest.app.focus

import android.app.admin.DeviceAdminReceiver
import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.os.Build
import com.edunest.focus.FocusSession

class SchoolAdminReceiver : DeviceAdminReceiver()

/**
 * For phones a school has enrolled: Android itself suspends the apps, so their icons are greyed out,
 * they cannot be opened and their notifications are hidden. EduNest also stays on screen, see MainActivity.
 */
class ManagedAppLock(private val context: Context) : AppLock {
    private val policy = context.getSystemService(DevicePolicyManager::class.java)
    private val admin = ComponentName(context, SchoolAdminReceiver::class.java)

    override fun start(session: FocusSession) {
        setSuspended(session, true)
        if (!isAvailable(context)) return
        val installed = InstalledApps.list(context).map { it.packageName }.toSet()
        val allowed = installed - session.lockedApps + InstalledApps.essentials(context) - InstalledApps.homeScreens(context)
        // The list stays after study time, because Android closes apps that are taken off it. It does nothing by itself.
        policy.setLockTaskPackages(admin, allowed.toTypedArray())
        if (Build.VERSION.SDK_INT >= 28) {
            policy.setLockTaskFeatures(admin, DevicePolicyManager.LOCK_TASK_FEATURE_GLOBAL_ACTIONS)
        }
    }

    override fun check(session: FocusSession) = Unit

    override fun stop(session: FocusSession) = setSuspended(session, false)

    private fun setSuspended(session: FocusSession, suspended: Boolean) {
        if (isAvailable(context)) {
            policy.setPackagesSuspended(admin, session.lockedApps.toTypedArray(), suspended)
        }
    }

    companion object {
        fun isAvailable(context: Context): Boolean =
            context.getSystemService(DevicePolicyManager::class.java).isDeviceOwnerApp(context.packageName)
    }
}
