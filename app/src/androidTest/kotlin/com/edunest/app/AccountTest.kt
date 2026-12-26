package com.edunest.app

import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.uiautomator.By
import androidx.test.uiautomator.Until
import com.edunest.app.account.Account
import com.edunest.backend.StudySession
import com.edunest.focus.LockLevel
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TestWatcher
import org.junit.runner.Description
import org.junit.runner.RunWith
import java.time.Instant
import java.util.UUID

/** Goes through the online part of the app against a temporary Supabase. See scripts/emulator-accounts.sh. */
@RunWith(AndroidJUnit4::class)
class AccountTest {
    private val phone = Phone()
    private val account = (phone.context.applicationContext as EduNestApp).account

    @get:Rule
    val pictureOfFailure = object : TestWatcher() {
        override fun failed(e: Throwable, description: Description) = phone.screenshot("failure")
    }

    /** Fills the text fields on screen from top to bottom. */
    private fun fill(vararg values: String) {
        val field = By.clazz("android.widget.EditText")
        phone.device.wait(Until.hasObject(field), WAIT_MS)
        values.forEachIndexed { i, value ->
            phone.device.findObjects(field).sortedBy { it.visibleBounds.top }[i].text = value
        }
    }

    private fun addPastSession(daysAgo: Long, minutes: Int, subject: String) = runBlocking {
        val studied = minutes * 60_000L
        account.ask {
            it.upload(
                StudySession(
                    id = UUID.randomUUID().toString(),
                    studentId = it.userId!!,
                    subject = subject,
                    startedAt = Instant.now().minusSeconds(daysAgo * 86_400).minusMillis(studied).toString(),
                    plannedMs = studied,
                    studiedMs = studied,
                    outcome = "COMPLETED",
                ),
            )
        }
    }

    @Test
    fun studentRegistersThenParentSeesProgress() {
        assumeTrue("Built without a server", Account.isConnected)

        phone.open(phone.context.packageName)
        assertTrue(phone.sees("Study without distractions"))
        phone.screenshot("welcome")
        phone.tap("Create a student account")
        assertTrue(phone.sees("Create your account"))
        phone.tapExactly("Create account")
        assertTrue("An empty form must say what is missing", phone.sees("Enter the full name"))
        fill("Asha Rao", "asha.${System.currentTimeMillis()}@example.com", "Lakshmi Rao", "98765 43210", "study-hard-26")
        phone.tap("My parent agrees")
        phone.screenshot("register")
        phone.tapExactly("Create account")
        assertTrue(phone.sees("Your user ID", 30_000))
        phone.screenshot("user-id")
        phone.tapExactly("Continue")
        assertTrue(phone.sees("What are you studying?"))

        // A finished session reaches the server by itself.
        phone.onMain { phone.focus.start("Maths", 3_000, LockLevel.SOCIAL_AND_GAMES) }
        assertTrue(phone.device.wait(Until.gone(By.textContains("End session early")), 30_000))
        val deadline = System.currentTimeMillis() + 20_000
        while (!phone.focus.state.value.history.first().uploaded && System.currentTimeMillis() < deadline) Thread.sleep(200)
        assertTrue("The session was not uploaded", phone.focus.state.value.history.first().uploaded)
        listOf(1L to 45, 2L to 60, 4L to 25, 5L to 90).forEach { (day, minutes) ->
            addPastSession(day, minutes, if (day % 2 == 0L) "Science" else "Maths")
        }

        phone.tapExactly("Library")
        assertTrue(phone.sees("From "))
        phone.screenshot("library")
        phone.tap("Mark as done")
        assertTrue(phone.device.wait(Until.hasObject(By.text("Done")), WAIT_MS))

        phone.tapExactly("Opportunities")
        assertTrue(phone.sees("National Career Service"))
        phone.screenshot("opportunities")

        phone.tapExactly("Progress")
        assertTrue(phone.sees("Last 7 days"))
        assertTrue(phone.sees("5 sessions, 5 finished"))
        phone.screenshot("progress")
        phone.tapExactly("Sign out")
        assertTrue(phone.sees("Study without distractions"))

        phone.tap("Parent sign in")
        fill("98765 43210")
        phone.tapExactly("Send code")
        assertTrue(phone.sees("Enter the code"))
        fill("123456")
        phone.tapExactly("Sign in")
        assertTrue(phone.sees("Your children"))
        assertTrue(phone.sees("Approve and see progress"))
        assertFalse("Nothing may be shown before approval", phone.sees("sessions", 1_000))
        phone.screenshot("parent-approve")
        phone.tapExactly("Approve and see progress")
        assertTrue(phone.sees("5 sessions, 5 finished"))
        assertFalse("A parent sees progress only", phone.sees("Library", 1_000))
        phone.screenshot("parent")
    }
}
