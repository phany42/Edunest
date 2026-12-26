package com.edunest.app.ui

import android.Manifest
import android.content.ActivityNotFoundException
import android.content.Intent
import android.provider.Settings
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.edunest.app.R
import com.edunest.app.focus.Access
import com.edunest.app.focus.Permissions

private data class Step(val access: Access, val title: Int, val why: Int)

private val steps = listOf(
    Step(Access.USAGE, R.string.setup_usage, R.string.setup_usage_why),
    Step(Access.OVERLAY, R.string.setup_overlay, R.string.setup_overlay_why),
    Step(Access.DO_NOT_DISTURB, R.string.setup_dnd, R.string.setup_dnd_why),
    Step(Access.NOTIFICATIONS, R.string.setup_notifications, R.string.setup_notifications_why),
)

@Composable
fun SetupScreen(visits: Int, onContinue: () -> Unit, onBack: () -> Unit) {
    val context = LocalContext.current
    var answers by remember { mutableIntStateOf(0) }
    val granted = remember(visits, answers) {
        steps.map { it.access }.filter { Permissions.isGranted(context, it) }.toSet()
    }
    val askForNotifications = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission(),
    ) { allowed ->
        answers++
        // Android stops asking after a second refusal, so the student is taken to the setting instead.
        if (!allowed) context.startActivity(Permissions.settingsIntent(context, Access.NOTIFICATIONS))
    }

    fun ask(access: Access) {
        if (access == Access.NOTIFICATIONS && Build.VERSION.SDK_INT >= 33) {
            askForNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)
            return
        }
        try {
            context.startActivity(Permissions.settingsIntent(context, access))
        } catch (_: ActivityNotFoundException) {
            context.startActivity(Intent(Settings.ACTION_SETTINGS))
        }
    }

    Surface(color = MaterialTheme.colorScheme.background) {
        Column(Modifier.fillMaxSize().safeDrawingPadding()) {
            Column(
                Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 24.dp),
            ) {
                BackButton(onBack)
                Text(stringResource(R.string.setup_title), style = MaterialTheme.typography.headlineLarge)
                Text(
                    stringResource(R.string.setup_body),
                    style = MaterialTheme.typography.bodyLarge,
                    color = Slate,
                    modifier = Modifier.padding(top = 8.dp, bottom = 16.dp),
                )
                steps.forEach { step ->
                    StepRow(step, step.access in granted, onAllow = { ask(step.access) })
                    HorizontalDivider()
                }
                if (Build.VERSION.SDK_INT >= 33 && !Permissions.canLock(context)) {
                    Text(
                        stringResource(R.string.setup_restricted),
                        style = MaterialTheme.typography.bodyMedium,
                        color = Slate,
                        modifier = Modifier.padding(top = 20.dp),
                    )
                    TextButton(onClick = { context.startActivity(Permissions.appInfoIntent(context)) }) {
                        Text(stringResource(R.string.setup_open_app_info), style = MaterialTheme.typography.labelLarge)
                    }
                }
            }
            MainButton(
                text = stringResource(R.string.setup_continue),
                onClick = onContinue,
                // Notifications are useful but the lock works without them.
                enabled = granted.containsAll(Access.entries - Access.NOTIFICATIONS),
                modifier = Modifier.padding(horizontal = 24.dp, vertical = 16.dp),
            )
        }
    }
}

@Composable
private fun StepRow(step: Step, granted: Boolean, onAllow: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().padding(vertical = 16.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        Column(Modifier.weight(1f)) {
            Text(stringResource(step.title), style = MaterialTheme.typography.titleMedium)
            Text(stringResource(step.why), style = MaterialTheme.typography.bodyMedium, color = Slate)
        }
        if (granted) {
            Text(stringResource(R.string.setup_allowed), style = MaterialTheme.typography.labelLarge, color = Peacock)
        } else {
            Button(onClick = onAllow) {
                Text(stringResource(R.string.setup_allow), style = MaterialTheme.typography.labelLarge)
            }
        }
    }
}
