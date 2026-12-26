package com.edunest.app

import android.app.NotificationManager
import android.content.Context
import android.os.Build
import android.os.SystemClock
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.Direction
import androidx.test.uiautomator.StaleObjectException
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.Until
import com.edunest.app.focus.FocusController
import java.util.regex.Pattern

const val SOCIAL_APP = "com.instagram.android"
const val WAIT_MS = 10_000L

/** On the landing page, on a signed-in page, and on the page that asks for a newer WebView. */
private val PAGE_LOADED = Pattern.compile("(?s).*(everything else switched off|Practice version|One update is needed).*")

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

    fun sees(text: String, timeoutMs: Long = WAIT_MS): Boolean {
        val end = SystemClock.uptimeMillis() + timeoutMs
        do {
            forgetOldScreen()
            if (device.hasObject(By.textContains(text))) return true
            Thread.sleep(250)
        } while (SystemClock.uptimeMillis() < end)
        return false
    }

    /**
     * Android keeps a copy of what is on screen for test tools. After a web page changes, that copy can stay on the
     * old page although the new one is already drawn.
     */
    private fun forgetOldScreen() {
        if (Build.VERSION.SDK_INT >= 34) instrumentation.uiAutomation.clearCache()
    }

    fun tap(text: String) {
        check(sees(text)) { "\"$text\" is not on screen" }
        // A page can be redrawn between finding the text and tapping it.
        repeat(5) {
            try {
                device.findObject(By.textContains(text))?.let {
                    it.click()
                    return
                }
            } catch (_: StaleObjectException) {
                // Found again on the next try.
            }
            Thread.sleep(500)
        }
    }

    /** Opens EduNest and waits for its first page, because loading that page ends any study time. */
    fun openEduNest() {
        open(context.packageName)
        check(device.wait(Until.hasObject(By.text(PAGE_LOADED)), 30_000)) { describe() }
        Thread.sleep(1_000)
    }

    fun hold(text: String, ms: Long) {
        check(sees(text)) { "\"$text\" is not on screen" }
        device.findObject(By.textContains(text)).click(ms)
    }

    /** Taps a button whose whole label is [text], scrolling down to it first if needed. */
    fun tapExactly(text: String) {
        val button = By.text(text)
        if (!device.wait(Until.hasObject(button), 2_000)) {
            device.findObject(By.scrollable(true))?.scrollUntil(Direction.DOWN, Until.hasObject(button))
        }
        checkNotNull(device.findObject(button)) { "\"$text\" is not on screen" }.click()
    }

    fun <T> onMain(block: () -> T): T {
        var result: Result<T>? = null
        instrumentation.runOnMainSync { result = runCatching(block) }
        return result!!.getOrThrow()
    }

    fun screenshot(name: String) {
        Thread.sleep(1_000) // The text of a web page can be found a moment before it is drawn.
        device.executeShellCommand("screencap -p /data/local/tmp/shot-$name.png")
    }

    /** The words on screen and the last messages from the web page, for explaining a failure. */
    fun describe(): String {
        val words = device.findObjects(By.pkg(context.packageName)).mapNotNull { runCatching { it.text }.getOrNull() }
        val log = device.executeShellCommand("logcat -d -t 4000").lines()
            .filter { "chromium" in it || "cr_" in it || "WebView" in it || "ANR" in it || "Skipped" in it }
        return "On screen: ${words.filter { it.isNotBlank() }}\n${log.takeLast(40).joinToString("\n")}"
    }

    /** What was going on when a test failed. */
    fun situation(): String {
        val words = device.findObjects(By.textContains("")).mapNotNull { runCatching { it.text }.getOrNull() }
        return "left ${focus.leftMs()} ms, in front ${device.currentPackageName}, on screen ${words.filter { it.isNotBlank() }.take(30)}"
    }

    fun endAnyLesson() = onMain { focus.stop() }
}
