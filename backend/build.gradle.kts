import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    alias(libs.plugins.kotlin.jvm)
    alias(libs.plugins.kotlin.serialization)
}

java {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
}

kotlin {
    compilerOptions { jvmTarget = JvmTarget.JVM_17 }
}

dependencies {
    api(libs.serialization.json)
    testImplementation(libs.junit)
}

// PlatformTest runs only when these point at a running Supabase, such as the local one from `supabase start`.
tasks.test {
    listOf("SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY").forEach { inputs.property(it, System.getenv(it).orEmpty()) }
}
