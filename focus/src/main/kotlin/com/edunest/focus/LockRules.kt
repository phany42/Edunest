package com.edunest.focus

/** An app the student can open from the home screen. */
data class InstalledApp(
    val packageName: String,
    val label: String,
    val isSocialOrGame: Boolean,
)

object LockRules {
    val YOUTUBE = setOf("com.google.android.youtube", "com.google.android.apps.youtube.kids")

    /** Social apps that do not always declare the "social" category. */
    val KNOWN_SOCIAL = setOf(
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

    /** Whether [app] is locked at the social-and-games level. [choices] holds what the student switched by hand. */
    fun isSociallyLocked(app: InstalledApp, essentials: Set<String>, choices: Map<String, Boolean>): Boolean {
        if (isNeverLocked(app.packageName, essentials)) return false
        return choices[app.packageName] ?: (app.isSocialOrGame || app.packageName in KNOWN_SOCIAL)
    }

    /** The apps to lock for a whole session. Phone, Settings, home screen, EduNest and YouTube are never included. */
    fun appsToLock(
        level: LockLevel,
        installed: List<InstalledApp>,
        essentials: Set<String>,
        choices: Map<String, Boolean>,
    ): Set<String> = installed
        .filter {
            when (level) {
                LockLevel.SOCIAL_AND_GAMES -> isSociallyLocked(it, essentials, choices)
                LockLevel.EVERYTHING_ELSE -> !isNeverLocked(it.packageName, essentials)
            }
        }
        .mapTo(mutableSetOf()) { it.packageName }

    fun isNeverLocked(packageName: String, essentials: Set<String>) =
        packageName in essentials || packageName in YOUTUBE
}
