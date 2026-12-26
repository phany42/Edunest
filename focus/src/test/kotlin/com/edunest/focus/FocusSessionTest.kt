package com.edunest.focus

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class FocusSessionTest {
    private val session = FocusSession("Maths", emptySet(), startedElapsed = 5_000, bootCount = 7)

    @Test
    fun `runs while the lesson is open`() {
        assertFalse(session.isOver(5_000 + FocusSession.MAX_MS - 1, 7))
    }

    @Test
    fun `never locks a phone for longer than the limit`() {
        assertTrue(session.isOver(5_000 + FocusSession.MAX_MS, 7))
    }

    @Test
    fun `ends when the phone restarts`() {
        assertTrue(session.isOver(6_000, 8))
    }
}
