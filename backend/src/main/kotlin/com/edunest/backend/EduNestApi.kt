package com.edunest.backend

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

/** Everything the app asks of the server. Calls block, and throw the exceptions in Http.kt. */
class EduNestApi(baseUrl: String, publishableKey: String, private val store: SignInStore) {
    private val http = Http(baseUrl, publishableKey)

    val userId: String? get() = store.signIn?.userId

    // Accounts

    /** Creates a student account, signs in and returns the new user ID. */
    fun register(registration: Registration): String {
        val answer = json.decodeFromString<RegisterAnswer>(
            http.send("POST", "/functions/v1/register", json.encodeToString(registration)),
        )
        store.signIn = answer.session?.toSignIn()
        return answer.userCode
    }

    fun signInStudent(login: String, password: String) {
        val body = buildJsonObject {
            put("login", login)
            put("password", password)
        }
        keep(http.send("POST", "/functions/v1/sign-in", body.toString()))
    }

    /** Sends a one-time code by SMS to a 10-digit Indian mobile number. */
    fun sendParentCode(phone: String) {
        http.send("POST", "/auth/v1/otp", buildJsonObject { put("phone", international(phone)) }.toString())
    }

    fun signInParent(phone: String, code: String) {
        val body = buildJsonObject {
            put("type", "sms")
            put("phone", international(phone))
            put("token", code.trim())
        }
        keep(http.send("POST", "/auth/v1/verify", body.toString()))
    }

    fun signOut() {
        val token = store.signIn?.accessToken
        store.signIn = null
        // The phone is signed out either way. This also ends the session on the server when it can be reached.
        if (token != null) runCatching { http.send("POST", "/auth/v1/logout?scope=local", "{}", token) }
    }

    fun deleteAccount() {
        call("delete_my_account")
        store.signIn = null
    }

    fun me(): Me {
        val profile = get<List<ProfileRow>>("/rest/v1/profiles?select=role,full_name&id=eq.$userId").firstOrNull()
            ?: return Me(role = null, fullName = "")
        if (profile.role != Role.STUDENT) return Me(profile.role, profile.fullName)
        val student = get<List<StudentRow>>(
            "/rest/v1/students?select=user_code,leaderboard_name,on_leaderboard&id=eq.$userId",
        ).first()
        return Me(profile.role, profile.fullName, student.userCode, student.leaderboardName, student.onLeaderboard)
    }

    // Study

    fun resources(): List<Resource> = get(
        "/rest/v1/resources?select=id,title,description,kind,url,body,language,class_level,board,source_name," +
            "checked_on,subjects(name)&published=is.true&order=title",
    )

    fun completedResources(): Set<String> =
        get<List<ResourceId>>("/rest/v1/completed_resources?select=resource_id").mapTo(mutableSetOf()) { it.id }

    fun setCompleted(resourceId: String, completed: Boolean) =
        setMark("completed_resources", "resource_id", resourceId, completed)

    /** Adding the same session twice is harmless, so an upload can always be tried again. */
    fun upload(session: StudySession) {
        authorised {
            http.send(
                "POST", "/rest/v1/study_sessions?on_conflict=id", json.encodeToString(session), it,
                prefer = "resolution=ignore-duplicates,return=minimal",
            )
        }
    }

    // Opportunities

    fun opportunities(): List<Opportunity> = get(
        "/rest/v1/opportunities?select=id,kind,title,organisation,eligibility,location,fee,deadline,url," +
            "source_name,checked_on&published=is.true&order=deadline.asc.nullslast,title",
    )

    fun savedOpportunities(): Set<String> =
        get<List<OpportunityId>>("/rest/v1/saved_opportunities?select=opportunity_id").mapTo(mutableSetOf()) { it.id }

    fun setSaved(opportunityId: String, saved: Boolean) =
        setMark("saved_opportunities", "opportunity_id", opportunityId, saved)

    fun reportResource(id: String, reason: String) = report("resource_id", id, reason)

    fun reportOpportunity(id: String, reason: String) = report("opportunity_id", id, reason)

    // Progress

    fun progress(): ProgressReport = json.decodeFromString(call("my_progress"))

    fun leaderboard(): List<LeaderboardRow> = json.decodeFromString(call("leaderboard"))

    /** Joins the leaderboard under [name], or leaves it when [name] is blank. */
    fun setLeaderboardName(name: String) {
        call("set_leaderboard_name", "new_name" to name)
    }

    // Parents

    fun children(): List<Child> = json.decodeFromString(call("my_children"))

    fun approveChild(studentId: String) {
        call("approve_child", "child" to studentId)
    }

    // Plumbing

    private inline fun <reified T> get(path: String): T =
        json.decodeFromString(authorised { http.send("GET", path, accessToken = it) })

    private fun call(function: String, vararg arguments: Pair<String, String>): String = authorised { token ->
        val body = JsonObject(arguments.associate { (name, value) -> name to JsonPrimitive(value) })
        http.send("POST", "/rest/v1/rpc/$function", body.toString(), token)
    }

    private fun setMark(table: String, column: String, id: String, marked: Boolean) {
        authorised { token ->
            if (marked) {
                val body = buildJsonObject {
                    put("student_id", userId)
                    put(column, id)
                }
                http.send(
                    "POST", "/rest/v1/$table", body.toString(), token,
                    prefer = "resolution=ignore-duplicates,return=minimal",
                )
            } else {
                http.send("DELETE", "/rest/v1/$table?$column=eq.$id", accessToken = token)
            }
        }
    }

    private fun report(column: String, id: String, reason: String) {
        val body = buildJsonObject {
            put(column, id)
            put("reason", reason)
        }
        authorised { http.send("POST", "/rest/v1/content_reports", body.toString(), it, prefer = "return=minimal") }
    }

    /** Runs a request with a valid access token, renewing it first when it is about to run out. */
    private fun <T> authorised(request: (String) -> T): T = try {
        request(freshToken())
    } catch (e: RefusedException) {
        if (e.status != 401) throw e
        store.signIn = null
        throw SignedOutException()
    }

    @Synchronized
    private fun freshToken(): String {
        val current = store.signIn ?: throw SignedOutException()
        if (current.expiresAt - System.currentTimeMillis() / 1000 > 60) return current.accessToken
        try {
            val body = buildJsonObject { put("refresh_token", current.refreshToken) }
            return keep(http.send("POST", "/auth/v1/token?grant_type=refresh_token", body.toString())).accessToken
        } catch (e: RefusedException) {
            // Being asked to slow down, or a fault on the server, does not mean the sign-in has ended.
            if (e.status == 429 || e.status >= 500) throw e
            store.signIn = null
            throw SignedOutException()
        }
    }

    private fun keep(answer: String): SignIn =
        json.decodeFromString<SessionAnswer>(answer).toSignIn().also { store.signIn = it }

    companion object {
        /** Ten digits, whatever spaces, zero or country code were typed. Null when it is not an Indian mobile number. */
        fun mobileNumber(typed: String): String? = typed.filter(Char::isDigit)
            .replace(Regex("^(0|91)(?=\\d{10}$)"), "")
            .takeIf { Regex("[6-9]\\d{9}").matches(it) }

        private fun international(phone: String) = "+91" + requireNotNull(mobileNumber(phone)) { "Not a mobile number" }
    }
}

@Serializable
private data class SessionAnswer(
    @SerialName("access_token") val accessToken: String,
    @SerialName("refresh_token") val refreshToken: String,
    @SerialName("expires_in") val expiresIn: Long,
    val user: User,
) {
    @Serializable
    data class User(val id: String)

    // Counted from the phone's own clock, so a clock that is set wrong does not end the sign-in.
    fun toSignIn() = SignIn(accessToken, refreshToken, System.currentTimeMillis() / 1000 + expiresIn, user.id)
}

@Serializable
private data class RegisterAnswer(@SerialName("user_code") val userCode: String, val session: SessionAnswer? = null)

@Serializable
private data class ProfileRow(val role: Role, @SerialName("full_name") val fullName: String)

@Serializable
private data class StudentRow(
    @SerialName("user_code") val userCode: String,
    @SerialName("leaderboard_name") val leaderboardName: String? = null,
    @SerialName("on_leaderboard") val onLeaderboard: Boolean,
)

@Serializable
private data class ResourceId(@SerialName("resource_id") val id: String)

@Serializable
private data class OpportunityId(@SerialName("opportunity_id") val id: String)
