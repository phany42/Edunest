package com.edunest.focus

import kotlinx.serialization.Serializable

/** The lock that runs while a student is in a lesson. */
@Serializable
data class FocusSession(
    val subject: String,
    val lockedApps: Set<String>,
    /** Time since the phone was switched on. Unlike the clock, it cannot be changed in Settings. */
    val startedElapsed: Long,
    val bootCount: Int,
) {
    /** A phone must never stay locked by mistake, so the lock ends after a restart and after [MAX_MS] at the latest. */
    fun isOver(elapsed: Long, bootCount: Int): Boolean =
        bootCount != this.bootCount || elapsed - startedElapsed >= MAX_MS

    companion object {
        const val MAX_MS = 3 * 60 * 60_000L
    }
}
