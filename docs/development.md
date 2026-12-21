# MJLum development

Current device deployment and standalone installation steps are in the [Android and iOS installation guide](deployment.md), including free iPhone signing and offline verification.

**Release status, 17 November 2026: Version 1 · Release 1 (1.0.0) has completed UAT.** Current run and validation commands are in the [App README](../app/README.md); release scope is in [v1.0.0](releases/v1.0.0.md). The package investigation from 14–15 November 2026 below is retained as historical background. Installed versions are defined by `app/package-lock.json`.

Documentation is in English; the app interface remains Traditional Chinese (Hong Kong). The original screen label 現時賽果 means Current Scores; 半銃 means half-discard payment. See the [guide glossary](guide.md#interface-and-rule-terminology) for other literal labels.

This file is the coder-ready tech and development document as of 15 November 2026 (Asia/Hong Kong), with 25 November 2026 and 21 December 2026 (Asia/Hong Kong) additions for the second-release wireless TV display: iOS AirPlay unique display, Android **Hybrid** wireless display (Miracast-class `Presentation` plus an embedded Local LAN Web Server opened in a TV browser; Google Cast not chosen), cross-OS display-only Spotify now-playing info, cross-OS phone status-bar info (moved into the second release on 21 December 2026, while the previously planned AirPlay notification setting was removed for privacy), and a later-planning product note that YouTube (only) may share the AirPlay screen with 現時賽果. This file records the chosen development approach, the wireless second-screen plan for the second release, suggested libraries (versions re-checked on 14 November 2026), official API constraints, and remaining open technical decisions.

**麻雀諗 product decision:** Expo / React Native is the development approach. Individual libraries below are **suggestions** unless a sentence states that a piece is required (Expo itself, and `expo-dev-client` plus prebuild for unique second-screen work in the second release) or that an official platform API must be used for a given path. Do not treat a suggested package as locked.

Product rules that this file implements against are in [`docs/guide.md`](guide.md). The first-release UI is implemented in [the design system](../design-system/mjlum/MASTER.md); historical skill setup is in [`docs/ui-ux-pro-max-skill.md`](ui-ux-pro-max-skill.md).

Package versions and “as of” dates in this file were re-checked on 14 November 2026 against npm and official docs. Times from npm and vendor pages that carry a UTC or offset timestamp are given here in Asia/Hong Kong.

## App kind and stack approach

麻雀諗 is a personal/table Hong Kong Mahjong scorekeeper, not a tile game. First-release platforms are iOS and Android.

The recorded approach is [Expo](https://docs.expo.dev/) / React Native. Current Expo documentation treats SDK 58 as the latest reference (`Reference (v58.0.0)`). The npm `expo` package latest tag on this pass was `58.0.25`, published 13 November 2026, 00:40 HKT.

Unique second-screen work needs custom native code (or a third-party native module) that is not in Expo Go. Official Expo documentation describes a [development build](https://docs.expo.dev/develop/development-builds/introduction/) as a debug build that includes [`expo-dev-client`](https://docs.expo.dev/versions/latest/sdk/dev-client/) (recommended version on the SDK 58 docs: `~58.0.20`; npm latest this pass was `58.0.20`, published 13 November 2026, 00:41 HKT). A development build is the app’s own compiled client, in which native libraries and native configuration can be changed. Expo also documents [Continuous Native Generation / prebuild](https://docs.expo.dev/workflow/prebuild/) (`npx expo prebuild`) to generate the `android` and `ios` projects. `npx expo run:android` and `npx expo run:ios` run prebuild automatically if those directories do not yet exist. After installing a library with native code, changing app config, or upgrading the SDK, official guidance is to regenerate with `npx expo prebuild --clean` and rebuild.

Expo Go cannot host that native code. Official prebuild documentation states that Expo Go can load a project only if it includes JavaScript fallbacks for native code absent from the Expo Go runtime. Unique 現時賽果 on a second display is second-release work and cannot be developed or verified in Expo Go; use a development build for that work.

## Local-only constraints

These are already-decided 麻雀諗 product rules:

- Only one device is used at the table.
- Data is local only: no backup, no cloud, and no account.
- The app keeps all in-game records across sessions, stored locally only, and storage should be kept light.
- The app does not share metadata or session data.
- For the second-release external display, share-screen is a local display connection, not a data share.

Google Cast is **not chosen** for the second release (21 December 2026 product decision) because it tensions with those free / local-only / no-internet rules. Retained for reference: the supported custom-scoreboard path is a [Custom Web Receiver](https://developers.google.com/cast/docs/web_receiver): an HTML5 app you host, registered in the [Google Cast SDK Developer Console](https://developers.google.com/cast/docs/registration) (US$5 one-time fee). A published receiver must be fetched over HTTPS (during development the URL may use HTTP on a private network, not `localhost`), so the TV still requires internet access to download receiver code even if live scores stay on local Wi-Fi with relay casting off. The official [Android Sender SDK](https://developers.google.com/cast/docs/android_sender/integrate) is the Play services Cast framework (`com.google.android.gms.cast.framework`, minimum API level 24).

## External display product rules

These are 麻雀諗 product decisions for the **second release** (including 21 December 2026, Asia/Hong Kong decisions). They are not first-release fulfilment. The first release develops the point-counter / table scorekeeper features.

- The second-release plan is a **free, local wireless** connection to a smart TV, targeting the broadest practical TV coverage on both iOS and Android without requiring internet on the TV.
- The app detects the current OS automatically. Both **iOS** and **Android** now offer the **Hybrid** wireless display architecture (updated 22 December 2026 after real-device iOS 27 testing confirmed AirPlay Screen Mirroring reverts to mirroring whichever app is in the foreground when switching away from MJLum). On iOS, the share-screen popup offers **TV Browser (Local Wi-Fi)** (starts the embedded Local LAN Web Server, recommended when switching apps or locking the phone because the browser holds the last rendered 16:9 scoreboard unchanged and resumes automatically on return) **and** **AirPlay (`螢幕鏡像輸出`)** (via **iOS Control Center → Screen Mirroring**, attaching `MjlumExternalDisplaySceneDelegate` via `UISceneAccessory.externalNonInteractive` on iOS 27+ while MJLum stays in the foreground). On Android, tapping the in-app share-screen button presents **two explicit choices**: **Wireless Display (Miracast)** (opens native Android wireless route UI) or **TV Browser (Local Wi-Fi)** (starts the embedded Local LAN Web Server). Using native OS connection flows is accepted (21 December 2026), since official APIs disallow custom silent TV pickers.
- The external display shows **現時賽果** using the **confirmed 16:9 Left-Right 70/30 Split layout** (21 December 2026):
  - **Full-width top bar:** MJLum brand mark, rules name, and hand count on the left; the 7 phone status-bar fields on the right (recorded in [Planned phone status-bar info](#planned-phone-status-bar-info-second-release)).
  - **Left 70% — Compass Table + Unseated Players Strip:** Seated players use the **compass arrangement** matching the MJLum table (**北** top center, **西** middle left, **東** middle right with dealer amber border + `莊` / `連N` / `冧X` badge, **南** bottom center, and a center hub showing circle/wind, active wind pill `東 南 西 北`, and `彩池` when enabled; each seat card stacks wind, avatar, name, and tabular net score). In **3-player** mode, the top **北** slot stays empty while **東 / 南 / 西** keep their compass positions. A compact horizontal **unseated / former players strip** sits directly underneath the left 70% compass table (shown whenever unseated players exist).
  - **Right 30% — Vertical Spotify Card:** Display-only Spotify now-playing panel recorded in [Planned Spotify now-playing info](#planned-spotify-now-playing-info-second-release), becoming empty space without shifting the left 70% scoreboard when nothing is playing.
  - **Overlays & Idle:** Temporary latest recorded hand summary (banner + per-seat deltas) and centered **dice roll (`擲骰`)** animation + result overlay; when no session is open, the left 70% shows an **idle / waiting screen** (`等待開局`) while keeping the top bar and right 30% Spotify panel visible; while a session is open, switching to `記錄`, `找數`, `統計`, Home, or other app pages keeps displaying the live scoreboard.
  - Phone notifications are **not** shown on the TV (removed on 21 December 2026 for privacy). Settlement and every other page are opened in the app. TV safe-area margins and OLED burn-in handling are deferred and not considered right now.
- On **iOS / iPhone**, the chosen path is **Hybrid** (updated 22 December 2026): **AirPlay** unique noninteractive content (while MJLum stays in the foreground) **plus** the embedded **Local LAN Web Server** (TV / MacBook browser over local Wi-Fi, 4-digit PIN, 1-TV limit, `< 30 min` auto-reconnect holding the last rendered scoreboard unchanged when switching apps or locking the phone).
- On **Android**, the chosen path is **Hybrid** (21 December 2026): official Wi-Fi Display / Miracast-class `Presentation` **plus** the embedded **Local LAN Web Server** (HTTP + WebSocket on the phone, protected by a **4-digit numeric PIN regenerated every time sharing starts**, limited to **1 TV** at a time rejecting any 2nd TV, opened in a smart TV's web browser). If no Wi-Fi or hotspot is active on the phone when choosing TV Browser, prompt in Traditional Chinese (Hong Kong): title `未連接 Wi-Fi 或熱點`, message `請先連接與電視相同的 Wi-Fi 網絡，或開啟手機熱點並讓電視連接後再試。`. Google Cast is **not** chosen. Unofficial or commercial Android AirPlay senders are not fulfilment. There is no official Apple AirPlay sender SDK or API for Android apps.
- Official wired HDMI / USB-C Presentation exists on both platforms, but it is **not** the chosen fulfilment.
- **Connection drop & auto-reconnect (21 December 2026):** When the wireless TV connection drops mid-session, the TV resets to its default screen (where the OS permits) and the user's phone posts a **system local notification** (requires OS local notification permission on iOS and Android 13+ `POST_NOTIFICATIONS`). On the Android Local LAN Web Server, stopping sharing or losing Wi-Fi shows the same **black background error / disconnected screen** (Traditional Chinese — Hong Kong, with a suggested solution) on the TV browser. When Wi-Fi returns: if disconnected for **less than 30 minutes**, the same TV browser **auto-reconnects without re-entering the PIN** (via a temporary session token); if disconnected for **30 minutes or more**, it must **re-enter the PIN**.
- **iOS no-mirror safeguard (21 December 2026):** If unique 現時賽果 stops while the AirPlay route stays active, default mirroring of the phone UI would violate the 現時賽果-only rule, and official iOS APIs cannot force-close the system AirPlay route. Instead of tearing down the unique scene into mirroring, keep the TV unique scene displaying a **black background with a centered Traditional Chinese (Hong Kong) error message and a suggested solution** (for example, disconnecting AirPlay from Control Center or reopening MJLum) while alerting the phone via system local notification to disconnect AirPlay.
- **Phone sleep & backgrounding (21–22 December 2026):** Allow the user's phone to **sleep normally** (do not force wake-lock on the phone screen).
  - **Ideal behavior:** Keep showing and updating the designed TV screen while the phone is locked or in another app. On **Android** Local LAN Web Server, achieve this with a persistent **foreground service** keeping the server and Spotify sync alive.
  - **iOS Local LAN Web Server vs. AirPlay constraint (22 December 2026):** Running the Local LAN Web Server does **not** alter AirPlay Screen Mirroring — to prevent iOS from mirroring other apps, **turn AirPlay Screen Mirroring off** and open the LAN URL directly in the TV / MacBook browser. While MJLum is in the background or locked on iOS, the browser **holds the last rendered 16:9 scoreboard unchanged**, but **live updates pause** (battery level, clock, Wi-Fi/network status, Spotify now-playing, and Spotify's progress bar freeze because iOS suspends JS timers and `NWListener` shortly after backgrounding, and the browser intentionally pauses elapsed-time interpolation while disconnected so it does not drift). Returning to MJLum within 30 minutes automatically recovers the listener, reconnects without re-entering the PIN, and immediately syncs all fields.
  - **Fallback when OS suspends background rendering (iOS AirPlay / Android Miracast):** Let the phone lock normally, retain the **last rendered TV scene** while suspended (accepting that live updates pause while locked/backgrounded), and **reconnect / resume live updates** when the phone unlocks or returns to the foreground. **OS constraint to verify on device:** verify on real hardware in a development build whether iOS AirPlay (`UISceneAccessory.externalNonInteractive`) and Android Miracast (`Presentation`) retain the last frame on lock or blank the external display.
- **Audio routing (21 December 2026):** MJLum does not route or take over audio; audio output remains controlled by the user and OS (acknowledging that iOS AirPlay and Android Miracast may route system audio to the TV by default at the OS level, while the Local LAN Web Server keeps audio on the phone).

Official start/stop behaviour:

- **iOS.** Real-device verification on iOS 26 confirmed that [`AVRoutePickerView`](https://developer.apple.com/documentation/avkit/avroutepickerview) only routes AirPlay audio / `AVPlayer` media playback ("Not Playing" when no `AVPlayer` is active) and does **not** create an external display scene. Starting and ending an AirPlay external display uses **iOS Control Center → Screen Mirroring (`螢幕鏡像輸出`)** (or wired HDMI/USB-C). Official APIs do not document a silent private connect or disconnect. Unique noninteractive content is a `windowExternalDisplayNonInteractive` scene (`@objc(MjlumExternalDisplaySceneDelegate)`, plus `UIScreen` connection observer fallback). Beginning in iOS 27, the app receives that scene only after it registers [`UISceneAccessory.externalNonInteractive`](https://developer.apple.com/documentation/uikit/presenting-content-on-a-connected-display). Setting `UISceneAccessoryRegistration.isEnabled` to `false`, or calling `unregisterSceneAccessory`, stops unique content; if the accessory is being presented, unregistering dismisses the scene. Apple’s pages state that when an external display connects and the app does not present unique content, the default is to mirror the primary display (or, on some iPad models with extended display enabled, to present interactive windows). They do **not** literally say that mirroring resumes if unique content is torn down while the AirPlay route remains selected. That is the implied default, and a technical risk, mitigated by the 21 December 2026 black error-screen safeguard above. See the conflict note under [Official sources](#official-sources-and-conflicts).
- **Android (Miracast-class).** The system creates a presentation `Display`; the app attaches [`Presentation`](https://developer.android.com/reference/android/app/Presentation). Route selection commonly uses [`MediaRouter`](https://developer.android.com/media/routing/mediarouter) with `ROUTE_TYPE_LIVE_VIDEO` or a `MediaRouteSelector` that includes `CATEGORY_LIVE_VIDEO`, plus a `MediaRouteButton` / `MediaRouteActionProvider`, or system wireless display settings. A presentation is cancelled when its display is removed (`onDisplayRemoved`); `show()` throws `InvalidDisplayException` if the display is gone or not allowed. Official samples also dismiss the presentation in `Activity.onStop()`.
- **Android (Embedded Local LAN Web Server).** The phone runs a local HTTP + WebSocket server on the LAN when sharing is active, and stops/closes connections when the user ends sharing (immediately instructing any connected TV browser page to show the disconnected/black error state).

## iOS wireless path

The iPhone path is AirPlay to a smart TV, showing unique 現時賽果, plus display-only Spotify now-playing info and phone status-bar info recorded below.

Official pieces:

- System route picker: [`AVRoutePickerView`](https://developer.apple.com/documentation/avkit/avroutepickerview).
- Unique noninteractive external display: scene role `windowExternalDisplayNonInteractive`. Content for this scene spans the full screen and is noninteractive, which matches 現時賽果-only (no controls on the TV).
- Beginning in iOS 27, the app must register `UISceneAccessory.externalNonInteractive` before it receives that scene. In iOS 26 and earlier, the system could connect the scene automatically, and the app opted out by declining to provide content.
- Beginning in iOS 27, [apps built with the latest SDK must adopt the UIKit scene-based life cycle](https://developer.apple.com/documentation/uikit/transitioning-to-the-uikit-scene-based-life-cycle), or they fail to launch. This applies to iOS 27, iPadOS 27, Mac Catalyst 27, tvOS 27, and visionOS 27.

Suggested ways to implement this under Expo (not locked):

- A **custom native module** wrapping `AVRoutePickerView` plus the scene accessory is a valid suggestion if no mature official Expo module covers the path. It requires a development build / prebuild.
- [`expo-scene-accessories`](https://www.npmjs.com/package/expo-scene-accessories) `0.1.0-alpha.0` (npm, 25 September 2026, 18:11 HKT, MIT) is a third-party wrapper. Its README claims `ExternalNonInteractiveAccessory` can render React Native UI on iOS 27+ external or AirPlay displays. Requirements stated by the package: Expo SDK 58+, New Architecture, Xcode 27.1+, a development build; Expo Go is not supported. On Android, on the web, and on older iOS, the components render nothing and `isSceneAccessorySupported()` returns `false`. This does not replace an Android module. It is an iOS 27 alpha and is too early to lock.
- [`react-native-external-display`](https://www.npmjs.com/package/react-native-external-display) `0.6.6` (MIT, last published 1 September 2024, 09:23 HKT) historically renders unique React Native content on an external display, as a native module that would need prebuild. Given that publish date, it is unlikely to implement iOS 27 `UISceneAccessory`. Audit it before any iOS 27 use; it is not a given.

## Planned Spotify now-playing info (second release)

**麻雀諗 product decisions (25 November 2026 and 21 December 2026, Asia/Hong Kong):** show Spotify now-playing info on the unique 現時賽果 TV screen across **all OSes** (iOS AirPlay and Android Hybrid wireless paths) as planned work for the second release.

- **Display-only:** the TV only displays now-playing info. Playback and controls stay on the user's phone; no interactive playback or remote-control UI is added on the TV.
- **Displayed metadata fields:** uncropped, unobstructed album artwork image, required Spotify attribution/logo (following Spotify Design & Branding Guidelines), song title, artist, real-time updating duration/progress, and a noninteractive playback-state symbol modeled on the iOS Lock Screen Now Playing widget (**pause symbol `⏸`** when playing, **play symbol `▶`** when paused). Exact placement and styling are left to later AI UI design.
- **Display states (21 December 2026):**
  - **Not connected / disconnected:** show a Traditional Chinese (Hong Kong) message informing the user that Spotify is not connected.
  - **Authorization expired or revoked mid-game:** show a **specific "Reconnect Spotify in app" error** in Traditional Chinese (Hong Kong) (distinct from the never-connected message).
  - **Playing:** show track info, artwork, real-time duration, and the **pause symbol (`⏸`)** (display-only).
  - **Paused:** show track info, artwork, duration, and the **play symbol (`▶`)** (display-only).
  - **Connected, nothing playing:** show empty space.
  - **Podcasts and ads:** display them (do not hide).
  - **Phone offline:** if Spotify is playing a locally downloaded track, display track info and cached album art via Spotify App Remote; if the track is not downloaded and the phone has no internet, show a loading animation or a Traditional Chinese (Hong Kong) error message with a suggested solution.
- **Optional login and Disconnect:** the user optionally logs in to Spotify and grants permission to read now-playing metadata (an explicit optional exception to the general no-account rule for this feature only). The app must include a **Disconnect Spotify** control that clears all local tokens and cached metadata.
- **Audio routing:** MJLum does not route or take over audio; audio output stays controlled by the user and OS (acknowledging AirPlay/Miracast OS defaults).

The unique external display remains 現時賽果 only, plus this now-playing info and the phone status-bar info recorded below. Other pages, including settlement, stay in the app. This is not first-release or Version 1 · Release 1 (1.0.0) work, and this file does not start implementation.

**Already-recorded 麻雀諗 product rules** that this item sits alongside (with the optional Spotify login exception above): core scorekeeper data stays local only — no backup, no cloud, and no MJLum account; the app does not share Mahjong metadata or session data; share-screen is a local display connection, not a data share.

**Official-doc / research-backed technical path** (recorded from official docs on 25 November 2026; Android Hybrid note added 21 December 2026):

- The official Spotify Platform is required to read now-playing metadata (title, artist, duration or progress, album artwork): the [iOS App Remote SDK](https://developer.spotify.com/documentation/ios), the official Android App Remote SDK, and/or the [Web API currently-playing](https://developer.spotify.com/documentation/web-api/reference/get-the-users-currently-playing-track) and [playback-state](https://developer.spotify.com/documentation/web-api/reference/get-information-about-the-users-current-playback) endpoints. [Apple MediaPlayer](https://developer.apple.com/documentation/mediaplayer/mpnowplayinginfocenter) / system Now Playing cannot officially read Spotify metadata.
- Drawing that metadata on the unique external display is ordinary UI on the existing `windowExternalDisplayNonInteractive` / [`UISceneAccessory.externalNonInteractive`](https://developer.apple.com/documentation/uikit/presenting-content-on-a-connected-display) path (iOS) or Android `Presentation`, and over the Android Local LAN Web Server the phone can serve/proxy album artwork over LAN so the TV itself needs no internet. No separate AirPlay-metadata API is required.
- For real-time duration updates without heavy polling, the TV view can advance elapsed seconds locally from the latest playback position + `is_playing` state and re-sync on track change, play/pause, or seek events.
- Expo Go and the iOS Simulator cannot host App Remote. A development build on a physical device with the Spotify app installed is required for App Remote.
- An iPad is not an official AirPlay receiver. A 2018+ Mac with AirPlay Receiver remains a valid official development stand-in.

**Still-open external policy check** (leave this open; do not invent a yes or no). It belongs to second-release planning, not first-release blockers:

- [Spotify Developer Policy](https://developer.spotify.com/policy): attribution and a required link back to the content; must not offer metadata as a standalone product; prohibition on synchronizing sound recordings with visual media; prohibition on creating a “game, including trivia quizzes.” Whether a Mahjong scorekeeper TV overlay plus now-playing falls under those last two is unsettleable from the public text.

## Planned phone status-bar info (second release)

**麻雀諗 product decisions (25 November 2026 and 21 December 2026, Asia/Hong Kong):**

1. **Phone status-bar info (moved into second release, all OSes):** display current phone status-bar info on the unique 現時賽果 TV screen across both iOS and Android:
   - **Time:** default **24-hour**, configurable to 12-hour in app Settings.
   - **Date**
   - **Battery level, charging indicator, and Low Power Mode:** iOS-style battery indicator (percentage, green with bolt when charging, yellow when Low Power Mode / Battery Saver is active, red when low battery).
   - **Wi-Fi status:** connected/disconnected on iOS (since iOS blocks signal-strength bars to third-party apps).
   - **Network type:** Wi-Fi / Cellular / Offline.
   Exact layout and artwork are deferred to later AI UI design.
2. **AirPlay notification setting (removed):** the previously planned setting for whether notifications are shown on the AirPlay screen (first planned 25 November 2026) was **removed** on 21 December 2026 due to privacy. No notifications are shown on the TV screen.

These decisions are second-release work, not Version 1 · Release 1 (1.0.0) work. They do not move other pages, including settlement, to the TV. This file does not start implementation.

The second-release display model is **現時賽果 only**, plus display-only Spotify now-playing info and the seven phone status-bar fields above, across both iOS and Android.

## Later planning: YouTube on the AirPlay screen

**麻雀諗 product note (25 November 2026, Asia/Hong Kong), for later planning:** only YouTube is fine to share the AirPlay screen with 現時賽果. Netflix and Disney+ are not planned. He may split the AirPlay screen into two: one side shows 現時賽果, the other shows YouTube, so people can watch video or play an MV on the AirPlay screen during the game for background music or noise.

This is later planning, not AirPlay / second-release fulfilment, and not Version 1 · Release 1 (1.0.0) work. It does not cancel or move the second-release Spotify now-playing info or phone status-bar info. This file does not start implementation.

Recording that he may split the screen is a planning note, not a decided layout. Exact split (which side, sizes, whether both are always visible), whether this uses the official unique-scene path or some other display mode, Android behaviour, accounts versus the recorded local-only / no-account rule, and any implementation path remain unspecified and must not be invented. This note does not invent a split-screen layout, control placement, or a “scores on one side, player on the other” design that claims to satisfy YouTube’s rules and the noninteractive unique-scene model at the same time.

**Still-open official-doc / policy tensions** (leave these open; do not invent a yes or no):

- Official docs do not describe placing a YouTube IFrame / `YTPlayerView` on the unique noninteractive AirPlay 現時賽果 scene.
- [YouTube Developer Policies](https://developers.google.com/youtube/terms/developer-policies) prohibit modifying, building upon, or blocking any portion of a YouTube player, separating audio and video, and playing from a background player (a player not displayed on the screen the user is viewing).
- [Required Minimum Functionality](https://developers.google.com/youtube/terms/required-minimum-functionality) forbids overlays or other visual elements in front of any part of the player, including controls, and requires a player with controls to be large enough to show them fully.
- The unique scene is documented as noninteractive. For the second release it is recorded as 現時賽果-only, plus display-only Spotify now-playing info and phone status-bar info. YouTube on that screen remains later planning.

## Android wireless paths (chosen Hybrid path: 21 December 2026)

**Chosen Android wireless path (21 December 2026):** **Hybrid — Miracast-class `Presentation` + Embedded Local LAN Web Server (TV browser)**. This satisfies the free ($0), local-network (no TV internet), broad Android-and-TV coverage, and live UI/image requirements without using Google Cast or unofficial AirPlay senders.

The official native pattern for a dedicated second surface is: the system creates a presentation display, then the app attaches `android.app.Presentation`. [`DisplayManager.getDisplays(DISPLAY_CATEGORY_PRESENTATION)`](https://developer.android.com/reference/android/hardware/display/DisplayManager) lists secondary displays suitable for presentations, including external or wireless displays; when several exist, the first entry is preferred. `DisplayManager.DisplayListener` reports added, changed, and removed displays.

There is no first-party Expo API for Android `Presentation`, `DisplayManager`, unique iOS external-display scenes, or an embedded mobile HTTP/WebSocket server in the Expo SDK 58 docs fetched for this pass. Custom native modules (or audited native libraries) under an Expo development build / prebuild are required. Samsung Smart View and other manufacturer-only SDKs are not portable official Android APIs, though Samsung Smart View connects via Miracast and exposes a standard Android `Presentation` display.

### Wi-Fi Display / Miracast-class (Hybrid primary native path)

Official `Presentation` and `MediaRouter` documentation treat a wireless display like HDMI for unique content: listen for a live-video route, then attach a `Presentation` to `RouteInfo.getPresentationDisplay()`. Apps add `CATEGORY_LIVE_VIDEO` (or platform `ROUTE_TYPE_LIVE_VIDEO`) and handle their own `Presentation`. Starting and ending the system wireless route goes through official route UI or system settings. An in-app share-screen control opens that native route picker and, after a presentation display appears, shows unique 現時賽果.

Typical reach is Miracast / “screen mirroring” TVs and adapters (Samsung Tizen, LG webOS, Fire TV, Roku, older Sony/Panasonic/Hisense) paired with Miracast-capable Android phones (Samsung, Xiaomi, Oppo, Vivo, Honor, Huawei). **Known gaps covered by the Local LAN Web Server below:** Google Pixel phones and most near-stock Android models lack Miracast, and Chromecast / Google TV / many Android TV boxes lack Miracast.

### Embedded Local LAN Web Server → TV browser (Hybrid universal local fallback, iOS & Android)

When the user picks **TV Browser (Local Wi-Fi)** from the iOS or Android share-screen options (if no Wi-Fi or hotspot is active, prompt `未連接 Wi-Fi 或熱點` / `請先連接與電視相同的 Wi-Fi 網絡，或開啟手機熱點並讓電視連接後再試。`), the app starts an embedded HTTP + WebSocket server on the phone over the local Wi-Fi network (for example `http://<phone-lan-ip>:<port>`) — backed by a persistent **foreground service** on Android, and `NWListener` recovery on foreground return on iOS — and serves a lightweight local HTML/JS 現時賽果 scoreboard page (with simple polling fallback for older TV browsers). The TV page requires a **4-digit numeric PIN regenerated every time sharing starts**, accepts at most **1 connected TV** at a time (rejecting any 2nd TV while 1 TV is connected), and handles transient disconnects (such as switching apps or locking the iPhone for under 30 minutes) by **holding the last rendered 16:9 scoreboard unchanged** (pausing Spotify progress drift) and **auto-reconnecting without re-entering the PIN** when the phone returns within 30 minutes. Explicit `停止投放` or disconnects of **30 minutes or more** display the **black background error / disconnected screen** (Traditional Chinese — Hong Kong, with a suggested solution) or require re-entering the PIN. Live scores (all roster players, temporary latest-hand summary, dice roll animations + results), Spotify now-playing metadata (with album artwork proxied by the phone over LAN so the TV never needs internet), real-time duration, and phone status-bar info push over the local WebSocket.

- **Scope:** **iOS & Android** (added to iOS on 22 December 2026 alongside AirPlay so switching apps on iPhone holds the last scoreboard image instead of mirroring other apps).
- **Pros:** $0, 100% local on LAN without internet on the TV, works on iPhones, all Android phones (including Pixel), MacBook browsers, and almost all modern smart TVs / Google TV / Android TV / Fire TV browsers, never mirrors the phone UI when switching apps, never hijacks phone audio, keeps working while the phone sleeps via the Android foreground service (or holds the last frame and auto-resumes on iOS).
- **Known limits:** requires phone and TV on the same Wi-Fi subnet with router client-isolation off (home Wi-Fi or phone hotspot works; hotel/public Wi-Fi often blocks LAN traffic); Android TV / Google TV may require installing a free TV browser app once; cannot cover devices with neither Miracast nor a web browser (Apple TV, older browserless Chromecast dongles, non-smart TVs).

### Google Cast (not chosen)

Cast Remote Display / `CastPresentation` is **not** a viable path. Official [`CastRemoteDisplay`](https://developers.google.com/android/reference/com/google/android/gms/cast/CastRemoteDisplay) text says the feature is deprecated and will be removed, and that `isRemoteDisplaySdkSupported()` always returns `false`.

The supported way to show a custom 現時賽果 UI on a Cast device is a [Custom Web Receiver](https://developers.google.com/cast/docs/web_receiver) hosted by you and registered in the [Cast Developer Console](https://developers.google.com/cast/docs/registration). Styled and Default Media Receivers are media players, not a dedicated scoreboard. Still accurate in the docs fetched this pass:

- One-time, non-refundable US$5 Developer Console registration fee ([Cast developer registration help](https://support.google.com/cast-developer/answer/4512496?hl=en)).
- An application ID for Custom or Styled receivers.
- Unpublished testing requires each Cast device to be registered by serial number, then a wait of fifteen minutes until the status is Ready for Testing, then a restart of the device.
- Published receivers must be HTTPS (requiring internet access on the TV).
- Relay casting is an optional checkbox.

[`react-native-google-cast`](https://www.npmjs.com/package/react-native-google-cast) can wrap the sender SDK if Cast is ever reconsidered. npm this pass: latest `4.9.1` (26 July 2025, 18:41 HKT, MIT); `next` tag `5.0.0-beta.0` (4 September 2026, 16:28 HKT). It is not usable in Expo Go. **Google Cast is not chosen for Version 1 · Release 2** (21 December 2026) due to its US$5 registration fee, hosted-HTTPS receiver, and internet requirement.

### No official AirPlay sender on Android

Apple’s public AirPlay developer documentation describes sending from Apple platforms (iOS, iPadOS, macOS, iTunes). A search of Apple developer documentation on this pass did not find an official AirPlay sender SDK or public sender API for Android apps. Unofficial or commercial Android AirPlay senders are not fulfilment and are not recommended as a fallback.

## Suggested libraries (not locked)

These remain suggestions after the 14 November 2026 re-check, except where a sentence restates a required Expo development-build piece.

| Area | Suggestion | Version observed this pass | Caveats |
|---|---|---|---|
| Expo SDK | Expo SDK 58 | `expo` `58.0.25` (13 Nov 2026, 00:40 HKT). Docs current: v58. | Development approach is chosen; this exact patch is not locked. |
| Dev client | `expo-dev-client` + prebuild | `58.0.20` (13 Nov 2026, 00:41 HKT). SDK 58 docs recommend `~58.0.20`. | Required for unique second-screen native code in the second release. Expo Go cannot do that work. |
| Local store | `expo-sqlite` | `58.0.17` (13 Nov 2026, 00:42 HKT). SDK 58 docs recommend `~58.0.17`. | Fits local sessions, history, tables, and statistics. Backup exclusion is **not** in the `expo-sqlite` API docs fetched this pass; it must be applied at the file or manifest layer. |
| Exact scores | `fraction.js` or `decimal.js` (optional smaller alternative: `big.js`) | `fraction.js` `5.3.4` (22 Aug 2025, 19:44 HKT); `decimal.js` `10.6.0` (7 Jul 2025, 06:50 HKT); `big.js` `7.0.1` (22 Apr 2025, 04:13 HKT). All MIT. | Never use raw JavaScript `Number` for scores. Construct from strings or an integer numerator/denominator, never from a previously rounded `Number`. `fraction.js` keeps exact rationals (for example 32/3 stays 32/3). `decimal.js` is a better fit if the product thinks in decimal money. Display rounding of non-terminating amounts remains an open product gap. |
| Locale | `expo-localization` + `Intl`, pin `zh-Hant-HK` | `expo-localization` `58.0.5` (19 Oct 2026, 21:22 HKT). SDK 58 docs recommend `~58.0.5`. Included in Expo Go; `supportedLocales` config plugin is documented. | `getLocales()` / `useLocales()` return BCP 47 tags such as `zh-Hant-HK`. The product is Traditional Chinese — Hong Kong only, so the app can pin that locale even when the device locale differs. |
| Radar | Custom plot on `react-native-svg` | `15.16.1` (5 Nov 2026, 21:44 HKT, MIT). | Enough for a three-axis 0–100 radar. Optional heavier alternative: `react-native-gifted-charts` `1.4.81` (5 Oct 2026, 15:24 HKT, MIT), which includes a `RadarChart`. |
| Navigation / UI | Expo Router and core React Native UI | `expo-router` `58.0.31` (11 Nov 2026, 22:21 HKT). | Official Expo file-based router. No design-system package is suggested in this pass; UI/UX is designed later with the skill documented in [`docs/ui-ux-pro-max-skill.md`](ui-ux-pro-max-skill.md). |
| Dice | A small custom control | — | 1–9 dice, a total, and a seat label. No game-engine library is suggested. |

### Backup-exclusion caveats for a local-only store

`isExcludedFromBackup` is guidance, must be re-set, and is not a guarantee.

On iOS, Apple’s [`URLResourceValues.isExcludedFromBackup`](https://developer.apple.com/documentation/foundation/urlresourcevalues/isexcludedfrombackup) documentation says the property is useful for excluding cache and other application-support files that are not needed in a backup, that some operations commonly made to user documents reset the flag to `false`, and that the property should not be used on user documents. For a local-only scorekeeper, keep the database out of the Documents directory (Application Support is the usual place for this kind of file), set the exclusion flag, and re-apply it whenever the file is rewritten or replaced. A small native helper or config plugin is likely required. This pass did not find an `isExcludedFromBackup` API in the official `expo-sqlite` reference.

On Android, Auto Backup is on by default for apps that target API 23+. Expo app config supports [`android.allowBackup`](https://docs.expo.dev/versions/latest/config/app/#allowbackup) (Android default is `true`). Official Android documentation and Expo’s description of that flag do not fully agree; see [Official sources and conflicts](#official-sources-and-conflicts). Files under [`getNoBackupFilesDir()`](https://developer.android.com/reference/android/content/Context#getNoBackupFilesDir()) are excluded from Auto Backup by design. Finer `dataExtractionRules` / `fullBackupContent` control may need a config plugin.

## Official sources and conflicts

### Conflicts between official pages

1. **iOS fallback to mirroring.** [Presenting content on a connected display](https://developer.apple.com/documentation/uikit/presenting-content-on-a-connected-display) and [Transitioning to the UIKit scene-based life cycle](https://developer.apple.com/documentation/uikit/transitioning-to-the-uikit-scene-based-life-cycle) state that when an external display connects (cable or AirPlay), the default is to mirror the primary display unless the app presents unique content, and that disabling or unregistering the scene accessory stops unique content and can dismiss the scene. Those pages do not literally say that phone-UI mirroring resumes if unique 現時賽果 is torn down while the AirPlay route stays selected. To prevent mirroring, the 21 December 2026 product rule keeps the unique scene displaying a black background with a centered simple error message and suggested solution until the user ends the AirPlay route.
2. **Android `allowBackup`.** Expo’s app-config documentation for [`android.allowBackup`](https://docs.expo.dev/versions/latest/config/app/#allowbackup) says that if the value is `false`, “no backup or restore of the application will ever be performed.” Official Android [Auto Backup](https://developer.android.com/identity/data/autobackup) documentation says that for apps targeting Android 12 (API 31) or higher, on devices from some manufacturers, `android:allowBackup="false"` disables cloud-based backup and restore (such as Google Drive) but does not disable device-to-device transfers. This file does not invent a resolution. If backup must be excluded comprehensively, `getNoBackupFilesDir()` and `dataExtractionRules` (including a `device-transfer` section) need a separate review.

No other official-page conflicts were found on this pass for the APIs and packages listed above.

### Platform and vendor docs

- [Transitioning to the UIKit scene-based life cycle](https://developer.apple.com/documentation/uikit/transitioning-to-the-uikit-scene-based-life-cycle)
- [Presenting content on a connected display](https://developer.apple.com/documentation/uikit/presenting-content-on-a-connected-display)
- [AVRoutePickerView](https://developer.apple.com/documentation/avkit/avroutepickerview)
- [isExcludedFromBackup](https://developer.apple.com/documentation/foundation/urlresourcevalues/isexcludedfrombackup)
- [Presentation](https://developer.android.com/reference/android/app/Presentation)
- [DisplayManager](https://developer.android.com/reference/android/hardware/display/DisplayManager)
- [MediaRouter overview](https://developer.android.com/media/routing/mediarouter)
- [Auto Backup](https://developer.android.com/identity/data/autobackup)
- [Context.getNoBackupFilesDir()](https://developer.android.com/reference/android/content/Context#getNoBackupFilesDir())
- [Cast registration](https://developers.google.com/cast/docs/registration)
- [Web Receiver overview](https://developers.google.com/cast/docs/web_receiver)
- [Integrate Cast into an Android app](https://developers.google.com/cast/docs/android_sender/integrate)
- [CastRemoteDisplay](https://developers.google.com/android/reference/com/google/android/gms/cast/CastRemoteDisplay)
- [Cast developer registration help](https://support.google.com/cast-developer/answer/4512496?hl=en)
- [MPNowPlayingInfoCenter](https://developer.apple.com/documentation/mediaplayer/mpnowplayinginfocenter)
- [Use AirPlay to stream video or mirror the screen](https://support.apple.com/en-us/102661)
- [Use AirPlay to stream audio](https://support.apple.com/en-us/105068)

### Spotify docs (recorded 25 November 2026)

- [iOS SDK overview](https://developer.spotify.com/documentation/ios)
- [Getting Started with the iOS SDK](https://developer.spotify.com/documentation/ios/getting-started)
- [Get Currently Playing Track](https://developer.spotify.com/documentation/web-api/reference/get-the-users-currently-playing-track)
- [Get Playback State](https://developer.spotify.com/documentation/web-api/reference/get-information-about-the-users-current-playback)
- [Developer Policy](https://developer.spotify.com/policy) (effective 15 May 2025)
- [Developer Terms](https://developer.spotify.com/terms)
- [Design and Branding Guidelines](https://developer.spotify.com/documentation/design)
- [Compliance Tips](https://developer.spotify.com/compliance-tips)

### YouTube docs (recorded 25 November 2026, later-planning note)

- [IFrame Player API](https://developers.google.com/youtube/iframe_api_reference)
- [Developer Policies](https://developers.google.com/youtube/terms/developer-policies) (last updated 6 November 2026)
- [Required Minimum Functionality](https://developers.google.com/youtube/terms/required-minimum-functionality) (last updated 6 November 2026)

### Expo docs

- [Introduction to development builds](https://docs.expo.dev/develop/development-builds/introduction/)
- [expo-dev-client (SDK 58)](https://docs.expo.dev/versions/latest/sdk/dev-client/)
- [Continuous Native Generation (prebuild)](https://docs.expo.dev/workflow/prebuild/)
- [expo-sqlite (SDK 58)](https://docs.expo.dev/versions/latest/sdk/sqlite/)
- [expo-localization (SDK 58)](https://docs.expo.dev/versions/latest/sdk/localization/)
- [app.json / app.config.js](https://docs.expo.dev/versions/latest/config/app/)

### Package pages

- [expo](https://www.npmjs.com/package/expo)
- [expo-dev-client](https://www.npmjs.com/package/expo-dev-client)
- [expo-sqlite](https://www.npmjs.com/package/expo-sqlite)
- [expo-localization](https://www.npmjs.com/package/expo-localization)
- [expo-router](https://www.npmjs.com/package/expo-router)
- [expo-scene-accessories](https://www.npmjs.com/package/expo-scene-accessories)
- [react-native-external-display](https://www.npmjs.com/package/react-native-external-display)
- [react-native-google-cast](https://www.npmjs.com/package/react-native-google-cast)
- [fraction.js](https://www.npmjs.com/package/fraction.js)
- [decimal.js](https://www.npmjs.com/package/decimal.js)
- [big.js](https://www.npmjs.com/package/big.js)
- [react-native-svg](https://www.npmjs.com/package/react-native-svg)
- [react-native-gifted-charts](https://www.npmjs.com/package/react-native-gifted-charts)

## Remaining open technical decisions

Do not invent product answers for these gaps. Items 1–2 are general / earlier open decisions; items 3–5 belong to second-release planning; items 6–7 belong to later planning for the YouTube AirPlay-screen note, not to second-release fulfilment.

*(Resolved on 21 December 2026 and recorded above: Hybrid Android path with two explicit choices [Miracast `Presentation` or Android-only embedded Local LAN Web Server with 4-digit PIN regenerated each share, 1 TV limit rejecting a 2nd TV, Traditional Chinese HK no-Wi-Fi/hotspot prompt, black error screen + auto-reconnect without PIN under 30 minutes / PIN required at 30+ minutes, persistent Android foreground service; Google Cast not chosen]; native OS route picker on iOS AirPlay; confirmed 16:9 TV Layout A [full-width top bar; left 70% compass table with 北 top / 西 left / 東 right / 南 bottom + center wind/pool hub, empty 北 slot in 3-player, plus compact unseated-players strip directly underneath left 70%; right 30% vertical Spotify card]; temporary latest-hand summary and live dice roll animations + results [safe area and OLED burn-in deferred]; idle/waiting screen on left 70% when no session is open; connection-drop reset + phone **system local notification**; iOS black Traditional Chinese HK error-screen no-mirror safeguard; phone allowed to sleep normally [ideal: live updates while locked/backgrounded; fallback if OS suspends AirPlay/Miracast: hold last rendered scene and reconnect/resume on unlock]; audio left to user/OS; cross-OS display-only Spotify now-playing with optional login + Disconnect control, uncropped album art + Spotify branding attribution, song title/artist/real-time duration/iOS-style noninteractive `⏸`/`▶` status symbol, not-connected message, specific "Reconnect Spotify in app" error on expiry/revocation, empty space when nothing playing, podcasts/ads shown, and offline downloaded-track vs. loading/error handling; cross-OS phone status-bar info with 24-hour default configurable time and iOS-style battery/charging/Low Power indicator; AirPlay notification setting removed for privacy.)*

1. **Rounding and storage of non-terminating decimals** (already an open first-release product gap, for example some 半銃 splits such as 32/3).
2. **Distribution accounts** (Apple Developer Program, Play Console, sideload / TestFlight, and similar) remain an open technical decision. This file does not recommend buying accounts.
3. **Spotify Developer Policy checks.** Attribution and a required link back to the content; must not offer metadata as a standalone product; prohibition on synchronizing sound recordings with visual media; prohibition on creating a “game, including trivia quizzes.” Whether a Mahjong scorekeeper TV overlay plus now-playing falls under those last two is unsettleable from the public text.
4. **Phone sleep / lock-screen OS limits on iOS AirPlay & Android Miracast, plus native module choices.** Verify on real devices in a development build whether iOS AirPlay (`UISceneAccessory.externalNonInteractive`) and Android Miracast (`Presentation`) can stay visible when the phone locks/sleeps without OS blanking/suspension (Android Local LAN Web Server solves this via a persistent foreground service). Also finalize exact native modules for the embedded HTTP/WebSocket server, Android `Presentation`, and iOS `UISceneAccessory`.
5. **TV screen visual styling details (second release).** Structural 16:9 Layout A (70/30 split with compass table + unseated strip under left 70% + vertical Spotify right 30%) is confirmed; exact TV theme default (dark vs. light), overlay auto-dismiss timings, and final artwork polish remain deferred to later AI UI design.
6. **YouTube on the AirPlay screen (later planning).** Official docs do not describe placing a YouTube IFrame / `YTPlayerView` on the unique noninteractive AirPlay 現時賽果 scene. YouTube Developer Policies prohibit modifying, building upon, or blocking any portion of a YouTube player, separating audio and video, and playing from a background player (a player not displayed on the screen the user is viewing). Required Minimum Functionality forbids overlays or other visual elements in front of any part of the player, including controls, and requires a player with controls to be large enough to show them fully. The unique scene is documented as noninteractive. For the second release it is recorded as 現時賽果-only, plus display-only Spotify now-playing info and phone status-bar info. Do not invent a yes or no, and do not invent a layout that claims to satisfy both.
7. **YouTube later-planning scope.** Exact split (which side, sizes, whether both are always visible), whether this uses the official unique-scene path or some other display mode, Android behaviour, accounts versus local-only, and any implementation path remain unspecified.

### Chosen Android wireless path (21 December 2026)

**Hybrid (Miracast-class `Presentation` + Embedded Local LAN Web Server)** is the decided Android wireless path for Version 1 · Release 2. It stays free ($0) and local-network only (zero internet required on the TV), provides native one-tap wireless presentation where Miracast is supported, and covers Pixel phones and Google TV / Android TV browsers via the embedded Local LAN Web Server. Google Cast and wired HDMI / USB-C are not the chosen fulfilment.

## Implementation status on `uat` (21 December 2026)

Implemented on `features/share/tv-display`, `features/share/spotify`, `features/share/phone-status`, and `ui`, then merged into `uat`:

- **Packages installed (SDK 58 compatible via `npx expo install`):** `expo-dev-client`, `expo-battery`, `expo-network`, `expo-notifications`, `expo-secure-store`, `expo-auth-session`, `expo-web-browser`, `expo-crypto`. `app/eas.json` now includes a `"development"` build profile (`developmentClient: true`).
- **Local Expo module (`app/modules/mjlum-tv-display/`):**
  - **iOS (`ios/MjlumTvDisplayModule.swift`, `ios/MjlumLanServer.swift`, `MjlumTvDisplay.podspec`):** `MjlumAirPlayPickerView` (`AVRoutePickerView`), `MjlumExternalDisplaySceneDelegate`, noninteractive `WKWebView` external scene manager registering `UISceneAccessory.externalNonInteractive` on iOS 27+ (with `Info.plist` + `UIScreen` fallback for iOS 16–26), `showErrorFallback` black screen no-mirror safeguard, phone-window-anchored `openAuthSession` (`ASWebAuthenticationSession` via `AuthenticationServices` targeting `.windowApplication` so Spotify OAuth never presents on the non-interactive AirPlay window), plus dependency-free `MjlumLanServer` (`Network.NWListener` + `CryptoKit` RFC 6455 WebSocket HTTP server with fresh 4-digit PIN, 1-TV `409` rejection, `< 30 min` token reconnect holding last rendered scoreboard unchanged while switching apps with live updates paused until returning to MJLum, artwork proxy, and foreground listener recovery).
  - **Android (`android/src/main/java/expo/modules/mjlumtvdisplay/`):** `MjlumPresentationController` (`DisplayManager` + `android.app.Presentation`), dependency-free `MjlumLanServer` (embedded HTTP + RFC 6455 WebSocket server, fresh 4-digit PIN, 1-TV `409` rejection, `< 30 min` token reconnect vs `>= 30 min` PIN re-entry, `/api/state` polling fallback, `/api/artwork` LAN proxy), and `MjlumTvForegroundService` (`dataSync` foreground service + `WifiLock`).
  - **JS bridge (`app/modules/mjlum-tv-display/index.ts`):** uses `requireOptionalNativeModule` + guarded `requireNativeView` so Expo Go and Web degrade safely without crashing.
- **Config plugin (`app/plugins/with-tv-display.js`):** registered in `app/app.json` alongside `expo-notifications`, `expo-secure-store`, and `expo-web-browser`. Configures iOS `UIApplicationSceneManifest` (`UIWindowSceneSessionRoleExternalDisplayNonInteractive`), `LSApplicationQueriesSchemes` (`spotify`), `NSLocalNetworkUsageDescription`, and Android foreground-service / LAN / `POST_NOTIFICATIONS` permissions and `<service>` entry.
- **Local settings store:** `app/src/storage/local-store.ts` bumped to `LOCAL_STORE_VERSION = 5` adding the `app_settings` table for persisted TV preferences (`timeFormat`, `tvTheme`, `spotifyClientId`), with web fallback in `settings-repository.web.ts`.
- **Spotify Client ID configuration:** reads `settings.spotifyClientId`, falling back to `EXPO_PUBLIC_SPOTIFY_CLIENT_ID` or `expo.extra.spotifyClientId`. Redirect URI: `mjlum://spotify-callback` (PKCE OAuth 2.0, tokens persisted via `expo-secure-store` and deleted on `中斷連接 Spotify`). On Spotify's Personal Web API tier, the app **owner** (with active Spotify Premium) can authenticate without adding themselves to User Management; any other account (up to 5 users) must be added using its exact `spotify.com/account` email in Developer Dashboard → User Management, or playback API requests return HTTP `403` (which now displays `SPOTIFY_FORBIDDEN_SUGGESTION` in the app and on the TV).
- **Automated verification (completed on `uat`):** `npm test` (139/139 tests passing across 45 suites, including `lan-session.test.ts`, `snapshot.test.ts`, `spotify-logic.test.ts`, `phone-status-logic.test.ts`, and `render-tv-html.test.ts`), `npx tsc --noEmit` (0 errors), `npm run lint` (0 errors), and `npx expo config --json` (exit 0).
- **Still requiring physical-device / external verification:**
  - Compiling and testing a real Development Build (`npx expo prebuild` / `eas build --profile development`). Expo Go cannot load `MjlumTvDisplay`.
  - Real-device verification of phone sleep/lock behavior on iOS AirPlay (`UISceneAccessory.externalNonInteractive`) and Android Miracast (`Presentation`) to confirm last-frame retention vs. OS blanking.
  - Real-device verification of iOS/Android Spotify App Remote offline playback (requires Spotify app installed and physical device) and external Spotify Developer Policy review.
  - End-to-end Android Local LAN test against real smart TV browsers (Samsung Tizen, LG webOS, Google TV browser) and router client-isolation behavior.
