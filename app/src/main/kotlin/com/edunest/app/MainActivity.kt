package com.edunest.app

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.LocalActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import androidx.core.view.WindowCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.edunest.app.focus.FocusController
import com.edunest.app.focus.Permissions
import com.edunest.app.ui.AppsScreen
import com.edunest.app.ui.EduNestTheme
import com.edunest.app.ui.HomeScreen
import com.edunest.app.ui.SessionScreen
import com.edunest.app.ui.SetupScreen
import com.edunest.focus.LockRules

class MainActivity : ComponentActivity() {
    /** Goes up each time the student comes back, so permissions are read again after a visit to Settings. */
    private var visits by mutableIntStateOf(0)

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        val focus = (application as EduNestApp).focus
        setContent { EduNestTheme { EduNest(focus, visits) } }
    }

    override fun onResume() {
        super.onResume()
        (application as EduNestApp).focus.onAppOpened()
        visits++
    }
}

@Composable
private fun EduNest(focus: FocusController, visits: Int) {
    val context = LocalContext.current
    val state by focus.state.collectAsStateWithLifecycle()
    var choosingApps by rememberSaveable { mutableStateOf(false) }
    var setupDone by rememberSaveable { mutableStateOf(Permissions.canLock(context)) }

    // A permission can be turned off in Settings at any time, which brings the setup screen back.
    LaunchedEffect(visits) { if (!Permissions.canLock(context)) setupDone = false }

    val session = state.session
    val activity = LocalActivity.current
    LaunchedEffect(session == null) {
        // The session screen is dark, so the status bar needs light icons there.
        activity?.window?.let {
            WindowCompat.getInsetsController(it, it.decorView).isAppearanceLightStatusBars = session == null
        }
    }
    when {
        session != null -> SessionScreen(
            session = session,
            remainingMs = state.remainingMs,
            onOpenYouTube = LockRules.YOUTUBE.firstNotNullOfOrNull(context.packageManager::getLaunchIntentForPackage)
                ?.let { intent -> { context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } },
            onEnd = focus::endEarly,
        )
        !setupDone -> SetupScreen(visits = visits, onContinue = { setupDone = true })
        choosingApps -> {
            BackHandler { choosingApps = false }
            AppsScreen(
                choices = state.choices,
                onChoose = focus::choose,
                onBack = { choosingApps = false },
            )
        }
        else -> HomeScreen(
            history = state.history,
            choices = state.choices,
            onChooseApps = { choosingApps = true },
            onStart = focus::start,
        )
    }
}
