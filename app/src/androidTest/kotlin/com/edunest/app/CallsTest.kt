package com.edunest.app

import android.app.Notification
import android.app.NotificationManager
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

/** scripts/emulator-test.sh rings the emulator from both numbers once study time is on. */
@RunWith(AndroidJUnit4::class)
class CallsTest {
    private val phone = Phone()
    private val titles
        get() = phone.context.getSystemService(NotificationManager::class.java).activeNotifications
            .map { it.notification.extras.getCharSequence(Notification.EXTRA_TITLE).toString() }

    private fun waitForNotification(title: String) {
        val end = System.currentTimeMillis() + 90_000
        while (title !in titles && System.currentTimeMillis() < end) Thread.sleep(500)
        assertTrue("Notifications shown: $titles", title in titles)
    }

    @After
    fun tearDown() {
        phone.endAnyLesson()
        phone.onMain { phone.focus.removeCaller(AMMA) }
    }

    @Test
    fun onlyListedCallsShow() {
        phone.onMain {
            phone.focus.addCaller(AMMA, "Amma")
            phone.focus.start(30)
        }
        waitForNotification("Amma is calling")
        phone.screenshot("listed-call")
        // The other number is in the phone's contacts, which must not be enough to get through.
        assertEquals(listOf("9000000001"), phone.focus.heldCalls.map { it.number.takeLast(10) })

        phone.endAnyLesson()
        waitForNotification("1 call while you studied")
        assertTrue(phone.focus.heldCalls.isEmpty())
    }

    private companion object {
        const val AMMA = "9876511111"
    }
}
