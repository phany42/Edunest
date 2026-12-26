package com.edunest.backend

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URI

/** The phone could not reach EduNest. */
class OfflineException(cause: IOException) : Exception("No connection", cause)

/** EduNest refused a request. [message] can be shown to the person when [isForPeople] is true. */
class RefusedException(val status: Int, val code: String?, message: String, val isForPeople: Boolean) : Exception(message)

/** The sign-in has ended, so the person has to sign in again. */
class SignedOutException : Exception("Signed out")

internal val json = Json {
    ignoreUnknownKeys = true
    explicitNulls = false
}

/** Sends requests to Supabase. Blocking, so never call it on Android's main thread. */
internal class Http(private val baseUrl: String, private val publishableKey: String) {
    fun send(
        method: String,
        path: String,
        body: String? = null,
        accessToken: String? = null,
        prefer: String? = null,
    ): String {
        try {
            val connection = URI(baseUrl.trimEnd('/') + path).toURL().openConnection() as HttpURLConnection
            connection.requestMethod = method
            connection.connectTimeout = 15_000
            connection.readTimeout = 20_000
            connection.setRequestProperty("apikey", publishableKey)
            connection.setRequestProperty("Accept", "application/json")
            accessToken?.let { connection.setRequestProperty("Authorization", "Bearer $it") }
            prefer?.let { connection.setRequestProperty("Prefer", it) }
            if (body != null) {
                connection.doOutput = true
                connection.setRequestProperty("Content-Type", "application/json")
                connection.outputStream.use { it.write(body.toByteArray()) }
            }
            val status = connection.responseCode
            val stream = if (status < 400) connection.inputStream else connection.errorStream
            val answer = stream?.use { it.readBytes().decodeToString() }.orEmpty()
            if (status >= 400) throw refusal(status, answer, path)
            return answer
        } catch (e: IOException) {
            throw OfflineException(e)
        }
    }

    private fun refusal(status: Int, answer: String, path: String): RefusedException {
        val fields = runCatching { json.parseToJsonElement(answer) as JsonObject }.getOrNull()
        fun field(name: String) = (fields?.get(name) as? JsonPrimitive)?.contentOrNull
        val code = field("error_code") ?: field("code")
        return RefusedException(
            status = status,
            code = code,
            message = field("message") ?: field("msg") ?: "Request failed ($status)",
            // Our own functions, and "raise exception" in the database, answer in words meant for people.
            isForPeople = path.startsWith("/functions/") || code == "P0001",
        )
    }
}
