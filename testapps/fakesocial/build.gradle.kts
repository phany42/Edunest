plugins {
    alias(libs.plugins.android.application)
}

// An empty app with Instagram's package name, used only to test the lock on an emulator. Never distribute it.
android {
    namespace = "com.edunest.fakesocial"
    compileSdk = 37

    defaultConfig {
        applicationId = "com.instagram.android"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "test"
    }

    lint { abortOnError = false }
}
