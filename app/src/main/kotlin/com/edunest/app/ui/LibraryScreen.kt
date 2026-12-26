package com.edunest.app.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.edunest.app.R
import com.edunest.app.account.Account
import com.edunest.backend.Resource
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale

private val kinds = mapOf(
    "video" to R.string.kind_video,
    "pdf" to R.string.kind_pdf,
    "notes" to R.string.kind_notes,
    "model_paper" to R.string.kind_model_paper,
    "website" to R.string.kind_website,
)

@Composable
fun LibraryScreen(account: Account) {
    var reading by remember { mutableStateOf<Resource?>(null) }
    val notes = reading
    if (notes != null) {
        BackHandler { reading = null }
        BackButton { reading = null }
        Text(notes.title, style = MaterialTheme.typography.headlineLarge)
        Text(notes.body.orEmpty(), style = MaterialTheme.typography.bodyLarge, modifier = Modifier.padding(top = 16.dp))
        return
    }

    Text(stringResource(R.string.library_title), style = MaterialTheme.typography.headlineLarge)
    Loaded(load = { account.ask { it.resources() to it.completedResources() } }) { (resources, completedAtFirst), _ ->
        var completed by remember { mutableStateOf(completedAtFirst) }
        var subject by rememberSaveable { mutableStateOf<String?>(null) }
        val subjects = remember(resources) { resources.mapNotNull { it.subjects?.name }.distinct() }
        val action = rememberAction()

        if (subjects.isNotEmpty()) {
            Pills {
                ChoicePill(stringResource(R.string.filter_all), subject == null) { subject = null }
                subjects.forEach { ChoicePill(it, subject == it) { subject = it } }
            }
        }
        Problem(action)
        val shown = resources.filter { subject == null || it.subjects?.name == subject }
        if (shown.isEmpty()) Message(stringResource(R.string.library_empty))
        shown.forEach { resource ->
            ResourceItem(
                resource = resource,
                done = resource.id in completed,
                onRead = { reading = resource },
                onDone = { done ->
                    action.run {
                        account.ask { it.setCompleted(resource.id, done) }
                        completed = if (done) completed + resource.id else completed - resource.id
                    }
                },
                onReport = { reason -> account.ask { it.reportResource(resource.id, reason) } },
            )
            HorizontalDivider()
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun ResourceItem(
    resource: Resource,
    done: Boolean,
    onRead: () -> Unit,
    onDone: (Boolean) -> Unit,
    onReport: suspend (String) -> Unit,
) {
    val context = LocalContext.current
    Column(Modifier.fillMaxWidth().padding(vertical = 16.dp)) {
        val kind = kinds[resource.kind]?.let { stringResource(it) } ?: resource.kind
        Text(resource.title, style = MaterialTheme.typography.titleMedium)
        Text(
            listOfNotNull(kind, resource.classLevel, resource.board, resource.language).joinToString(", "),
            style = MaterialTheme.typography.bodyMedium,
            color = Peacock,
        )
        if (resource.description.isNotEmpty()) Text(resource.description, style = MaterialTheme.typography.bodyLarge)
        Text(
            stringResource(R.string.source_checked, resource.sourceName, readableDate(resource.checkedOn)),
            style = MaterialTheme.typography.bodyMedium,
            color = Slate,
        )
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            val url = resource.url
            if (resource.body != null) TextAction(R.string.read, onRead)
            if (url != null) TextAction(R.string.open) { openLink(context, url) }
            TextAction(if (done) R.string.done else R.string.mark_done) { onDone(!done) }
            ReportButton(onReport)
        }
    }
}

@Composable
fun Pills(content: @Composable () -> Unit) {
    Row(
        Modifier.horizontalScroll(rememberScrollState()).padding(vertical = 12.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) { content() }
}

@Composable
fun ReportButton(onReport: suspend (String) -> Unit) {
    var asking by rememberSaveable { mutableStateOf(false) }
    var sent by rememberSaveable { mutableStateOf(false) }
    val action = rememberAction()
    if (sent) {
        Text(
            stringResource(R.string.report_sent),
            style = MaterialTheme.typography.bodyMedium,
            color = Slate,
            modifier = Modifier.padding(vertical = 12.dp),
        )
    } else {
        TextAction(R.string.report) { asking = true }
    }
    if (!asking) return
    AlertDialog(
        onDismissRequest = { asking = false },
        title = { Text(stringResource(R.string.report_title), style = MaterialTheme.typography.headlineSmall) },
        text = {
            Column {
                listOf(R.string.report_broken, R.string.report_wrong, R.string.report_unsafe).forEach { id ->
                    val reason = stringResource(id)
                    TextButton(
                        enabled = !action.running,
                        onClick = {
                            action.run {
                                onReport(reason)
                                sent = true
                                asking = false
                            }
                        },
                    ) { Text(reason, style = MaterialTheme.typography.bodyLarge) }
                }
                Problem(action)
            }
        },
        confirmButton = { TextAction(R.string.cancel) { asking = false } },
    )
}

private val dateFormat = DateTimeFormatter.ofPattern("d MMM yyyy", Locale.ENGLISH)

/** 2026-12-26 as 26 Dec 2026. */
fun readableDate(isoDate: String): String = LocalDate.parse(isoDate).format(dateFormat)
