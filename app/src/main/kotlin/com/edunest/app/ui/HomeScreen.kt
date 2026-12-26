package com.edunest.app.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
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
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringArrayResource
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.edunest.app.R
import com.edunest.app.focus.InstalledApps
import com.edunest.app.focus.formatStudied
import com.edunest.focus.FinishedSession
import com.edunest.focus.LockLevel
import com.edunest.focus.LockRules
import com.edunest.focus.Outcome
import com.edunest.focus.studiedSince
import java.time.LocalDate
import java.time.ZoneId

private val durations = listOf(30, 60, 90)

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun HomeScreen(
    history: List<FinishedSession>,
    choices: Map<String, Boolean>,
    onChooseApps: () -> Unit,
    onStart: (subject: String, durationMs: Long, level: LockLevel) -> Unit,
) {
    val context = LocalContext.current
    val subjects = stringArrayResource(R.array.subjects)
    var subject by rememberSaveable { mutableStateOf(subjects.first()) }
    var minutes by rememberSaveable { mutableIntStateOf(durations.first()) }
    var level by rememberSaveable { mutableStateOf(LockLevel.SOCIAL_AND_GAMES) }
    val socialCount = remember(choices) {
        LockRules.appsToLock(
            LockLevel.SOCIAL_AND_GAMES,
            InstalledApps.list(context),
            InstalledApps.essentials(context),
            choices,
        ).size
    }

    Surface(color = MaterialTheme.colorScheme.background) {
        Column(Modifier.fillMaxSize().safeDrawingPadding()) {
            Column(
                Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 24.dp, vertical = 24.dp),
            ) {
                Text(stringResource(R.string.home_title), style = MaterialTheme.typography.headlineLarge)
                val today = history.studiedSince(startOfToday())
                if (today >= 60_000) {
                    Text(
                        stringResource(R.string.home_today, formatStudied(context, today)),
                        style = MaterialTheme.typography.bodyLarge,
                        color = Slate,
                    )
                }
                FlowRow(
                    Modifier.padding(top = 16.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    subjects.forEach { ChoicePill(it, selected = it == subject, onClick = { subject = it }) }
                }

                Section(R.string.home_duration) {
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        durations.forEach {
                            ChoicePill(
                                stringResource(R.string.duration_minutes, it),
                                selected = it == minutes,
                                onClick = { minutes = it },
                            )
                        }
                    }
                }

                Section(R.string.home_lock) {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        ChoiceRow(
                            title = stringResource(R.string.level_social),
                            detail = pluralStringResource(R.plurals.level_social_detail, socialCount, socialCount),
                            selected = level == LockLevel.SOCIAL_AND_GAMES,
                            onClick = { level = LockLevel.SOCIAL_AND_GAMES },
                        )
                        ChoiceRow(
                            title = stringResource(R.string.level_everything),
                            detail = stringResource(R.string.level_everything_detail),
                            selected = level == LockLevel.EVERYTHING_ELSE,
                            onClick = { level = LockLevel.EVERYTHING_ELSE },
                        )
                    }
                    if (level == LockLevel.SOCIAL_AND_GAMES) {
                        TextButton(onClick = onChooseApps) {
                            Text(stringResource(R.string.home_choose_apps), style = MaterialTheme.typography.labelLarge)
                        }
                    }
                }

                if (history.isNotEmpty()) {
                    Section(R.string.home_recent) { history.take(5).forEach { RecentSession(it) } }
                }
            }
            MainButton(
                text = stringResource(R.string.home_start),
                onClick = { onStart(subject, minutes * 60_000L, level) },
                modifier = Modifier.padding(horizontal = 24.dp, vertical = 16.dp),
            )
        }
    }
}

@Composable
private fun Section(title: Int, content: @Composable ColumnScope.() -> Unit) {
    Text(
        stringResource(title),
        style = MaterialTheme.typography.headlineSmall,
        modifier = Modifier.padding(top = 32.dp, bottom = 12.dp),
    )
    Column(content = content)
}

@Composable
private fun RecentSession(session: FinishedSession) {
    val context = LocalContext.current
    val outcome = when (session.outcome) {
        Outcome.COMPLETED -> R.string.outcome_completed
        Outcome.ENDED_EARLY -> R.string.outcome_ended_early
        Outcome.INTERRUPTED -> R.string.outcome_interrupted
    }
    Row(Modifier.fillMaxWidth().padding(vertical = 8.dp)) {
        Column(Modifier.weight(1f)) {
            Text(session.subject, style = MaterialTheme.typography.titleMedium)
            Text(stringResource(outcome), style = MaterialTheme.typography.bodyMedium, color = Slate)
        }
        Text(
            stringResource(
                R.string.recent_line,
                formatStudied(context, session.studiedMs),
                formatStudied(context, session.plannedMs),
            ),
            style = MaterialTheme.typography.bodyLarge,
        )
    }
}

private fun startOfToday(): Long =
    LocalDate.now().atStartOfDay(ZoneId.systemDefault()).toInstant().toEpochMilli()
