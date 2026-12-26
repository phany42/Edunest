package com.edunest.app.ui

import androidx.activity.compose.BackHandler
import androidx.annotation.DrawableRes
import androidx.annotation.StringRes
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.edunest.app.R
import com.edunest.app.account.Account
import com.edunest.backend.Me

private enum class Tab(@StringRes val label: Int, @DrawableRes val icon: Int) {
    STUDY(R.string.tab_study, R.drawable.ic_study),
    LIBRARY(R.string.tab_library, R.drawable.ic_library),
    OPPORTUNITIES(R.string.tab_opportunities, R.drawable.ic_opportunities),
    PROGRESS(R.string.tab_progress, R.drawable.ic_progress),
}

/** A student's four areas. [study] fills the first one. */
@Composable
fun StudentTabs(account: Account, me: Me?, onSignIn: () -> Unit, study: @Composable () -> Unit) {
    var tab by rememberSaveable { mutableStateOf(Tab.STUDY) }
    BackHandler(enabled = tab != Tab.STUDY) { tab = Tab.STUDY }
    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        bottomBar = {
            NavigationBar(containerColor = Color.White) {
                Tab.entries.forEach {
                    NavigationBarItem(
                        selected = it == tab,
                        onClick = { tab = it },
                        icon = { Icon(painterResource(it.icon), contentDescription = null) },
                        label = { Text(stringResource(it.label), maxLines = 1) },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = Color.White,
                            selectedTextColor = Ink,
                            indicatorColor = Peacock,
                            unselectedIconColor = Slate,
                            unselectedTextColor = Slate,
                        ),
                    )
                }
            }
        },
    ) { padding ->
        // Only the bottom is taken here. Each screen keeps clear of the status bar by itself.
        val bottom = PaddingValues(bottom = padding.calculateBottomPadding())
        val belowBar = Modifier.padding(bottom).consumeWindowInsets(bottom)
        if (tab == Tab.STUDY) {
            Box(belowBar) { study() }
        } else {
            ScrollingPage(belowBar.statusBarsPadding()) {
                when {
                    !Account.isConnected -> Message(
                        stringResource(R.string.not_connected_body),
                        title = stringResource(R.string.not_connected_title),
                    )
                    me == null -> Message(
                        stringResource(R.string.sign_in_needed_body),
                        button = R.string.sign_in_or_register,
                        title = stringResource(R.string.sign_in_needed_title),
                        onClick = onSignIn,
                    )
                    tab == Tab.LIBRARY -> LibraryScreen(account)
                    tab == Tab.OPPORTUNITIES -> OpportunitiesScreen(account)
                    else -> ProgressScreen(account, me)
                }
            }
        }
    }
}

/** The study library on its own, opened from a running session. */
@Composable
fun SessionLibrary(account: Account, onBack: () -> Unit) {
    BackHandler(onBack = onBack)
    Surface(color = MaterialTheme.colorScheme.background) {
        ScrollingPage(Modifier.safeDrawingPadding()) {
            BackButton(onBack)
            LibraryScreen(account)
        }
    }
}

@Composable
private fun ScrollingPage(modifier: Modifier, content: @Composable ColumnScope.() -> Unit) {
    Column(
        modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 24.dp, vertical = 24.dp),
        content = content,
    )
}
