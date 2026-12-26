package com.edunest.app.focus

import com.edunest.focus.FocusSession

/** A way of keeping apps closed during a session. */
interface AppLock {
    fun start(session: FocusSession)

    /** Called about twice a second while the session runs. */
    fun check(session: FocusSession, remainingMs: Long)

    fun stop(session: FocusSession)
}
