package com.edunest.focus

import java.time.Instant
import java.time.LocalTime
import java.time.ZoneId

/** When the daily study reminder comes. A time is written as "19:00". */
object Reminder {
    /** The next moment with this time of day, always after [nowMs]. */
    fun next(nowMs: Long, time: String, zone: ZoneId): Long {
        val now = Instant.ofEpochMilli(nowMs).atZone(zone)
        val today = now.toLocalDate().atTime(LocalTime.parse(time)).atZone(zone)
        return (if (today.isAfter(now)) today else today.plusDays(1)).toInstant().toEpochMilli()
    }

    fun isTime(text: String): Boolean = runCatching { LocalTime.parse(text) }.isSuccess
}
