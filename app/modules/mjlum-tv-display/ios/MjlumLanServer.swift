import CryptoKit
import Foundation
import Network
import UIKit

/**
 * Dependency-free embedded HTTP + RFC 6455 WebSocket server for iOS Local LAN TV / MacBook Browser.
 * Enforces:
 * - Fresh 4-digit PIN per start
 * - Strictly 1 connected TV at a time (returns 409 for a 2nd TV)
 * - Auto-reconnect with temporary token when disconnected < 30 minutes
 * - Requiring PIN again when disconnected >= 30 minutes
 * - Local album artwork proxy endpoint so the TV never needs internet
 * - Listener recovery on foreground return so switching apps holds the last scoreboard and resumes seamlessly
 */
public final class MjlumLanServer {
  private static let wsGuid = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"
  private static let reconnectWindowMs: Double = 30.0 * 60.0 * 1000.0
  private static let maxHeaderBytes = 16_384
  private static let maxBodyBytes = 65_536

  private let queue = DispatchQueue(label: "com.mjlum.lan-server")
  private let statusLock = NSLock()

  private var _statusRunning = false
  private var _statusClientConnected = false
  private var _statusPin: String?
  private var _statusPort = 0

  private var desiredRunning = false
  private var preferredPort: UInt16 = 8765
  private var boundPort: UInt16 = 0
  private var listener: NWListener?
  private var listenerReady = false

  private var htmlTemplate: String = ""
  private var latestPayloadJson: String = "{}"
  private var artworkData: Data?
  private var artworkContentType: String = "image/jpeg"

  private var currentPin: String?
  private var sessionToken: String?
  private var disconnectedAtMs: Double?

  private var activeWsConnection: NWConnection?
  private var activeWsId: UUID?

  private let onLanStateChange: (_ running: Bool, _ clientConnected: Bool, _ pin: String?, _ port: Int) -> Void
  private let onDisconnect: (_ reason: String) -> Void

  public init(
    onLanStateChange: @escaping (_ running: Bool, _ clientConnected: Bool, _ pin: String?, _ port: Int) -> Void,
    onDisconnect: @escaping (_ reason: String) -> Void
  ) {
    self.onLanStateChange = onLanStateChange
    self.onDisconnect = onDisconnect
  }

  public static func localLanIpv4() -> String? {
    var ifaddr: UnsafeMutablePointer<ifaddrs>?
    guard getifaddrs(&ifaddr) == 0, let firstAddr = ifaddr else {
      return nil
    }
    defer { freeifaddrs(ifaddr) }

    var en0Address: String?
    var otherEnAddress: String?
    var bridgeAddress: String?

    var ptr: UnsafeMutablePointer<ifaddrs>? = firstAddr
    while let current = ptr {
      defer { ptr = current.pointee.ifa_next }
      guard let addr = current.pointee.ifa_addr, addr.pointee.sa_family == UInt8(AF_INET) else {
        continue
      }
      let name = String(cString: current.pointee.ifa_name)
      var hostname = [CChar](repeating: 0, count: Int(NI_MAXHOST))
      let res = getnameinfo(
        addr,
        socklen_t(addr.pointee.sa_len),
        &hostname,
        socklen_t(hostname.count),
        nil,
        0,
        NI_NUMERICHOST
      )
      guard res == 0 else { continue }
      let ip = String(cString: hostname)
      guard !ip.isEmpty, ip != "0.0.0.0", ip != "127.0.0.1" else { continue }

      if name == "en0" {
        en0Address = ip
      } else if name.hasPrefix("en") && otherEnAddress == nil {
        otherEnAddress = ip
      } else if name == "bridge100" && bridgeAddress == nil {
        bridgeAddress = ip
      }
    }

    return en0Address ?? otherEnAddress ?? bridgeAddress
  }

  public func getStatus() -> (running: Bool, clientConnected: Bool, pin: String?, port: Int, ip: String?) {
    statusLock.lock()
    let running = _statusRunning
    let clientConnected = _statusClientConnected
    let pin = _statusPin
    let port = _statusPort
    statusLock.unlock()
    return (running, clientConnected, pin, port, Self.localLanIpv4())
  }

  private func syncStatus(running: Bool, clientConnected: Bool, pin: String?, port: Int) {
    statusLock.lock()
    _statusRunning = running
    _statusClientConnected = clientConnected
    _statusPin = pin
    _statusPort = port
    statusLock.unlock()
  }

  public func start(preferredPort: Int, html: String, initialPayloadJson: String) -> [String: Any] {
    stop()

    let clampedPort = UInt16(max(0, min(65535, preferredPort)))
    let pin = String(format: "%04d", Int.random(in: 0..<10000))
    let readySemaphore = DispatchSemaphore(value: 0)
    var signalOnce = false
    let signalLock = NSLock()
    var result: [String: Any] = ["started": false, "reason": "bind_failed"]

    let finish: ([String: Any]) -> Void = { payload in
      signalLock.lock()
      defer { signalLock.unlock() }
      if !signalOnce {
        signalOnce = true
        result = payload
        readySemaphore.signal()
      }
    }

    queue.async { [weak self] in
      guard let self = self else {
        finish(["started": false, "reason": "deallocated"])
        return
      }
      self.desiredRunning = true
      self.preferredPort = clampedPort
      self.boundPort = 0
      self.htmlTemplate = html
      self.latestPayloadJson = initialPayloadJson
      self.currentPin = pin
      self.sessionToken = nil
      self.disconnectedAtMs = nil
      self.activeWsConnection = nil
      self.activeWsId = nil

      self.startListener(port: clampedPort, allowEphemeralFallback: true) { [weak self] portResult in
        guard let self = self else {
          finish(["started": false, "reason": "deallocated"])
          return
        }
        if let port = portResult, port > 0 {
          let ip = Self.localLanIpv4() ?? ""
          self.syncStatus(running: true, clientConnected: false, pin: pin, port: Int(port))
          self.onLanStateChange(true, false, pin, Int(port))
          NSLog("[MjlumLanServer] Started on port %u (ip=%@)", port, ip)
          finish([
            "started": true,
            "pin": pin,
            "port": Int(port),
            "ip": ip,
          ])
        } else {
          self.desiredRunning = false
          self.listenerReady = false
          self.currentPin = nil
          self.syncStatus(running: false, clientConnected: false, pin: nil, port: 0)
          NSLog("[MjlumLanServer] Failed to start listener")
          finish(["started": false, "reason": "bind_failed"])
        }
      }
    }

    let waitResult = readySemaphore.wait(timeout: .now() + 3.0)
    if waitResult == .timedOut {
      finish(["started": false, "reason": "timeout"])
    }
    return result
  }

  public func ensureListeningIfNeeded() {
    queue.async { [weak self] in
      guard let self = self else { return }
      guard self.desiredRunning, !self.listenerReady || self.listener == nil else {
        return
      }
      let targetPort = self.boundPort > 0 ? self.boundPort : self.preferredPort
      let previousPort = self.boundPort
      self.listener?.cancel()
      self.listener = nil
      self.listenerReady = false
      self.startListener(port: targetPort, allowEphemeralFallback: true) { [weak self] newPort in
        guard let self = self, let port = newPort, port > 0 else { return }
        NSLog("[MjlumLanServer] Recovered listener on port %u", port)
        let hasClient = self.activeWsConnection != nil
        self.syncStatus(running: true, clientConnected: hasClient, pin: self.currentPin, port: Int(port))
        if port != previousPort {
          self.onLanStateChange(true, hasClient, self.currentPin, Int(port))
        }
      }
    }
  }

  public func stop() {
    let done = DispatchSemaphore(value: 0)
    queue.async { [weak self] in
      guard let self = self else {
        done.signal()
        return
      }
      let wasRunning = self.desiredRunning
      let oldListener = self.listener
      let oldWs = self.activeWsConnection

      self.desiredRunning = false
      self.listenerReady = false
      self.listener = nil
      self.boundPort = 0
      self.currentPin = nil
      self.sessionToken = nil
      self.disconnectedAtMs = nil
      self.activeWsConnection = nil
      self.activeWsId = nil
      self.syncStatus(running: false, clientConnected: false, pin: nil, port: 0)

      oldListener?.cancel()

      if let wsConn = oldWs {
        let nowMs = Int64(Date().timeIntervalSince1970 * 1000.0)
        let stopObj: [String: Any] = [
          "version": 1,
          "updatedAtMs": nowMs,
          "scene": "error",
          "theme": "dark",
          "error": [
            "title": "電視連線已中斷",
            "suggestion": "手機已停止投放。如需繼續顯示「現時賽果」，請在手機重新開啟電視投放。",
          ],
        ]
        if let jsonData = try? JSONSerialization.data(withJSONObject: stopObj, options: []) {
          let frame = Self.encodeWsTextFrame(jsonData)
          wsConn.send(content: frame, completion: .contentProcessed { _ in
            wsConn.cancel()
          })
        } else {
          wsConn.cancel()
        }
      }

      if wasRunning {
        NSLog("[MjlumLanServer] Stopped")
        self.onLanStateChange(false, false, nil, 0)
      }
      done.signal()
    }
    _ = done.wait(timeout: .now() + 2.0)
  }

  public func updateHtmlTemplate(_ html: String) {
    queue.async { [weak self] in
      self?.htmlTemplate = html
    }
  }

  public func updatePayload(_ json: String) {
    queue.async { [weak self] in
      guard let self = self else { return }
      self.latestPayloadJson = json
      guard let wsConn = self.activeWsConnection, let wsId = self.activeWsId else {
        return
      }
      guard let data = json.data(using: .utf8) else { return }
      let frame = Self.encodeWsTextFrame(data)
      wsConn.send(content: frame, completion: .contentProcessed { [weak self] error in
        if error != nil {
          self?.queue.async { [weak self] in
            self?.handleActiveClientClosed(id: wsId, reason: "ws_write_failed")
          }
        }
      })
    }
  }

  public func updateArtwork(_ dataUriOrBase64: String?, contentType: String?) {
    queue.async { [weak self] in
      guard let self = self else { return }
      guard let raw = dataUriOrBase64, !raw.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
        self.artworkData = nil
        return
      }
      var mime = contentType ?? "image/jpeg"
      var base64Payload = raw
      if raw.hasPrefix("data:"), let commaIdx = raw.firstIndex(of: ",") {
        let headerStart = raw.index(raw.startIndex, offsetBy: 5)
        let header = String(raw[headerStart..<commaIdx])
        let parsedMime = header.components(separatedBy: ";").first ?? ""
        if !parsedMime.isEmpty {
          mime = parsedMime
        }
        base64Payload = String(raw[raw.index(after: commaIdx)...])
      }
      if let decoded = Data(base64Encoded: base64Payload, options: [.ignoreUnknownCharacters]) {
        self.artworkContentType = mime
        self.artworkData = decoded
      } else {
        self.artworkData = nil
      }
    }
  }

  private func startListener(
    port: UInt16,
    allowEphemeralFallback: Bool,
    completion: @escaping (UInt16?) -> Void
  ) {
    let params = NWParameters.tcp
    params.allowLocalEndpointReuse = true

    let newListener: NWListener
    do {
      if port > 0, let nwPort = NWEndpoint.Port(rawValue: port) {
        newListener = try NWListener(using: params, on: nwPort)
      } else {
        newListener = try NWListener(using: params)
      }
    } catch {
      if allowEphemeralFallback && port > 0 {
        startListener(port: 0, allowEphemeralFallback: false, completion: completion)
      } else {
        completion(nil)
      }
      return
    }

    var completed = false
    let completeOnce: (UInt16?) -> Void = { value in
      if !completed {
        completed = true
        completion(value)
      }
    }

    self.listener = newListener
    self.listenerReady = false

    newListener.stateUpdateHandler = { [weak self] state in
      guard let self = self, self.listener === newListener else { return }
      switch state {
      case .ready:
        let actualPort = newListener.port?.rawValue ?? port
        self.boundPort = actualPort
        self.listenerReady = true
        completeOnce(actualPort)
      case .waiting(let error):
        NSLog("[MjlumLanServer] Listener waiting on port %u: %@", port, String(describing: error))
        self.listenerReady = false
      case .failed(let error):
        NSLog("[MjlumLanServer] Listener failed on port %u: %@", port, String(describing: error))
        self.listenerReady = false
        newListener.cancel()
        if self.listener === newListener {
          self.listener = nil
        }
        if allowEphemeralFallback && port > 0 && self.desiredRunning && !completed {
          self.startListener(port: 0, allowEphemeralFallback: false, completion: completion)
        } else {
          completeOnce(nil)
        }
      case .cancelled:
        self.listenerReady = false
        completeOnce(nil)
      default:
        break
      }
    }

    newListener.newConnectionHandler = { [weak self] connection in
      self?.handleIncomingConnection(connection)
    }

    newListener.start(queue: queue)
  }

  private func handleIncomingConnection(_ connection: NWConnection) {
    connection.start(queue: queue)
    readHttpRequest(from: connection, buffer: Data())
  }

  private func readHttpRequest(from connection: NWConnection, buffer: Data) {
    connection.receive(minimumIncompleteLength: 1, maximumLength: 16_384) { [weak self] data, _, isComplete, error in
      guard let self = self else {
        connection.cancel()
        return
      }
      if error != nil {
        connection.cancel()
        return
      }
      var nextBuffer = buffer
      if let data = data {
        nextBuffer.append(data)
      }

      if let headerEnd = nextBuffer.range(of: Data("\r\n\r\n".utf8)) {
        if headerEnd.lowerBound > Self.maxHeaderBytes {
          self.sendJsonAndClose(connection, status: 431, reason: "Request Header Fields Too Large", json: #"{"error":"headers_too_large"}"#)
          return
        }
        let headerData = nextBuffer.subdata(in: 0..<headerEnd.lowerBound)
        guard let headerString = String(data: headerData, encoding: .ascii) ?? String(data: headerData, encoding: .utf8),
              let parsedHeader = Self.parseHttpHeaders(headerString) else {
          self.sendJsonAndClose(connection, status: 400, reason: "Bad Request", json: #"{"error":"bad_request"}"#)
          return
        }

        let rawContentLength = Int(parsedHeader.headers["content-length"] ?? "0") ?? 0
        let contentLength = max(0, min(Self.maxBodyBytes, rawContentLength))
        let bodyStart = headerEnd.upperBound
        let availableBody = nextBuffer.count - bodyStart
        if availableBody >= contentLength {
          let bodyData = nextBuffer.subdata(in: bodyStart..<(bodyStart + contentLength))
          let bodyString = String(data: bodyData, encoding: .utf8) ?? ""
          self.routeRequest(
            connection: connection,
            method: parsedHeader.method,
            rawPath: parsedHeader.path,
            headers: parsedHeader.headers,
            body: bodyString
          )
          return
        }
      } else if nextBuffer.count > Self.maxHeaderBytes {
        self.sendJsonAndClose(connection, status: 431, reason: "Request Header Fields Too Large", json: #"{"error":"headers_too_large"}"#)
        return
      }

      if isComplete {
        connection.cancel()
        return
      }
      self.readHttpRequest(from: connection, buffer: nextBuffer)
    }
  }

  private func routeRequest(
    connection: NWConnection,
    method: String,
    rawPath: String,
    headers: [String: String],
    body: String
  ) {
    let parts = rawPath.split(separator: "?", maxSplits: 1, omittingEmptySubsequences: false)
    let path = String(parts[0])
    let query = parts.count > 1 ? Self.parseQuery(String(parts[1])) : [:]

    if method == "GET" && path == "/" {
      let bodyData = Data(htmlTemplate.utf8)
      sendHttpAndClose(connection, status: 200, reason: "OK", contentType: "text/html; charset=utf-8", body: bodyData)
      return
    }

    if method == "POST" && path == "/api/auth" {
      handleAuth(connection: connection, body: body)
      return
    }

    if method == "GET" && path == "/api/state" {
      guard isAuthorizedToken(query["token"]) else {
        sendJsonAndClose(connection, status: 401, reason: "Unauthorized", json: #"{"error":"unauthorized"}"#)
        return
      }
      sendJsonAndClose(connection, status: 200, reason: "OK", json: latestPayloadJson)
      return
    }

    if method == "GET" && path == "/api/artwork" {
      guard isAuthorizedToken(query["token"]) else {
        sendHttpAndClose(connection, status: 401, reason: "Unauthorized", contentType: "text/plain", body: Data())
        return
      }
      guard let data = artworkData else {
        sendHttpAndClose(connection, status: 404, reason: "Not Found", contentType: "text/plain", body: Data())
        return
      }
      sendHttpAndClose(connection, status: 200, reason: "OK", contentType: artworkContentType, body: data)
      return
    }

    if method == "GET" && path == "/ws" {
      guard isAuthorizedToken(query["token"]),
            let wsKey = headers["sec-websocket-key"]?.trimmingCharacters(in: .whitespaces),
            !wsKey.isEmpty else {
        sendJsonAndClose(connection, status: 401, reason: "Unauthorized", json: #"{"error":"unauthorized"}"#)
        return
      }
      if activeWsConnection != nil {
        sendJsonAndClose(
          connection,
          status: 409,
          reason: "Conflict",
          json: #"{"error":"tv_occupied","message":"已有另一部電視連線中，目前只支援 1 部電視同時顯示。"}"#
        )
        return
      }
      upgradeToWebSocket(connection: connection, wsKey: wsKey)
      return
    }

    sendJsonAndClose(connection, status: 404, reason: "Not Found", json: #"{"error":"not_found"}"#)
  }

  private func handleAuth(connection: NWConnection, body: String) {
    guard desiredRunning, let pin = currentPin else {
      sendJsonAndClose(connection, status: 400, reason: "Bad Request", json: #"{"error":"inactive"}"#)
      return
    }

    let parsed = (try? JSONSerialization.jsonObject(with: Data(body.utf8))) as? [String: Any] ?? [:]
    let pinInput = (parsed["pin"] as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
    let tokenInput = (parsed["token"] as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines)

    // Check token reconnect first (< 30 minutes window)
    if !tokenInput.isEmpty, let existingToken = sessionToken, tokenInput == existingToken {
      let nowMs = Date().timeIntervalSince1970 * 1000.0
      if let discAt = disconnectedAtMs, nowMs - discAt >= Self.reconnectWindowMs {
        sendJsonAndClose(
          connection,
          status: 401,
          reason: "Unauthorized",
          json: #"{"error":"token_expired","message":"已斷線超過 30 分鐘，請重新輸入手機顯示的 4 位數驗證碼。"}"#
        )
        return
      }
      // Same authenticated TV reconnecting within 30 minutes: replace any stale half-open socket without spurious disconnect.
      if let staleWs = activeWsConnection {
        activeWsId = nil
        activeWsConnection = nil
        staleWs.cancel()
      }
      disconnectedAtMs = nil
      let respJson = Self.jsonString(["token": existingToken])
      sendJsonAndClose(connection, status: 200, reason: "OK", json: respJson)
      return
    }

    // Otherwise authenticate with 4-digit PIN
    if pinInput != pin {
      sendJsonAndClose(
        connection,
        status: 401,
        reason: "Unauthorized",
        json: #"{"error":"invalid_pin","message":"驗證碼不正確，請重新輸入手機顯示的 4 位數驗證碼。"}"#
      )
      return
    }

    if activeWsConnection != nil {
      sendJsonAndClose(
        connection,
        status: 409,
        reason: "Conflict",
        json: #"{"error":"tv_occupied","message":"已有另一部電視連線中，目前只支援 1 部電視同時顯示。"}"#
      )
      return
    }

    let token = sessionToken ?? Self.generateToken()
    sessionToken = token
    disconnectedAtMs = nil
    let respJson = Self.jsonString(["token": token])
    sendJsonAndClose(connection, status: 200, reason: "OK", json: respJson)
  }

  private func upgradeToWebSocket(connection: NWConnection, wsKey: String) {
    let acceptSeed = Data((wsKey + Self.wsGuid).utf8)
    let acceptHash = Data(Insecure.SHA1.hash(data: acceptSeed))
    let acceptKey = acceptHash.base64EncodedString()

    let connId = UUID()
    activeWsConnection = connection
    activeWsId = connId
    disconnectedAtMs = nil

    connection.stateUpdateHandler = { [weak self] state in
      guard let self = self else { return }
      switch state {
      case .failed, .cancelled:
        self.handleActiveClientClosed(id: connId, reason: "ws_closed")
      default:
        break
      }
    }

    let handshake =
      "HTTP/1.1 101 Switching Protocols\r\n"
      + "Upgrade: websocket\r\n"
      + "Connection: Upgrade\r\n"
      + "Sec-WebSocket-Accept: \(acceptKey)\r\n"
      + "\r\n"

    connection.send(content: Data(handshake.utf8), completion: .contentProcessed { [weak self] error in
      guard let self = self else { return }
      if error != nil {
        self.handleActiveClientClosed(id: connId, reason: "ws_handshake_failed")
        connection.cancel()
        return
      }
      if let payloadData = self.latestPayloadJson.data(using: .utf8) {
        let initialFrame = Self.encodeWsTextFrame(payloadData)
        connection.send(content: initialFrame, completion: .contentProcessed { _ in })
      }
      self.syncStatus(running: true, clientConnected: true, pin: self.currentPin, port: Int(self.boundPort))
      self.onLanStateChange(true, true, self.currentPin, Int(self.boundPort))
      self.readWsFrames(connection: connection, id: connId, buffer: Data())
    })
  }

  private func readWsFrames(connection: NWConnection, id: UUID, buffer: Data) {
    connection.receive(minimumIncompleteLength: 1, maximumLength: 65_536) { [weak self] data, _, isComplete, error in
      guard let self = self else {
        connection.cancel()
        return
      }
      guard self.activeWsId == id else {
        connection.cancel()
        return
      }
      if error != nil {
        self.handleActiveClientClosed(id: id, reason: "ws_closed")
        connection.cancel()
        return
      }

      var pending = buffer
      if let data = data {
        pending.append(data)
      }

      while pending.count >= 2 {
        let bytes = [UInt8](pending)
        let opcode = bytes[0] & 0x0f
        let masked = (bytes[1] & 0x80) != 0
        var length = UInt64(bytes[1] & 0x7f)
        var offset = 2

        if length == 126 {
          guard bytes.count >= 4 else { break }
          length = (UInt64(bytes[2]) << 8) | UInt64(bytes[3])
          offset = 4
        } else if length == 127 {
          guard bytes.count >= 10 else { break }
          var extended: UInt64 = 0
          for i in 2..<10 {
            extended = (extended << 8) | UInt64(bytes[i])
          }
          length = extended
          offset = 10
        }

        if masked {
          offset += 4
        }

        let safeLen = Int(min(length, UInt64(Self.maxBodyBytes)))
        let totalFrameLen = offset + safeLen
        guard bytes.count >= totalFrameLen else { break }

        pending.removeSubrange(0..<totalFrameLen)

        if opcode == 0x8 { // Close frame
          self.handleActiveClientClosed(id: id, reason: "ws_closed")
          connection.cancel()
          return
        } else if opcode == 0x9 { // Ping -> Pong
          let pong = Data([0x8a, 0x00])
          connection.send(content: pong, completion: .contentProcessed { _ in })
        }
      }

      if isComplete {
        self.handleActiveClientClosed(id: id, reason: "ws_closed")
        connection.cancel()
        return
      }
      self.readWsFrames(connection: connection, id: id, buffer: pending)
    }
  }

  private func handleActiveClientClosed(id: UUID, reason: String) {
    guard activeWsId == id else { return }
    activeWsId = nil
    activeWsConnection = nil
    if desiredRunning {
      disconnectedAtMs = Date().timeIntervalSince1970 * 1000.0
      syncStatus(running: true, clientConnected: false, pin: currentPin, port: Int(boundPort))
      onLanStateChange(true, false, currentPin, Int(boundPort))
      onDisconnect(reason)
    }
  }

  private func isAuthorizedToken(_ token: String?) -> Bool {
    guard desiredRunning, let expected = sessionToken, let provided = token else {
      return false
    }
    return provided == expected
  }

  private func sendJsonAndClose(_ connection: NWConnection, status: Int, reason: String, json: String) {
    sendHttpAndClose(
      connection,
      status: status,
      reason: reason,
      contentType: "application/json; charset=utf-8",
      body: Data(json.utf8)
    )
  }

  private func sendHttpAndClose(
    _ connection: NWConnection,
    status: Int,
    reason: String,
    contentType: String,
    body: Data
  ) {
    let header =
      "HTTP/1.1 \(status) \(reason)\r\n"
      + "Content-Type: \(contentType)\r\n"
      + "Content-Length: \(body.count)\r\n"
      + "Cache-Control: no-store\r\n"
      + "Connection: close\r\n"
      + "\r\n"
    var response = Data(header.utf8)
    response.append(body)
    connection.send(content: response, completion: .contentProcessed { _ in
      connection.cancel()
    })
  }

  private static func encodeWsTextFrame(_ payload: Data) -> Data {
    var frame = Data()
    frame.append(0x81)
    let count = payload.count
    if count <= 125 {
      frame.append(UInt8(count))
    } else if count <= 65_535 {
      frame.append(126)
      frame.append(UInt8((count >> 8) & 0xff))
      frame.append(UInt8(count & 0xff))
    } else {
      frame.append(127)
      let len = UInt64(count)
      for shift in stride(from: 56, through: 0, by: -8) {
        frame.append(UInt8((len >> shift) & 0xff))
      }
    }
    frame.append(payload)
    return frame
  }

  private static func parseHttpHeaders(_ raw: String) -> (method: String, path: String, headers: [String: String])? {
    let lines = raw.components(separatedBy: "\r\n").filter { !$0.isEmpty }
    guard let requestLine = lines.first else { return nil }
    let parts = requestLine.split(separator: " ", omittingEmptySubsequences: true)
    guard parts.count >= 2 else { return nil }

    var headers: [String: String] = [:]
    for line in lines.dropFirst() {
      guard let colonIdx = line.firstIndex(of: ":") else { continue }
      let key = line[..<colonIdx].trimmingCharacters(in: .whitespaces).lowercased()
      let val = line[line.index(after: colonIdx)...].trimmingCharacters(in: .whitespaces)
      headers[key] = val
    }
    return (String(parts[0]).uppercased(), String(parts[1]), headers)
  }

  private static func parseQuery(_ raw: String) -> [String: String] {
    guard !raw.isEmpty else { return [:] }
    var result: [String: String] = [:]
    for pair in raw.split(separator: "&") {
      let kv = pair.split(separator: "=", maxSplits: 1, omittingEmptySubsequences: false)
      guard kv.count == 2 else { continue }
      let k = String(kv[0]).removingPercentEncoding ?? String(kv[0])
      let v = String(kv[1]).removingPercentEncoding ?? String(kv[1])
      result[k] = v
    }
    return result
  }

  private static func generateToken() -> String {
    var bytes = [UInt8](repeating: 0, count: 16)
    let status = SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes)
    if status != errSecSuccess {
      for i in 0..<bytes.count {
        bytes[i] = UInt8.random(in: 0...255)
      }
    }
    return bytes.map { String(format: "%02x", $0) }.joined()
  }

  private static func jsonString(_ object: [String: Any]) -> String {
    guard let data = try? JSONSerialization.data(withJSONObject: object, options: []),
          let str = String(data: data, encoding: .utf8) else {
      return "{}"
    }
    return str
  }
}
