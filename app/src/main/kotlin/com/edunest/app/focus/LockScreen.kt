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
import android.view.WindowManager
import android.widget.Button
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.content.ContextCompat
import androidx.core.content.res.ResourcesCompat
import com.edunest.app.R

/** The full-screen cover shown on top of a locked app. */
class LockScreen(
    private val context: Context,
    private val onBackToStudy: () -> Unit,
    private val onHome: () -> Unit,
) {
    private val windows = context.getSystemService(WindowManager::class.java)
    private var root: LinearLayout? = null
    private var timeLeft: TextView? = null
    private var shownFor: String? = null

    /** Returns true when the lock screen has just appeared for [packageName]. */
    fun showFor(packageName: String, remainingMs: Long): Boolean {
        if (shownFor == packageName) {
            update(remainingMs)
            return false
        }
        hide()
        val view = build(labelOf(packageName))
        windows.addView(view, layoutParams())
        root = view
        shownFor = packageName
        update(remainingMs)
        return true
    }

    fun update(remainingMs: Long) {
        timeLeft?.text = context.getString(R.string.lock_left, formatClock(remainingMs))
    }

    fun hide() {
        root?.let { windows.removeView(it) }
        root = null
        timeLeft = null
        shownFor = null
    }

    private fun labelOf(packageName: String): String = runCatching {
        val packages = context.packageManager
        packages.getApplicationLabel(packages.getApplicationInfo(packageName, 0)).toString()
    }.getOrDefault(packageName)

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

    private fun build(label: String): LinearLayout {
        val regular = ResourcesCompat.getFont(context, R.font.anek_telugu_400)
        val bold = ResourcesCompat.getFont(context, R.font.anek_telugu_700)
        val white = ContextCompat.getColor(context, android.R.color.white)

        val view = object : LinearLayout(context) {
            // On Android versions that still send the Back key, Back leaves the locked app.
            override fun dispatchKeyEvent(event: KeyEvent): Boolean {
                if (event.keyCode == KeyEvent.KEYCODE_BACK) {
                    if (event.action == KeyEvent.ACTION_UP) onHome()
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
                text = context.getString(R.string.lock_title, label)
                typeface = bold
                textSize = 34f
                setLineSpacing(0f, 0.75f)
                setTextColor(white)
            },
        )
        timeLeft = TextView(context).apply {
            typeface = regular
            textSize = 20f
            setTextColor(white)
        }
        view.addView(timeLeft)
        view.addView(
            button(R.string.lock_back, filled = true, onClick = onBackToStudy).apply { typeface = bold },
            buttonParams(topMargin = 40),
        )
        view.addView(
            button(R.string.lock_home, filled = false, onClick = onHome).apply { typeface = regular },
            buttonParams(topMargin = 8),
        )
        return view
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
}
