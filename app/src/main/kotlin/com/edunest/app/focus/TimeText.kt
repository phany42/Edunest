package com.edunest.app.focus

import android.content.Context
import com.edunest.app.R
import java.util.Locale

/** Time left as 24:59, or 1:04:59 for an hour or more. */
fun formatClock(ms: Long): String {
    val seconds = (ms + 999) / 1000
    val hours = seconds / 3600
    val minutes = seconds / 60 % 60
    return if (hours > 0) {
        String.format(Locale.ENGLISH, "%d:%02d:%02d", hours, minutes, seconds % 60)
    } else {
        String.format(Locale.ENGLISH, "%d:%02d", minutes, seconds % 60)
    }
}

/** A length of study time in words, such as "45 min" or "1 h 30 min". */
fun formatStudied(context: Context, ms: Long): String {
    val minutes = (ms / 60_000).toInt()
    return if (minutes >= 60) {
        context.getString(R.string.hours_minutes, minutes / 60, minutes % 60)
    } else {
        context.getString(R.string.minutes, minutes)
    }
}
