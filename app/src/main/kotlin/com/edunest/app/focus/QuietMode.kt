package com.edunest.app.focus

import android.app.NotificationManager
import android.app.NotificationManager.Policy
import android.content.Context
import android.os.Build
import android.os.SystemClock

/** Hides notifications during a lesson. Calls, alarms and the sound of the lesson still work. */
class QuietMode(context: Context, private val store: FocusStore) {
    private val notifications = context.getSystemService(NotificationManager::class.java)

    /** The setting that was put back last, and when. Android takes a moment to apply it. */
    private var restored: Pair<String, Long>? = null

    fun start() {
        if (!notifications.isNotificationPolicyAccessGranted) return
        // From Android 15 the system keeps EduNest's rule apart from the student's own settings.
        // Before that it is one shared setting, so the student's version is saved and put back.
        if (Build.VERSION.SDK_INT < 35 && store.savedDnd == null) {
            // A lesson opened right after another would otherwise save EduNest's own setting as the student's.
            store.savedDnd = restored?.takeIf { SystemClock.elapsedRealtime() - it.second < SETTLE_MS }?.first
                ?: currentSetting()
        }
        notifications.notificationPolicy = studyPolicy()
        notifications.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_PRIORITY)
    }

    private fun currentSetting(): String {
        val old = notifications.notificationPolicy
        return listOf(
            notifications.currentInterruptionFilter,
            old.priorityCategories,
            old.priorityCallSenders,
            old.priorityMessageSenders,
            old.suppressedVisualEffects,
        ).joinToString(",")
    }

    fun stop() {
        if (!notifications.isNotificationPolicyAccessGranted) return
        val saved = store.savedDnd?.split(",")?.map { it.toInt() }
        if (saved != null) {
            notifications.notificationPolicy = Policy(saved[1], saved[2], saved[3], saved[4])
            notifications.setInterruptionFilter(saved[0])
            restored = store.savedDnd!! to SystemClock.elapsedRealtime()
            store.savedDnd = null
        } else {
            notifications.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_ALL)
        }
    }

    private fun studyPolicy(): Policy {
        var categories = Policy.PRIORITY_CATEGORY_CALLS or Policy.PRIORITY_CATEGORY_REPEAT_CALLERS
        @Suppress("DEPRECATION")
        var hidden = Policy.SUPPRESSED_EFFECT_SCREEN_ON or Policy.SUPPRESSED_EFFECT_SCREEN_OFF
        if (Build.VERSION.SDK_INT >= 28) {
            categories = categories or Policy.PRIORITY_CATEGORY_ALARMS or Policy.PRIORITY_CATEGORY_MEDIA
            hidden = Policy.SUPPRESSED_EFFECT_PEEK or Policy.SUPPRESSED_EFFECT_STATUS_BAR or
                Policy.SUPPRESSED_EFFECT_BADGE or Policy.SUPPRESSED_EFFECT_AMBIENT or
                Policy.SUPPRESSED_EFFECT_LIGHTS or Policy.SUPPRESSED_EFFECT_NOTIFICATION_LIST
        }
        return Policy(categories, Policy.PRIORITY_SENDERS_ANY, Policy.PRIORITY_SENDERS_ANY, hidden)
    }

    private companion object {
        const val SETTLE_MS = 10_000L
    }
}
