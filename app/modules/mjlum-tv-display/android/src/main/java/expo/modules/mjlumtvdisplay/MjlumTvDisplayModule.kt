package expo.modules.mjlumtvdisplay

import android.content.Intent
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class MjlumTvDisplayModule : Module() {
  private var presentationController: MjlumPresentationController? = null
  private var lanServer: MjlumLanServer? = null
  private var lanRunning = false
  private var lanClientConnected = false
  private var lanPin: String? = null
  private var lanPort = 0

  override fun definition() = ModuleDefinition {
    Name("MjlumTvDisplay")

    Events("onDisplayStateChange", "onDisconnect", "onLanStateChange")

    OnCreate {
      val context = appContext.reactContext ?: return@OnCreate
      presentationController = MjlumPresentationController(
        context = context,
        onStateChange = { connected, _ ->
          sendEvent(
            "onDisplayStateChange",
            mapOf("connected" to connected, "mode" to if (connected) "miracast" else "idle")
          )
        },
        onDisconnect = { reason ->
          sendEvent("onDisconnect", mapOf("mode" to "miracast", "reason" to reason))
        },
      ).also { it.startObserving() }

      lanServer = MjlumLanServer(
        onLanStateChange = { running, clientConnected, pin, port ->
          lanRunning = running
          lanClientConnected = clientConnected
          lanPin = pin
          lanPort = port
          sendEvent(
            "onLanStateChange",
            mapOf(
              "running" to running,
              "clientConnected" to clientConnected,
              "pin" to (pin ?: ""),
              "port" to port,
            )
          )
        },
        onDisconnect = { reason ->
          sendEvent("onDisconnect", mapOf("mode" to "lan", "reason" to reason))
        },
      )
    }

    OnDestroy {
      lanServer?.stop()
      appContext.reactContext?.let { ctx ->
        try { MjlumTvForegroundService.stop(ctx) } catch (_: Throwable) {}
      }
      presentationController?.stopObserving()
    }

    Function("isSupported") {
      true
    }

    Function("getDisplayStatus") {
      val miracastConnected = presentationController?.isConnected() == true
      mapOf(
        "connected" to (miracastConnected || lanClientConnected),
        "mode" to when {
          miracastConnected -> "miracast"
          lanRunning -> "lan"
          else -> "idle"
        },
        "lanRunning" to lanRunning,
        "lanClientConnected" to lanClientConnected,
        "pin" to (lanPin ?: ""),
        "port" to lanPort,
      )
    }

    AsyncFunction("setHtmlTemplate") { html: String ->
      presentationController?.setHtmlTemplate(html)
      lanServer?.updateHtmlTemplate(html)
    }

    AsyncFunction("updatePayload") { json: String ->
      presentationController?.updatePayload(json)
      lanServer?.updatePayload(json)
    }

    AsyncFunction("showErrorFallback") { title: String, suggestion: String ->
      presentationController?.showErrorFallback(title, suggestion)
    }

    AsyncFunction("openWirelessDisplayPicker") {
      val context = appContext.currentActivity ?: appContext.reactContext ?: return@AsyncFunction false
      try {
        val intent = Intent(Settings.ACTION_CAST_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
        true
      } catch (_: Throwable) {
        try {
          val fallback = Intent(Settings.ACTION_WIFI_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          context.startActivity(fallback)
          true
        } catch (_: Throwable) {
          false
        }
      }
    }

    AsyncFunction("startLanServer") { port: Int, html: String, initialPayloadJson: String ->
      val context = appContext.reactContext
      val server = lanServer ?: return@AsyncFunction mapOf("started" to false, "reason" to "unavailable")
      val result = server.start(port, html, initialPayloadJson)
      if (result["started"] == true && context != null) {
        try { MjlumTvForegroundService.start(context) } catch (_: Throwable) {}
      }
      result
    }

    AsyncFunction("stopLanServer") {
      lanServer?.stop()
      appContext.reactContext?.let { ctx ->
        try { MjlumTvForegroundService.stop(ctx) } catch (_: Throwable) {}
      }
    }

    AsyncFunction("updateArtwork") { dataUriOrBase64: String?, contentType: String? ->
      lanServer?.updateArtwork(dataUriOrBase64, contentType)
    }
  }
}
