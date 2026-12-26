package com.edunest.app

import android.app.NotificationManager
import android.content.Context
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.Until
import com.edunest.app.focus.FocusController

const val SOCIAL_APP = "com.instagram.android"
const val WAIT_MS = 10_000L

/** Helpers for driving the emulator like a student would. */
class Phone {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()
    val context: Context = instrumentation.targetContext
    val device: UiDevice = UiDevice.getInstance(instrumentation)
    val focus: FocusController get() = (context.applicationContext as EduNestApp).focus
    val quietFilter: Int
        get() = context.getSystemService(NotificationManager::class.java).currentInterruptionFilter

    fun open(packageName: String) {
        device.executeShellCommand("monkey -p $packageName -c android.intent.category.LAUNCHER 1")
    }

    fun sees(text: String, timeoutMs: Long = WAIT_MS): Boolean =
        device.wait(Until.hasObject(By.textContains(text)), timeoutMs) == true

    fun tap(text: String) {
        check(sees(text)) { "\"$text\" is not on screen" }
        device.findObject(By.textContains(text)).click()
    }

    fun <T> onMain(block: () -> T): T {
        var result: Result<T>? = null
        instrumentation.runOnMainSync { result = runCatching(block) }
        return result!!.getOrThrow()
    }

    fun screenshot(name: String) {
        device.waitForIdle(1_000)
        device.executeShellCommand("screencap -p /data/local/tmp/shot-$name.png")
    }

    fun endAnySession() = onMain { if (focus.state.value.session != null) focus.endEarly() }
}
