package com.edunest.app.web

import androidx.biometric.BiometricManager
import androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_WEAK
import androidx.biometric.BiometricManager.Authenticators.DEVICE_CREDENTIAL
import androidx.biometric.BiometricPrompt
import androidx.fragment.app.FragmentActivity
import com.edunest.app.R

/** The phone's own face, fingerprint or PIN check. EduNest only learns whether it succeeded. */
class Unlock(private val activity: FragmentActivity, private val onAnswer: (Boolean) -> Unit) {
    private val prompt = BiometricPrompt(
        activity,
        object : BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) = onAnswer(true)

            // Also called when the student closes the check. A face that is not recognised can simply be tried again.
            override fun onAuthenticationError(code: Int, message: CharSequence) = onAnswer(false)
        },
    )

    fun isPossible(): Boolean =
        BiometricManager.from(activity).canAuthenticate(ALLOWED) == BiometricManager.BIOMETRIC_SUCCESS

    fun ask() = prompt.authenticate(
        BiometricPrompt.PromptInfo.Builder()
            .setTitle(activity.getString(R.string.unlock_title))
            .setAllowedAuthenticators(ALLOWED)
            // Without this, a recognised face still needs a tap on "Confirm".
            .setConfirmationRequired(false)
            .build(),
    )

    private companion object {
        const val ALLOWED = BIOMETRIC_WEAK or DEVICE_CREDENTIAL
    }
}
