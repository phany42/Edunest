package com.edunest.app.ui

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.selection.toggleable
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import androidx.core.graphics.drawable.toBitmap
import com.edunest.app.R
import com.edunest.app.focus.InstalledApps
import com.edunest.focus.InstalledApp
import com.edunest.focus.LockRules

@Composable
fun AppsScreen(choices: Map<String, Boolean>, onChoose: (InstalledApp, Boolean) -> Unit, onBack: () -> Unit) {
    val context = LocalContext.current
    val essentials = remember { InstalledApps.essentials(context) }
    // Locked apps are listed first. The order is fixed on opening, so rows do not jump when switched.
    val apps = remember {
        InstalledApps.list(context)
            .filterNot { LockRules.isNeverLocked(it.packageName, essentials) }
            .sortedByDescending { LockRules.isSociallyLocked(it, essentials, choices) }
    }

    Surface(color = MaterialTheme.colorScheme.background) {
        LazyColumn(Modifier.fillMaxSize().safeDrawingPadding().padding(horizontal = 24.dp)) {
            item {
                Column(Modifier.padding(bottom = 16.dp)) {
                    TextButton(onClick = onBack) {
                        Text(stringResource(R.string.back), style = MaterialTheme.typography.labelLarge)
                    }
                    Text(stringResource(R.string.apps_title), style = MaterialTheme.typography.headlineLarge)
                    Text(
                        stringResource(R.string.apps_body),
                        style = MaterialTheme.typography.bodyLarge,
                        color = Slate,
                    )
                }
            }
            items(apps, key = { it.packageName }) { app ->
                AppRow(app, LockRules.isSociallyLocked(app, essentials, choices)) { onChoose(app, it) }
            }
        }
    }
}

@Composable
private fun AppRow(app: InstalledApp, locked: Boolean, onChange: (Boolean) -> Unit) {
    val context = LocalContext.current
    val icon = remember(app.packageName) {
        runCatching {
            context.packageManager.getApplicationIcon(app.packageName).toBitmap(96, 96).asImageBitmap()
        }.getOrNull()
    }
    Row(
        Modifier
            .fillMaxWidth()
            .toggleable(value = locked, role = Role.Switch, onValueChange = onChange)
            .padding(vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        if (icon != null) Image(icon, contentDescription = null, modifier = Modifier.size(40.dp))
        Text(app.label, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
        Switch(checked = locked, onCheckedChange = null)
    }
}
