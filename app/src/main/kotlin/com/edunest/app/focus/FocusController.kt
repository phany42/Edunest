package com.edunest.app.focus

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.SystemClock
import android.provider.Settings
import androidx.core.content.ContextCompat
import com.edunest.focus.FocusSession
import com.edunest.focus.InstalledApp
import com.edunest.focus.LockRules
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

data class FocusState(
    val session: FocusSession? = null,
    val choices: Map<String, Boolean> = emptyMap(),
)

/**
 * Locks other apps while a lesson is open. The website inside the app counts the study time. This only starts and
 * ends the lock. Used from the main thread only.
 */
class FocusController(private val context: Context) {
    private val store = FocusStore(context)
    private val quiet = QuietMode(context, store)
    private var lock: AppLock? = null

    private val _state = MutableStateFlow(FocusState(store.session, store.choices))
    val state: StateFlow<FocusState> = _state.asStateFlow()

    /** Does nothing until the student has allowed the lock in Android's settings. */
    fun start(subject: String) {
        if (_state.value.session != null || !Permissions.canLock(context)) return
        val session = FocusSession(
            subject = subject,
            lockedApps = LockRules.appsToLock(
                InstalledApps.list(context),
                InstalledApps.essentials(context),
                _state.value.choices,
            ),
            startedElapsed = SystemClock.elapsedRealtime(),
            bootCount = bootCount(),
        )
        store.session = session
        _state.update { it.copy(session = session) }
        beginLock(session)
        startService()
    }

    /** Picks the lock up again after Android closed the app during a lesson, or ends it if it has run out. */
    fun resumeIfNeeded() {
        val session = _state.value.session ?: return
        if (isOver(session)) {
            stop()
        } else if (lock == null) {
            beginLock(session)
            // Android can refuse to start the service from the background. The alarm still ends the lock.
            runCatching { startService() }
        }
    }

    /** One step of a running lock. Returns false once there is nothing left to do. */
    fun tick(screenOn: Boolean): Boolean {
        val session = _state.value.session ?: return false
        if (isOver(session)) {
            stop()
            return false
        }
        if (!Permissions.lockStillWorks(context)) {
            stop()
            SessionNotifications(context).showLockTurnedOff()
            return false
        }
        if (screenOn) lock?.check(session)
        return true
    }

    fun stop() {
        val session = _state.value.session ?: return
        // After Android restarts the app there is no lock object yet, but suspended apps must still be released.
        (lock ?: ManagedAppLock(context)).stop(session)
        lock = null
        quiet.stop()
        alarms().cancel(endAlarmIntent())
        store.session = null
        _state.update { it.copy(session = null) }
        // The service notices within half a second and stops by itself.
    }

    fun choose(app: InstalledApp, locked: Boolean) {
        val choices = _state.value.choices + (app.packageName to locked)
        store.choices = choices
        _state.update { it.copy(choices = choices) }
    }

    private fun beginLock(session: FocusSession) {
        val appLock = if (ManagedAppLock.isAvailable(context)) ManagedAppLock(context) else OverlayAppLock(context)
        lock = appLock
        appLock.start(session)
        quiet.start()
        // Unlocks the apps at the limit even if the phone is asleep or the service was closed.
        alarms().setAndAllowWhileIdle(
            AlarmManager.ELAPSED_REALTIME_WAKEUP,
            session.startedElapsed + FocusSession.MAX_MS,
            endAlarmIntent(),
        )
    }

    private fun startService() =
        ContextCompat.startForegroundService(context, Intent(context, FocusService::class.java))

    private fun isOver(session: FocusSession) = session.isOver(SystemClock.elapsedRealtime(), bootCount())

    private fun bootCount() = Settings.Global.getInt(context.contentResolver, Settings.Global.BOOT_COUNT, 0)

    private fun alarms() = context.getSystemService(AlarmManager::class.java)

    private fun endAlarmIntent() = PendingIntent.getBroadcast(
        context,
        0,
        Intent(context, ResumeReceiver::class.java),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )
}
