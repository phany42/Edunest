package com.edunest.focus

import kotlinx.serialization.Serializable

/** The lock that runs for the time a student chose to study. */
@Serializable
data class FocusSession(
    val lockedApps: Set<String>,
    /** Time since the phone was switched on. Unlike the clock, it cannot be changed in Settings. */
    val startedElapsed: Long,
    val bootCount: Int,
    val plannedMs: Long = MAX_MS,
) {
    /** A phone must never stay locked by mistake, so the lock also ends after a restart. */
    fun isOver(elapsed: Long, bootCount: Int): Boolean = bootCount != this.bootCount || leftMs(elapsed) == 0L

    fun leftMs(elapsed: Long): Long = (startedElapsed + plannedMs - elapsed).coerceAtLeast(0)

    fun extendedBy(ms: Long): FocusSession = copy(plannedMs = (plannedMs + ms).coerceAtMost(MAX_MS))

    companion object {
        const val MAX_MS = 3 * 60 * 60_000L
    }
}
