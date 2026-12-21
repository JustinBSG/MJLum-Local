package expo.modules.mjlumtvdisplay

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.net.wifi.WifiManager
import android.os.Build
import android.os.IBinder

/**
 * Keeps the Android Local LAN Web Server and Spotify sync running while the
 * phone sleeps or switches to another app.
 */
class MjlumTvForegroundService : Service() {
  private var wifiLock: WifiManager.WifiLock? = null

  override fun onCreate() {
    super.onCreate()
    createNotificationChannel()
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == ACTION_STOP) {
      releaseWifiLock()
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
        stopForeground(STOP_FOREGROUND_REMOVE)
      } else {
        @Suppress("DEPRECATION")
        stopForeground(true)
      }
      stopSelf()
      return START_NOT_STICKY
    }

    val notification = buildNotification()
    startForeground(NOTIFICATION_ID, notification)
    acquireWifiLock()
    return START_STICKY
  }

  override fun onDestroy() {
    releaseWifiLock()
    super.onDestroy()
  }

  override fun onBind(intent: Intent?): IBinder? = null

  private fun acquireWifiLock() {
    if (wifiLock?.isHeld == true) return
    try {
      val wifiManager = applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager
      @Suppress("DEPRECATION")
      val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        WifiManager.WIFI_MODE_FULL_LOW_LATENCY
      } else {
        WifiManager.WIFI_MODE_FULL_HIGH_PERF
      }
      wifiLock = wifiManager?.createWifiLock(mode, "mjlum:tv-lan-lock")?.apply {
        setReferenceCounted(false)
        acquire()
      }
    } catch (_: Throwable) {
      // Best-effort lock; continue serving if restricted by OEM.
    }
  }

  private fun releaseWifiLock() {
    try {
      if (wifiLock?.isHeld == true) {
        wifiLock?.release()
      }
    } catch (_: Throwable) {
    } finally {
      wifiLock = null
    }
  }

  private fun createNotificationChannel() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val channel = NotificationChannel(
        CHANNEL_ID,
        "電視投放進行中",
        NotificationManager.IMPORTANCE_LOW
      ).apply {
        description = "保持區域網絡電視瀏覽器連線及 Spotify 資訊同步"
      }
      val manager = getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
      manager?.createNotificationChannel(channel)
    }
  }

  private fun buildNotification(): Notification {
    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(this, CHANNEL_ID)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this)
    }
    return builder
      .setContentTitle("麻雀諗電視投放進行中")
      .setContentText("區域網絡伺服器運行中，讓電視保持顯示現時賽果。")
      .setSmallIcon(applicationInfo.icon)
      .setOngoing(true)
      .build()
  }

  companion object {
    const val CHANNEL_ID = "mjlum-tv-lan-service"
    const val NOTIFICATION_ID = 4201
    const val ACTION_START = "expo.modules.mjlumtvdisplay.START"
    const val ACTION_STOP = "expo.modules.mjlumtvdisplay.STOP"

    fun start(context: Context) {
      val intent = Intent(context, MjlumTvForegroundService::class.java).apply {
        action = ACTION_START
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        context.startForegroundService(intent)
      } else {
        context.startService(intent)
      }
    }

    fun stop(context: Context) {
      val intent = Intent(context, MjlumTvForegroundService::class.java).apply {
        action = ACTION_STOP
      }
      context.startService(intent)
    }
  }
}
