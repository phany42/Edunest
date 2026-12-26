package com.edunest.app.focus

import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import com.edunest.app.MainActivity
import com.edunest.focus.FocusSession

/** For a student's own phone: notices when a locked app comes to the front and covers it. */
class OverlayAppLock(private val context: Context) : AppLock {
    private val usage = context.getSystemService(UsageStatsManager::class.java)
    private val homeScreens = InstalledApps.homeScreens(context)
    private val screen = LockScreen(context, onBackToStudy = ::openEduNest, onHome = ::openHome)

    private var inFront: String? = null
    private var checkedUntil = 0L

    /** Events up to this time were already handled by the student leaving the lock screen. */
    private var ignoreUntil = 0L

    override fun start(session: FocusSession) {
        inFront = null
        // Looks back far enough to notice a locked app that was already open.
        checkedUntil = System.currentTimeMillis() - LOOK_BACK_MS
    }

    override fun check(session: FocusSession, remainingMs: Long) {
        updateInFront()
        val app = inFront
        when {
            app != null && app in session.lockedApps -> {
                if (screen.showFor(app, remainingMs)) {
                    // Sends the locked app to the background, which also stops its sound and video.
                    openHomeBehindLock()
                }
            }
            // The lock screen stays up over the home screen until the student dismisses it, but gives way
            // to anything else, such as an incoming call.
            app != null && app !in homeScreens -> screen.hide()
            else -> screen.update(remainingMs)
        }
    }

    override fun stop(session: FocusSession) = screen.hide()

    private fun updateInFront() {
        val now = System.currentTimeMillis()
        // Keeps the lock working if the phone's clock is set back during a session.
        if (ignoreUntil > now) ignoreUntil = 0
        // Usage events can arrive slightly late, so each check overlaps the one before.
        val events = usage.queryEvents(minOf(checkedUntil - OVERLAP_MS, now - OVERLAP_MS), now + 1) ?: return
        val event = UsageEvents.Event()
        var latest = 0L
        while (events.getNextEvent(event)) {
            @Suppress("DEPRECATION") // Same value as ACTIVITY_RESUMED, which needs Android 10.
            if (event.eventType == UsageEvents.Event.MOVE_TO_FOREGROUND &&
                event.timeStamp >= latest && event.timeStamp > ignoreUntil
            ) {
                latest = event.timeStamp
                inFront = event.packageName
            }
        }
        checkedUntil = now
    }

    private fun openHomeBehindLock() {
        context.startActivity(
            Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
        )
    }

    private fun openHome() {
        openHomeBehindLock()
        dismiss()
    }

    private fun openEduNest() {
        context.startActivity(
            Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
        )
        dismiss()
    }

    private fun dismiss() {
        ignoreUntil = System.currentTimeMillis()
        inFront = null
        screen.hide()
    }

    private companion object {
        const val LOOK_BACK_MS = 60 * 60_000L
        const val OVERLAP_MS = 3_000L
    }
}
