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
import com.edunest.app.account.Account
import com.edunest.app.focus.FocusController
import com.edunest.app.focus.FocusState
import com.edunest.app.focus.Permissions
import com.edunest.app.ui.AccountScreens
import com.edunest.app.ui.AppsScreen
import com.edunest.app.ui.EduNestTheme
import com.edunest.app.ui.HomeScreen
import com.edunest.app.ui.ParentScreen
import com.edunest.app.ui.SessionLibrary
import com.edunest.app.ui.SessionScreen
import com.edunest.app.ui.SetupScreen
import com.edunest.app.ui.StudentTabs
import com.edunest.backend.Role
import com.edunest.focus.LockRules

class MainActivity : ComponentActivity() {
    /** Goes up each time the student comes back, so permissions are read again after a visit to Settings. */
    private var visits by mutableIntStateOf(0)

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        setContent { EduNestTheme { EduNest(application as EduNestApp, visits) } }
    }

    override fun onResume() {
        super.onResume()
        (application as EduNestApp).focus.onAppOpened()
        visits++
    }
}

@Composable
private fun EduNest(app: EduNestApp, visits: Int) {
    val context = LocalContext.current
    val state by app.focus.state.collectAsStateWithLifecycle()
    val me by app.account.me.collectAsStateWithLifecycle()
    var skippedSignIn by rememberSaveable { mutableStateOf(false) }
    var libraryOpen by rememberSaveable { mutableStateOf(false) }

    val session = state.session
    val person = me
    val activity = LocalActivity.current
    val signingIn = Account.isConnected && person == null && !skippedSignIn
    val darkScreen = signingIn || (session != null && !libraryOpen)
    LaunchedEffect(darkScreen) {
        // Dark screens need light icons in the status bar.
        activity?.window?.let {
            WindowCompat.getInsetsController(it, it.decorView).isAppearanceLightStatusBars = !darkScreen
        }
    }
    LaunchedEffect(visits) { app.account.uploadSessions(app.focus) }

    when {
        session != null && libraryOpen -> SessionLibrary(app.account, onBack = { libraryOpen = false })
        session != null -> SessionScreen(
            session = session,
            remainingMs = state.remainingMs,
            onOpenYouTube = LockRules.YOUTUBE.firstNotNullOfOrNull(context.packageManager::getLaunchIntentForPackage)
                ?.let { intent -> { context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } },
            onOpenLibrary = if (person == null) null else ({ libraryOpen = true }),
            onEnd = app.focus::endEarly,
        )
        signingIn -> AccountScreens(app.account, onSkip = { skippedSignIn = true }, onSignedIn = { skippedSignIn = false })
        person != null && person.role != Role.STUDENT -> ParentScreen(app.account, person)
        else -> StudentTabs(app.account, person, onSignIn = { skippedSignIn = false }) {
            StudyTab(app.focus, state, visits)
        }
    }
}

@Composable
private fun StudyTab(focus: FocusController, state: FocusState, visits: Int) {
    val context = LocalContext.current
    var choosingApps by rememberSaveable { mutableStateOf(false) }
    var setupDone by rememberSaveable { mutableStateOf(Permissions.canLock(context)) }

    // A permission can be turned off in Settings at any time, which brings the setup screen back.
    LaunchedEffect(visits) { if (!Permissions.canLock(context)) setupDone = false }

    when {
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
