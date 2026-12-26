package com.edunest.app.focus

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.SystemClock
import android.provider.Settings
import androidx.core.content.ContextCompat
import com.edunest.focus.FinishedSession
import com.edunest.focus.FocusSession
import com.edunest.focus.InstalledApp
import com.edunest.focus.Instant
import com.edunest.focus.LockLevel
import com.edunest.focus.LockRules
import com.edunest.focus.Outcome
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

data class FocusState(
    val session: FocusSession? = null,
    val remainingMs: Long = 0,
    val history: List<FinishedSession> = emptyList(),
    val choices: Map<String, Boolean> = emptyMap(),
)

/** Starts, runs and ends study sessions. Used from the main thread only. */
class FocusController(
    private val context: Context,
    private val signedInStudent: () -> String?,
    private val onFinished: () -> Unit,
) {
    private val store = FocusStore(context)
    private val quiet = QuietMode(context, store)
    private var lock: AppLock? = null

    private val _state = MutableStateFlow(
        FocusState(store.session, store.remainingMs, store.history, store.choices),
    )
    val state: StateFlow<FocusState> = _state.asStateFlow()

    fun start(subject: String, durationMs: Long, level: LockLevel) {
        if (_state.value.session != null || !Permissions.canLock(context)) return
        val now = now()
        val session = FocusSession(
            subject = subject,
            durationMs = durationMs,
            level = level,
            lockedApps = LockRules.appsToLock(
                level,
                InstalledApps.list(context),
                InstalledApps.essentials(context),
                _state.value.choices,
            ),
            startedWall = now.wall,
            startedElapsed = now.elapsed,
            bootCount = now.bootCount,
        )
        store.session = session
        store.remainingMs = durationMs
        _state.update { it.copy(session = session, remainingMs = durationMs) }
        beginLock(session)
        startService()
    }

    /** Picks a session up again after a reboot or after Android closed the app, or ends it if its time is up. */
    fun resumeIfNeeded() {
        val session = _state.value.session ?: return
        if (lock != null) return
        val now = now()
        val remaining = session.remainingMs(now, store.remainingMs)
        when {
            session.wasUnprotected(now, store.remainingMs) ->
                finish(Outcome.INTERRUPTED, studiedMs = session.durationMs - store.remainingMs)
            remaining == 0L -> finish(Outcome.COMPLETED)
            else -> {
                beginLock(session)
                // Android can refuse to start the service from the background. The alarm still ends the session.
                runCatching { startService() }
            }
        }
    }

    /** Called when the student opens EduNest, in case Android would not start the service from the background. */
    fun onAppOpened() {
        resumeIfNeeded()
        if (_state.value.session != null) startService()
    }

    /** One step of a running session. Returns false once there is no session left to run. */
    fun tick(screenOn: Boolean): Boolean {
        val session = _state.value.session ?: return false
        val remaining = session.remainingMs(now(), store.remainingMs)
        if (remaining == 0L) {
            finish(Outcome.COMPLETED)
            return false
        }
        if (!Permissions.lockStillWorks(context)) {
            finish(Outcome.INTERRUPTED)
            return false
        }
        if (store.remainingMs - remaining >= SAVE_EVERY_MS) store.remainingMs = remaining
        _state.update { it.copy(remainingMs = remaining) }
        if (screenOn) lock?.check(session, remaining)
        return true
    }

    fun endEarly() = finish(Outcome.ENDED_EARLY)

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
        setEndAlarm(session)
    }

    private fun finish(outcome: Outcome, studiedMs: Long? = null) {
        val session = _state.value.session ?: return
        val remaining = session.remainingMs(now(), store.remainingMs)
        val finished = FinishedSession(
            subject = session.subject,
            startedWall = session.startedWall,
            studiedMs = studiedMs ?: (session.durationMs - remaining),
            plannedMs = session.durationMs,
            outcome = outcome,
            studentId = signedInStudent(),
        )
        val history = (listOf(finished) + _state.value.history).take(MAX_HISTORY)
        // After Android restarts the app there is no lock object yet, but suspended apps must still be released.
        (lock ?: ManagedAppLock(context)).stop(session)
        lock = null
        quiet.stop()
        alarms().cancel(endAlarmIntent())
        store.history = history
        store.session = null
        store.remainingMs = 0
        _state.update { it.copy(session = null, remainingMs = 0, history = history) }
        context.stopService(Intent(context, FocusService::class.java))
        SessionNotifications(context).showFinished(finished)
        onFinished()
    }

    fun markUploaded(sessionId: String) {
        val history = _state.value.history.map { if (it.id == sessionId) it.copy(uploaded = true) else it }
        store.history = history
        _state.update { it.copy(history = history) }
    }

    private fun startService() =
        ContextCompat.startForegroundService(context, Intent(context, FocusService::class.java))

    /** Makes sure apps unlock on time even if the phone is asleep or the service was closed. */
    private fun setEndAlarm(session: FocusSession) {
        val remaining = session.remainingMs(now(), store.remainingMs)
        alarms().setAndAllowWhileIdle(
            AlarmManager.ELAPSED_REALTIME_WAKEUP,
            SystemClock.elapsedRealtime() + remaining,
            endAlarmIntent(),
        )
    }

    private fun alarms() = context.getSystemService(AlarmManager::class.java)

    private fun endAlarmIntent() = PendingIntent.getBroadcast(
        context,
        0,
        Intent(context, ResumeReceiver::class.java),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )

    private fun now() = Instant(
        wall = System.currentTimeMillis(),
        elapsed = SystemClock.elapsedRealtime(),
        bootCount = Settings.Global.getInt(context.contentResolver, Settings.Global.BOOT_COUNT, 0),
    )

    private companion object {
        const val SAVE_EVERY_MS = 10_000L
        const val MAX_HISTORY = 500
    }
}
