package com.edunest.app

import android.app.ActivityManager
import android.app.ActivityManager.LOCK_TASK_MODE_NONE
import android.app.admin.DevicePolicyManager
import android.content.ActivityNotFoundException
import android.content.Intent
import android.os.Bundle
import androidx.activity.SystemBarStyle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.net.toUri
import androidx.fragment.app.FragmentActivity
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import androidx.webkit.WebViewCompat
import com.edunest.app.ui.AppsScreen
import com.edunest.app.ui.CallersScreen
import com.edunest.app.ui.EduNestTheme
import com.edunest.app.ui.Mist
import com.edunest.app.ui.SetupScreen
import com.edunest.app.ui.UpdateScreen
import com.edunest.app.web.PhoneScreens
import com.edunest.app.web.SiteView
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.distinctUntilChangedBy
import kotlinx.coroutines.flow.drop
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch

class MainActivity : FragmentActivity(), PhoneScreens {
    private enum class Screen { SITE, SETUP, APPS, CALLERS }

    private val focus get() = (application as EduNestApp).focus
    private var site: SiteView? = null
    private var screen by mutableStateOf(Screen.SITE)

    /** Goes up each time the student comes back, so permissions are read again after a visit to Settings. */
    private var visits by mutableIntStateOf(0)

    override fun onCreate(savedInstanceState: Bundle?) {
        val dark = android.graphics.Color.TRANSPARENT
        enableEdgeToEdge(SystemBarStyle.light(dark, dark), SystemBarStyle.light(dark, dark))
        super.onCreate(savedInstanceState)
        stayWhileStudying()
        if (browserVersion() < OLDEST_BROWSER) {
            setContent { EduNestTheme { UpdateScreen(onUpdate = ::updateBrowser) } }
            return
        }
        val site = SiteView(this, focus, this).also { this.site = it }
        lifecycleScope.launch {
            focus.state.distinctUntilChangedBy { it.session != null }.drop(1)
                .collect { if (it.session == null) site.tellPageStudyEnded(it.ranOut) }
        }
        setContent {
            EduNestTheme {
                Box(Modifier.fillMaxSize().background(Mist)) {
                    AndroidView({ site }, Modifier.fillMaxSize().safeDrawingPadding())
                    when (screen) {
                        Screen.SITE -> Unit
                        Screen.SETUP -> SetupScreen(visits, onContinue = ::closeScreen, onBack = ::closeScreen)
                        Screen.CALLERS -> {
                            val state by focus.state.collectAsStateWithLifecycle()
                            CallersScreen(visits, state.callers, focus::addCaller, focus::removeCaller, ::closeScreen)
                        }
                        Screen.APPS -> {
                            val state by focus.state.collectAsStateWithLifecycle()
                            AppsScreen(state.choices, onChoose = focus::choose, onBack = ::closeScreen)
                        }
                    }
                }
                BackHandler {
                    if (screen != Screen.SITE) closeScreen() else if (!site.back()) moveTaskToBack(true)
                }
            }
        }
    }

    /** On a school-managed phone the student stays in EduNest until study time is over. */
    private fun stayWhileStudying() = lifecycleScope.launch {
        repeatOnLifecycle(Lifecycle.State.RESUMED) {
            focus.state.map { it.session != null }.distinctUntilChanged().collect { studying ->
                val stays = getSystemService(ActivityManager::class.java).lockTaskModeState != LOCK_TASK_MODE_NONE
                // Without the school's permission this would only pin the screen, so it is never called then.
                val mayStay = getSystemService(DevicePolicyManager::class.java).isLockTaskPermitted(packageName)
                if (studying && mayStay && !stays) startLockTask()
                if (!studying && stays) stopLockTask()
            }
        }
    }

    override fun onStart() {
        super.onStart()
        site?.onResume()
        if (screen == Screen.SITE) site?.tellPageAboutPhone()
        visits++
    }

    /** The page then sees that it is hidden, stops the clock and the video, and counts that the lesson was left. */
    override fun onStop() {
        site?.onPause()
        super.onStop()
    }

    override fun onDestroy() {
        site?.destroy()
        focus.stop()
        super.onDestroy()
    }

    override fun openLockSetup() {
        screen = Screen.SETUP
    }

    override fun chooseApps() {
        screen = Screen.APPS
    }

    override fun chooseCallers() {
        screen = Screen.CALLERS
    }

    private fun closeScreen() {
        screen = Screen.SITE
        site?.tellPageAboutPhone()
    }

    private fun browserVersion(): Int = WebViewCompat.getCurrentWebViewPackage(this)
        ?.versionName?.substringBefore('.')?.toIntOrNull() ?: 0

    private fun updateBrowser() {
        val app = WebViewCompat.getCurrentWebViewPackage(this)?.packageName ?: "com.google.android.webview"
        try {
            startActivity(Intent(Intent.ACTION_VIEW, "https://play.google.com/store/apps/details?id=$app".toUri()))
        } catch (_: ActivityNotFoundException) {
            // Nothing on this phone can open the store. The screen already says what to update.
        }
    }

    private companion object {
        /** The same version that web/vite.config.ts builds for. */
        const val OLDEST_BROWSER = 100
    }
}
