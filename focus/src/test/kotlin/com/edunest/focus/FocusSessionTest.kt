package com.edunest.focus

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class FocusSessionTest {
    private val minute = 60_000L
    private val session = FocusSession(
        subject = "Maths",
        durationMs = 30 * minute,
        level = LockLevel.SOCIAL_AND_GAMES,
        lockedApps = emptySet(),
        startedWall = 1_000 * minute,
        startedElapsed = 50 * minute,
        bootCount = 7,
    )

    @Test
    fun `counts down and stops at zero`() {
        assertEquals(30 * minute, session.remainingMs(Instant(1_000 * minute, 50 * minute, 7)))
        assertEquals(20 * minute, session.remainingMs(Instant(1_010 * minute, 60 * minute, 7)))
        assertEquals(0, session.remainingMs(Instant(1_100 * minute, 150 * minute, 7)))
    }

    @Test
    fun `changing the phone clock does not end a session`() {
        assertEquals(25 * minute, session.remainingMs(Instant(9_999 * minute, 55 * minute, 7)))
    }

    @Test
    fun `continues after a reboot`() {
        assertEquals(18 * minute, session.remainingMs(Instant(1_012 * minute, 1 * minute, 8), 20 * minute))
    }

    @Test
    fun `clock set back across a reboot cannot extend a session`() {
        assertEquals(20 * minute, session.remainingMs(Instant(500 * minute, 1 * minute, 8), 20 * minute))
    }

    @Test
    fun `notices when the app was not running`() {
        val now = Instant(1_010 * minute, 60 * minute, 7)
        assertTrue(session.wasUnprotected(now, 29 * minute))
        assertFalse(session.wasUnprotected(now, 20 * minute + 5_000))
    }

    @Test
    fun `a reboot is not treated as an interruption`() {
        assertFalse(session.wasUnprotected(Instant(1_010 * minute, 1 * minute, 8), 29 * minute))
    }

    @Test
    fun `adds up study time since a moment`() {
        val history = listOf(
            FinishedSession("Maths", 100, 10, 30, Outcome.ENDED_EARLY),
            FinishedSession("Maths", 200, 30, 30, Outcome.COMPLETED),
        )
        assertEquals(30, history.studiedSince(200))
        assertEquals(40, history.studiedSince(0))
    }
}
