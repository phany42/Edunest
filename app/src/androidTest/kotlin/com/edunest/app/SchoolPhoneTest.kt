package com.edunest.app

import androidx.test.ext.junit.runners.AndroidJUnit4
import com.edunest.app.focus.ManagedAppLock
import com.edunest.focus.LockLevel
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
    fun tearDown() = phone.endAnySession()

    private fun isSuspended() =
        phone.context.packageManager.getApplicationInfo(SOCIAL_APP, 0).flags and
            android.content.pm.ApplicationInfo.FLAG_SUSPENDED != 0

    @Test
    fun androidSuspendsTheSocialAppDuringASession() {
        assertTrue(ManagedAppLock.isAvailable(phone.context))
        assertFalse(isSuspended())

        phone.onMain { phone.focus.start("Physics", 30 * 60_000L, LockLevel.SOCIAL_AND_GAMES) }
        assertTrue(isSuspended())
        phone.open(SOCIAL_APP)
        assertFalse(phone.sees("Endless feed", 4_000))
        phone.screenshot("school-locked")

        phone.endAnySession()
        assertFalse(isSuspended())
        phone.open(SOCIAL_APP)
        assertTrue(phone.sees("Endless feed"))
    }
}
