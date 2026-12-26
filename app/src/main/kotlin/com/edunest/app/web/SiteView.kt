package com.edunest.app.web

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.ActivityInfo
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import android.view.View
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.widget.FrameLayout
import android.widget.Toast
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.fragment.app.FragmentActivity
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewClientCompat
import com.edunest.app.R
import com.edunest.app.focus.DailyReminder
import com.edunest.app.focus.FocusController
import com.edunest.app.focus.Permissions

/** What the pages may ask the phone to do. The other side of this is web/src/phone.ts. */
interface PhoneScreens {
    fun openLockSetup()

    fun chooseApps()

    fun chooseCallers()
}

/**
 * The EduNest website, which is packed inside the app and so opens without a download. Lessons, quizzes and reports
 * are the same pages as on a computer. This class adds what only an app can do.
 */
@SuppressLint("SetJavaScriptEnabled", "ViewConstructor") // The pages are our own, and are made in code only.
class SiteView(
    private val activity: FragmentActivity,
    private val focus: FocusController,
    private val screens: PhoneScreens,
) : WebView(activity) {
    private val fullScreen = FullScreenVideo(activity)
    private val unlock = Unlock(activity) { yes -> tellPage("phoneunlock", if (yes) "yes" else "no") }

    private val speaker = Speaker(activity, onReady = ::tellPageAboutPhone)
    private val reminder = DailyReminder(activity)

    init {
        // With any other size the page cannot tell how tall the screen is.
        layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        setBackgroundColor(activity.getColor(R.color.mist))
        webViewClient = Pages()
        webChromeClient = fullScreen
        // Frames from other sites, such as the video player, can see this object too. It can only lock and unlock
        // the student's own apps, open EduNest screens, offer text to share,
        // read text aloud and set the daily reminder. It returns nothing about the student.
        addJavascriptInterface(Bridge(), "EduNestPhone")
        loadUrl(HOME)
    }

    /** Returns false when there is no earlier page. */
    fun back(): Boolean = when {
        fullScreen.isOpen -> true.also { fullScreen.onHideCustomView() }
        canGoBack() -> true.also { goBack() }
        else -> false
    }

    override fun destroy() {
        speaker.close()
        super.destroy()
    }

    /** Lets the open page notice that a permission changed. */
    fun tellPageAboutPhone() = tellPage("phonechange")

    /** Tells the page that the lock ended without the page asking for it. */
    fun tellPageStudyEnded(ranOut: Boolean) = tellPage("studychange", if (ranOut) "over" else "early")

    private fun tellPage(event: String, detail: String = "") =
        evaluateJavascript("dispatchEvent(new CustomEvent('$event', { detail: '$detail' }))", null)

    private inner class Bridge {
        // Android calls these on its own thread.
        @JavascriptInterface
        fun canLock(): Boolean = Permissions.canLock(activity)

        @JavascriptInterface
        fun openLockSetup() = activity.runOnUiThread(screens::openLockSetup)

        @JavascriptInterface
        fun chooseApps() = activity.runOnUiThread(screens::chooseApps)

        @JavascriptInterface
        fun canUnlock(): Boolean = unlock.isPossible()

        @JavascriptInterface
        fun askUnlock() = activity.runOnUiThread(unlock::ask)

        @JavascriptInterface
        fun chooseCallers() = activity.runOnUiThread(screens::chooseCallers)

        @JavascriptInterface
        fun share(text: String) = activity.runOnUiThread {
            val message = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text)
            activity.startActivity(Intent.createChooser(message, null))
        }

        @JavascriptInterface
        fun startStudy(minutes: Int) = activity.runOnUiThread { focus.start(minutes) }

        @JavascriptInterface
        fun extendStudy(minutes: Int) = activity.runOnUiThread { focus.extend(minutes) }

        @JavascriptInterface
        fun stopStudy() = activity.runOnUiThread { focus.stop() }

        @JavascriptInterface
        fun canSpeak(lang: String): Boolean = speaker.canSpeak(lang)

        @JavascriptInterface
        fun speak(text: String, lang: String) = speaker.speak(text, lang)

        @JavascriptInterface
        fun reminder(): String = reminder.time

        @JavascriptInterface
        fun setReminder(time: String) = activity.runOnUiThread {
            reminder.set(time)
            // Does nothing when the student has already allowed or refused notifications for good.
            if (time.isNotEmpty() && Build.VERSION.SDK_INT >= 33) {
                activity.requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 0)
            }
        }

        @JavascriptInterface
        fun studyLeftMs(): Long = focus.leftMs()
    }

    private inner class Pages : WebViewClientCompat() {
        private val files = WebViewAssetLoader.Builder()
            .addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(activity))
            .build()

        override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
            files.shouldInterceptRequest(request.url)

        /** A freshly loaded page is not in study time yet, so a lock left over from before must not stay. */
        override fun onPageStarted(view: WebView, url: String, favicon: Bitmap?) = focus.stop()

        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            if (!request.isForMainFrame || request.url.host == WebViewAssetLoader.DEFAULT_DOMAIN) return false
            // During study time nothing leads out of EduNest, such as the player's "Watch on YouTube" link.
            if (focus.state.value.session == null) openOutside(request.url)
            return true
        }

        private fun openOutside(url: Uri) {
            if (url.scheme != "https" && url.scheme != "http") return
            try {
                activity.startActivity(Intent(Intent.ACTION_VIEW, url).addCategory(Intent.CATEGORY_BROWSABLE))
            } catch (_: ActivityNotFoundException) {
                Toast.makeText(activity, R.string.no_browser, Toast.LENGTH_LONG).show()
            }
        }
    }

    private companion object {
        const val HOME = "https://${WebViewAssetLoader.DEFAULT_DOMAIN}/site/index.html"
    }
}

/** Shows a video over the whole screen, sideways, when the student taps the player's full screen button. */
private class FullScreenVideo(private val activity: Activity) : WebChromeClient() {
    private var video: View? = null
    private var onClosed: CustomViewCallback? = null
    val isOpen get() = video != null

    override fun onShowCustomView(view: View, callback: CustomViewCallback) {
        if (isOpen) return callback.onCustomViewHidden()
        video = view
        onClosed = callback
        val whole = FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        (activity.window.decorView as ViewGroup).addView(view, whole)
        activity.requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
        bars().systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        bars().hide(WindowInsetsCompat.Type.systemBars())
    }

    override fun onHideCustomView() {
        val view = video ?: return
        video = null
        (activity.window.decorView as ViewGroup).removeView(view)
        activity.requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
        bars().show(WindowInsetsCompat.Type.systemBars())
        onClosed?.onCustomViewHidden()
        onClosed = null
    }

    private fun bars() = WindowCompat.getInsetsController(activity.window, activity.window.decorView)
}
