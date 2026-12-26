package com.edunest.focus

import org.junit.Assert.assertEquals
import org.junit.Test

class LockRulesTest {
    private val instagram = InstalledApp("com.instagram.android", "Instagram", isSocialOrGame = false)
    private val game = InstalledApp("com.example.game", "Game", isSocialOrGame = true)
    private val youtube = InstalledApp("com.google.android.youtube", "YouTube", isSocialOrGame = true)
    private val browser = InstalledApp("com.android.chrome", "Chrome", isSocialOrGame = false)
    private val phone = InstalledApp("com.android.dialer", "Phone", isSocialOrGame = false)
    private val installed = listOf(instagram, game, youtube, browser, phone)
    private val essentials = setOf(phone.packageName)

    private fun lock(level: LockLevel, choices: Map<String, Boolean> = emptyMap()) =
        LockRules.appsToLock(level, installed, essentials, choices)

    @Test
    fun `locks social apps and games but not YouTube`() {
        assertEquals(setOf(instagram.packageName, game.packageName), lock(LockLevel.SOCIAL_AND_GAMES))
    }

    @Test
    fun `student can add or remove apps`() {
        val choices = mapOf(browser.packageName to true, game.packageName to false)
        assertEquals(setOf(instagram.packageName, browser.packageName), lock(LockLevel.SOCIAL_AND_GAMES, choices))
    }

    @Test
    fun `strict level locks everything except essentials and YouTube`() {
        assertEquals(
            setOf(instagram.packageName, game.packageName, browser.packageName),
            lock(LockLevel.EVERYTHING_ELSE, mapOf(instagram.packageName to false)),
        )
    }

    @Test
    fun `phone and YouTube cannot be locked by choice`() {
        val choices = mapOf(phone.packageName to true, youtube.packageName to true)
        assertEquals(setOf(instagram.packageName, game.packageName), lock(LockLevel.SOCIAL_AND_GAMES, choices))
    }
}
