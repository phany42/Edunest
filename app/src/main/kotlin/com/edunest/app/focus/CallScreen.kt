package com.edunest.app.focus

import android.os.Build
import android.telecom.Call
import android.telecom.CallScreeningService
import com.edunest.app.EduNestApp
import com.edunest.focus.CallAction
import com.edunest.focus.CallRules

/** Android asks this about each call, once the student has made EduNest the call screening app. */
class CallScreen : CallScreeningService() {
    override fun onScreenCall(call: Call.Details) {
        val focus = (application as EduNestApp).focus
        val callers = focus.state.value.callers
        val incoming = Build.VERSION.SDK_INT < 29 || call.callDirection == Call.Details.DIRECTION_INCOMING
        val answer = CallResponse.Builder()
        if (incoming && focus.leftMs() > 0 && callers.isNotEmpty()) {
            val number = call.handle?.schemeSpecificPart
            when (focus.answerFor(number)) {
                // The call shows on screen without ringing, and can be answered as always.
                CallAction.SHOW -> {
                    if (Build.VERSION.SDK_INT >= 29) answer.setSilenceCall(true)
                    val name = callers[CallRules.key(number.orEmpty())] ?: number.orEmpty()
                    SessionNotifications(this).showCalling(name)
                }
                CallAction.HOLD -> answer.setDisallowCall(true).setRejectCall(true)
            }
        }
        respondToCall(call, answer.build())
    }
}
