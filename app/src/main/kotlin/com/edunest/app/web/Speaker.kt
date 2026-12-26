package com.edunest.app.web

import android.content.Context
import android.speech.tts.TextToSpeech
import java.util.Locale

/** Reads phrases aloud with the phone's own voices, because Android's WebView has no speech of its own. */
class Speaker(context: Context, onReady: () -> Unit) {
    @Volatile
    private var ready = false
    private val speech = TextToSpeech(context.applicationContext) { status ->
        ready = status == TextToSpeech.SUCCESS
        if (ready) onReady()
    }

    fun canSpeak(language: String): Boolean =
        ready && speech.isLanguageAvailable(Locale.forLanguageTag(language)) >= TextToSpeech.LANG_AVAILABLE

    fun speak(text: String, language: String) {
        if (!canSpeak(language)) return
        speech.setLanguage(Locale.forLanguageTag(language))
        speech.setSpeechRate(0.9f)
        speech.speak(text, TextToSpeech.QUEUE_FLUSH, null, "phrase")
    }

    fun close() {
        speech.stop()
        speech.shutdown()
    }
}
