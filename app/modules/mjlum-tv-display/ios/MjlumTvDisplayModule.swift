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

  private var externalWindow: UIWindow?
  private var webView: WKWebView?
  private var htmlTemplate: String = ""
  private var latestPayloadJson: String?
  private var pendingError: (title: String, suggestion: String)?
  private var webViewReady = false
  private var listenersInitialized = false

  public var onStateChange: (([String: Any]) -> Void)?
  public var onDisconnect: (([String: Any]) -> Void)?

  public var isConnected: Bool {
    return externalWindow != nil
  }

  private override init() {
    super.init()
  }

  public func startObserving() {
    guard !listenersInitialized else { return }
    listenersInitialized = true

    NotificationCenter.default.addObserver(
      self,
      selector: #selector(handleSceneDisconnected(_:)),
      name: UIScene.didDisconnectNotification,
      object: nil
    )

    registerExternalAccessoryIfNeeded()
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

  @objc private func handleSceneDisconnected(_ notification: Notification) {
    guard let scene = notification.object as? UIWindowScene else { return }
    if scene === externalWindow?.windowScene {
      DispatchQueue.main.async {
        self.externalWindow?.isHidden = true
        self.externalWindow = nil
        self.webView = nil
        self.webViewReady = false
        self.onStateChange?(["connected": false, "mode": "airplay"])
        self.onDisconnect?(["mode": "airplay", "reason": "scene_disconnected"])
      }
    }
  }

  public func attach(windowScene: UIWindowScene) {
    DispatchQueue.main.async {
      let window = UIWindow(windowScene: windowScene)
      window.backgroundColor = .black

      let config = WKWebViewConfiguration()
      config.suppressesIncrementalRendering = false
      let wv = WKWebView(frame: window.bounds, configuration: config)
      wv.autoresizingMask = [.flexibleWidth, .flexibleHeight]
      wv.isOpaque = true
      wv.backgroundColor = .black
      wv.scrollView.backgroundColor = .black
      wv.scrollView.isScrollEnabled = false
      wv.isUserInteractionEnabled = false
      wv.navigationDelegate = self

      let vc = UIViewController()
      vc.view.backgroundColor = .black
      vc.view.addSubview(wv)
      window.rootViewController = vc
      window.isHidden = false
      window.makeKeyAndVisible()

      self.externalWindow = window
      self.webView = wv
      self.webViewReady = false

      if let err = self.pendingError {
        self.renderErrorHtml(title: err.title, suggestion: err.suggestion)
      } else if !self.htmlTemplate.isEmpty {
        wv.loadHTMLString(self.htmlTemplate, baseURL: nil)
      } else {
        self.renderErrorHtml(title: "等待連接", suggestion: "請保持麻雀諗開啟以顯示「現時賽果」。")
      }

      self.onStateChange?(["connected": true, "mode": "airplay"])
    }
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
      self.pendingError = nil
      self.pushLatestPayloadIfReady()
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

public class MjlumExternalDisplaySceneDelegate: UIResponder, UIWindowSceneDelegate {
  public var window: UIWindow?

  public func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene else { return }
    MjlumExternalDisplayManager.shared.attach(windowScene: windowScene)
  }

  public func sceneDidDisconnect(_ scene: UIScene) {
    NotificationCenter.default.post(name: UIScene.didDisconnectNotification, object: scene)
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
