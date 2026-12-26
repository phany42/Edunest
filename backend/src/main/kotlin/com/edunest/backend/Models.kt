package com.edunest.backend

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class SignIn(
    val accessToken: String,
    val refreshToken: String,
    /** Seconds since 1970. */
    val expiresAt: Long,
    val userId: String,
)

/** Keeps the sign-in between app starts. */
interface SignInStore {
    var signIn: SignIn?
}

@Serializable
data class Registration(
    @SerialName("full_name") val fullName: String,
    val email: String,
    @SerialName("parent_name") val parentName: String,
    @SerialName("parent_phone") val parentPhone: String,
    val password: String,
    @SerialName("parent_agreed") val parentAgreed: Boolean,
    @SerialName("class_level") val classLevel: String = "",
    val board: String = "",
)

@Serializable
enum class Role {
    @SerialName("student") STUDENT,
    @SerialName("parent") PARENT,
    @SerialName("admin") ADMIN,
}

/** The signed-in person. [role] is null for a parent who has not approved a child yet. */
@Serializable
data class Me(
    val role: Role?,
    val fullName: String,
    val userCode: String? = null,
    val leaderboardName: String? = null,
    val onLeaderboard: Boolean = false,
)

@Serializable
data class Resource(
    val id: String,
    val title: String,
    val description: String,
    val kind: String,
    val url: String? = null,
    val body: String? = null,
    val language: String,
    @SerialName("class_level") val classLevel: String? = null,
    val board: String? = null,
    @SerialName("source_name") val sourceName: String,
    @SerialName("checked_on") val checkedOn: String,
    val subjects: SubjectName? = null,
)

@Serializable
data class SubjectName(val name: String)

@Serializable
data class Opportunity(
    val id: String,
    val kind: String,
    val title: String,
    val organisation: String,
    val eligibility: String,
    val location: String,
    val fee: String,
    val deadline: String? = null,
    val url: String,
    @SerialName("source_name") val sourceName: String,
    @SerialName("checked_on") val checkedOn: String,
)

@Serializable
data class StudySession(
    val id: String,
    @SerialName("student_id") val studentId: String,
    val subject: String,
    @SerialName("started_at") val startedAt: String,
    @SerialName("planned_ms") val plannedMs: Long,
    @SerialName("studied_ms") val studiedMs: Long,
    val outcome: String,
)

@Serializable
data class ProgressReport(
    @SerialName("studied_ms") val studiedMs: Long,
    val sessions: Int,
    @SerialName("finished_sessions") val finishedSessions: Int,
    @SerialName("lessons_completed") val lessonsCompleted: Int,
    val days: List<DayStudied>,
    val subjects: List<SubjectStudied>,
)

@Serializable
data class DayStudied(val day: String, @SerialName("studied_ms") val studiedMs: Long)

@Serializable
data class SubjectStudied(val subject: String, @SerialName("studied_ms") val studiedMs: Long)

@Serializable
data class Child(
    @SerialName("student_id") val studentId: String,
    val name: String,
    val approved: Boolean,
    val report: ProgressReport? = null,
)

@Serializable
data class LeaderboardRow(
    val place: Long,
    val name: String,
    @SerialName("studied_ms") val studiedMs: Long,
    @SerialName("is_me") val isMe: Boolean,
)
