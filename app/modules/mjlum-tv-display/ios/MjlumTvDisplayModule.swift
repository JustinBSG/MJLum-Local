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

  public var onStateChange: (([String: Any]) -> Void)?
  public var onDisconnect: (([String: Any]) -> Void)?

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

        self.registerExternalAccessoryIfNeeded()
      }

      self.scanExistingExternalDisplays()

      if self.isConnected {
        self.onStateChange?(["connected": true, "mode": "airplay"])
      }
    }

    if Thread.isMainThread {
      run()
    } else {
      DispatchQueue.main.async(execute: run)
    }
  }

  private func registerExternalAccessoryIfNeeded() {
    // On iOS 27+, noninteractive external display scenes require registering UISceneAccessory.
    // Guarded by compiler + OS availability so SDK 26 and earlier build cleanly.
    #if swift(>=6.2)
    if #available(iOS 27.0, *) {
      // UISceneAccessory registration hook for iOS 27 SDK builds.
      // Apps built with Xcode 27+ should ensure Info.plist declares
      // UIWindowSceneSessionRoleExternalDisplayNonInteractive (configured via with-tv-display.js).
    }
    #endif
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
    guard let scene = notification.object as? UIWindowScene, isExternalWindowScene(scene) else {
      return
    }
    if Thread.isMainThread {
      _ = attach(windowScene: scene)
    } else {
      DispatchQueue.main.async {
        _ = self.attach(windowScene: scene)
      }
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
  public func attach(windowScene: UIWindowScene) -> UIWindow? {
    guard isExternalWindowScene(windowScene) else { return nil }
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

    let vc = UIViewController()
    vc.view.backgroundColor = .black
    vc.view.frame = window.bounds
    wv.frame = vc.view.bounds
    vc.view.addSubview(wv)
    window.rootViewController = vc
    // Keep external display noninteractive without stealing key-window focus from the phone UI.
    window.isHidden = false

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
          font-family: -apple-system, BlinkMacSystemFont, "PingFang HK", sans-serif;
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
    self.window = MjlumExternalDisplayManager.shared.attach(windowScene: windowScene)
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

public class MjlumTvDisplayModule: Module {
  public func definition() -> ModuleDefinition {
    Name("MjlumTvDisplay")

    Events("onDisplayStateChange", "onDisconnect", "onLanStateChange")

    OnCreate {
      let manager = MjlumExternalDisplayManager.shared
      manager.onStateChange = { [weak self] payload in
        self?.sendEvent("onDisplayStateChange", payload)
      }
      manager.onDisconnect = { [weak self] payload in
        self?.sendEvent("onDisconnect", payload)
      }
      manager.startObserving()
    }

    Function("isSupported") { () -> Bool in
      return true
    }

    Function("getDisplayStatus") { () -> [String: Any] in
      let manager = MjlumExternalDisplayManager.shared
      return [
        "connected": manager.isConnected,
        "mode": manager.isConnected ? "airplay" : "idle",
      ]
    }

    AsyncFunction("setHtmlTemplate") { (html: String) in
      MjlumExternalDisplayManager.shared.setHtmlTemplate(html)
    }

    AsyncFunction("updatePayload") { (json: String) in
      MjlumExternalDisplayManager.shared.updatePayload(json)
    }

    AsyncFunction("showErrorFallback") { (title: String, suggestion: String) in
      MjlumExternalDisplayManager.shared.showErrorFallback(title: title, suggestion: suggestion)
    }

    AsyncFunction("openWirelessDisplayPicker") { () -> Bool in
      return false
    }

    AsyncFunction("startLanServer") { (_: Int, _: String, _: String) -> [String: Any] in
      return ["started": false, "reason": "android_only"]
    }

    AsyncFunction("stopLanServer") { () in
      // Local LAN Web Server is Android-only.
    }

    AsyncFunction("updateArtwork") { (_: String?, _: String?) in
      // No-op on iOS (WKWebView renders data URIs / URLs directly).
    }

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
