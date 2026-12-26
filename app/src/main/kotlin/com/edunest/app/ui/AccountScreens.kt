package com.edunest.app.ui

import androidx.activity.compose.BackHandler
import androidx.annotation.StringRes
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Checkbox
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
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
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import com.edunest.app.R
import com.edunest.app.account.Account
import com.edunest.backend.EduNestApi
import com.edunest.backend.Registration

private enum class Page { WELCOME, REGISTER, STUDENT, PARENT }

/** Everything before someone is signed in. [onSignedIn] runs once the account is ready to use. */
@Composable
fun AccountScreens(account: Account, onSkip: () -> Unit, onSignedIn: () -> Unit) {
    var page by rememberSaveable { mutableStateOf(Page.WELCOME) }
    var newUserId by rememberSaveable { mutableStateOf<String?>(null) }
    val action = rememberAction()

    fun finish() = action.run {
        account.refreshMe()
        onSignedIn()
    }

    BackHandler(enabled = page != Page.WELCOME && newUserId == null) { page = Page.WELCOME }
    val userId = newUserId
    when {
        userId != null -> UserIdPage(userId, action, onContinue = ::finish)
        page == Page.WELCOME -> WelcomePage(
            onRegister = { page = Page.REGISTER },
            onStudent = { page = Page.STUDENT },
            onParent = { page = Page.PARENT },
            onSkip = onSkip,
        )
        page == Page.REGISTER -> RegisterPage(account, onBack = { page = Page.WELCOME }, onRegistered = { newUserId = it })
        page == Page.STUDENT -> StudentSignInPage(account, onBack = { page = Page.WELCOME }, onSignedIn = onSignedIn)
        else -> ParentSignInPage(account, onBack = { page = Page.WELCOME }, onSignedIn = onSignedIn)
    }
}

@Composable
private fun WelcomePage(onRegister: () -> Unit, onStudent: () -> Unit, onParent: () -> Unit, onSkip: () -> Unit) {
    StatusBarIcons(onDarkScreen = true)
    Column(
        Modifier.fillMaxSize().background(Peacock).safeDrawingPadding().verticalScroll(rememberScrollState()).padding(24.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp, Alignment.Bottom),
    ) {
        Image(painterResource(R.drawable.ic_nest), contentDescription = null, modifier = Modifier.size(140.dp))
        Text(
            stringResource(R.string.welcome_title),
            style = MaterialTheme.typography.headlineLarge.copy(
                fontSize = MaterialTheme.typography.headlineLarge.fontSize * 1.25f,
                lineHeight = MaterialTheme.typography.headlineLarge.lineHeight * 1.25f,
            ),
            color = Color.White,
        )
        Text(
            stringResource(R.string.welcome_body),
            style = MaterialTheme.typography.bodyLarge,
            color = Color.White,
            modifier = Modifier.padding(bottom = 20.dp),
        )
        MainButton(stringResource(R.string.welcome_register), onRegister)
        listOf(R.string.welcome_student to onStudent, R.string.welcome_parent to onParent).forEach { (label, onClick) ->
            OutlinedButton(onClick, Modifier.fillMaxWidth().heightIn(min = 56.dp)) {
                Text(stringResource(label), style = MaterialTheme.typography.labelLarge, color = Color.White)
            }
        }
        TextButton(onSkip, Modifier.fillMaxWidth().heightIn(min = 48.dp)) {
            Text(stringResource(R.string.welcome_skip), style = MaterialTheme.typography.bodyLarge, color = Color.White)
        }
    }
}

@Composable
private fun FormPage(@StringRes title: Int, onBack: (() -> Unit)?, content: @Composable ColumnScope.() -> Unit) {
    StatusBarIcons(onDarkScreen = false)
    Surface(color = MaterialTheme.colorScheme.background) {
        Column(
            Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            if (onBack != null) BackButton(onBack)
            Text(stringResource(title), style = MaterialTheme.typography.headlineLarge)
            content()
        }
    }
}

@Composable
private fun Field(
    @StringRes label: Int,
    value: String,
    onChange: (String) -> Unit,
    help: String? = null,
    error: String? = null,
    keyboard: KeyboardOptions = KeyboardOptions.Default,
    secret: Boolean = false,
) {
    var shown by rememberSaveable { mutableStateOf(false) }
    OutlinedTextField(
        value = value,
        onValueChange = onChange,
        modifier = Modifier.fillMaxWidth(),
        label = { Text(stringResource(label)) },
        supportingText = (error ?: help)?.let { { Text(it) } },
        isError = error != null,
        singleLine = true,
        keyboardOptions = if (secret) KeyboardOptions(keyboardType = KeyboardType.Password) else keyboard,
        visualTransformation = if (secret && !shown) PasswordVisualTransformation() else VisualTransformation.None,
        trailingIcon = if (!secret) null else {
            {
                TextButton(onClick = { shown = !shown }) {
                    Text(stringResource(if (shown) R.string.hide else R.string.show))
                }
            }
        },
        textStyle = MaterialTheme.typography.bodyLarge,
    )
}

private val names = KeyboardOptions(capitalization = KeyboardCapitalization.Words)
private val phones = KeyboardOptions(keyboardType = KeyboardType.Phone)
private val emails = KeyboardOptions(keyboardType = KeyboardType.Email)

@Composable
private fun RegisterPage(account: Account, onBack: () -> Unit, onRegistered: (String) -> Unit) {
    var name by rememberSaveable { mutableStateOf("") }
    var email by rememberSaveable { mutableStateOf("") }
    var parentName by rememberSaveable { mutableStateOf("") }
    var parentPhone by rememberSaveable { mutableStateOf("") }
    var password by rememberSaveable { mutableStateOf("") }
    var agreed by rememberSaveable { mutableStateOf(false) }
    var checked by rememberSaveable { mutableStateOf(false) }
    val action = rememberAction()

    val nameOk = name.trim().length >= 2
    val emailOk = Regex("[^\\s@]+@[^\\s@]+\\.[^\\s@]+").matches(email.trim())
    val parentNameOk = parentName.trim().length >= 2
    val phoneOk = EduNestApi.mobileNumber(parentPhone) != null
    val passwordOk = password.length >= 8

    @Composable
    fun error(ok: Boolean, @StringRes message: Int) = if (checked && !ok) stringResource(message) else null

    FormPage(R.string.register_title, onBack) {
        Field(R.string.field_full_name, name, { name = it }, error = error(nameOk, R.string.check_name), keyboard = names)
        Field(R.string.field_email, email, { email = it }, error = error(emailOk, R.string.check_email), keyboard = emails)
        Field(
            R.string.field_parent_name, parentName, { parentName = it },
            error = error(parentNameOk, R.string.check_name), keyboard = names,
        )
        Field(
            R.string.field_parent_phone, parentPhone, { parentPhone = it },
            help = stringResource(R.string.field_parent_phone_help),
            error = error(phoneOk, R.string.check_phone), keyboard = phones,
        )
        Field(
            R.string.field_password, password, { password = it },
            help = stringResource(R.string.field_password_help),
            error = error(passwordOk, R.string.check_password), secret = true,
        )
        Row(
            Modifier.fillMaxWidth().toggleable(agreed, role = Role.Checkbox, onValueChange = { agreed = it }),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Checkbox(agreed, onCheckedChange = null, modifier = Modifier.padding(vertical = 12.dp))
            Column {
                Text(stringResource(R.string.register_parent_agreed), style = MaterialTheme.typography.bodyMedium)
                error(agreed, R.string.check_agreed)?.let {
                    Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.error)
                }
            }
        }
        Problem(action)
        MainButton(stringResource(R.string.register_submit), enabled = !action.running, onClick = {
            checked = true
            if (nameOk && emailOk && parentNameOk && phoneOk && passwordOk && agreed) {
                action.run {
                    val registration = Registration(name, email, parentName, parentPhone, password, agreed)
                    onRegistered(account.ask { it.register(registration) })
                }
            }
        })
    }
}

@Composable
private fun UserIdPage(userId: String, action: Action, onContinue: () -> Unit) {
    BackHandler { } // The ID is shown only once here, so Back must not skip it by accident.
    FormPage(R.string.user_id_title, onBack = null) {
        Text(groupedUserId(userId), style = MaterialTheme.typography.displayLarge.copy(fontSize = MaterialTheme.typography.displayLarge.fontSize * 0.55f), color = Peacock)
        Text(stringResource(R.string.user_id_body), style = MaterialTheme.typography.bodyLarge, color = Slate)
        Problem(action)
        MainButton(stringResource(R.string.user_id_continue), onContinue, enabled = !action.running)
    }
}

/** EN48271934 as EN 4827 1934, which is easier to copy down. */
fun groupedUserId(userId: String): String = userId.take(2) + " " + userId.drop(2).chunked(4).joinToString(" ")

@Composable
private fun StudentSignInPage(account: Account, onBack: () -> Unit, onSignedIn: () -> Unit) {
    var login by rememberSaveable { mutableStateOf("") }
    var password by rememberSaveable { mutableStateOf("") }
    val action = rememberAction()
    FormPage(R.string.student_sign_in_title, onBack) {
        Field(R.string.field_user_id, login, { login = it }, help = stringResource(R.string.field_user_id_help))
        Field(R.string.field_password, password, { password = it }, secret = true)
        Problem(action)
        MainButton(
            stringResource(R.string.sign_in),
            enabled = !action.running && login.isNotBlank() && password.isNotEmpty(),
            onClick = {
                action.run {
                    account.ask { it.signInStudent(login, password) }
                    account.refreshMe()
                    onSignedIn()
                }
            },
        )
    }
}

@Composable
private fun ParentSignInPage(account: Account, onBack: () -> Unit, onSignedIn: () -> Unit) {
    var phone by rememberSaveable { mutableStateOf("") }
    var code by rememberSaveable { mutableStateOf("") }
    var sent by rememberSaveable { mutableStateOf(false) }
    val action = rememberAction()
    val number = EduNestApi.mobileNumber(phone)
    FormPage(R.string.parent_sign_in_title, onBack) {
        if (!sent || number == null) {
            Text(stringResource(R.string.parent_sign_in_body), style = MaterialTheme.typography.bodyLarge, color = Slate)
            Field(R.string.field_mobile, phone, { phone = it }, keyboard = phones)
            Problem(action)
            MainButton(stringResource(R.string.send_code), enabled = !action.running && number != null, onClick = {
                action.run {
                    account.ask { it.sendParentCode(phone) }
                    sent = true
                }
            })
        } else {
            Text(stringResource(R.string.code_sent, number), style = MaterialTheme.typography.bodyLarge, color = Slate)
            Field(
                R.string.field_code, code, { code = it.filter(Char::isDigit).take(6) },
                keyboard = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
            )
            Problem(action)
            MainButton(stringResource(R.string.sign_in), enabled = !action.running && code.length == 6, onClick = {
                action.run {
                    account.ask { it.signInParent(phone, code) }
                    account.refreshMe()
                    onSignedIn()
                }
            })
            TextButton(onClick = { sent = false; code = "" }) {
                Text(stringResource(R.string.change_number), style = MaterialTheme.typography.labelLarge)
            }
        }
    }
}
