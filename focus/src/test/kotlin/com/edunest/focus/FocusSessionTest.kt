package com.edunest.focus

import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class FocusSessionTest {
    private val session = FocusSession(emptySet(), startedElapsed = 5_000, bootCount = 7)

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

    private val half = FocusSession(emptySet(), startedElapsed = 5_000, bootCount = 7, plannedMs = 30 * 60_000L)

    @Test
    fun `ends at the chosen time`() {
        assertFalse(half.isOver(5_000 + 30 * 60_000L - 1, 7))
        assertTrue(half.isOver(5_000 + 30 * 60_000L, 7))
        assertEquals(60_000L, half.leftMs(5_000 + 29 * 60_000L))
        assertEquals(0L, half.leftMs(5_000 + 31 * 60_000L))
    }

    @Test
    fun `cannot be extended past the limit`() =
        assertEquals(FocusSession.MAX_MS, half.extendedBy(FocusSession.MAX_MS).plannedMs)

    @Test
    fun `a session saved by an older version still loads`() {
        val saved = """{"subject":"Maths","lockedApps":["a"],"startedElapsed":5000,"bootCount":7}"""
        val json = Json { ignoreUnknownKeys = true }
        assertEquals(FocusSession(setOf("a"), 5_000, 7, FocusSession.MAX_MS), json.decodeFromString<FocusSession>(saved))
    }
}
