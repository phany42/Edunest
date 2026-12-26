package com.edunest.focus

import java.time.LocalDateTime
import java.time.ZoneId
import org.junit.Assert.assertEquals
import org.junit.Test

class ReminderTest {
    private val india = ZoneId.of("Asia/Kolkata")
    private fun at(text: String, zone: ZoneId = india) = LocalDateTime.parse(text).atZone(zone).toInstant().toEpochMilli()

    @Test
    fun `later today when the time is still to come`() {
        assertEquals(at("2026-12-26T19:00"), Reminder.next(at("2026-12-26T18:00"), "19:00", india))
    }

    @Test
    fun `tomorrow once the time has come`() {
        assertEquals(at("2026-12-27T19:00"), Reminder.next(at("2026-12-26T19:00"), "19:00", india))
        assertEquals(at("2027-01-01T06:30"), Reminder.next(at("2026-12-31T21:00"), "06:30", india))
    }

    @Test
    fun `stays at the same time of day when the clocks change`() {
        val london = ZoneId.of("Europe/London")
        assertEquals(at("2026-03-29T19:00", london), Reminder.next(at("2026-03-28T20:00", london), "19:00", london))
    }

    @Test
    fun `only a real time of day is accepted`() {
        assertEquals(listOf(true, true, false, false, false), listOf("00:00", "19:05", "", "25:00", "7pm").map(Reminder::isTime))
    }
}
