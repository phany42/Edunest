import javax.inject.Inject
import org.gradle.process.ExecOperations

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.compose)
}

android {
    namespace = "com.edunest.app"
    compileSdk {
        version = release(37) { minorApiLevel = 1 }
    }

    defaultConfig {
        applicationId = "com.edunest.app"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "0.1"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    signingConfigs {
        // A shared, test-only key so each new test build installs over the last one. Never use it for a release.
        getByName("debug") {
            storeFile = file("debug.keystore")
            storePassword = "android"
            keyAlias = "androiddebugkey"
            keyPassword = "android"
        }
    }

    buildFeatures {
        compose = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

/** Builds the website in web/ and packs it into the app. Needs Node.js 22 or newer. */
@CacheableTask
abstract class BuildSite @Inject constructor(private val commands: ExecOperations) : DefaultTask() {
    @get:InputFiles
    @get:PathSensitive(PathSensitivity.RELATIVE)
    abstract val sources: ConfigurableFileCollection

    @get:Internal
    abstract val siteFolder: DirectoryProperty

    // The address and publishable key of the Supabase project. Both are safe to ship inside the app.
    // Without them the app is the practice version, which keeps everything on the phone.
    @get:Input
    abstract val supabaseUrl: Property<String>

    @get:Input
    abstract val supabaseKey: Property<String>

    @get:OutputDirectory
    abstract val assets: DirectoryProperty

    @TaskAction
    fun build() {
        npm("ci")
        npm("run", "build", "--", "--emptyOutDir", "--outDir", assets.dir("site").get().asFile.path)
    }

    private fun npm(vararg arguments: String) {
        val windows = System.getProperty("os.name").startsWith("Windows")
        commands.exec {
            workingDir(siteFolder)
            environment("VITE_SUPABASE_URL", supabaseUrl.get())
            environment("VITE_SUPABASE_PUBLISHABLE_KEY", supabaseKey.get())
            commandLine(listOf(if (windows) "npm.cmd" else "npm") + arguments)
        }
    }
}

androidComponents {
    onVariants { variant ->
        val site = tasks.register<BuildSite>("build${variant.name.replaceFirstChar(Char::uppercase)}Site") {
            val web = rootProject.layout.projectDirectory.dir("web")
            siteFolder = web
            sources.from(
                fileTree(web) {
                    exclude("node_modules/**", "dist/**", "dist-server/**", "tests/**", "shots/**", "test-results/**")
                },
            )
            supabaseUrl = providers.gradleProperty("edunest.supabaseUrl")
            supabaseKey = providers.gradleProperty("edunest.supabaseKey")
        }
        variant.sources.assets?.addGeneratedSourceDirectory(site, BuildSite::assets)
    }
}

dependencies {
    implementation(project(":focus"))
    implementation(platform(libs.compose.bom))
    implementation(libs.compose.ui)
    implementation(libs.compose.material3)
    implementation(libs.activity.compose)
    implementation(libs.core.ktx)
    implementation(libs.webkit)
    implementation(libs.biometric)
    // Biometric brings a version of this that is too old for the permission questions in this app.
    implementation(libs.fragment)
    implementation(libs.lifecycle.runtime.compose)
    implementation(libs.coroutines.android)

    androidTestImplementation(libs.androidx.test.runner)
    androidTestImplementation(libs.androidx.test.ext)
    androidTestImplementation(libs.uiautomator)
}
