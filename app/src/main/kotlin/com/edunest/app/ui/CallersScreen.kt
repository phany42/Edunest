package com.edunest.app.ui

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.edunest.app.R
import com.edunest.app.focus.Permissions
import com.edunest.focus.CallRules

/** The numbers that may call during study time. Android's permissions are asked for only once somebody is on the list. */
@SuppressLint("NewApi") // Everything about screening is behind Permissions.callsCanWait.
@Composable
fun CallersScreen(
    visits: Int,
    callers: Map<String, String>,
    onAdd: (number: String, name: String) -> Unit,
    onRemove: (number: String) -> Unit,
    onBack: () -> Unit,
) {
    val context = LocalContext.current
    var answers by remember { mutableIntStateOf(0) }
    var name by rememberSaveable { mutableStateOf("") }
    var number by rememberSaveable { mutableStateOf("") }
    val screens = remember(visits, answers) { Permissions.callsCanWait && Permissions.screensCalls(context) }
    val contacts = remember(visits, answers) { Permissions.readsContacts(context) }

    val askContacts = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { allowed ->
        answers++
        // Android stops asking after a second refusal, so the student is taken to the setting instead.
        if (!allowed) context.startActivity(Permissions.appInfoIntent(context))
    }
    val askScreening = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) {
        answers++
        if (it.resultCode == Activity.RESULT_OK && !contacts) askContacts.launch(Manifest.permission.READ_CONTACTS)
    }

    fun add() {
        val first = callers.isEmpty()
        onAdd(number, name)
        name = ""
        number = ""
        if (first && Permissions.callsCanWait && !screens) askScreening.launch(Permissions.screenCallsIntent(context))
    }

    Surface(color = MaterialTheme.colorScheme.background) {
        Column(
            Modifier.fillMaxSize().safeDrawingPadding().imePadding().verticalScroll(rememberScrollState())
                .padding(horizontal = 24.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            BackButton(onBack)
            Text(stringResource(R.string.callers_title), style = MaterialTheme.typography.headlineLarge)
            Words(R.string.callers_body)
            when {
                !Permissions.callsCanWait -> Words(R.string.callers_old_phone)
                callers.isEmpty() -> Words(R.string.callers_none)
                !screens -> Ask(R.string.callers_allow) { askScreening.launch(Permissions.screenCallsIntent(context)) }
                !contacts -> Ask(R.string.callers_allow_contacts) { askContacts.launch(Manifest.permission.READ_CONTACTS) }
            }
            callers.forEach { (key, who) ->
                Caller(who, key, onRemove = { onRemove(key) })
                HorizontalDivider()
            }
            if (callers.size >= CallRules.MAX_CALLERS) {
                Words(R.string.callers_full)
            } else {
                OutlinedTextField(
                    name,
                    { name = it.take(30) },
                    label = { Text(stringResource(R.string.callers_name)) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    number,
                    { number = it.take(20) },
                    label = { Text(stringResource(R.string.callers_number)) },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                    modifier = Modifier.fillMaxWidth(),
                )
                MainButton(
                    stringResource(R.string.callers_add),
                    onClick = ::add,
                    enabled = name.isNotBlank() && CallRules.key(number).length == 10,
                    modifier = Modifier.padding(bottom = 24.dp),
                )
            }
        }
    }
}

@Composable
private fun Words(text: Int) = Text(stringResource(text), style = MaterialTheme.typography.bodyLarge, color = Slate)

@Composable
private fun Ask(why: Int, onAllow: () -> Unit) {
    Words(why)
    Button(onClick = onAllow) {
        Text(stringResource(R.string.setup_allow), style = MaterialTheme.typography.labelLarge)
    }
}

@Composable
private fun Caller(name: String, number: String, onRemove: () -> Unit) {
    val remove = stringResource(R.string.callers_remove_name, name)
    Row(verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Text(name, style = MaterialTheme.typography.titleMedium)
            Text(number, style = MaterialTheme.typography.bodyMedium, color = Slate)
        }
        TextButton(onClick = onRemove, modifier = Modifier.semantics { contentDescription = remove }) {
            Text(stringResource(R.string.callers_remove), style = MaterialTheme.typography.labelLarge)
        }
    }
}
