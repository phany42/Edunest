package com.edunest.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.unit.dp
import com.edunest.app.R
import com.edunest.app.account.Account
import com.edunest.app.focus.formatStudied
import com.edunest.backend.LeaderboardRow
import com.edunest.backend.Me
import com.edunest.backend.ProgressReport
import java.time.LocalDate
import java.time.format.TextStyle
import java.util.Locale

@Composable
fun ProgressScreen(account: Account, me: Me) {
    Text(stringResource(R.string.progress_title), style = MaterialTheme.typography.headlineLarge)
    Loaded(load = { account.ask { it.progress() to it.leaderboard() } }) { (report, leaderboard), reload ->
        Report(report)
        Leaderboard(account, me, leaderboard, reload)
    }
    AccountSection(account, me.userCode)
}

/** One student's week. Shown to the student and to an approved parent. */
@Composable
fun Report(report: ProgressReport) {
    val context = LocalContext.current
    Row(Modifier.padding(top = 8.dp), verticalAlignment = Alignment.Bottom, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(
            formatStudied(context, report.studiedMs),
            style = MaterialTheme.typography.displayLarge.copy(fontSize = MaterialTheme.typography.displayLarge.fontSize * 0.6f),
            color = Peacock,
        )
        Text(
            stringResource(R.string.progress_studied),
            style = MaterialTheme.typography.bodyLarge,
            modifier = Modifier.padding(bottom = 14.dp),
        )
    }
    WeekChart(report)
    Text(
        pluralStringResource(R.plurals.progress_sessions, report.sessions, report.sessions, report.finishedSessions),
        style = MaterialTheme.typography.bodyLarge,
        modifier = Modifier.padding(top = 12.dp),
    )
    Text(
        pluralStringResource(R.plurals.progress_lessons, report.lessonsCompleted, report.lessonsCompleted),
        style = MaterialTheme.typography.bodyLarge,
    )
    if (report.subjects.isNotEmpty()) {
        Heading(R.string.progress_subjects)
        report.subjects.forEach { ValueRow(it.subject, formatStudied(context, it.studiedMs)) }
    }
}

@Composable
private fun WeekChart(report: ProgressReport) {
    val context = LocalContext.current
    val most = report.days.maxOf { it.studiedMs }.coerceAtLeast(1)
    Row(Modifier.fillMaxWidth().height(170.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        report.days.forEach { day ->
            val name = LocalDate.parse(day.day).dayOfWeek
            val description = name.getDisplayName(TextStyle.FULL, Locale.ENGLISH) + ", " + formatStudied(context, day.studiedMs)
            Column(
                Modifier.weight(1f).fillMaxHeight().clearAndSetSemantics { contentDescription = description },
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Bottom,
            ) {
                if (day.studiedMs >= 60_000) {
                    Text((day.studiedMs / 60_000).toString(), style = MaterialTheme.typography.bodyMedium)
                }
                Box(
                    Modifier
                        .fillMaxWidth()
                        .height((4 + 105 * day.studiedMs / most).toInt().dp)
                        .background(
                            if (day.studiedMs > 0) Peacock else Lagoon,
                            RoundedCornerShape(topStart = 6.dp, topEnd = 6.dp),
                        ),
                )
                Text(
                    name.getDisplayName(TextStyle.SHORT, Locale.ENGLISH),
                    style = MaterialTheme.typography.bodyMedium,
                    color = Slate,
                )
            }
        }
    }
}

@Composable
private fun Leaderboard(account: Account, me: Me, rows: List<LeaderboardRow>, reload: () -> Unit) {
    var joining by rememberSaveable { mutableStateOf(false) }
    var name by rememberSaveable { mutableStateOf(me.leaderboardName.orEmpty()) }
    val action = rememberAction()

    fun setName(newName: String) = action.run {
        account.ask { it.setLeaderboardName(newName) }
        account.refreshMe()
        joining = false
        reload()
    }

    Heading(R.string.leaderboard_title)
    Text(stringResource(R.string.leaderboard_body), style = MaterialTheme.typography.bodyLarge, color = Slate)
    if (rows.isEmpty()) {
        Text(
            stringResource(R.string.leaderboard_empty),
            style = MaterialTheme.typography.bodyLarge,
            modifier = Modifier.padding(vertical = 8.dp),
        )
    }
    val context = LocalContext.current
    rows.forEach { row ->
        Row(Modifier.fillMaxWidth().padding(vertical = 8.dp)) {
            Text(row.place.toString(), style = MaterialTheme.typography.titleMedium, modifier = Modifier.width(40.dp))
            Text(
                if (row.isMe) stringResource(R.string.leaderboard_me, row.name) else row.name,
                style = if (row.isMe) MaterialTheme.typography.titleMedium else MaterialTheme.typography.bodyLarge,
                modifier = Modifier.weight(1f),
            )
            Text(formatStudied(context, row.studiedMs), style = MaterialTheme.typography.bodyLarge)
        }
    }
    if (joining) {
        OutlinedTextField(
            value = name,
            onValueChange = { name = it.take(24) },
            label = { Text(stringResource(R.string.leaderboard_name)) },
            supportingText = { Text(stringResource(R.string.leaderboard_name_help)) },
            singleLine = true,
            modifier = Modifier.fillMaxWidth(),
        )
    }
    Problem(action)
    when {
        me.onLeaderboard -> TextAction(R.string.leaderboard_leave) { setName("") }
        joining -> MainButton(
            stringResource(R.string.leaderboard_join),
            onClick = { setName(name) },
            enabled = !action.running && name.trim().length >= 2,
        )
        else -> TextAction(R.string.leaderboard_join) { joining = true }
    }
}

/** Sign out and delete, for students and parents alike. */
@Composable
fun AccountSection(account: Account, userCode: String?) {
    var confirming by rememberSaveable { mutableStateOf(false) }
    val action = rememberAction()
    Heading(R.string.account_title)
    if (userCode != null) {
        Text(
            stringResource(R.string.account_user_id, groupedUserId(userCode)),
            style = MaterialTheme.typography.bodyLarge,
        )
    }
    Problem(action)
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        TextAction(R.string.sign_out) { action.run { account.signOut() } }
        TextAction(R.string.delete_account) { confirming = true }
    }
    if (confirming) {
        AlertDialog(
            onDismissRequest = { confirming = false },
            title = { Text(stringResource(R.string.delete_title), style = MaterialTheme.typography.headlineSmall) },
            text = { Text(stringResource(R.string.delete_body), style = MaterialTheme.typography.bodyLarge) },
            confirmButton = { TextAction(R.string.cancel) { confirming = false } },
            dismissButton = {
                TextAction(R.string.delete_confirm) {
                    confirming = false
                    action.run { account.deleteAccount() }
                }
            },
        )
    }
}
