package com.edunest.app

import android.app.NotificationManager
import android.provider.Settings
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.edunest.focus.LockLevel
import com.edunest.focus.LockRules
import com.edunest.focus.Outcome
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test
import org.junit.runner.RunWith

/** Runs on an emulator with the setup permissions already allowed. */
@RunWith(AndroidJUnit4::class)
class StudentPhoneTest {
    private val phone = Phone()

    @After
    fun tearDown() {
        phone.endAnySession()
        phone.device.pressHome()
    }

    private fun startSession(ms: Long = 30 * 60_000L, level: LockLevel = LockLevel.SOCIAL_AND_GAMES) =
        phone.onMain { phone.focus.start("Maths", ms, level) }

    @Test
    fun studentStartsASessionAndSocialAppIsLocked() {
        phone.open(phone.context.packageName)
        assertTrue(phone.sees("What are you studying?"))
        phone.screenshot("home")
        phone.tap("Start studying")
        assertTrue(phone.sees("End session early"))
        phone.screenshot("session")

        phone.device.pressHome()
        phone.open(SOCIAL_APP)
        assertTrue(phone.sees("Test social app is locked"))
        phone.screenshot("locked")

        phone.tap("Go to home screen")
        assertFalse(phone.sees("Endless feed", 2_000))

        phone.open(SOCIAL_APP)
        assertTrue("Opening it a second time must lock again", phone.sees("Test social app is locked"))
        phone.tap("Back to studying")
        phone.tap("End session early")
        assertTrue(phone.sees("End this session?"))
        phone.screenshot("end")
        phone.tapExactly("End session")
        assertTrue(phone.sees("What are you studying?"))
        assertEquals(Outcome.ENDED_EARLY, phone.focus.state.value.history.first().outcome)

        phone.open(SOCIAL_APP)
        assertTrue("The app must open normally afterwards", phone.sees("Endless feed"))
        assertFalse(phone.sees("is locked", 2_000))
    }

    @Test
    fun appAlreadyOpenIsLockedWhenTheSessionStarts() {
        phone.open(SOCIAL_APP)
        assertTrue(phone.sees("Endless feed"))
        startSession()
        assertTrue(phone.sees("Test social app is locked"))
    }

    @Test
    fun youTubeStaysOpen() {
        val youTube = LockRules.YOUTUBE.first()
        assumeTrue(phone.context.packageManager.getLaunchIntentForPackage(youTube) != null)
        startSession(level = LockLevel.EVERYTHING_ELSE)
        phone.open(youTube)
        assertFalse(phone.sees("is locked", 4_000))
        assertEquals(youTube, phone.device.currentPackageName)
        phone.screenshot("youtube")
    }

    @Test
    fun settingsStayOpenEvenAtTheStrictLevel() {
        startSession(level = LockLevel.EVERYTHING_ELSE)
        phone.device.executeShellCommand("am start -a ${Settings.ACTION_SETTINGS}")
        assertFalse(phone.sees("is locked", 4_000))
    }

    @Test
    fun notificationsAreSilentOnlyDuringTheSession() {
        assertEquals(NotificationManager.INTERRUPTION_FILTER_ALL, phone.quietFilter)
        startSession()
        Thread.sleep(1_500)
        assertEquals(NotificationManager.INTERRUPTION_FILTER_PRIORITY, phone.quietFilter)
        phone.endAnySession()
        Thread.sleep(1_500)
        assertEquals(NotificationManager.INTERRUPTION_FILTER_ALL, phone.quietFilter)
    }

    @Test
    fun sessionFinishesByItself() {
        startSession(ms = 4_000)
        Thread.sleep(6_000)
        val state = phone.focus.state.value
        assertNull(state.session)
        assertEquals(Outcome.COMPLETED, state.history.first().outcome)
        phone.open(SOCIAL_APP)
        assertTrue(phone.sees("Endless feed"))
    }

    @Test
    fun turningOffThePermissionIsRecorded() {
        startSession()
        phone.device.executeShellCommand("appops set ${phone.context.packageName} SYSTEM_ALERT_WINDOW deny")
        Thread.sleep(3_000)
        val state = phone.focus.state.value
        phone.device.executeShellCommand("appops set ${phone.context.packageName} SYSTEM_ALERT_WINDOW allow")
        assertNull(state.session)
        assertEquals(Outcome.INTERRUPTED, state.history.first().outcome)
    }

    @Test
    fun appsScreenListsTheSocialAppAsLocked() {
        phone.open(phone.context.packageName)
        assertTrue(phone.sees("What are you studying?"))
        phone.tapExactly("Choose apps")
        assertTrue(phone.sees("Test social app"))
        phone.screenshot("apps")
        phone.tap("Back")
    }
}
