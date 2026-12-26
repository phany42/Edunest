package com.edunest.app.focus

import android.app.admin.DeviceAdminReceiver
import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import com.edunest.focus.FocusSession

class SchoolAdminReceiver : DeviceAdminReceiver()

/**
 * For phones a school has enrolled: Android itself suspends the apps, so their icons are greyed out,
 * they cannot be opened and their notifications are hidden.
 */
class ManagedAppLock(private val context: Context) : AppLock {
    private val policy = context.getSystemService(DevicePolicyManager::class.java)
    private val admin = ComponentName(context, SchoolAdminReceiver::class.java)

    override fun start(session: FocusSession) = setSuspended(session, true)

    override fun check(session: FocusSession, remainingMs: Long) = Unit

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
