package com.edunest.app.focus

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.SystemClock
import android.provider.Settings
import android.util.Log
import androidx.core.content.ContextCompat
import com.edunest.focus.CallAction
import com.edunest.focus.CallRules
import com.edunest.focus.FocusSession
import com.edunest.focus.HeldCall
import com.edunest.focus.InstalledApp
import com.edunest.focus.LockRules
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

data class FocusState(
    val session: FocusSession? = null,
    /** Whether the last session lasted for its whole time. */
    val ranOut: Boolean = false,
    val choices: Map<String, Boolean> = emptyMap(),
    val callers: Map<String, String> = emptyMap(),
)

/**
 * Locks other apps for the time the student chose. The website inside the app counts what was studied. Used from the main thread only.
 */
class FocusController(private val context: Context) {
    private val store = FocusStore(context)
    private val quiet = QuietMode(context, store)
    private var lock: AppLock? = null

    private val _state = MutableStateFlow(FocusState(store.session, choices = store.choices, callers = store.callers))
    val state: StateFlow<FocusState> = _state.asStateFlow()

    /** Does nothing until the student has allowed the lock in Android's settings. */
    fun start(minutes: Int) {
        if (_state.value.session != null || !Permissions.canLock(context)) return
        val session = FocusSession(
            lockedApps = LockRules.appsToLock(
                InstalledApps.list(context),
                InstalledApps.essentials(context),
                _state.value.choices,
            ),
            startedElapsed = SystemClock.elapsedRealtime(),
            bootCount = bootCount(),
            plannedMs = (minutes * 60_000L).coerceIn(60_000L, FocusSession.MAX_MS),
        )
        store.session = session
        // The lock comes first, because the screen reacts to the new state at once.
        beginLock(session)
        _state.update { it.copy(session = session) }
        startService()
    }

    fun extend(minutes: Int) {
        val session = _state.value.session?.extendedBy(minutes * 60_000L) ?: return
        store.session = session
        _state.update { it.copy(session = session) }
        setEndAlarm(session)
    }

    /** 0 when the student is not in study mode. */
    fun leftMs(): Long = _state.value.session?.leftMs(SystemClock.elapsedRealtime()) ?: 0

    /** Picks the lock up again after Android closed the app while studying, or ends it if it has run out. */
    fun resumeIfNeeded() {
        val session = _state.value.session ?: return
        if (isOver(session)) {
            stop(ranOut = true)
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
            stop(ranOut = true)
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

    fun stop(ranOut: Boolean = false) {
        val session = _state.value.session ?: return
        Log.i("EduNest", "Study time ended", Throwable("Ended here"))
        // After Android restarts the app there is no lock object yet, but suspended apps must still be released.
        (lock ?: ManagedAppLock(context)).stop(session)
        lock = null
        quiet.stop()
        alarms().cancel(endAlarmIntent())
        store.session = null
        _state.update { it.copy(session = null, ranOut = ranOut) }
        val held = store.heldCalls
        if (held.isNotEmpty()) {
            store.heldCalls = emptyList()
            SessionNotifications(context).showHeldCalls(held)
        }
        // The service notices within half a second and stops by itself.
    }

    fun choose(app: InstalledApp, locked: Boolean) {
        val choices = _state.value.choices + (app.packageName to locked)
        store.choices = choices
        _state.update { it.copy(choices = choices) }
    }

    val heldCalls: List<HeldCall> get() = store.heldCalls

    fun addCaller(number: String, name: String) {
        val callers = _state.value.callers + (CallRules.key(number) to name.trim())
        if (callers.size <= CallRules.MAX_CALLERS) saveCallers(callers)
    }

    fun removeCaller(number: String) = saveCallers(_state.value.callers - CallRules.key(number))

    private fun saveCallers(callers: Map<String, String>) {
        store.callers = callers
        _state.update { it.copy(callers = callers) }
    }

    /** Decides about a call during study time, and remembers it if it has to wait. */
    fun answerFor(number: String?): CallAction {
        val now = System.currentTimeMillis()
        val action = CallRules.decide(number, _state.value.callers.keys, store.heldCalls, now)
        if (action == CallAction.HOLD) store.heldCalls += HeldCall(number.orEmpty(), now)
        return action
    }

    private fun beginLock(session: FocusSession) {
        val appLock = if (ManagedAppLock.isAvailable(context)) ManagedAppLock(context) else OverlayAppLock(context, onEnd = { stop() })
        lock = appLock
        appLock.start(session)
        quiet.start()
        setEndAlarm(session)
    }

    /** Unlocks the apps on time even if the phone is asleep or the service was closed. */
    private fun setEndAlarm(session: FocusSession) = alarms().setAndAllowWhileIdle(
        AlarmManager.ELAPSED_REALTIME_WAKEUP,
        session.startedElapsed + session.plannedMs,
        endAlarmIntent(),
    )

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
