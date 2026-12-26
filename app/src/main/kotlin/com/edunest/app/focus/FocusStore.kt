package com.edunest.app.focus

import android.content.Context
import androidx.core.content.edit
import com.edunest.focus.FinishedSession
import com.edunest.focus.FocusSession
import kotlinx.serialization.json.Json

/** Saves the running session, past sessions and app choices on the phone. */
class FocusStore(context: Context) {
    private val prefs = context.getSharedPreferences("focus", Context.MODE_PRIVATE)
    private val json = Json { ignoreUnknownKeys = true }

    var session: FocusSession?
        get() = prefs.getString("session", null)?.let { json.decodeFromString(it) }
        set(value) = prefs.edit(commit = true) {
            if (value == null) remove("session") else putString("session", json.encodeToString(value))
        }

    var remainingMs: Long
        get() = prefs.getLong("remaining", 0)
        set(value) = prefs.edit { putLong("remaining", value) }

    var history: List<FinishedSession>
        get() = prefs.getString("history", null)?.let { json.decodeFromString(it) } ?: emptyList()
        set(value) = prefs.edit { putString("history", json.encodeToString(value)) }

    /** Apps the student switched on or off by hand, by package name. */
    var choices: Map<String, Boolean>
        get() = prefs.getString("choices", null)?.let { json.decodeFromString(it) } ?: emptyMap()
        set(value) = prefs.edit { putString("choices", json.encodeToString(value)) }

    /** Do Not Disturb as it was before the session, on Android versions where EduNest has to put it back itself. */
    var savedDnd: String?
        get() = prefs.getString("dnd", null)
        set(value) = prefs.edit { putString("dnd", value) }
}
