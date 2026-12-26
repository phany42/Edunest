package com.edunest.app

import android.app.Application
import com.edunest.app.focus.FocusController

class EduNestApp : Application() {
    lateinit var focus: FocusController
        private set

    override fun onCreate() {
        super.onCreate()
        focus = FocusController(this)
        focus.resumeIfNeeded()
    }
}
