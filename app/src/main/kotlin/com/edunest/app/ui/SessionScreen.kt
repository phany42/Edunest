package com.edunest.app.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.edunest.app.R
import com.edunest.app.focus.formatClock
import com.edunest.app.focus.formatStudied
import com.edunest.focus.FocusSession

@Composable
fun SessionScreen(
    session: FocusSession,
    remainingMs: Long,
    onOpenYouTube: (() -> Unit)?,
    onOpenLibrary: (() -> Unit)?,
    onEnd: () -> Unit,
) {
    var confirmingEnd by rememberSaveable { mutableStateOf(false) }

    Surface(color = Peacock, contentColor = Color.White) {
        Column(
            Modifier
                .fillMaxSize()
                .safeDrawingPadding()
                .verticalScroll(rememberScrollState())
                .padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(24.dp, Alignment.CenterVertically),
        ) {
            Text(session.subject, style = MaterialTheme.typography.headlineLarge)
            Box(Modifier.widthIn(max = 340.dp).fillMaxWidth().aspectRatio(1f), contentAlignment = Alignment.Center) {
                NestTimer(done = 1f - remainingMs.toFloat() / session.durationMs, modifier = Modifier.fillMaxSize())
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        formatClock(remainingMs),
                        style = if (remainingMs >= 3_600_000) {
                            MaterialTheme.typography.displayLarge.copy(fontSize = MaterialTheme.typography.displayLarge.fontSize * 0.72f)
                        } else {
                            MaterialTheme.typography.displayLarge
                        },
                    )
                    Text(
                        stringResource(R.string.session_left, formatStudied(LocalContext.current, session.durationMs)),
                        style = MaterialTheme.typography.bodyLarge,
                    )
                }
            }
            Text(
                pluralStringResource(R.plurals.session_locked, session.lockedApps.size, session.lockedApps.size),
                style = MaterialTheme.typography.bodyLarge,
                textAlign = TextAlign.Center,
            )
            Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
                if (onOpenYouTube != null) {
                    MainButton(stringResource(R.string.session_open_youtube), onOpenYouTube)
                }
                if (onOpenLibrary != null) {
                    TextButton(onClick = onOpenLibrary, modifier = Modifier.heightIn(min = 56.dp)) {
                        Text(
                            stringResource(R.string.session_library),
                            style = MaterialTheme.typography.labelLarge,
                            color = Color.White,
                        )
                    }
                }
                TextButton(onClick = { confirmingEnd = true }, modifier = Modifier.heightIn(min = 56.dp)) {
                    Text(
                        stringResource(R.string.session_end),
                        style = MaterialTheme.typography.bodyLarge,
                        color = Color.White,
                    )
                }
            }
        }
    }

    if (confirmingEnd) {
        AlertDialog(
            onDismissRequest = { confirmingEnd = false },
            title = { Text(stringResource(R.string.end_title), style = MaterialTheme.typography.headlineSmall) },
            text = { Text(stringResource(R.string.end_body), style = MaterialTheme.typography.bodyLarge) },
            confirmButton = {
                TextButton(onClick = { confirmingEnd = false }) {
                    Text(stringResource(R.string.end_cancel), style = MaterialTheme.typography.labelLarge)
                }
            },
            dismissButton = {
                TextButton(onClick = onEnd) {
                    Text(stringResource(R.string.end_confirm), style = MaterialTheme.typography.bodyLarge)
                }
            },
        )
    }
}
