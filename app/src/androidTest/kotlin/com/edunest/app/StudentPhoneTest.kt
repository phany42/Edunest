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

private const val COVER = "Study time is on"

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
        phone.onMain { phone.focus.start(30) }
    }

    @Test
    fun theHomeScreenIsCovered() {
        phone.openEduNest()
        startLesson()
        phone.device.pressHome()
        assertTrue(phone.sees(COVER))
        assertTrue(phone.sees("30 minutes left"))
        phone.tap("Back to studying")
        Thread.sleep(3_000)
        assertFalse(phone.sees(COVER, 1_000))
        assertEquals(phone.context.packageName, phone.device.currentPackageName)
        assertTrue("Study time goes on", phone.focus.leftMs() > 0)
    }

    @Test
    fun holdingEndsStudyTime() {
        startLesson()
        phone.hold("Hold to end study time", 3_500)
        Thread.sleep(1_000)
        assertEquals(0L, phone.focus.leftMs())
        phone.open(SOCIAL_APP)
        assertTrue(phone.sees("Endless feed"))
    }

    @Test
    fun aShortTapDoesNotEndIt() {
        startLesson()
        phone.tap("Hold to end study time")
        Thread.sleep(3_500)
        assertTrue(phone.focus.leftMs() > 0)
        assertTrue(phone.sees(COVER))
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

        phone.open(SOCIAL_APP)
        assertTrue(phone.sees(COVER))
        phone.screenshot("locked")
        assertFalse(phone.sees("Endless feed", 2_000))
        phone.open(SOCIAL_APP)
        assertFalse("Opening it a second time must lock again", phone.sees("Endless feed", 4_000))

        phone.tap("Back to studying")
        assertTrue("The student is told that they left", phone.sees("You left the lesson"))
        phone.tap("Finish studying")
        assertTrue(phone.sees("Your other apps are open again"))
        phone.screenshot("finished")
        assertNull(phone.focus.state.value.session)

        phone.open(SOCIAL_APP)
        assertTrue("The app must open normally afterwards", phone.sees("Endless feed"))
        assertFalse(phone.sees(COVER, 2_000))
    }

    @Test
    fun appAlreadyOpenIsLockedWhenTheLessonStarts() {
        phone.open(SOCIAL_APP)
        assertTrue(phone.sees("Endless feed"))
        startLesson()
        assertTrue(phone.sees(COVER))
    }

    @Test
    fun youTubeAppIsLockedToo() {
        val youTube = "com.google.android.youtube"
        assumeTrue(phone.context.packageManager.getLaunchIntentForPackage(youTube) != null)
        startLesson()
        // Settings is never covered, so the cover that shows next is the one for YouTube.
        openSettings()
        Thread.sleep(2_000)
        assertFalse(phone.sees(COVER, 1_000))
        phone.open(youTube)
        assertTrue(phone.sees(COVER))
    }

    @Test
    fun settingsStayOpen() {
        startLesson()
        openSettings()
        Thread.sleep(2_000)
        assertFalse(phone.sees(COVER, 4_000))
        assertTrue(phone.focus.leftMs() > 0)
    }

    private fun openSettings() = phone.device.executeShellCommand("am start -a ${Settings.ACTION_SETTINGS}")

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
        phone.onMain { phone.focus.start(30) }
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
