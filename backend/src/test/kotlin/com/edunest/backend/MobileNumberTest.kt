package com.edunest.backend

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class MobileNumberTest {
    @Test
    fun `accepts the ways people write a number`() {
        for (typed in listOf("9876543210", "98765 43210", "+91 98765-43210", "09876543210", "919876543210")) {
            assertEquals("9876543210", EduNestApi.mobileNumber(typed))
        }
    }

    @Test
    fun `refuses anything else`() {
        for (typed in listOf("", "12345", "1234567890", "98765432101", "abc")) assertNull(EduNestApi.mobileNumber(typed))
    }
}
