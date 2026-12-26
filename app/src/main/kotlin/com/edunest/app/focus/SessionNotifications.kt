package com.edunest.app.focus

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.text.format.DateFormat
import androidx.core.app.NotificationCompat
import com.edunest.app.MainActivity
import com.edunest.app.R
import com.edunest.focus.HeldCall
import java.util.Date

class SessionNotifications(private val context: Context) {
    private val manager = context.getSystemService(NotificationManager::class.java)

    init {
        manager.createNotificationChannel(
            NotificationChannel(
                CHANNEL_RUNNING,
                context.getString(R.string.channel_session),
                NotificationManager.IMPORTANCE_LOW,
            ).apply { setBypassDnd(true) },
        )
        manager.createNotificationChannel(
            NotificationChannel(
                CHANNEL_TURNED_OFF,
                context.getString(R.string.channel_off),
                NotificationManager.IMPORTANCE_DEFAULT,
                // Sent just as Do Not Disturb is being switched off, which would otherwise still hide it.
            ).apply { setBypassDnd(true) },
        )
        manager.createNotificationChannel(
            NotificationChannel(
                CHANNEL_CALLS,
                context.getString(R.string.channel_calls),
                NotificationManager.IMPORTANCE_HIGH,
            ).apply {
                setBypassDnd(true)
                setSound(null, null)
            },
        )
        manager.createNotificationChannel(
            NotificationChannel(
                CHANNEL_REMINDER,
                context.getString(R.string.channel_reminder),
                NotificationManager.IMPORTANCE_DEFAULT,
            ),
        )
    }

    fun running(): Notification = base(CHANNEL_RUNNING)
        .setContentTitle(context.getString(R.string.notification_title))
        .setContentText(context.getString(R.string.notification_body))
        .setOngoing(true)
        .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
        .build()

    /** A listed number is calling during study time. Its own notification, because the phone does not ring. */
    fun showCalling(name: String) = manager.notify(
        CALLING_ID,
        base(CHANNEL_CALLS)
            .setContentTitle(context.getString(R.string.notification_calling, name))
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setAutoCancel(true)
            .setTimeoutAfter(60_000)
            .build(),
    )

    fun showHeldCalls(calls: List<HeldCall>) {
        val time = DateFormat.getTimeFormat(context)
        val lines = calls.joinToString("\n") {
            context.getString(
                R.string.notification_held_line,
                it.number.ifEmpty { context.getString(R.string.hidden_number) },
                time.format(Date(it.atMs)),
            )
        }
        manager.notify(
            HELD_ID,
            base(CHANNEL_TURNED_OFF)
                .setContentTitle(context.resources.getQuantityString(R.plurals.notification_held, calls.size, calls.size))
                .setContentText(lines.lineSequence().first())
                .setStyle(NotificationCompat.BigTextStyle().bigText(lines))
                .setAutoCancel(true)
                .build(),
        )
    }

    fun showLockTurnedOff() = manager.notify(
        TURNED_OFF_ID,
        base(CHANNEL_TURNED_OFF)
            .setContentTitle(context.getString(R.string.notification_off_title))
            .setContentText(context.getString(R.string.notification_off_body))
            .setAutoCancel(true)
            .build(),
    )

    fun showReminder() = manager.notify(
        REMINDER_ID,
        base(CHANNEL_REMINDER)
            .setContentTitle(context.getString(R.string.notification_reminder))
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setAutoCancel(true)
            .build(),
    )

    private fun base(channel: String) = NotificationCompat.Builder(context, channel)
        .setSmallIcon(R.drawable.ic_notification)
        .setColor(context.getColor(R.color.peacock))
        .setContentIntent(
            PendingIntent.getActivity(
                context,
                0,
                Intent(context, MainActivity::class.java),
                PendingIntent.FLAG_IMMUTABLE,
            ),
        )

    companion object {
        const val RUNNING_ID = 1
        private const val TURNED_OFF_ID = 2
        private const val CALLING_ID = 3
        private const val HELD_ID = 4
        private const val REMINDER_ID = 5
        private const val CHANNEL_REMINDER = "reminder"
        private const val CHANNEL_CALLS = "calls"
        private const val CHANNEL_RUNNING = "session"
        private const val CHANNEL_TURNED_OFF = "turned-off"
    }
}
