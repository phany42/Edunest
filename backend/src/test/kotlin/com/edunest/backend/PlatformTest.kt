package com.edunest.backend

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Before
import org.junit.Test
import java.time.Instant
import java.util.UUID

/** Uses the whole platform the way the app does, against a real Supabase running for the test. */
class PlatformTest {
    private class Memory : SignInStore {
        override var signIn: SignIn? = null
    }

    private val url = System.getenv("SUPABASE_URL").orEmpty()
    private val key = System.getenv("SUPABASE_PUBLISHABLE_KEY").orEmpty()

    @Before
    fun needsServer() = assumeTrue("No test server", url.isNotEmpty())

    private fun phone(store: SignInStore = Memory()) = EduNestApi(url, key, store)

    private fun registration(email: String, parentPhone: String = "98765 43210") = Registration(
        fullName = "Asha Rao",
        email = email,
        parentName = "Lakshmi Rao",
        parentPhone = parentPhone,
        password = "study-hard-26",
        parentAgreed = true,
        classLevel = "Class 10",
    )

    private fun newEmail() = "asha-${UUID.randomUUID()}@example.com"

    @Test
    fun studentAndParentUseThePlatform() {
        val email = newEmail()
        val store = Memory()
        val student = phone(store)
        val userCode = student.register(registration(email))
        assertTrue(userCode, Regex("EN\\d{8}").matches(userCode))
        assertEquals(Me(Role.STUDENT, "Asha Rao", userCode), student.me())

        // The user ID works however it is typed, and so does the email address.
        student.signOut()
        assertNull(store.signIn)
        student.signInStudent(userCode.lowercase().chunked(2).joinToString(" "), "study-hard-26")
        phone().signInStudent(email, "study-hard-26")
        val wrong = assertThrows(RefusedException::class.java) { phone().signInStudent(userCode, "wrong-password") }
        assertEquals(401, wrong.status)
        assertTrue(wrong.isForPeople)

        // An expired sign-in is renewed without the student noticing.
        val before = store.signIn!!
        store.signIn = before.copy(expiresAt = 0)
        student.me()
        assertNotEquals(before.refreshToken, store.signIn!!.refreshToken)

        // Study library and opportunities.
        val resource = student.resources().first()
        student.setCompleted(resource.id, true)
        student.setCompleted(resource.id, true)
        assertEquals(setOf(resource.id), student.completedResources())
        val opportunity = student.opportunities().first()
        student.setSaved(opportunity.id, true)
        assertEquals(setOf(opportunity.id), student.savedOpportunities())
        student.setSaved(opportunity.id, false)
        assertEquals(emptySet<String>(), student.savedOpportunities())
        student.reportResource(resource.id, "The link is broken")

        // A session counts once, even when it is uploaded twice.
        val session = StudySession(
            id = UUID.randomUUID().toString(),
            studentId = student.userId!!,
            subject = "Maths",
            startedAt = Instant.now().minusSeconds(3600).toString(),
            plannedMs = 1_800_000,
            studiedMs = 1_800_000,
            outcome = "COMPLETED",
        )
        student.upload(session)
        student.upload(session)
        val overlapping = session.copy(id = UUID.randomUUID().toString())
        assertThrows(RefusedException::class.java) { student.upload(overlapping) }
        val progress = student.progress()
        assertEquals(1_800_000, progress.studiedMs)
        assertEquals(1, progress.lessonsCompleted)
        assertEquals(7, progress.days.size)

        // The leaderboard waits for a parent.
        val early = assertThrows(RefusedException::class.java) { student.setLeaderboardName("Peacock") }
        assertTrue(early.message, early.isForPeople)

        // The parent signs in with a code, approves, and sees this child's report.
        val parent = phone()
        parent.sendParentCode("9876543210")
        assertThrows(RefusedException::class.java) { parent.signInParent("9876543210", "000000") }
        parent.signInParent("9876543210", "123456")
        val waiting = parent.children().single { it.studentId == student.userId }
        assertEquals("Asha", waiting.name)
        assertNull(waiting.report)
        parent.approveChild(waiting.studentId)
        val approved = parent.children().single { it.studentId == student.userId }
        assertEquals(1_800_000, approved.report!!.studiedMs)
        assertEquals(Role.PARENT, parent.me().role)

        student.setLeaderboardName("Peacock")
        assertTrue(student.leaderboard().any { it.name == "Peacock" && it.isMe })

        // Deleting the account ends everything.
        student.deleteAccount()
        assertThrows(RefusedException::class.java) { phone().signInStudent(userCode, "study-hard-26") }
        assertTrue(parent.children().none { it.studentId == waiting.studentId })
    }

    @Test
    fun registrationExplainsWhatIsWrong() {
        val email = newEmail()
        phone().register(registration(email))
        fun refusal(registration: Registration) =
            assertThrows(RefusedException::class.java) { phone().register(registration) }.message.orEmpty()

        assertTrue(refusal(registration(email)).contains("already has an account"))
        assertTrue(refusal(registration("not-an-email")).contains("valid email"))
        assertTrue(refusal(registration(newEmail(), parentPhone = "12345")).contains("10-digit"))
        assertTrue(refusal(registration(newEmail()).copy(password = "short")).contains("8 characters"))
        assertTrue(refusal(registration(newEmail()).copy(parentAgreed = false)).contains("parent to agree"))
    }

    @Test
    fun anotherParentSeesNothing() {
        phone().register(registration(newEmail()))
        val stranger = phone()
        stranger.sendParentCode("9876500000")
        stranger.signInParent("9876500000", "123456")
        assertEquals(emptyList<Child>(), stranger.children())
    }

    @Test
    fun tooManyWrongPasswordsAreStopped() {
        val userCode = phone().register(registration(newEmail()))
        val statuses = List(11) {
            assertThrows(RefusedException::class.java) { phone().signInStudent(userCode, "wrong-password") }.status
        }
        assertEquals(List(10) { 401 } + 429, statuses)
    }
}
