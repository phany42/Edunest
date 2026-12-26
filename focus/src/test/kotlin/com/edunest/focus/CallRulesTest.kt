package com.edunest.focus

import org.junit.Assert.assertEquals
import org.junit.Test

class CallRulesTest {
    private val mother = "+91 98765 43210"
    private val listed = setOf(CallRules.key(mother))

    private fun decide(number: String?, held: List<HeldCall> = emptyList(), to: Set<String> = listed) =
        CallRules.decide(number, to, held, nowMs = 1_000_000)

    @Test
    fun `a listed number shows however it is written`() {
        assertEquals(CallAction.SHOW, decide("09876543210"))
        assertEquals(CallAction.SHOW, decide("919876543210"))
    }

    @Test
    fun `other and hidden numbers wait`() {
        assertEquals(CallAction.HOLD, decide("9000000001"))
        assertEquals(CallAction.HOLD, decide(null))
        assertEquals(CallAction.HOLD, decide(""))
    }

    @Test
    fun `a second try within 15 minutes gets through`() {
        assertEquals(CallAction.SHOW, decide("9000000001", listOf(HeldCall("9000000001", 1_000_000 - 899_000))))
        assertEquals(CallAction.HOLD, decide("9000000001", listOf(HeldCall("9000000001", 1_000_000 - 901_000))))
    }

    @Test
    fun `two hidden calls are not taken for the same person`() {
        assertEquals(CallAction.HOLD, decide("", listOf(HeldCall("", 999_000))))
    }

    @Test
    fun `short service numbers and an empty list let calls through`() {
        assertEquals(CallAction.SHOW, decide("112"))
        assertEquals(CallAction.SHOW, decide("9000000001", to = emptySet()))
    }
}
