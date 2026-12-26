package com.edunest.focus

/** An app the student can open from the home screen. */
data class InstalledApp(
    val packageName: String,
    val label: String,
    val isSocialOrGame: Boolean,
)

object LockRules {
    /**
     * Apps that do not always declare the "social" category. The YouTube app is here because lesson videos play inside
     * EduNest, where there are no suggested videos.
     */
    val KNOWN_DISTRACTIONS = setOf(
        "com.google.android.youtube",
        "com.instagram.android",
        "com.instagram.barcelona",
        "com.facebook.katana",
        "com.facebook.lite",
        "com.facebook.orca",
        "com.whatsapp",
        "com.whatsapp.w4b",
        "com.snapchat.android",
        "com.twitter.android",
        "org.telegram.messenger",
        "org.thunderdog.challegram",
        "com.discord",
        "com.reddit.frontpage",
        "com.pinterest",
        "com.linkedin.android",
        "com.tumblr",
        "in.mohalla.sharechat",
        "in.mohalla.video",
        "com.zhiliaoapp.musically",
        "com.eterno.shortvideos",
    )

    /** Social apps and games. These always lock while studying. */
    fun isDistraction(app: InstalledApp): Boolean = app.isSocialOrGame || app.packageName in KNOWN_DISTRACTIONS

    /** Everything is locked while studying, except useful apps that the student allowed (`false` in [choices]). */
    fun isLocked(app: InstalledApp, essentials: Set<String>, choices: Map<String, Boolean>): Boolean {
        if (app.packageName in essentials) return false
        return isDistraction(app) || choices[app.packageName] != false
    }

    /** The apps to lock for the whole study time. Phone, Settings, the home screen and EduNest are never included. */
    fun appsToLock(
        installed: List<InstalledApp>,
        essentials: Set<String>,
        choices: Map<String, Boolean>,
    ): Set<String> = installed.filter { isLocked(it, essentials, choices) }.mapTo(mutableSetOf()) { it.packageName }
}
