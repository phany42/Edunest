package com.edunest.app.ui

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.edunest.app.R
import com.edunest.app.account.Account
import com.edunest.backend.Child
import com.edunest.backend.Me
import com.edunest.backend.Role

/** A parent sees progress reports and nothing else. */
@Composable
fun ParentScreen(account: Account, me: Me) {
    Surface(color = MaterialTheme.colorScheme.background) {
        Column(Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(24.dp)) {
            if (me.role == Role.ADMIN) {
                Message(stringResource(R.string.admin_notice))
            } else {
                Text(stringResource(R.string.parent_title), style = MaterialTheme.typography.headlineLarge)
                Loaded(load = { account.ask { it.children() } }) { children, reload ->
                    if (children.isEmpty()) Message(stringResource(R.string.parent_none))
                    children.forEach { ChildSection(account, it, reload) }
                }
            }
            AccountSection(account, userCode = null)
        }
    }
}

@Composable
private fun ChildSection(account: Account, child: Child, reload: () -> Unit) {
    val action = rememberAction()
    val report = child.report
    Text(child.name, style = MaterialTheme.typography.headlineSmall, modifier = Modifier.padding(top = 24.dp))
    if (report != null) {
        Text(stringResource(R.string.progress_title), style = MaterialTheme.typography.bodyLarge, color = Slate)
        Report(report)
    } else {
        Text(
            stringResource(R.string.parent_approve_body, child.name),
            style = MaterialTheme.typography.bodyLarge,
            modifier = Modifier.padding(vertical = 8.dp),
        )
        Problem(action)
        MainButton(stringResource(R.string.parent_approve), enabled = !action.running, onClick = {
            action.run {
                account.ask { it.approveChild(child.studentId) }
                account.refreshMe()
                reload()
            }
        })
    }
}
