package com.edunest.focus

import kotlinx.serialization.Serializable

/** A call that was turned away during study time. The number is empty when the caller hid it. */
@Serializable
data class HeldCall(val number: String, val atMs: Long)

enum class CallAction { SHOW, HOLD }

/** Which calls reach a student who is studying. */
object CallRules {
    const val MAX_CALLERS = 10
    private const val TRY_AGAIN_MS = 15 * 60_000L

    /** The part of a number that stays the same with or without the country code. */
    fun key(number: String): String = number.filter(Char::isDigit).takeLast(10)

    /** [listed] holds the keys of the numbers that the student chose. */
    fun decide(number: String?, listed: Set<String>, held: List<HeldCall>, nowMs: Long): CallAction {
        val caller = key(number.orEmpty())
        val show = when {
            // Nobody was chosen yet, so nobody is turned away.
            listed.isEmpty() -> true
            caller.isEmpty() -> false
            // Emergency services and other short numbers.
            caller.length < 7 -> true
            caller in listed -> true
            // Calling twice in a row usually means it is urgent.
            else -> held.any { key(it.number) == caller && nowMs - it.atMs < TRY_AGAIN_MS }
        }
        return if (show) CallAction.SHOW else CallAction.HOLD
    }
}
