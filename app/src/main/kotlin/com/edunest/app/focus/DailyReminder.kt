package com.edunest.app.focus

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.edunest.app.EduNestApp
import com.edunest.focus.Reminder
import java.time.ZoneId

/**
 * Reminds the student to study at the time they chose. Android may bring it some minutes late, which saves battery and
 * needs no permission for exact alarms.
 */
class DailyReminder(private val context: Context) {
    private val store = FocusStore(context)

    /** "19:00", or empty when there is no reminder. */
    val time: String get() = store.reminder

    fun set(time: String) {
        if (time.isNotEmpty() && !Reminder.isTime(time)) return
        store.reminder = time
        schedule()
    }

    /** Also needed after a restart, because Android then forgets every alarm. */
    fun schedule() {
        val alarms = context.getSystemService(AlarmManager::class.java)
        val intent = PendingIntent.getBroadcast(
            context,
            0,
            Intent(context, ReminderReceiver::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        if (time.isEmpty()) return alarms.cancel(intent)
        val next = Reminder.next(System.currentTimeMillis(), time, ZoneId.systemDefault())
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, intent)
    }
}

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val reminder = DailyReminder(context)
        if (reminder.time.isEmpty()) return
        // Someone who is studying already does not need to be told.
        val studying = (context.applicationContext as EduNestApp).focus.leftMs() > 0
        if (!studying) SessionNotifications(context).showReminder()
        reminder.schedule()
    }
}
