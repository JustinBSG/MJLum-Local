package expo.modules.mjlumtvdisplay

import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.os.BatteryManager
import android.os.Build
import android.os.PowerManager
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
  @Volatile private var wifiRssi: Int? = null
  private var connectivityManager: ConnectivityManager? = null
  private var wifiNetworkCallback: ConnectivityManager.NetworkCallback? = null

  override fun definition() = ModuleDefinition {
    Name("MjlumTvDisplay")

    Events("onDisplayStateChange", "onDisconnect", "onLanStateChange", "onBatteryChange")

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

      try {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
        if (cm != null) {
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val activeCaps = cm.getNetworkCapabilities(cm.activeNetwork)
            if (activeCaps != null && activeCaps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) {
              val signal = activeCaps.signalStrength
              wifiRssi = if (signal != NetworkCapabilities.SIGNAL_STRENGTH_UNSPECIFIED) signal else null
            }
          }
          val request = NetworkRequest.Builder()
            .addTransportType(NetworkCapabilities.TRANSPORT_WIFI)
            .build()
          val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onCapabilitiesChanged(network: Network, caps: NetworkCapabilities) {
              if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val signal = caps.signalStrength
                wifiRssi = if (signal != NetworkCapabilities.SIGNAL_STRENGTH_UNSPECIFIED) signal else null
              }
            }

            override fun onLost(network: Network) {
              wifiRssi = null
            }
          }
          cm.registerNetworkCallback(request, callback)
          connectivityManager = cm
          wifiNetworkCallback = callback
        }
      } catch (_: Throwable) {}
    }

    OnDestroy {
      wifiNetworkCallback?.let { cb ->
        try { connectivityManager?.unregisterNetworkCallback(cb) } catch (_: Throwable) {}
      }
      wifiNetworkCallback = null
      connectivityManager = null
      lanServer?.stop()
      appContext.reactContext?.let { ctx ->
        try { MjlumTvForegroundService.stop(ctx) } catch (_: Throwable) {}
      }
      presentationController?.stopObserving()
    }

    Function("isSupported") {
      true
    }

    Function("getWifiRssi") {
      wifiRssi
    }

    AsyncFunction("getBatteryInfo") {
      val context = appContext.reactContext
      val batteryIntent = context?.applicationContext?.registerReceiver(
        null,
        IntentFilter(Intent.ACTION_BATTERY_CHANGED)
      )
      val rawLevel = batteryIntent?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
      val rawScale = batteryIntent?.getIntExtra(BatteryManager.EXTRA_SCALE, -1) ?: -1
      val level = if (rawLevel >= 0 && rawScale > 0) {
        (rawLevel.toDouble() / rawScale.toDouble()).coerceIn(0.0, 1.0)
      } else {
        -1.0
      }
      val status = batteryIntent?.getIntExtra(BatteryManager.EXTRA_STATUS, BatteryManager.BATTERY_STATUS_UNKNOWN)
        ?: BatteryManager.BATTERY_STATUS_UNKNOWN
      val isCharging =
        status == BatteryManager.BATTERY_STATUS_CHARGING || status == BatteryManager.BATTERY_STATUS_FULL
      val powerManager = context?.applicationContext?.getSystemService(Context.POWER_SERVICE) as? PowerManager
      val lowPower = powerManager?.isPowerSaveMode == true
      mapOf(
        "level" to level,
        "state" to status,
        "isCharging" to isCharging,
        "lowPowerMode" to lowPower,
      )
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
