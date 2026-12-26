package com.edunest.app.focus

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat
import com.edunest.app.MainActivity
import com.edunest.app.R
import com.edunest.focus.FinishedSession
import com.edunest.focus.Outcome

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
                CHANNEL_FINISHED,
                context.getString(R.string.channel_finished),
                NotificationManager.IMPORTANCE_DEFAULT,
            ),
        )
    }

    fun running(subject: String, remainingMs: Long): Notification = base(CHANNEL_RUNNING)
        .setContentTitle(context.getString(R.string.notification_title, subject))
        .setOngoing(true)
        .setUsesChronometer(true)
        .setChronometerCountDown(true)
        .setWhen(System.currentTimeMillis() + remainingMs)
        .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
        .build()

    fun showFinished(session: FinishedSession) {
        val (title, body) = when (session.outcome) {
            Outcome.ENDED_EARLY -> return
            Outcome.COMPLETED -> context.getString(R.string.notification_done_title) to context.getString(
                R.string.notification_done_body,
                session.subject,
                formatStudied(context, session.studiedMs),
            )
            Outcome.INTERRUPTED -> context.getString(R.string.notification_interrupted_title) to
                context.getString(R.string.notification_interrupted_body, session.subject)
        }
        manager.notify(
            FINISHED_ID,
            base(CHANNEL_FINISHED).setContentTitle(title).setContentText(body).setAutoCancel(true).build(),
        )
    }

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
        private const val FINISHED_ID = 2
        private const val CHANNEL_RUNNING = "session"
        private const val CHANNEL_FINISHED = "finished"
    }
}
