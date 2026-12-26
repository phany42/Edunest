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

/** Keeps the lock working while the student is outside EduNest with a lesson still open. */
class FocusService : Service() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private var loop: Job? = null
    private var lastStart = 0
    private val focus get() = (application as EduNestApp).focus

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        ServiceCompat.startForeground(
            this,
            SessionNotifications.RUNNING_ID,
            SessionNotifications(this).running(focus.state.value.session?.subject.orEmpty()),
            if (Build.VERSION.SDK_INT >= 34) ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE else 0,
        )
        lastStart = startId
        if (loop == null) {
            val power = getSystemService(PowerManager::class.java)
            loop = scope.launch {
                while (focus.tick(power.isInteractive)) delay(CHECK_EVERY_MS)
                loop = null
                stopSelf(lastStart)
            }
        }
        return START_STICKY
    }

    /** Swiping EduNest away closes the lesson, so the other apps open again. */
    override fun onTaskRemoved(rootIntent: Intent?) = focus.stop()

    override fun onDestroy() = scope.cancel()

    override fun onBind(intent: Intent?): IBinder? = null

    private companion object {
        const val CHECK_EVERY_MS = 500L
    }
}

/** Runs after a reboot, after an app update, and when the lock reaches its time limit. */
class ResumeReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        (context.applicationContext as EduNestApp).focus.resumeIfNeeded()
    }
}
