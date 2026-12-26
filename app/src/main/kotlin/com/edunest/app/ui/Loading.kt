package com.edunest.app.ui

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.widget.Toast
import androidx.annotation.StringRes
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.core.net.toUri
import com.edunest.app.R
import com.edunest.backend.OfflineException
import com.edunest.backend.RefusedException
import com.edunest.backend.SignedOutException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch

/** What went wrong and what to do about it, in words for the person using the app. */
fun explain(context: Context, problem: Exception): String = when (problem) {
    is OfflineException -> context.getString(R.string.error_offline)
    is SignedOutException -> context.getString(R.string.error_signed_out)
    is RefusedException -> when {
        problem.isForPeople -> problem.message.orEmpty()
        problem.code == "otp_expired" -> context.getString(R.string.error_code)
        problem.status == 429 -> context.getString(R.string.error_wait)
        else -> context.getString(R.string.error_other)
    }
    else -> throw problem
}

/** Runs one action at a time for a screen, and holds the message when it fails. */
@Stable
class Action(private val scope: CoroutineScope, private val context: Context) {
    var running by mutableStateOf(false)
        private set
    var problem by mutableStateOf<String?>(null)
        private set

    fun run(work: suspend () -> Unit) {
        if (running) return
        running = true
        problem = null
        scope.launch {
            try {
                work()
            } catch (e: OfflineException) {
                problem = explain(context, e)
            } catch (e: RefusedException) {
                problem = explain(context, e)
            } catch (e: SignedOutException) {
                problem = explain(context, e)
            } finally {
                running = false
            }
        }
    }
}

@Composable
fun rememberAction(): Action {
    val scope = rememberCoroutineScope()
    val context = LocalContext.current
    return remember { Action(scope, context) }
}

@Composable
fun Problem(action: Action) {
    action.problem?.let {
        Text(
            it,
            style = MaterialTheme.typography.bodyLarge,
            color = MaterialTheme.colorScheme.error,
            modifier = Modifier.padding(vertical = 8.dp),
        )
    }
}

/** Loads something from the server and shows it, with a way to try again when that fails. */
@Composable
fun <T : Any> Loaded(load: suspend () -> T, content: @Composable (value: T, reload: () -> Unit) -> Unit) {
    var version by remember { mutableIntStateOf(0) }
    var value by remember { mutableStateOf<T?>(null) }
    val action = rememberAction()
    LaunchedEffect(version) { action.run { value = load() } }

    val loaded = value
    when {
        loaded != null -> content(loaded) { version++ }
        action.problem != null -> Message(action.problem.orEmpty(), R.string.try_again) { version++ }
        else -> {
            val label = stringResource(R.string.loading)
            Box(Modifier.fillMaxWidth().padding(48.dp), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(Modifier.semantics { contentDescription = label })
            }
        }
    }
}

/** A short explanation with one thing to do about it. */
@Composable
fun Message(body: String, @StringRes button: Int? = null, title: String? = null, onClick: () -> Unit = {}) {
    Column(
        Modifier.fillMaxWidth().padding(vertical = 24.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        if (title != null) Text(title, style = MaterialTheme.typography.headlineSmall)
        Text(body, style = MaterialTheme.typography.bodyLarge, color = Slate)
        if (button != null) MainButton(stringResource(button), onClick)
    }
}

fun openLink(context: Context, url: String) {
    try {
        context.startActivity(Intent(Intent.ACTION_VIEW, url.toUri()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    } catch (_: ActivityNotFoundException) {
        Toast.makeText(context, R.string.error_no_app, Toast.LENGTH_LONG).show()
    }
}
