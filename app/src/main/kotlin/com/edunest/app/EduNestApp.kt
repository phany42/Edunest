package com.edunest.app

import android.app.Application
import com.edunest.app.account.Account
import com.edunest.app.focus.FocusController

class EduNestApp : Application() {
    lateinit var focus: FocusController
        private set
    lateinit var account: Account
        private set

    override fun onCreate() {
        super.onCreate()
        account = Account(this)
        focus = FocusController(
            context = this,
            signedInStudent = { account.studentId },
            onFinished = { account.uploadSessions(focus) },
        )
        focus.resumeIfNeeded()
    }
}
