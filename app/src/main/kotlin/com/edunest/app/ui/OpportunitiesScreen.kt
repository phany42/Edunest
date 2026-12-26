package com.edunest.app.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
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
import com.edunest.backend.Opportunity
import java.time.LocalDate

private const val SAVED = "saved"

private val filters = listOf(
    null to R.string.filter_all,
    "scholarship" to R.string.filter_scholarship,
    "internship" to R.string.filter_internship,
    "job" to R.string.filter_job,
    SAVED to R.string.filter_saved,
)

@Composable
fun OpportunitiesScreen(account: Account) {
    Text(stringResource(R.string.opportunities_title), style = MaterialTheme.typography.headlineLarge)
    Text(
        stringResource(R.string.opportunities_warning),
        style = MaterialTheme.typography.bodyLarge,
        color = Slate,
        modifier = Modifier.padding(top = 4.dp),
    )
    Loaded(load = { account.ask { it.opportunities() to it.savedOpportunities() } }) { (all, savedAtFirst), _ ->
        var saved by remember { mutableStateOf(savedAtFirst) }
        var filter by rememberSaveable { mutableStateOf<String?>(null) }
        val action = rememberAction()
        Pills { filters.forEach { (value, label) -> ChoicePill(stringResource(label), filter == value) { filter = value } } }
        Problem(action)

        val today = LocalDate.now()
        val shown = all.filter { item ->
            val open = item.deadline?.let { !LocalDate.parse(it).isBefore(today) } ?: true
            when (filter) {
                null -> open
                SAVED -> item.id in saved
                else -> open && item.kind == filter
            }
        }
        if (shown.isEmpty()) Message(stringResource(R.string.opportunities_empty))
        shown.forEach { item ->
            OpportunityItem(
                item = item,
                saved = item.id in saved,
                onSave = { save ->
                    action.run {
                        account.ask { it.setSaved(item.id, save) }
                        saved = if (save) saved + item.id else saved - item.id
                    }
                },
                onReport = { reason -> account.ask { it.reportOpportunity(item.id, reason) } },
            )
            HorizontalDivider()
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun OpportunityItem(
    item: Opportunity,
    saved: Boolean,
    onSave: (Boolean) -> Unit,
    onReport: suspend (String) -> Unit,
) {
    val context = LocalContext.current
    Column(Modifier.fillMaxWidth().padding(vertical = 16.dp)) {
        Text(item.title, style = MaterialTheme.typography.titleMedium)
        Text(item.organisation, style = MaterialTheme.typography.bodyMedium, color = Peacock)
        val deadline = item.deadline
        Text(
            if (deadline == null) {
                stringResource(R.string.no_deadline)
            } else {
                stringResource(R.string.deadline, readableDate(deadline))
            },
            style = MaterialTheme.typography.bodyLarge,
        )
        listOf(item.eligibility, item.location).filter { it.isNotEmpty() }.forEach {
            Text(it, style = MaterialTheme.typography.bodyLarge)
        }
        if (item.fee.isNotEmpty()) Text(stringResource(R.string.fee, item.fee), style = MaterialTheme.typography.bodyLarge)
        Text(
            stringResource(R.string.source_checked, item.sourceName, readableDate(item.checkedOn)),
            style = MaterialTheme.typography.bodyMedium,
            color = Slate,
        )
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            TextAction(R.string.open_official) { openLink(context, item.url) }
            TextAction(if (saved) R.string.saved else R.string.save) { onSave(!saved) }
            ReportButton(onReport)
        }
    }
}
