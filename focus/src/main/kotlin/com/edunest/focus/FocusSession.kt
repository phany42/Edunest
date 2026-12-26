package com.edunest.focus

import kotlinx.serialization.Serializable
import java.util.UUID

@Serializable
enum class LockLevel { SOCIAL_AND_GAMES, EVERYTHING_ELSE }

@Serializable
enum class Outcome {
    COMPLETED,

    /** The student chose to stop before the time was up. */
    ENDED_EARLY,

    /** The lock stopped working, for example because a permission was turned off. */
    INTERRUPTED,
}

/** The three clocks a session needs. [elapsed] cannot be changed in Settings, but restarts at zero on reboot. */
data class Instant(val wall: Long, val elapsed: Long, val bootCount: Int)

@Serializable
data class FocusSession(
    val subject: String,
    val durationMs: Long,
    val level: LockLevel,
    val lockedApps: Set<String>,
    val startedWall: Long,
    val startedElapsed: Long,
    val bootCount: Int,
) {
    /**
     * Time left. Within one boot this ignores the wall clock, so changing the phone's time has no effect.
     * After a reboot only the wall clock is left, so the result is capped at [lastRemainingMs], the last
     * value saved before the reboot. A clock set backwards can therefore never make a session longer.
     */
    fun remainingMs(now: Instant, lastRemainingMs: Long = durationMs): Long {
        val left = if (now.bootCount == bootCount) {
            durationMs - (now.elapsed - startedElapsed)
        } else {
            minOf(startedWall + durationMs - now.wall, lastRemainingMs)
        }
        return left.coerceIn(0, durationMs)
    }

    /**
     * True when the app was not running for longer than [MAX_GAP_MS] during a session, so nothing was locked.
     * Time spent switched off or rebooting does not count.
     */
    fun wasUnprotected(now: Instant, lastRemainingMs: Long): Boolean =
        now.bootCount == bootCount && lastRemainingMs - remainingMs(now, lastRemainingMs) > MAX_GAP_MS

    companion object {
        const val MAX_GAP_MS = 2 * 60_000L
    }
}

@Serializable
data class FinishedSession(
    val subject: String,
    val startedWall: Long,
    val studiedMs: Long,
    val plannedMs: Long,
    val outcome: Outcome,
    val id: String = UUID.randomUUID().toString(),
    /** The signed-in student this session belongs to, or null if it was done without an account. */
    val studentId: String? = null,
    val uploaded: Boolean = false,
)

/** Study time from sessions that started at or after [sinceWall]. */
fun List<FinishedSession>.studiedSince(sinceWall: Long): Long =
    filter { it.startedWall >= sinceWall }.sumOf { it.studiedMs }
