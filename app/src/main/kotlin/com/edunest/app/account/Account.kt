package com.edunest.app.account

import android.content.Context
import android.util.Log
import androidx.core.content.edit
import com.edunest.app.BuildConfig
import com.edunest.app.focus.FocusController
import com.edunest.backend.EduNestApi
import com.edunest.backend.Me
import com.edunest.backend.OfflineException
import com.edunest.backend.RefusedException
import com.edunest.backend.Role
import com.edunest.backend.SignIn
import com.edunest.backend.SignInStore
import com.edunest.backend.SignedOutException
import com.edunest.backend.StudySession
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import java.time.Instant

/** Who is signed in on this phone, and the way to the server. */
class Account(context: Context) {
    private val prefs = context.getSharedPreferences("account", Context.MODE_PRIVATE)
    private val json = Json { ignoreUnknownKeys = true }
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private val uploading = Mutex()

    private val signInStore = object : SignInStore {
        override var signIn: SignIn?
            get() = prefs.getString("signIn", null)?.let { json.decodeFromString(it) }
            set(value) = prefs.edit(commit = true) {
                if (value == null) remove("signIn") else putString("signIn", json.encodeToString(value))
            }
    }

    private val api = if (isConnected) EduNestApi(BuildConfig.SUPABASE_URL, BuildConfig.SUPABASE_KEY, signInStore) else null

    private val _me = MutableStateFlow(prefs.getString("me", null)?.let { json.decodeFromString<Me>(it) })

    /** The signed-in person, or null. Kept on the phone so the app opens without internet. */
    val me: StateFlow<Me?> = _me.asStateFlow()

    val studentId: String? get() = api?.userId?.takeIf { _me.value?.role == Role.STUDENT }

    /** Asks the server something. Signs the person out here if the server says the sign-in has ended. */
    suspend fun <T> ask(question: (EduNestApi) -> T): T {
        val server = checkNotNull(api) { "This build has no server" }
        try {
            return withContext(Dispatchers.IO) { question(server) }
        } catch (e: SignedOutException) {
            remember(null)
            throw e
        }
    }

    suspend fun refreshMe() = remember(ask { it.me() })

    suspend fun signOut() {
        remember(null)
        ask { it.signOut() }
    }

    suspend fun deleteAccount() {
        ask { it.deleteAccount() }
        remember(null)
    }

    /** Sends finished sessions that are not on the server yet. Anything left is tried again next time. */
    fun uploadSessions(focus: FocusController) {
        scope.launch {
            if (!uploading.tryLock()) return@launch
            try {
                val student = studentId ?: return@launch
                focus.state.value.history.filter { it.studentId == student && !it.uploaded }.forEach { session ->
                    try {
                        ask {
                            it.upload(
                                StudySession(
                                    id = session.id,
                                    studentId = student,
                                    subject = session.subject,
                                    startedAt = Instant.ofEpochMilli(session.startedWall).toString(),
                                    plannedMs = session.plannedMs,
                                    studiedMs = session.studiedMs,
                                    outcome = session.outcome.name,
                                ),
                            )
                        }
                    } catch (e: RefusedException) {
                        // A session the server will never accept, such as one recorded while the phone's date
                        // was wrong, must not hold up the others.
                        if (e.status == 429 || e.status >= 500) throw e
                        Log.w("EduNest", "Session refused: ${e.code} ${e.message}")
                    }
                    focus.markUploaded(session.id)
                }
            } catch (_: OfflineException) {
            } catch (_: SignedOutException) {
            } catch (e: RefusedException) {
                Log.w("EduNest", "Upload postponed: ${e.message}")
            } finally {
                uploading.unlock()
            }
        }
    }

    private fun remember(person: Me?) {
        prefs.edit { if (person == null) remove("me") else putString("me", json.encodeToString(person)) }
        _me.value = person
    }

    companion object {
        /** False in builds made before EduNest has its own server. */
        val isConnected = BuildConfig.SUPABASE_URL.isNotEmpty()
    }
}
