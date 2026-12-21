package expo.modules.mjlumtvdisplay

import android.annotation.SuppressLint
import android.app.Presentation
import android.content.Context
import android.graphics.Color
import android.hardware.display.DisplayManager
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Display
import android.view.ViewGroup
import android.webkit.WebView
import android.webkit.WebViewClient
import org.json.JSONObject

private class ScoreboardPresentation(
  context: Context,
  display: Display,
  private val htmlProvider: () -> String,
  private val payloadProvider: () -> String?,
) : Presentation(context, display) {
  private var webView: WebView? = null
  private var ready = false

  @SuppressLint("SetJavaScriptEnabled")
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val wv = WebView(context).apply {
      layoutParams = ViewGroup.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.MATCH_PARENT
      )
      setBackgroundColor(Color.BLACK)
      isFocusable = false
      isFocusableInTouchMode = false
      setOnTouchListener { _, _ -> true }
      settings.javaScriptEnabled = true
      settings.domStorageEnabled = true
      webViewClient = object : WebViewClient() {
        override fun onPageFinished(view: WebView?, url: String?) {
          super.onPageFinished(view, url)
          ready = true
          payloadProvider()?.let { pushPayload(it) }
        }
      }
    }
    setContentView(wv)
    webView = wv
    val html = htmlProvider()
    if (html.isNotEmpty()) {
      wv.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null)
    }
  }

  fun loadTemplate(html: String) {
    val wv = webView ?: return
    ready = false
    wv.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null)
  }

  fun pushPayload(json: String) {
    if (!ready) return
    val wv = webView ?: return
    val quoted = JSONObject.quote(json)
    wv.evaluateJavascript("window.__mjlumUpdate && window.__mjlumUpdate(JSON.parse($quoted));", null)
  }

  override fun onStop() {
    webView?.destroy()
    webView = null
    super.onStop()
  }
}

class MjlumPresentationController(
  private val context: Context,
  private val onStateChange: (connected: Boolean, displayId: Int?) -> Unit,
  private val onDisconnect: (reason: String) -> Unit,
) {
  private val mainHandler = Handler(Looper.getMainLooper())
  private val displayManager = context.getSystemService(Context.DISPLAY_SERVICE) as DisplayManager
  private var presentation: ScoreboardPresentation? = null
  private var activeDisplayId: Int? = null
  private var htmlTemplate: String = ""
  private var latestPayloadJson: String? = null
  private var observing = false

  private val displayListener = object : DisplayManager.DisplayListener {
    override fun onDisplayAdded(displayId: Int) {
      mainHandler.post { attachIfAvailable() }
    }

    override fun onDisplayRemoved(displayId: Int) {
      mainHandler.post {
        if (activeDisplayId == displayId) {
          dismissInternal()
          onStateChange(false, null)
          onDisconnect("presentation_display_removed")
        }
      }
    }

    override fun onDisplayChanged(displayId: Int) {
      // Keep active presentation mounted.
    }
  }

  fun startObserving() {
    if (observing) return
    observing = true
    displayManager.registerDisplayListener(displayListener, mainHandler)
    mainHandler.post { attachIfAvailable() }
  }

  fun stopObserving() {
    if (!observing) return
    observing = false
    displayManager.unregisterDisplayListener(displayListener)
    mainHandler.post { dismissInternal() }
  }

  fun isConnected(): Boolean = presentation != null && activeDisplayId != null

  fun setHtmlTemplate(html: String) {
    mainHandler.post {
      htmlTemplate = html
      presentation?.loadTemplate(html) ?: attachIfAvailable()
    }
  }

  fun updatePayload(json: String) {
    mainHandler.post {
      latestPayloadJson = json
      presentation?.pushPayload(json)
    }
  }

  fun showErrorFallback(title: String, suggestion: String) {
    val errJson = JSONObject().apply {
      put("version", 1)
      put("updatedAtMs", System.currentTimeMillis())
      put("scene", "error")
      put("theme", "dark")
      put("error", JSONObject().apply {
        put("title", title)
        put("suggestion", suggestion)
      })
    }.toString()
    updatePayload(errJson)
  }

  private fun attachIfAvailable() {
    val displays = displayManager.getDisplays(DisplayManager.DISPLAY_CATEGORY_PRESENTATION)
    val target = displays.firstOrNull() ?: return
    if (activeDisplayId == target.displayId && presentation != null) return
    dismissInternal()
    try {
      val next = ScoreboardPresentation(
        context = context,
        display = target,
        htmlProvider = { htmlTemplate },
        payloadProvider = { latestPayloadJson },
      )
      next.show()
      presentation = next
      activeDisplayId = target.displayId
      onStateChange(true, target.displayId)
    } catch (_: Exception) {
      dismissInternal()
      onStateChange(false, null)
    }
  }

  private fun dismissInternal() {
    try {
      presentation?.dismiss()
    } catch (_: Exception) {
    } finally {
      presentation = null
      activeDisplayId = null
    }
  }
}
