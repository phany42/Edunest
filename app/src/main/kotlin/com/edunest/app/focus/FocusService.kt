package com.edunest.app.focus

import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.ServiceCompat
import com.edunest.app.EduNestApp
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** Keeps a session running while the student is outside EduNest. */
class FocusService : Service() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private var loop: Job? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val focus = (application as EduNestApp).focus
        val notifications = SessionNotifications(this)
        val state = focus.state.value
        ServiceCompat.startForeground(
            this,
            SessionNotifications.RUNNING_ID,
            notifications.running(state.session?.subject.orEmpty(), state.remainingMs),
            if (Build.VERSION.SDK_INT >= 34) ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE else 0,
        )
        if (loop == null) {
            val power = getSystemService(PowerManager::class.java)
            loop = scope.launch {
                while (focus.tick(power.isInteractive)) delay(CHECK_EVERY_MS)
                stopSelf()
            }
        }
        return START_STICKY
    }

    override fun onDestroy() = scope.cancel()

    override fun onBind(intent: Intent?): IBinder? = null

    private companion object {
        const val CHECK_EVERY_MS = 500L
    }
}

/** Runs after a reboot, after an app update, and when a session's time is up. */
class ResumeReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val focus = (context.applicationContext as EduNestApp).focus
        focus.resumeIfNeeded()
        focus.tick(screenOn = false)
    }
}
