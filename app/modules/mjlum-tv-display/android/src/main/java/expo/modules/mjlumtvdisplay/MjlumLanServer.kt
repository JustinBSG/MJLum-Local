package expo.modules.mjlumtvdisplay

import android.util.Base64
import org.json.JSONObject
import java.io.BufferedInputStream
import java.io.BufferedOutputStream
import java.io.ByteArrayOutputStream
import java.net.InetSocketAddress
import java.net.ServerSocket
import java.net.Socket
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Dependency-free embedded HTTP + RFC 6455 WebSocket server for Android Local LAN TV Browser.
 * Enforces:
 * - Fresh 4-digit PIN per start
 * - Strictly 1 connected TV at a time (returns 409 for a 2nd TV)
 * - Auto-reconnect with temporary token when disconnected < 30 minutes
 * - Requiring PIN again when disconnected >= 30 minutes
 * - Local album artwork proxy endpoint so the TV never needs internet
 */
class MjlumLanServer(
  private val onLanStateChange: (running: Boolean, clientConnected: Boolean, pin: String?, port: Int) -> Unit,
  private val onDisconnect: (reason: String) -> Unit,
) {
  private val running = AtomicBoolean(false)
  private val executor = Executors.newCachedThreadPool()
  private val rng = SecureRandom()
  private val lock = Any()

  private var serverSocket: ServerSocket? = null
  private var boundPort: Int = 0
  private var htmlTemplate: String = ""
  @Volatile private var latestPayloadJson: String = "{}"
  @Volatile private var artworkBytes: ByteArray? = null
  @Volatile private var artworkContentType: String = "image/jpeg"

  private var currentPin: String? = null
  private var sessionToken: String? = null
  private var activeSocket: Socket? = null
  private var activeOutput: BufferedOutputStream? = null
  private var disconnectedAtMs: Long? = null

  fun start(preferredPort: Int, html: String, initialPayloadJson: String): Map<String, Any> {
    stop()
    synchronized(lock) {
      htmlTemplate = html
      latestPayloadJson = initialPayloadJson
      currentPin = String.format("%04d", rng.nextInt(10000))
      sessionToken = null
      activeSocket = null
      activeOutput = null
      disconnectedAtMs = null

      val socket = try {
        ServerSocket().apply {
          reuseAddress = true
          bind(InetSocketAddress("0.0.0.0", preferredPort))
        }
      } catch (_: Throwable) {
        ServerSocket().apply {
          reuseAddress = true
          bind(InetSocketAddress("0.0.0.0", 0))
        }
      }
      serverSocket = socket
      boundPort = socket.localPort
      running.set(true)
      val pin = currentPin!!
      val port = boundPort

      executor.execute { acceptLoop(socket) }
      onLanStateChange(true, false, pin, port)
      return mapOf(
        "started" to true,
        "pin" to pin,
        "port" to port,
      )
    }
  }

  fun stop() {
    val wasRunning = running.getAndSet(false)
    val socketToClose: Socket?
    val outputToNotify: BufferedOutputStream?
    val serverToClose: ServerSocket?

    synchronized(lock) {
      socketToClose = activeSocket
      outputToNotify = activeOutput
      serverToClose = serverSocket
      activeSocket = null
      activeOutput = null
      serverSocket = null
      currentPin = null
      sessionToken = null
      disconnectedAtMs = null
    }

    if (outputToNotify != null) {
      try {
        val stopFrame = JSONObject().apply {
          put("version", 1)
          put("updatedAtMs", System.currentTimeMillis())
          put("scene", "error")
          put("theme", "dark")
          put("error", JSONObject().apply {
            put("title", "電視連線已中斷")
            put("suggestion", "手機已停止投放。如需繼續顯示「現時賽果」，請在手機重新開啟電視投放。")
          })
        }.toString()
        writeWsTextFrame(outputToNotify, stopFrame)
      } catch (_: Throwable) {
      }
    }

    try { socketToClose?.close() } catch (_: Throwable) {}
    try { serverToClose?.close() } catch (_: Throwable) {}

    if (wasRunning) {
      onLanStateChange(false, false, null, 0)
    }
  }

  fun updateHtmlTemplate(html: String) {
    htmlTemplate = html
  }

  fun updatePayload(json: String) {
    latestPayloadJson = json
    val out: BufferedOutputStream?
    synchronized(lock) {
      out = activeOutput
    }
    if (out != null) {
      executor.execute {
        try {
          synchronized(out) {
            writeWsTextFrame(out, json)
          }
        } catch (_: Throwable) {
          handleActiveClientClosed("ws_write_failed")
        }
      }
    }
  }

  fun updateArtwork(dataUriOrBase64: String?, contentType: String?) {
    if (dataUriOrBase64.isNullOrBlank()) {
      artworkBytes = null
      return
    }
    try {
      var mime = contentType ?: "image/jpeg"
      var base64Payload = dataUriOrBase64
      if (dataUriOrBase64.startsWith("data:")) {
        val commaIdx = dataUriOrBase64.indexOf(',')
        if (commaIdx > 5) {
          val header = dataUriOrBase64.substring(5, commaIdx)
          mime = header.substringBefore(';').ifBlank { mime }
          base64Payload = dataUriOrBase64.substring(commaIdx + 1)
        }
      }
      artworkContentType = mime
      artworkBytes = Base64.decode(base64Payload, Base64.DEFAULT)
    } catch (_: Throwable) {
      artworkBytes = null
    }
  }

  private fun acceptLoop(server: ServerSocket) {
    while (running.get()) {
      val client = try {
        server.accept()
      } catch (_: Throwable) {
        break
      }
      executor.execute { handleClient(client) }
    }
  }

  private fun handleClient(socket: Socket) {
    var upgraded = false
    try {
      socket.soTimeout = 30000
      val input = BufferedInputStream(socket.getInputStream())
      val output = BufferedOutputStream(socket.getOutputStream())
      val req = readHttpRequest(input) ?: return

      val path = req.path.substringBefore('?')
      val query = parseQuery(req.path.substringAfter('?', ""))

      when {
        req.method == "GET" && path == "/" -> {
          sendHttpResponse(output, 200, "OK", "text/html; charset=utf-8", htmlTemplate.toByteArray(Charsets.UTF_8))
        }
        req.method == "POST" && path == "/api/auth" -> {
          handleAuth(output, req.body)
        }
        req.method == "GET" && path == "/api/state" -> {
          val token = query["token"]
          if (!isAuthorizedToken(token)) {
            sendJson(output, 401, "Unauthorized", """{"error":"unauthorized"}""")
          } else {
            sendJson(output, 200, "OK", latestPayloadJson)
          }
        }
        req.method == "GET" && path == "/api/artwork" -> {
          val token = query["token"]
          if (!isAuthorizedToken(token)) {
            sendHttpResponse(output, 401, "Unauthorized", "text/plain", ByteArray(0))
          } else {
            val bytes = artworkBytes
            if (bytes == null) {
              sendHttpResponse(output, 404, "Not Found", "text/plain", ByteArray(0))
            } else {
              sendHttpResponse(output, 200, "OK", artworkContentType, bytes)
            }
          }
        }
        req.method == "GET" && path == "/ws" -> {
          val token = query["token"]
          val wsKey = req.headers["sec-websocket-key"]
          if (!isAuthorizedToken(token) || wsKey.isNullOrBlank()) {
            sendJson(output, 401, "Unauthorized", """{"error":"unauthorized"}""")
            return
          }
          if (!claimActiveSocket(socket, output)) {
            sendJson(output, 409, "Conflict", """{"error":"tv_occupied","message":"已有另一部電視連線中，目前只支援 1 部電視同時顯示。"}""")
            return
          }
          upgraded = true
          socket.soTimeout = 0
          val acceptKey = computeWebSocketAccept(wsKey.trim())
          val handshake = buildString {
            append("HTTP/1.1 101 Switching Protocols\r\n")
            append("Upgrade: websocket\r\n")
            append("Connection: Upgrade\r\n")
            append("Sec-WebSocket-Accept: $acceptKey\r\n")
            append("\r\n")
          }
          synchronized(output) {
            output.write(handshake.toByteArray(Charsets.US_ASCII))
            output.flush()
            writeWsTextFrame(output, latestPayloadJson)
          }
          onLanStateChange(true, true, currentPin, boundPort)
          readWsUntilClosed(input, output)
        }
        else -> {
          sendJson(output, 404, "Not Found", """{"error":"not_found"}""")
        }
      }
    } catch (_: Throwable) {
      // Closed or malformed request.
    } finally {
      if (upgraded) {
        handleActiveClientClosed("ws_closed")
      }
      try { socket.close() } catch (_: Throwable) {}
    }
  }

  private fun handleAuth(output: BufferedOutputStream, body: String) {
    val parsed = try { JSONObject(body) } catch (_: Throwable) { JSONObject() }
    val pinInput = parsed.optString("pin", "").trim()
    val tokenInput = parsed.optString("token", "").trim()

    synchronized(lock) {
      if (!running.get() || currentPin == null) {
        sendJson(output, 400, "Bad Request", """{"error":"inactive"}""")
        return
      }
      // Check token reconnect first (< 30 minutes window)
      if (tokenInput.isNotEmpty() && sessionToken != null && tokenInput == sessionToken) {
        val discAt = disconnectedAtMs
        if (discAt != null && System.currentTimeMillis() - discAt >= RECONNECT_WINDOW_MS) {
          sendJson(
            output,
            401,
            "Unauthorized",
            """{"error":"token_expired","message":"已斷線超過 30 分鐘，請重新輸入手機顯示的 4 位數驗證碼。"}"""
          )
          return
        }
        if (activeSocket != null && discAt == null) {
          sendJson(
            output,
            409,
            "Conflict",
            """{"error":"tv_occupied","message":"已有另一部電視連線中，目前只支援 1 部電視同時顯示。"}"""
          )
          return
        }
        disconnectedAtMs = null
        sendJson(output, 200, "OK", JSONObject().put("token", sessionToken).toString())
        return
      }

      // Otherwise authenticate with 4-digit PIN
      if (pinInput != currentPin) {
        sendJson(
          output,
          401,
          "Unauthorized",
          """{"error":"invalid_pin","message":"驗證碼不正確，請重新輸入手機顯示的 4 位數驗證碼。"}"""
        )
        return
      }
      if (activeSocket != null) {
        sendJson(
          output,
          409,
          "Conflict",
          """{"error":"tv_occupied","message":"已有另一部電視連線中，目前只支援 1 部電視同時顯示。"}"""
        )
        return
      }
      val newToken = sessionToken ?: generateToken().also { sessionToken = it }
      disconnectedAtMs = null
      sendJson(output, 200, "OK", JSONObject().put("token", newToken).toString())
    }
  }

  private fun isAuthorizedToken(token: String?): Boolean {
    synchronized(lock) {
      return running.get() && sessionToken != null && token == sessionToken
    }
  }

  private fun claimActiveSocket(socket: Socket, output: BufferedOutputStream): Boolean {
    synchronized(lock) {
      if (activeSocket != null) return false
      activeSocket = socket
      activeOutput = output
      disconnectedAtMs = null
      return true
    }
  }

  private fun handleActiveClientClosed(reason: String) {
    val shouldNotify: Boolean
    val pinSnapshot: String?
    val portSnapshot: Int
    synchronized(lock) {
      shouldNotify = activeSocket != null
      activeSocket = null
      activeOutput = null
      if (running.get() && shouldNotify) {
        disconnectedAtMs = System.currentTimeMillis()
      }
      pinSnapshot = currentPin
      portSnapshot = boundPort
    }
    if (shouldNotify && running.get()) {
      onLanStateChange(true, false, pinSnapshot, portSnapshot)
      onDisconnect(reason)
    }
  }

  private fun generateToken(): String {
    val bytes = ByteArray(16)
    rng.nextBytes(bytes)
    return bytes.joinToString("") { "%02x".format(it) }
  }

  private fun computeWebSocketAccept(key: String): String {
    val sha1 = MessageDigest.getInstance("SHA-1")
    val digest = sha1.digest((key + WS_GUID).toByteArray(Charsets.US_ASCII))
    return Base64.encodeToString(digest, Base64.NO_WRAP)
  }

  private fun readWsUntilClosed(input: BufferedInputStream, output: BufferedOutputStream) {
    while (running.get()) {
      val b1 = input.read()
      if (b1 < 0) break
      val opcode = b1 and 0x0f
      val b2 = input.read()
      if (b2 < 0) break
      val masked = (b2 and 0x80) != 0
      var length = (b2 and 0x7f).toLong()
      if (length == 126L) {
        val hi = input.read()
        val lo = input.read()
        if (hi < 0 || lo < 0) break
        length = ((hi shl 8) or lo).toLong()
      } else if (length == 127L) {
        var len = 0L
        for (i in 0 until 8) {
          val byte = input.read()
          if (byte < 0) return
          len = (len shl 8) or (byte.toLong() and 0xffL)
        }
        length = len
      }
      val mask = if (masked) ByteArray(4) else null
      if (mask != null) {
        for (i in 0 until 4) {
          val byte = input.read()
          if (byte < 0) return
          mask[i] = byte.toByte()
        }
      }
      val payload = ByteArray(length.coerceAtMost(65536).toInt())
      var readTotal = 0
      while (readTotal < payload.size) {
        val n = input.read(payload, readTotal, payload.size - readTotal)
        if (n < 0) return
        readTotal += n
      }
      if (opcode == 0x8) { // Close
        break
      } else if (opcode == 0x9) { // Ping -> Pong
        synchronized(output) {
          output.write(0x8a)
          output.write(0x00)
          output.flush()
        }
      }
    }
  }

  private fun writeWsTextFrame(output: BufferedOutputStream, text: String) {
    val data = text.toByteArray(Charsets.UTF_8)
    output.write(0x81)
    when {
      data.size <= 125 -> output.write(data.size)
      data.size <= 65535 -> {
        output.write(126)
        output.write((data.size ushr 8) and 0xff)
        output.write(data.size and 0xff)
      }
      else -> {
        output.write(127)
        val len = data.size.toLong()
        for (shift in 56 downTo 0 step 8) {
          output.write(((len ushr shift) and 0xffL).toInt())
        }
      }
    }
    output.write(data)
    output.flush()
  }

  private data class HttpRequest(
    val method: String,
    val path: String,
    val headers: Map<String, String>,
    val body: String,
  )

  private fun readHttpRequest(input: BufferedInputStream): HttpRequest? {
    val headerBuffer = ByteArrayOutputStream()
    var state = 0
    while (true) {
      val b = input.read()
      if (b < 0) return null
      headerBuffer.write(b)
      state = when {
        state == 0 && b == '\r'.code -> 1
        state == 1 && b == '\n'.code -> 2
        state == 2 && b == '\r'.code -> 3
        state == 3 && b == '\n'.code -> 4
        b == '\r'.code -> 1
        else -> 0
      }
      if (state == 4) break
      if (headerBuffer.size() > 16384) return null
    }

    val headerText = headerBuffer.toString("US-ASCII")
    val lines = headerText.split("\r\n").filter { it.isNotEmpty() }
    if (lines.isEmpty()) return null
    val requestParts = lines[0].split(" ")
    if (requestParts.size < 2) return null

    val headers = mutableMapOf<String, String>()
    for (i in 1 until lines.size) {
      val idx = lines[i].indexOf(':')
      if (idx > 0) {
        headers[lines[i].substring(0, idx).trim().lowercase()] = lines[i].substring(idx + 1).trim()
      }
    }

    val contentLength = headers["content-length"]?.toIntOrNull()?.coerceIn(0, 65536) ?: 0
    val bodyBytes = ByteArray(contentLength)
    var read = 0
    while (read < contentLength) {
      val n = input.read(bodyBytes, read, contentLength - read)
      if (n < 0) break
      read += n
    }

    return HttpRequest(
      method = requestParts[0].uppercase(),
      path = requestParts[1],
      headers = headers,
      body = String(bodyBytes, 0, read, Charsets.UTF_8),
    )
  }

  private fun parseQuery(raw: String): Map<String, String> {
    if (raw.isEmpty()) return emptyMap()
    val result = mutableMapOf<String, String>()
    for (pair in raw.split('&')) {
      val idx = pair.indexOf('=')
      if (idx > 0) {
        val k = pair.substring(0, idx)
        val v = pair.substring(idx + 1)
        result[k] = v
      }
    }
    return result
  }

  private fun sendJson(output: BufferedOutputStream, status: Int, reason: String, json: String) {
    sendHttpResponse(output, status, reason, "application/json; charset=utf-8", json.toByteArray(Charsets.UTF_8))
  }

  private fun sendHttpResponse(
    output: BufferedOutputStream,
    status: Int,
    reason: String,
    contentType: String,
    body: ByteArray,
  ) {
    val header = buildString {
      append("HTTP/1.1 $status $reason\r\n")
      append("Content-Type: $contentType\r\n")
      append("Content-Length: ${body.size}\r\n")
      append("Cache-Control: no-store\r\n")
      append("Connection: close\r\n")
      append("\r\n")
    }
    output.write(header.toByteArray(Charsets.US_ASCII))
    output.write(body)
    output.flush()
  }

  companion object {
    private const val WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"
    private const val RECONNECT_WINDOW_MS = 30L * 60L * 1000L
  }
}
