import AuthenticationServices
import AVKit
import ExpoModulesCore
import UIKit
import WebKit

private func escapeJsStringLiteral(_ value: String) -> String {
  guard let data = try? JSONEncoder().encode(value),
        let encoded = String(data: data, encoding: .utf8) else {
    return "\"\""
  }
  return encoded
}

private final class MjlumExternalDisplayViewController: UIViewController {
  private let webView: WKWebView

  init(webView: WKWebView) {
    self.webView = webView
    super.init(nibName: nil, bundle: nil)
  }

  required init?(coder: NSCoder) {
    fatalError("init(coder:) has not been implemented")
  }

  override func viewDidLoad() {
    super.viewDidLoad()
    view.backgroundColor = .black
    webView.translatesAutoresizingMaskIntoConstraints = false
    view.addSubview(webView)
    NSLayoutConstraint.activate([
      webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
      webView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
      webView.topAnchor.constraint(equalTo: view.topAnchor),
      webView.bottomAnchor.constraint(equalTo: view.bottomAnchor),
    ])
  }
}

public final class MjlumExternalDisplayManager: NSObject, WKNavigationDelegate {
  public static let shared = MjlumExternalDisplayManager()

  private let stateLock = NSLock()
  private var _isConnected = false
  private var externalWindow: UIWindow?
  private var attachedScreen: UIScreen?
  private var webView: WKWebView?
  private var htmlTemplate: String = ""
  private var latestPayloadJson: String?
  private var pendingError: (title: String, suggestion: String)?
  private var webViewReady = false
  private var listenersInitialized = false
  private weak var registeredViewController: UIViewController?
  private var sceneAccessoryRegistration: AnyObject?
  private var accessoryRetryCount = 0

  public var onStateChange: (([String: Any]) -> Void)?
  public var onDisconnect: (([String: Any]) -> Void)?
  public var onDidBecomeActive: (() -> Void)?
  public var onBatteryChange: (([String: Any]) -> Void)?

  public var isConnected: Bool {
    stateLock.lock()
    defer { stateLock.unlock() }
    return _isConnected
  }

  private func setConnected(_ value: Bool) {
    stateLock.lock()
    _isConnected = value
    stateLock.unlock()
  }

  private override init() {
    super.init()
  }

  public func startObserving() {
    let run = { [weak self] in
      guard let self = self else { return }
      if !UIDevice.current.isBatteryMonitoringEnabled {
        UIDevice.current.isBatteryMonitoringEnabled = true
      }
      if !self.listenersInitialized {
        self.listenersInitialized = true

        NotificationCenter.default.addObserver(
          self,
          selector: #selector(self.handleSceneConnected(_:)),
          name: UIScene.willConnectNotification,
          object: nil
        )
        NotificationCenter.default.addObserver(
          self,
          selector: #selector(self.handleSceneConnected(_:)),
          name: UIScene.didActivateNotification,
          object: nil
        )
        NotificationCenter.default.addObserver(
          self,
          selector: #selector(self.handleSceneDisconnected(_:)),
          name: UIScene.didDisconnectNotification,
          object: nil
        )
        NotificationCenter.default.addObserver(
          self,
          selector: #selector(self.handleScreenConnected(_:)),
          name: UIScreen.didConnectNotification,
          object: nil
        )
        NotificationCenter.default.addObserver(
          self,
          selector: #selector(self.handleScreenDisconnected(_:)),
          name: UIScreen.didDisconnectNotification,
          object: nil
        )
        NotificationCenter.default.addObserver(
          self,
          selector: #selector(self.handleAppDidBecomeActive(_:)),
          name: UIApplication.didBecomeActiveNotification,
          object: nil
        )
        NotificationCenter.default.addObserver(
          self,
          selector: #selector(self.handleBatteryChanged(_:)),
          name: UIDevice.batteryLevelDidChangeNotification,
          object: UIDevice.current
        )
        NotificationCenter.default.addObserver(
          self,
          selector: #selector(self.handleBatteryChanged(_:)),
          name: UIDevice.batteryStateDidChangeNotification,
          object: UIDevice.current
        )
        NotificationCenter.default.addObserver(
          self,
          selector: #selector(self.handleBatteryChanged(_:)),
          name: Notification.Name.NSProcessInfoPowerStateDidChange,
          object: nil
        )
      }

      self.registerExternalAccessoryIfNeeded()
      self.scanExistingExternalDisplays()

      if self.isConnected {
        self.onStateChange?(["connected": true, "mode": "airplay"])
      }
      self.onBatteryChange?(self.readBatteryInfoOnMain())
    }

    if Thread.isMainThread {
      run()
    } else {
      DispatchQueue.main.async(execute: run)
    }
  }

  public func findMainApplicationWindow() -> UIWindow? {
    let appScenes = UIApplication.shared.connectedScenes
      .compactMap { $0 as? UIWindowScene }
      .filter { $0.session.role == .windowApplication }

    let prioritizedScenes =
      appScenes.filter { $0.activationState == .foregroundActive }
      + appScenes.filter { $0.activationState == .foregroundInactive }
      + appScenes.filter {
        $0.activationState != .foregroundActive && $0.activationState != .foregroundInactive
      }

    for scene in prioritizedScenes {
      let candidates: [UIWindow?] = [
        scene.windows.first(where: { $0.isKeyWindow && !$0.isHidden }),
        scene.windows.first(where: { $0.isKeyWindow }),
        scene.windows.first(where: { !$0.isHidden && $0.rootViewController != nil }),
        scene.windows.first(where: { $0.rootViewController != nil }),
        scene.windows.first,
      ]
      for window in candidates {
        if let window = window {
          return window
        }
      }
    }

    if let delegateWindow = UIApplication.shared.delegate?.window,
       let window = delegateWindow,
       window !== externalWindow,
       window.windowScene?.session.role != .windowExternalDisplayNonInteractive,
       window.screen === UIScreen.main {
      return window
    }

    return nil
  }

  private func findMainRootViewController() -> UIViewController? {
    return findMainApplicationWindow()?.rootViewController
  }

  private func registerExternalAccessoryIfNeeded() {
    if #available(iOS 27.0, *) {
      guard let rootVC = findMainRootViewController() else {
        if accessoryRetryCount < 10 {
          accessoryRetryCount += 1
          DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { [weak self] in
            self?.registerExternalAccessoryIfNeeded()
          }
        }
        return
      }

      accessoryRetryCount = 0

      if registeredViewController === rootVC,
         let reg = sceneAccessoryRegistration as? UISceneAccessoryRegistration {
        if !reg.isEnabled {
          reg.isEnabled = true
        }
        return
      }

      if let prevVC = registeredViewController,
         let prevReg = sceneAccessoryRegistration as? UISceneAccessoryRegistration {
        prevVC.unregisterSceneAccessory(prevReg)
      }

      let configuration = UISceneConfiguration(
        name: nil,
        sessionRole: .windowExternalDisplayNonInteractive
      )
      configuration.delegateClass = MjlumExternalDisplaySceneDelegate.self
      let accessory = UISceneAccessory.externalNonInteractive(sceneConfiguration: configuration)
      let registration = rootVC.registerSceneAccessory(accessory)
      registration.isEnabled = true
      self.registeredViewController = rootVC
      self.sceneAccessoryRegistration = registration
      NSLog(
        "[MjlumTvDisplay] Registered iOS 27 UISceneAccessory.externalNonInteractive on %@ (isAvailable=%d)",
        String(describing: type(of: rootVC)),
        registration.isAvailable ? 1 : 0
      )
    }
  }

  public func readBatteryInfoOnMain() -> [String: Any] {
    if !UIDevice.current.isBatteryMonitoringEnabled {
      UIDevice.current.isBatteryMonitoringEnabled = true
    }
    let level = Double(UIDevice.current.batteryLevel)
    let state = UIDevice.current.batteryState
    let lowPower = ProcessInfo.processInfo.isLowPowerModeEnabled
    return [
      "level": level,
      "state": state.rawValue,
      "isCharging": state == .charging || state == .full,
      "lowPowerMode": lowPower,
    ]
  }

  @objc private func handleBatteryChanged(_ notification: Notification) {
    let run = { [weak self] in
      guard let self = self else { return }
      self.onBatteryChange?(self.readBatteryInfoOnMain())
    }
    if Thread.isMainThread {
      run()
    } else {
      DispatchQueue.main.async(execute: run)
    }
  }

  @objc private func handleAppDidBecomeActive(_ notification: Notification) {
    let run = { [weak self] in
      guard let self = self else { return }
      self.onBatteryChange?(self.readBatteryInfoOnMain())
      self.registerExternalAccessoryIfNeeded()
      self.scanExistingExternalDisplays()
      self.onDidBecomeActive?()
    }
    if Thread.isMainThread {
      run()
    } else {
      DispatchQueue.main.async(execute: run)
    }
  }

  private func isExternalWindowScene(_ scene: UIWindowScene) -> Bool {
    if scene.session.role == .windowExternalDisplayNonInteractive {
      return true
    }
    return scene.screen !== UIScreen.main
  }

  public func scanExistingExternalDisplays() {
    let run = { [weak self] in
      guard let self = self else { return }
      if self.externalWindow != nil {
        return
      }
      for scene in UIApplication.shared.connectedScenes {
        if let windowScene = scene as? UIWindowScene, self.isExternalWindowScene(windowScene) {
          _ = self.attach(windowScene: windowScene)
          return
        }
      }
      if let externalScreen = UIScreen.screens.first(where: { $0 !== UIScreen.main }) {
        self.attach(screen: externalScreen)
      }
    }
    if Thread.isMainThread {
      run()
    } else {
      DispatchQueue.main.async(execute: run)
    }
  }

  @objc private func handleSceneConnected(_ notification: Notification) {
    guard let scene = notification.object as? UIWindowScene else { return }
    let run = { [weak self] in
      guard let self = self else { return }
      if scene.session.role == .windowApplication {
        self.registerExternalAccessoryIfNeeded()
      } else if self.isExternalWindowScene(scene) {
        _ = self.attach(windowScene: scene)
      }
    }
    if Thread.isMainThread {
      run()
    } else {
      DispatchQueue.main.async(execute: run)
    }
  }

  @objc private func handleSceneDisconnected(_ notification: Notification) {
    guard let scene = notification.object as? UIWindowScene else { return }
    detach(windowScene: scene)
  }

  @objc private func handleScreenConnected(_ notification: Notification) {
    guard let screen = notification.object as? UIScreen, screen !== UIScreen.main else { return }
    DispatchQueue.main.async {
      self.attach(screen: screen)
    }
  }

  @objc private func handleScreenDisconnected(_ notification: Notification) {
    guard let screen = notification.object as? UIScreen else { return }
    detach(screen: screen)
  }

  @discardableResult
  public func attach(windowScene: UIWindowScene, force: Bool = false) -> UIWindow? {
    guard force || isExternalWindowScene(windowScene) else { return nil }
    if let existing = externalWindow, existing.windowScene === windowScene {
      return existing
    }

    // Replace any legacy UIScreen-attached window for the same screen without firing disconnect.
    if let existing = externalWindow {
      existing.isHidden = true
      existing.rootViewController = nil
      externalWindow = nil
      webView = nil
      attachedScreen = nil
      webViewReady = false
    }

    let window = UIWindow(windowScene: windowScene)
    configureAndShow(window: window, screen: windowScene.screen)
    return window
  }

  public func attach(screen: UIScreen) {
    guard screen !== UIScreen.main else { return }
    if externalWindow != nil && (externalWindow?.screen === screen || attachedScreen === screen) {
      return
    }

    // Prefer the matching UIWindowScene if UIKit already created one for this screen.
    for scene in UIApplication.shared.connectedScenes {
      if let windowScene = scene as? UIWindowScene, windowScene.screen === screen {
        _ = attach(windowScene: windowScene)
        return
      }
    }

    let window = UIWindow(frame: screen.bounds)
    window.screen = screen
    configureAndShow(window: window, screen: screen)
  }

  private func configureAndShow(window: UIWindow, screen: UIScreen) {
    window.backgroundColor = .black

    let config = WKWebViewConfiguration()
    config.suppressesIncrementalRendering = false
    let wv = WKWebView(frame: window.bounds, configuration: config)
    wv.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    wv.isOpaque = true
    wv.backgroundColor = .black
    wv.scrollView.backgroundColor = .black
    wv.scrollView.isScrollEnabled = false
    wv.scrollView.contentInsetAdjustmentBehavior = .never
    wv.isUserInteractionEnabled = false
    wv.navigationDelegate = self

    let vc = MjlumExternalDisplayViewController(webView: wv)
    window.rootViewController = vc
    // Keep external AirPlay window visible without making it key, so RN's RCTKeyWindow() stays on the phone.
    window.isHidden = false
    if let mainWindow = findMainApplicationWindow(), !mainWindow.isKeyWindow {
      mainWindow.makeKey()
    }
    NSLog("[MjlumTvDisplay] Attached external display window (bounds=%@)", NSCoder.string(for: window.bounds))

    self.externalWindow = window
    self.attachedScreen = screen
    self.webView = wv
    self.webViewReady = false
    self.setConnected(true)

    if let err = self.pendingError {
      self.renderErrorHtml(title: err.title, suggestion: err.suggestion)
    } else if !self.htmlTemplate.isEmpty {
      wv.loadHTMLString(self.htmlTemplate, baseURL: nil)
    } else {
      self.renderErrorHtml(title: "等待連接", suggestion: "請保持麻雀諗開啟以顯示「現時賽果」。")
    }

    self.onStateChange?(["connected": true, "mode": "airplay"])
  }

  public func detach(windowScene: UIWindowScene) {
    let run = { [weak self] in
      guard let self = self else { return }
      if self.externalWindow?.windowScene === windowScene || self.attachedScreen === windowScene.screen {
        self.teardownExternalWindow(reason: "scene_disconnected")
      }
    }
    if Thread.isMainThread {
      run()
    } else {
      DispatchQueue.main.async(execute: run)
    }
  }

  public func detach(screen: UIScreen) {
    let run = { [weak self] in
      guard let self = self else { return }
      if self.attachedScreen === screen || self.externalWindow?.screen === screen {
        self.teardownExternalWindow(reason: "screen_disconnected")
      }
    }
    if Thread.isMainThread {
      run()
    } else {
      DispatchQueue.main.async(execute: run)
    }
  }

  private func teardownExternalWindow(reason: String) {
    guard externalWindow != nil else { return }
    externalWindow?.isHidden = true
    externalWindow?.rootViewController = nil
    externalWindow = nil
    attachedScreen = nil
    webView = nil
    webViewReady = false
    setConnected(false)
    onStateChange?(["connected": false, "mode": "airplay"])
    onDisconnect?(["mode": "airplay", "reason": reason])
    NSLog("[MjlumTvDisplay] Detached external display window (reason=%@)", reason)
  }

  public func setHtmlTemplate(_ html: String) {
    DispatchQueue.main.async {
      self.htmlTemplate = html
      self.pendingError = nil
      if let wv = self.webView {
        self.webViewReady = false
        wv.loadHTMLString(html, baseURL: nil)
      }
    }
  }

  public func updatePayload(_ json: String) {
    DispatchQueue.main.async {
      self.latestPayloadJson = json
      if self.pendingError == nil {
        self.pushLatestPayloadIfReady()
      }
    }
  }

  public func showErrorFallback(title: String, suggestion: String) {
    DispatchQueue.main.async {
      self.pendingError = (title: title, suggestion: suggestion)
      self.renderErrorHtml(title: title, suggestion: suggestion)
    }
  }

  private func renderErrorHtml(title: String, suggestion: String) {
    guard let wv = webView else { return }
    let escapedTitle = title
      .replacingOccurrences(of: "&", with: "&amp;")
      .replacingOccurrences(of: "<", with: "&lt;")
      .replacingOccurrences(of: ">", with: "&gt;")
    let escapedSuggestion = suggestion
      .replacingOccurrences(of: "&", with: "&amp;")
      .replacingOccurrences(of: "<", with: "&lt;")
      .replacingOccurrences(of: ">", with: "&gt;")
    let html = """
    <!DOCTYPE html>
    <html lang="zh-Hant-HK">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <style>
        html, body {
          margin: 0; padding: 0; width: 100%; height: 100%;
          background: #000000; color: #f8fafc;
          font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "PingFang HK", sans-serif;
          -webkit-font-smoothing: antialiased;
          display: flex; align-items: center; justify-content: center; text-align: center;
        }
        .box { padding: 48px; max-width: 72%; }
        h1 { font-size: 42px; margin: 0 0 20px 0; font-weight: 800; }
        p { font-size: 24px; margin: 0; color: #94a3b8; line-height: 1.5; }
      </style>
    </head>
    <body>
      <div class="box">
        <h1>\(escapedTitle)</h1>
        <p>\(escapedSuggestion)</p>
      </div>
    </body>
    </html>
    """
    webViewReady = false
    wv.loadHTMLString(html, baseURL: nil)
  }

  private func pushLatestPayloadIfReady() {
    guard webViewReady, let json = latestPayloadJson, let wv = webView else { return }
    let jsLiteral = escapeJsStringLiteral(json)
    wv.evaluateJavaScript("window.__mjlumUpdate && window.__mjlumUpdate(JSON.parse(\(jsLiteral)));", completionHandler: nil)
  }

  public func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
    webViewReady = true
    if pendingError == nil {
      pushLatestPayloadIfReady()
    }
  }
}

@objc(MjlumExternalDisplaySceneDelegate)
public class MjlumExternalDisplaySceneDelegate: UIResponder, UIWindowSceneDelegate {
  public var window: UIWindow?

  public func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene else { return }
    NSLog("[MjlumTvDisplay] MjlumExternalDisplaySceneDelegate willConnectTo role=%@", session.role.rawValue)
    self.window = MjlumExternalDisplayManager.shared.attach(windowScene: windowScene, force: true)
  }

  public func sceneDidDisconnect(_ scene: UIScene) {
    if let windowScene = scene as? UIWindowScene {
      MjlumExternalDisplayManager.shared.detach(windowScene: windowScene)
    }
    self.window = nil
  }
}

public class MjlumAirPlayPickerView: ExpoView {
  private let routePicker = AVRoutePickerView()

  public required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    routePicker.prioritizesVideoDevices = true
    routePicker.activeTintColor = UIColor(red: 0, green: 122.0 / 255.0, blue: 1, alpha: 1)
    routePicker.tintColor = UIColor.label
    routePicker.translatesAutoresizingMaskIntoConstraints = false
    addSubview(routePicker)
    NSLayoutConstraint.activate([
      routePicker.leadingAnchor.constraint(equalTo: leadingAnchor),
      routePicker.trailingAnchor.constraint(equalTo: trailingAnchor),
      routePicker.topAnchor.constraint(equalTo: topAnchor),
      routePicker.bottomAnchor.constraint(equalTo: bottomAnchor),
    ])
  }

  public func setTintHex(_ hex: String?) {
    if let hex = hex, let color = MjlumAirPlayPickerView.colorFromHex(hex) {
      routePicker.tintColor = color
    }
  }

  public func setActiveTintHex(_ hex: String?) {
    if let hex = hex, let color = MjlumAirPlayPickerView.colorFromHex(hex) {
      routePicker.activeTintColor = color
    }
  }

  private static func colorFromHex(_ hex: String) -> UIColor? {
    let cleaned = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
    guard cleaned.count == 6, let value = UInt64(cleaned, radix: 16) else { return nil }
    let r = CGFloat((value >> 16) & 0xff) / 255.0
    let g = CGFloat((value >> 8) & 0xff) / 255.0
    let b = CGFloat(value & 0xff) / 255.0
    return UIColor(red: r, green: g, blue: b, alpha: 1)
  }
}

private final class MjlumPhoneAuthPresentationContextProvider: NSObject, ASWebAuthenticationPresentationContextProviding {
  func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
    if let mainWindow = MjlumExternalDisplayManager.shared.findMainApplicationWindow() {
      if !mainWindow.isKeyWindow {
        mainWindow.makeKey()
      }
      return mainWindow
    }
    return ASPresentationAnchor()
  }
}

public class MjlumTvDisplayModule: Module {
  private var lanServer: MjlumLanServer?
  private var currentAuthSession: ASWebAuthenticationSession?
  private var currentAuthProvider: MjlumPhoneAuthPresentationContextProvider?
  private var currentAuthSettle: (([String: Any]) -> Void)?
  private var currentAuthId: UUID?

  public func definition() -> ModuleDefinition {
    Name("MjlumTvDisplay")

    Events("onDisplayStateChange", "onDisconnect", "onLanStateChange", "onBatteryChange")

    OnCreate {
      let manager = MjlumExternalDisplayManager.shared
      manager.onStateChange = { [weak self] payload in
        self?.sendEvent("onDisplayStateChange", payload)
      }
      manager.onDisconnect = { [weak self] payload in
        self?.sendEvent("onDisconnect", payload)
      }
      manager.onBatteryChange = { [weak self] payload in
        self?.sendEvent("onBatteryChange", payload)
      }
      self.lanServer = MjlumLanServer(
        onLanStateChange: { [weak self] running, clientConnected, pin, port in
          self?.sendEvent("onLanStateChange", [
            "running": running,
            "clientConnected": clientConnected,
            "pin": pin ?? "",
            "port": port,
          ])
        },
        onDisconnect: { [weak self] reason in
          self?.sendEvent("onDisconnect", [
            "mode": "lan",
            "reason": reason,
          ])
        }
      )
      manager.onDidBecomeActive = { [weak self] in
        self?.lanServer?.ensureListeningIfNeeded()
      }
      manager.startObserving()
    }

    OnDestroy {
      self.lanServer?.stop()
      DispatchQueue.main.async {
        let pendingSession = self.currentAuthSession
        let pendingSettle = self.currentAuthSettle
        pendingSession?.cancel()
        pendingSettle?(["type": "cancel"])
      }
    }

    Function("isSupported") { () -> Bool in
      return true
    }

    Function("getWifiRssi") { () -> Int? in
      return nil
    }

    AsyncFunction("getBatteryInfo") { () -> [String: Any] in
      return MjlumExternalDisplayManager.shared.readBatteryInfoOnMain()
    }
    .runOnQueue(.main)

    Function("getDisplayStatus") { () -> [String: Any] in
      let manager = MjlumExternalDisplayManager.shared
      let airplayConnected = manager.isConnected
      let lanStatus = self.lanServer?.getStatus()
      let lanRunning = lanStatus?.running ?? false
      let lanClientConnected = lanStatus?.clientConnected ?? false
      return [
        "connected": airplayConnected || lanClientConnected,
        "mode": airplayConnected ? "airplay" : (lanRunning ? "lan" : "idle"),
        "lanRunning": lanRunning,
        "lanClientConnected": lanClientConnected,
        "pin": lanStatus?.pin ?? "",
        "port": lanStatus?.port ?? 0,
        "ip": lanStatus?.ip ?? (MjlumLanServer.localLanIpv4() ?? ""),
      ]
    }

    AsyncFunction("setHtmlTemplate") { (html: String) in
      MjlumExternalDisplayManager.shared.setHtmlTemplate(html)
    }

    AsyncFunction("updatePayload") { (json: String) in
      MjlumExternalDisplayManager.shared.updatePayload(json)
      self.lanServer?.updatePayload(json)
    }

    AsyncFunction("showErrorFallback") { (title: String, suggestion: String) in
      MjlumExternalDisplayManager.shared.showErrorFallback(title: title, suggestion: suggestion)
    }

    AsyncFunction("openWirelessDisplayPicker") { () -> Bool in
      return false
    }

    AsyncFunction("startLanServer") { (port: Int, html: String, initialPayloadJson: String) -> [String: Any] in
      guard let server = self.lanServer else {
        return ["started": false, "reason": "unavailable"]
      }
      return server.start(preferredPort: port, html: html, initialPayloadJson: initialPayloadJson)
    }

    AsyncFunction("stopLanServer") { () in
      self.lanServer?.stop()
    }

    AsyncFunction("updateArtwork") { (dataUriOrBase64: String?, contentType: String?) in
      self.lanServer?.updateArtwork(dataUriOrBase64, contentType: contentType)
    }

    AsyncFunction("openAuthSession") { (authUrlString: String, redirectUrlString: String, promise: Promise) in
      guard let authUrl = URL(string: authUrlString) else {
        promise.resolve(["type": "cancel", "error": "invalid_auth_url"])
        return
      }
      let callbackScheme = URL(string: redirectUrlString)?.scheme

      let prevSession = self.currentAuthSession
      let prevSettle = self.currentAuthSettle
      prevSession?.cancel()
      prevSettle?(["type": "cancel"])

      let sessionId = UUID()
      var settled = false
      let settle: ([String: Any]) -> Void = { [weak self] payload in
        let finish = {
          guard !settled else { return }
          settled = true
          if let self = self, self.currentAuthId == sessionId {
            self.currentAuthSession = nil
            self.currentAuthProvider = nil
            self.currentAuthSettle = nil
            self.currentAuthId = nil
          }
          promise.resolve(payload)
        }
        if Thread.isMainThread {
          finish()
        } else {
          DispatchQueue.main.async(execute: finish)
        }
      }

      let provider = MjlumPhoneAuthPresentationContextProvider()
      let session = ASWebAuthenticationSession(
        url: authUrl,
        callbackURLScheme: callbackScheme
      ) { callbackUrl, error in
        if let callbackUrl = callbackUrl {
          settle([
            "type": "success",
            "url": callbackUrl.absoluteString,
          ])
        } else if let authError = error as? ASWebAuthenticationSessionError,
                  authError.code == .canceledLogin {
          settle(["type": "cancel"])
        } else if let error = error {
          settle([
            "type": "cancel",
            "error": error.localizedDescription,
          ])
        } else {
          settle(["type": "cancel"])
        }
      }
      session.presentationContextProvider = provider
      session.prefersEphemeralWebBrowserSession = false

      self.currentAuthSession = session
      self.currentAuthProvider = provider
      self.currentAuthSettle = settle
      self.currentAuthId = sessionId

      if !session.start() {
        settle(["type": "cancel", "error": "failed_to_start"])
      }
    }
    .runOnQueue(.main)

    View(MjlumAirPlayPickerView.self) {
      Prop("tintColor") { (view: MjlumAirPlayPickerView, color: String?) in
        view.setTintHex(color)
      }
      Prop("activeTintColor") { (view: MjlumAirPlayPickerView, color: String?) in
        view.setActiveTintHex(color)
      }
    }
  }
}
