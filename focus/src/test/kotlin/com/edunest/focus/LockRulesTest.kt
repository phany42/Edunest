package com.edunest.focus

import org.junit.Assert.assertEquals
import org.junit.Test

class LockRulesTest {
    private val instagram = InstalledApp("com.instagram.android", "Instagram", isSocialOrGame = false)
    private val game = InstalledApp("com.example.game", "Game", isSocialOrGame = true)
    private val youtube = InstalledApp("com.google.android.youtube", "YouTube", isSocialOrGame = false)
    private val browser = InstalledApp("com.android.chrome", "Chrome", isSocialOrGame = false)
    private val phone = InstalledApp("com.android.dialer", "Phone", isSocialOrGame = false)
    private val installed = listOf(instagram, game, youtube, browser, phone)
    private val essentials = setOf(phone.packageName)

    private fun lock(choices: Map<String, Boolean> = emptyMap()) = LockRules.appsToLock(installed, essentials, choices)

    @Test
    fun `everything locks except essentials`() =
        assertEquals(installed.map { it.packageName }.toSet() - phone.packageName, lock())

    @Test
    fun `a student can allow a useful app but not a distraction`() {
        val choices = mapOf(browser.packageName to false, instagram.packageName to false, game.packageName to false)
        assertEquals(setOf(instagram.packageName, game.packageName, youtube.packageName), lock(choices))
    }

    @Test
    fun `phone cannot be locked by choice`() {
        assertEquals(lock(), lock(mapOf(phone.packageName to true)))
    }
}
