package com.edunest.app.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.edunest.app.R

/** Shown on phones whose built-in browser is too old for the lessons. */
@Composable
fun UpdateScreen(onUpdate: () -> Unit) {
    Surface(color = MaterialTheme.colorScheme.background) {
        Column(
            Modifier.fillMaxSize().safeDrawingPadding().padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp, Alignment.CenterVertically),
        ) {
            Text(stringResource(R.string.update_title), style = MaterialTheme.typography.headlineLarge)
            Text(stringResource(R.string.update_body), style = MaterialTheme.typography.bodyLarge, color = Slate)
            MainButton(stringResource(R.string.update_open), onUpdate)
        }
    }
}
