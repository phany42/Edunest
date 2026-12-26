package com.edunest.app.focus

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.PixelFormat
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.content.res.ColorStateList
import android.os.Build
import android.view.Gravity
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.WindowManager
import android.widget.Button
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.content.ContextCompat
import androidx.core.content.res.ResourcesCompat
import com.edunest.app.R

/** The full-screen cover shown on top of locked apps and the home screen. */
class LockScreen(
    private val context: Context,
    private val onBack: () -> Unit,
    private val onEnd: () -> Unit,
) {
    private val windows = context.getSystemService(WindowManager::class.java)
    private var root: LinearLayout? = null
    private lateinit var timeLeft: TextView
    private var minutesShown = 0

    fun show(leftMs: Long) {
        if (root == null) {
            minutesShown = 0
            val view = build()
            try {
                windows.addView(view, layoutParams())
            } catch (_: WindowManager.BadTokenException) {
                // The permission was taken away a moment ago. The next check sees that and ends the lock.
                return
            }
            root = view
        }
        val minutes = ((leftMs + 59_999) / 60_000).toInt()
        if (minutes != minutesShown) {
            timeLeft.text = context.resources.getQuantityString(R.plurals.lock_body, minutes, minutes)
            minutesShown = minutes
        }
    }

    fun hide() {
        root?.let { windows.removeView(it) }
        root = null
    }

    private fun layoutParams() = WindowManager.LayoutParams(
        WindowManager.LayoutParams.MATCH_PARENT,
        WindowManager.LayoutParams.MATCH_PARENT,
        WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
        WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
        PixelFormat.OPAQUE,
    ).apply {
        // Covers the areas behind the status bar, the navigation bar and the camera cutout too.
        if (Build.VERSION.SDK_INT >= 28) {
            layoutInDisplayCutoutMode = if (Build.VERSION.SDK_INT >= 30) {
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
            } else {
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            }
        }
        if (Build.VERSION.SDK_INT >= 30) fitInsetsTypes = 0
    }

    private fun build(): LinearLayout {
        val regular = ResourcesCompat.getFont(context, R.font.anek_telugu_400)
        val bold = ResourcesCompat.getFont(context, R.font.anek_telugu_700)
        val white = ContextCompat.getColor(context, android.R.color.white)

        val view = object : LinearLayout(context) {
            // Some Android versions still send the Back key. There is nothing to go back to.
            override fun dispatchKeyEvent(event: KeyEvent): Boolean {
                if (event.keyCode == KeyEvent.KEYCODE_BACK) {
                    return true
                }
                return super.dispatchKeyEvent(event)
            }
        }
        view.orientation = LinearLayout.VERTICAL
        view.gravity = Gravity.CENTER_VERTICAL
        view.setPadding(dp(28), dp(48), dp(28), dp(48))
        view.setBackgroundColor(ContextCompat.getColor(context, R.color.peacock))

        view.addView(
            ImageView(context).apply { setImageResource(R.drawable.ic_nest) },
            LinearLayout.LayoutParams(dp(144), dp(144)).apply { marginStart = -dp(32) },
        )
        view.addView(
            TextView(context).apply {
                setText(R.string.lock_title)
                typeface = bold
                textSize = 34f
                setLineSpacing(0f, 0.75f)
                setTextColor(white)
            },
        )
        view.addView(
            TextView(context).apply {
                timeLeft = this
                typeface = regular
                textSize = 20f
                setTextColor(white)
            },
        )
        view.addView(
            button(R.string.lock_back, filled = true, onClick = onBack).apply { typeface = bold },
            buttonParams(topMargin = 40),
        )
        view.addView(
            button(R.string.lock_end, filled = false, onClick = {}).apply {
                typeface = regular
                endWhenHeld()
            },
            buttonParams(topMargin = 8),
        )
        return view
    }

    /** Ending early takes a steady hold, so it never happens by accident or out of habit. */
    @SuppressLint("ClickableViewAccessibility") // TalkBack passes a double tap and hold on as a hold.
    private fun Button.endWhenHeld() {
        val end = Runnable { onEnd() }
        setOnTouchListener { _, event ->
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    setText(R.string.lock_keep_holding)
                    postDelayed(end, HOLD_MS)
                }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                    setText(R.string.lock_end)
                    removeCallbacks(end)
                }
            }
            false
        }
    }

    private fun buttonParams(topMargin: Int) =
        LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(56)).apply { this.topMargin = dp(topMargin) }

    @SuppressLint("SetTextI18n")
    private fun button(label: Int, filled: Boolean, onClick: () -> Unit) = Button(context).apply {
        setText(label)
        isAllCaps = false
        textSize = 18f
        stateListAnimator = null
        val marigold = ContextCompat.getColor(context, R.color.marigold)
        val white = ContextCompat.getColor(context, android.R.color.white)
        setTextColor(if (filled) ContextCompat.getColor(context, android.R.color.black) else white)
        val shape = GradientDrawable().apply {
            cornerRadius = dp(28).toFloat()
            setColor(if (filled) marigold else ContextCompat.getColor(context, R.color.peacock))
        }
        background = RippleDrawable(ColorStateList.valueOf(0x33FFFFFF), shape, null)
        setOnClickListener { onClick() }
    }

    private fun dp(value: Int) = (value * context.resources.displayMetrics.density).toInt()

    private companion object {
        const val HOLD_MS = 3_000L
    }
}
