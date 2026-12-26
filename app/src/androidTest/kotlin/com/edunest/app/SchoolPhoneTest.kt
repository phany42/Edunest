package com.edunest.app

import androidx.test.ext.junit.runners.AndroidJUnit4
import com.edunest.app.focus.ManagedAppLock
import org.junit.After
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

/** Runs on an emulator where EduNest has been made the device owner, as on a school-managed phone. */
@RunWith(AndroidJUnit4::class)
class SchoolPhoneTest {
    private val phone = Phone()

    @After
    fun tearDown() = phone.endAnyLesson()

    private fun isSuspended() =
        phone.context.packageManager.getApplicationInfo(SOCIAL_APP, 0).flags and
            android.content.pm.ApplicationInfo.FLAG_SUSPENDED != 0

    @Test
    fun androidSuspendsTheSocialAppDuringALesson() {
        assertTrue(ManagedAppLock.isAvailable(phone.context))
        assertFalse(isSuspended())

        phone.onMain { phone.focus.start("Physics") }
        assertTrue(isSuspended())
        phone.open(SOCIAL_APP)
        assertFalse(phone.sees("Endless feed", 4_000))
        phone.screenshot("school-locked")

        phone.endAnyLesson()
        assertFalse(isSuspended())
        phone.open(SOCIAL_APP)
        assertTrue(phone.sees("Endless feed"))
    }
}
