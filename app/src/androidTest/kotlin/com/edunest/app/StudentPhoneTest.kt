package com.edunest.app

import android.app.Notification
import android.app.NotificationManager
import android.provider.Settings
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.webkit.WebViewCompat
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Assume.assumeTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TestWatcher
import org.junit.runner.Description
import org.junit.runner.RunWith

/** Runs on an emulator with the setup permissions already allowed, with the practice version of the website inside. */
@RunWith(AndroidJUnit4::class)
class StudentPhoneTest {
    private val phone = Phone()

    @get:Rule
    val pictureOfFailure = object : TestWatcher() {
        override fun failed(e: Throwable, description: Description) = phone.screenshot("failure-${description.methodName}")
    }

    @After
    fun tearDown() {
        phone.endAnyLesson()
        phone.device.pressHome()
    }

    private fun startLesson() {
        // The test runner closes the screen of the test before this one, and closing EduNest ends a lesson.
        Thread.sleep(2_000)
        phone.onMain { phone.focus.start("Maths") }
    }

    @Test
    fun openingALessonLocksTheSocialApp() {
        val browser = WebViewCompat.getCurrentWebViewPackage(phone.context)?.versionName.orEmpty()
        phone.open(phone.context.packageName)
        if (browser.substringBefore('.').toInt() < 100) {
            assertTrue(phone.sees("One update is needed"))
            return
        }
        assertTrue(phone.sees("Learning with everything else switched off", 30_000))
        phone.screenshot("landing")
        // A slow test phone can show the page a moment before it reacts to taps.
        phone.tap("Look around as a sample student")
        var tries = 0
        while (!phone.sees("Practice version", 15_000) && ++tries < 4) {
            if (phone.sees("Look around as a sample student", 500)) phone.tap("Look around as a sample student")
        }
        if (!phone.sees("Practice version")) {
            phone.screenshot("after-tap")
            fail("The sample did not open.\n${phone.describe()}")
        }
        Thread.sleep(3_000)
        phone.screenshot("home")
        assertNull("Nothing is locked outside a lesson", phone.focus.state.value.session)

        phone.tap("Start the lesson")
        assertTrue(phone.sees("Finish studying"))
        Thread.sleep(4_000) // Time for the video player, which comes from the internet.
        phone.screenshot("lesson")
        assertNotNull("The lesson locks other apps", phone.focus.state.value.session)

        phone.device.pressHome()
        phone.open(SOCIAL_APP)
        assertTrue(phone.sees("Test social app is locked"))
        phone.screenshot("locked")
        phone.tap("Go to home screen")
        assertFalse(phone.sees("Endless feed", 2_000))
        phone.open(SOCIAL_APP)
        assertTrue("Opening it a second time must lock again", phone.sees("Test social app is locked"))

        phone.tap("Back to the lesson")
        assertTrue("The student is told that they left", phone.sees("You left the lesson"))
        phone.tap("Finish studying")
        assertTrue(phone.sees("Your other apps are open again"))
        phone.screenshot("finished")
        assertNull(phone.focus.state.value.session)

        phone.open(SOCIAL_APP)
        assertTrue("The app must open normally afterwards", phone.sees("Endless feed"))
        assertFalse(phone.sees("is locked", 2_000))
    }

    @Test
    fun appAlreadyOpenIsLockedWhenTheLessonStarts() {
        phone.open(SOCIAL_APP)
        assertTrue(phone.sees("Endless feed"))
        startLesson()
        assertTrue(phone.sees("Test social app is locked"))
    }

    @Test
    fun youTubeAppIsLockedToo() {
        val youTube = "com.google.android.youtube"
        assumeTrue(phone.context.packageManager.getLaunchIntentForPackage(youTube) != null)
        startLesson()
        phone.open(youTube)
        assertTrue(phone.sees("YouTube is locked"))
    }

    @Test
    fun settingsStayOpen() {
        startLesson()
        phone.device.executeShellCommand("am start -a ${Settings.ACTION_SETTINGS}")
        assertFalse(phone.sees("is locked", 4_000))
    }

    @Test
    fun notificationsAreSilentOnlyDuringTheLesson() {
        // The lesson of an earlier test may only just have ended.
        Thread.sleep(1_500)
        assertEquals(NotificationManager.INTERRUPTION_FILTER_ALL, phone.quietFilter)
        startLesson()
        Thread.sleep(1_500)
        assertEquals(NotificationManager.INTERRUPTION_FILTER_PRIORITY, phone.quietFilter)

        // Going straight into the next lesson must not leave the phone silent for good.
        phone.endAnyLesson()
        phone.onMain { phone.focus.start("Maths") }
        phone.endAnyLesson()
        Thread.sleep(1_500)
        assertEquals(NotificationManager.INTERRUPTION_FILTER_ALL, phone.quietFilter)
    }

    @Test
    fun turningOffThePermissionEndsTheLockAndSaysSo() {
        startLesson()
        assertNotNull(phone.focus.state.value.session)
        phone.device.executeShellCommand("appops set ${phone.context.packageName} SYSTEM_ALERT_WINDOW deny")
        Thread.sleep(3_000)
        val session = phone.focus.state.value.session
        phone.device.executeShellCommand("appops set ${phone.context.packageName} SYSTEM_ALERT_WINDOW allow")
        assertNull(session)

        val message = phone.context.getString(R.string.notification_off_title)
        val sent = phone.context.getSystemService(NotificationManager::class.java).activeNotifications
            .map { it.notification.extras.getString(Notification.EXTRA_TITLE) }
        assertTrue("Notifications sent: $sent", message in sent)
        phone.device.openNotification()
        val seen = phone.sees(message)
        phone.screenshot("lock-turned-off")
        phone.device.pressBack()
        assertTrue("The notification must show in the list", seen)
    }
}
