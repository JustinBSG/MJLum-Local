# MJLum scoring and session guide

**Version 1 · Release 1 (1.0.0) completed UAT on 17 November 2026.** See [features.md](features.md) for implemented interactions and the [release record](releases/v1.0.0.md) for versions and validation scope. This guide retains earlier video observations. Where an interface or history flow was originally marked unspecified, later product decisions and the current feature guide describe the implemented behavior. The release declaration does not change scoring formulas or evidence labels.

The GitHub repository for this app is [MJLum](https://github.com/JustinBSG/MJLum).

This document is the scoring and session guide for 麻雀諗. It records decided product direction as of 15 November 2026, plus later dated 麻雀諗 product decisions in the sections below, and the demonstrated rules a complete scorekeeper app will need. Where a flow, screen, or rule has not been specified yet, it is marked as **unspecified**. Those sections describe the intended topic only; they do not invent UI layout, control labels, or scoring rules.

Scoring, session, and settings behaviour that is marked **taken from the local reference** (reference-demonstrated) is established by that reference and should be followed. **MJLum product decisions** are decided for this app and must not be treated as reference-established fact. Behaviour that was not found in the reference and has not been decided is marked **unspecified** and must not be invented. This document does not copy a competitor UI. Ads that appear in the local reference are the reference app’s, not 麻雀諗 features.

How facts are labelled is in [`docs/README.md`](README.md). Technical choices are in [`docs/development.md`](development.md).

## Interface and rule terminology

The explanations in this guide are English. Original Traditional Chinese interface labels, preset names, and reference quotations are retained to make the evidence and app controls identifiable. They are not a request to translate the app interface.

| Original label | English meaning used in this guide |
|---|---|
| 麻雀諗 | MJLum, the app name |
| 食糊 / 食糊玩家 | Win / winning player |
| 自摸 / 出銃者 | Self-draw / discarder |
| 全銃 / 半銃 | Full-discard / half-discard payment |
| 詐糊 / 詐糊賠位自摸 | False win / compensate opponents at the self-draw amount |
| 包付 / 出銃者包自摸 / 出銃者包輸 | Liability payment / named payer covers self-draw / named payer covers the ordinary win |
| 一炮多響 | Multiple winners on one discard |
| 番數 / 起糊 / 滿糊 | Fan value / minimum winning fan / capped fan |
| 食糊分數 / 自摸分數 / 自摸倍數 | Ordinary-win amount / self-draw total / self-draw multiplier |
| 流局 / 流局時過莊 | Drawn hand / pass dealer on a drawn hand |
| 莊 / 連莊 / 留莊 / 過莊 | Dealer / consecutive dealership / retain dealer / pass dealer |
| 圈風 / 局數 / 牌局進度 | Circle and wind / hand count / session progress |
| 彩池 / 贏取Jackpot / 平分Jackpot | Pool / claim the pool / split the pool |
| 尚未分配 / 未有資料 | Unallocated / no data |
| 牌桌 / 現時賽果 / 找數 | Table / Current Scores / Settlement |
| 玩法設定 / 新牌局 / 詳細紀錄 | Rules Setup / New Session / Detailed History |
| 事件 / 分數 / 綜合 | Events / Scores / Combined |
| 食糊率 / 自摸率 / 出銃率 | Win rate / self-draw rate / discard-loss rate |
| 平均番數 / 平均出銃番數 | Average winning fan / average fan conceded on winning discards |
| 食糊王 / 自摸王 / 出銃王 | Most wins / most self-draws / most winning discards conceded |
| 大牌王 / 細牌王 / 冧莊王 / 陪跑員 | Highest average fan / lowest average fan / longest retained dealership / supporting player |
| 進攻 / 牌力 / 防守 | Attack / hand strength / defense |
| 擲骰 / 自家 / 下家 / 對家 / 上家 | Roll dice / own seat / next seat / opposite seat / previous seat |

Preset names such as 3番4, 二五雞, 五一, 一二蚊, 半辣上, and 辣辣上 are retained as identifiers. Their score tables, rather than an inferred English name, define their behavior. Wind examples use 東 (East), 南 (South), 西 (West), and 北 (North).

## What the app is for

麻雀諗 is a table scorekeeper for in-person Hong Kong Mahjong. It is not a tile game: it does not deal, draw, or display a playable wall of tiles, and it is not meant to replace physical tiles at the table.

Players use the app to keep and show scores during a live game. In the second release, the scoreboard can also be shown on a smart TV wirelessly across iOS (AirPlay unique display) and Android (Hybrid: Miracast `Presentation` plus an embedded Local LAN Web Server). That unique 現時賽果 screen also shows display-only Spotify now-playing info (album artwork, song title, artist, and real-time duration) and current phone status-bar info (time, date, battery level, charging indicator, Wi-Fi status, Low Power Mode, and network type).

## Decided product direction

The following points are decided:

- The app is a cross-platform mobile app. First-release platforms are iOS and Android.
- The app has no ads.
- At the current stage the app is completely free.
- The UI/UX is distinct, and is not a copy of the existing iPhone app 麻將計數機.
- All UI/UX should be designed by AI. AI should follow this guide to design the most user-friendly UI/UX, and should use https://github.com/nextlevelbuilder/ui-ux-pro-max-skill to assist generation. This is a design-process decision; this document does not include those designs.
- The first release is a personal/table tool only, not a public App Store or Play Store app yet.
- The UI language and locale is Traditional Chinese — Hong Kong only.
- Only one device is used at the table. The first release does not support more than one device following the same session.
- The first release has exactly the same functionality as the local reference. That includes all reference scoring options, such as 半銃, 詐糊, 出銃者包自摸, 出銃者包輸, and Jackpot. Formulas that have been demonstrated are recorded in the sections below. Formulas that still have not been demonstrated remain unspecified and must not be invented. This release scores Hong Kong mahjong only. 台灣麻將, 日本麻雀, 碰槓牌（跑馬仔）, and 港式台灣麻將 wait until after the second release. Utilities in this release are statistics, titles, a radar chart, a dice utility, and fan-help. The already-decided 麻雀諗 product rules in the list above that are not about external display / wireless TV are part of this first release, not extra features: no ads; a distinct UI; Traditional Chinese — Hong Kong only; one device at the table; iOS and Android; local-only data; and no metadata sharing.
- The second release is the wireless connection to a smart TV, together with the related external-display product rules recorded in the External display section. That includes the iOS AirPlay unique-display path and the 21 December 2026 decision to use a free, local **Hybrid** Android path (Miracast-class `Presentation` plus an embedded Local LAN Web Server opened in a TV browser; Google Cast is not chosen), cross-OS display-only Spotify now-playing info (via optional Spotify login with a Disconnect control), and cross-OS phone status-bar info (time, date, battery level, charging indicator, Wi-Fi status, Low Power Mode, and network type). Other extra features beyond that scope can also come in a later release.
- A 21 December 2026 (Asia/Hong Kong) 麻雀諗 product decision moved phone status-bar info (previously planned on 25 November 2026 for the release after AirPlay) into the second release across both iOS and Android, and **removed** the previously planned AirPlay notification setting from the second release due to privacy. These items are not Version 1 · Release 1 (1.0.0) work. Layout and artwork remain left to later AI UI design.
- A 25 November 2026 (Asia/Hong Kong) 麻雀諗 product note, for **later planning**, records that only YouTube is fine to share the AirPlay screen with 現時賽果 (Netflix and Disney+ are not planned), and that he may split the AirPlay screen into two: one side 現時賽果, the other YouTube, so people can watch video or play an MV during the game for background music or noise. This is not second-release fulfilment, and it does not cancel the second-release Spotify now-playing or phone-info display. Official-doc and player-policy tensions remain open in the External display section.
- The app keeps all in-game records (all the things in the game) across sessions, stored locally only.
- Data is local only: no backup, no cloud, and no account or sign-in requirement. Storage should be kept light.
- The app does not share metadata or session data, including results, history, player information, settlement, or other session information. It is a simple local tool. For the second-release external display, the share-screen control is a local display connection, not sharing of metadata.
- Scoring, session, and settings behavior follow the local reference where that behavior is established, as recorded in the sections below. Behavior that was not found in the reference remains unspecified.

Visual design and navigation for Version 1 / Release 1 are implemented; see [the design system](../design-system/mjlum/MASTER.md) and [current features](features.md). Expo plus libraries is the recorded development approach for building the iOS and Android apps; individual libraries are suggestions unless stated otherwise. Details are in [`docs/development.md`](development.md).

## First release and second release

The first release develops the point-counter / table scorekeeper features: exactly the same functionality as the local reference, together with the already-decided 麻雀諗 product rules listed above that are not about external display / wireless TV.

Same-functionality here means the scoring, session, settings, statistics, titles, radar chart, dice utility, fan-help, and other behaviors established in the local reference, including options whose formulas were not demonstrated. Those undemonstrated formulas stay **unspecified** and must not be invented. The first release does not copy the reference UI.

The already-decided 麻雀諗 product rules that apply in the first release are: no ads; a distinct UI; Traditional Chinese — Hong Kong only; one device at the table; iOS and Android; local-only data with all in-game records kept across sessions; and no sharing of metadata or session data.

The second release is the wireless connection to a smart TV, together with the related external-display product rules recorded in the External display section. That includes the iOS AirPlay unique-display path, the 21 December 2026 Android Hybrid path (Miracast `Presentation` plus an embedded Local LAN Web Server), cross-OS display-only Spotify now-playing info (optional Spotify login with Disconnect), and cross-OS phone status-bar info. The previously planned AirPlay notification setting was removed on 21 December 2026 for privacy. Other extra features beyond that scope can also come in a later release.

A 21 December 2026 (Asia/Hong Kong) 麻雀諗 product decision moved phone status-bar info (first planned on 25 November 2026 for the release after AirPlay) into the second release across both iOS and Android, and removed the AirPlay notification setting for privacy. These items are not Version 1 · Release 1 (1.0.0) work. Details are in the External display section.

A 25 November 2026 (Asia/Hong Kong) 麻雀諗 product note, for later planning, records that only YouTube is fine to share the AirPlay screen with 現時賽果 (Netflix and Disney+ are not planned), and that he may split the AirPlay screen into two: one side 現時賽果, the other YouTube, so people can watch video or play an MV during the game for background music or noise. This is not assigned to a numbered release. Official-doc and player-policy tensions remain open in the External display section.

## How screens and functions fit together

The following function areas are planned so the app can serve as a table scorekeeper. Screen names, information architecture, and how the user moves between them are **unspecified**. UI/UX for these areas is to be designed later by AI, following this guide and using https://github.com/nextlevelbuilder/ui-ux-pro-max-skill to assist generation.

- **Scoreboard / table view:** planned as the in-app view that shows current scores. Other pages are opened in the app to check. In the second release, the external display shows 現時賽果 only, plus display-only Spotify now-playing info and current phone status-bar info across iOS and Android, as recorded in the External display section.
- **Session and scoring entry:** planned as the way players start or continue a game and record scoring events. Scoring and session behavior that was taken from the local reference is recorded below.
- **Settlement:** a user-requested view of current net session balances. 麻雀諗 shows those results and lets the user finish payment themselves (product decision). Details are in the Settlement section.
- **Statistics, titles, and radar chart:** included in the first release. Session-wide statistics follow the local reference where that behaviour is established. Title-award rules and the radar mapping are 麻雀諗 product decisions, recorded below. Rate denominators and the 平均番數 formula remain unspecified.
- **Dice utility and fan-help:** included in the first release. These are table utilities; their established behaviour, the 麻雀諗 dice purpose, and the demonstrated 番數? text are recorded below.
- **Sharing of metadata or session data:** not supported. The app is a simple local tool and does not share results, history, player information, settlement, or other session information.
- **Settings:** follow the local reference, as listed in the Settings section. The app itself is ad-free (this is a product rule, not an optional setting), and the UI language and locale is Traditional Chinese — Hong Kong only. In the second release, settings include a **12-hour / 24-hour time format** option for the TV phone status bar (default **24-hour**), and optional Spotify authorization includes a **Disconnect Spotify** control that clears local tokens and cached metadata. The previously planned AirPlay notification setting was removed on 21 December 2026 for privacy.
- **External display (second release):** planned as a free, local wireless connection to a smart TV, showing 現時賽果 (all session roster players, including unseated/former players, plus temporary display of the latest recorded hand summary and live dice roll animations + results), display-only Spotify now-playing info (uncropped album artwork with Spotify attribution, song title, artist, real-time duration, and play/pause status icon), and current phone status-bar info (time, date, iOS-style battery indicator, charging indicator, Wi-Fi status, Low Power Mode, and network type) on both iOS and Android. Both **iOS** and **Android** use the **Hybrid** architecture (iOS updated on 22 December 2026 after real-device testing confirmed AirPlay Screen Mirroring mirrors whichever app is in the foreground when switching away from MJLum): native external display (**AirPlay** on iOS while MJLum stays in foreground, **Miracast-class `Presentation`** on Android) **plus** the embedded **Local LAN Web Server** (4-digit PIN regenerated each share, 1 TV at a time rejecting a 2nd TV, holding the last rendered 16:9 scoreboard unchanged during transient disconnects under 30 minutes and auto-reconnecting without re-entering PIN, requiring PIN again at 30+ minutes) opened in a smart TV or MacBook web browser (Google Cast and unofficial Android AirPlay senders are not chosen; wired HDMI / USB-C is not the chosen fulfilment). Any other page must be opened in the app to check. When no session is open, the TV displays an idle/waiting screen (`等待開局`); while a session is active, switching to `記錄`, `找數`, `統計`, Home, or other app pages keeps showing current scores. On explicit stop or prolonged drop, the TV resets to its default screen where the OS permits (or shows the black disconnected screen on the TV browser) and the phone posts a **system local notification**; on iOS AirPlay, if unique 現時賽果 stops while AirPlay stays active, the TV shows a black background with a centered Traditional Chinese (Hong Kong) error message and suggested solution rather than mirroring the phone UI. MJLum does not route or take over audio. The phone sleeps normally while keeping the TV display active (ideal: live updates continue via Android foreground service; on iOS LAN browser — used **without** AirPlay Screen Mirroring — or when OS suspends rendering: hold last rendered scene with live updates such as battery level, clock, network, and Spotify paused while backgrounded/locked, then auto-reconnect and resume on return within 30 minutes). The look of that 現時賽果 display is left to later AI design (TV safe area and OLED burn-in are deferred). Technical detail is in `docs/development.md`.
- **Phone status-bar info (second release):** planned work for the second release across both iOS and Android: show time (24-hour default, configurable in Settings), date, iOS-style battery indicator (percentage, red when low, green with bolt when charging, yellow in Low Power Mode), Wi-Fi status, Low Power Mode, and network type on the TV 現時賽果 screen. A 21 December 2026 decision moved this item into the second release and removed the previously planned AirPlay notification setting for privacy. Layout and artwork remain left to later AI UI design. Details are in the External display section.
- **YouTube on the AirPlay screen (later planning):** a 25 November 2026 product note records that only YouTube is fine to share the AirPlay screen with 現時賽果, and that he may split the screen (one side 現時賽果, the other YouTube) so people can watch video or play an MV during the game for background music or noise. This is later planning, not second-release fulfilment. It does not cancel the second-release Spotify now-playing info or phone status-bar info. Official-doc and player-policy tensions, and the unspecified split and path details, are recorded in the External display section. Do not invent a layout that claims to satisfy both YouTube’s rules and the noninteractive unique-scene model.
- **History:** the app keeps all in-game records across sessions, stored locally only. How the user browses, resumes, or deletes past sessions is unspecified, except that storage is local only and should be kept light.

No wireframes, component list, or visual style are specified in this document on purpose.

## How to use it

Intended use, at a high level:

1. People play Hong Kong Mahjong in person with physical tiles.
2. One device at the table is used to keep the table's scores in 麻雀諗. The recorder enters who won, the fan value, and how the win happened; the app applies the chosen score table.
3. Optionally, in the second release, 現時賽果 is shown on a smart TV wirelessly across iOS and Android. Display-only Spotify now-playing info and current phone status-bar info appear on that unique 現時賽果 screen (phone notifications are not shown, for privacy). The user starts and ends that connection from the share-screen button in the app. Any other page is opened in the app to check.

Detailed first-run, player-setup, and in-game screen layout are **unspecified** and are left to later AI UI/UX design, following this guide.

## Platforms

First-release platforms are iOS and Android. Wireless connection to a smart TV is second-release work, not first-release fulfilment.

Expo plus libraries is the recorded development approach for building the iOS and Android apps; individual libraries are suggestions unless stated otherwise. Details are in [`docs/development.md`](development.md).

## Language and locale

The UI language and locale is Traditional Chinese — Hong Kong only. Other languages and locales are not in scope unless later decided.

## Devices at the table

Only one device is used at the table. The first release does not support more than one device following the same session.

## History and storage

The app keeps all in-game records (all the things in the game) across sessions. Data is local only: no backup, no cloud, and no account or sign-in requirement. Storage should be kept light.

**Taken from the local reference:** during a session, the app keeps running net balances, a chronological hand/event ledger, and accumulated session statistics. The ledger can emphasize events, score changes, or a combined view, and can be shown in forward or reverse order.

**Unspecified:** how past sessions are browsed, resumed, or reopened after a new session starts; and whether an older history row can be edited or deleted. Statistic fields that were demonstrated are recorded below; rate denominators and the 平均番數 formula remain unspecified.

## UI/UX design process

All UI/UX should be designed by AI. AI should follow this guide to design the most user-friendly UI/UX, and should use https://github.com/nextlevelbuilder/ui-ux-pro-max-skill to assist generation.

This is a design-process decision only. This document does not include screen designs, wireframes, or a visual style, and those should not be invented here.

## Scoring and session flow

Scoring and session behavior follow the local reference where that behavior is established. Names such as 全銃, 自摸, and 流局 below are rule and behavior names, not a UI to copy. Screen layout remains **unspecified** and is left to later AI design.

The app is a table scorekeeper: people play in person and agree each hand’s result. The recorder enters who won, the fan value, and how the win happened. The app applies the chosen score table, previews the calculated hand score and total, and on confirm updates the winner and paying players together and records the hand. It does not read tiles or decide whether a hand is legal.

Three numbers are distinct:

- **Fan (番 / 番數):** the scoring level entered for a winning hand.
- **Hand score (食糊分數 / 自摸分數):** the amount the selected rules assign to that result.
- **Running balance:** the player’s accumulated net result across recorded hands.

Amount editing that is established is in **rule setup** (ordinary-win amounts in the fan table). At hand entry, the user reviews the preview and confirms. An in-entry override of the calculated total is **unspecified**.

### Rules, presets, and custom setups

**Taken from the local reference:**

- Rules can be chosen from Hong Kong presets or created as a named custom setup. A custom setup can be saved for reuse, or used once without saving. The demonstrated default custom name is 新玩法.
- Visible Hong Kong preset families include 3番4, 二五雞, 五一, and 一二蚊, each in 半辣上 and 辣辣上 forms, plus a three-player 3番4 半辣上 variant. Their meaning is the visible start and cap amounts and score tables, not an extra invented formula. Different presets can share a starting amount but differ later in the table; the whole table should be inspected. The visible summaries use 全銃. The list of presets may continue beyond what was captured.

Visible Hong Kong preset minimum and cap amounts:

| Preset | Minimum shown | Amount at minimum | Cap shown | Amount at cap |
|---|---:|---:|---:|---:|
| 3番4 半辣上 | 3 fan | 4 | 8 fan | 32 |
| 3番4 辣辣上 | 3 fan | 4 | 8 fan | 128 |
| 二五雞 半辣上 | 3 fan | 8 | 8 fan | 64 |
| 二五雞 辣辣上 | 3 fan | 8 | 8 fan | 256 |
| 五一 半辣上 | 3 fan | 16 | 8 fan | 128 |
| 五一 辣辣上 | 3 fan | 16 | 8 fan | 512 |
| 一二蚊 半辣上 | 3 fan | 32 | 8 fan | 256 |
| 一二蚊 辣辣上 | 3 fan | 32 | 8 fan | 1024 |
| 3番4 半辣上（三人） | 3 fan | 3 | 8 fan | 24 |

Opened Hong Kong preset tables are recorded below. A typed cell is kept. Switching back to four players rebuilds that preset’s own table.

**一二蚊辣辣上**, opened for 3–8. Self-draw totals are ×1.50. Fans 9–13 continue `S(f) = 32 × 2^(f−3)`: 2048, 4096, 8192, 16384, 32768. That continuation is an extension of the opened table, not a filmed 9–13 hand. Fan 14 and above stay empty.

| Fan | Ordinary-win amount (食糊分數) | Self-draw total (自摸分數) |
|---:|---:|---:|
| 3 | 32 | 48 |
| 4 | 64 | 96 |
| 5 | 128 | 192 |
| 6 | 256 | 384 |
| 7 | 512 | 768 |
| 8 | 1024 | 1536 |

**3番4 半辣上（三人）**, opened for 3–8 at ×1.50. The self-draw total is 1.5S, split across the two opponents. Fans 9–13 continue the two-fan doubling from fan 4 = 6 and fan 5 = 9: 36, 48, 72, 96, 144. That continuation is an extension of the opened table, not a filmed 9–13 hand. Fan 14 and above stay empty. This preset does not use the 3番4辣辣上 three-player ×4/3.

| Fan | Ordinary-win amount (食糊分數) | Self-draw total (自摸分數) |
|---:|---:|---:|
| 3 | 3 | 4.5 |
| 4 | 6 | 9 |
| 5 | 9 | 13.5 |
| 6 | 12 | 18 |
| 7 | 18 | 27 |
| 8 | 24 | 36 |

Two 辣辣上 tables were recorded first, for the range then on screen.

**五一辣辣上**, after 滿糊 was extended from the default 8 to 13 (the range control sat at its right-hand end at 13; no higher cap was shown). 自摸分數 is labelled ×1.50:

| Fan | Ordinary-win amount (食糊分數) | Self-draw total (自摸分數) |
|---:|---:|---:|
| 3 | 16 | 24 |
| 4 | 32 | 48 |
| 5 | 64 | 96 |
| 6 | 128 | 192 |
| 7 | 256 | 384 |
| 8 | 512 | 768 |
| 9 | 1024 | 1536 |
| 10 | 2048 | 3072 |
| 11 | 4096 | 6144 |
| 12 | 8192 | 12288 |
| 13 | 16384 | 24576 |

**二五雞辣辣上**, with the default 3–8 range:

| Fan | Ordinary-win amount (食糊分數) | Self-draw total (自摸分數) |
|---:|---:|---:|
| 3 | 8 | 12 |
| 4 | 16 | 24 |
| 5 | 32 | 48 |
| 6 | 64 | 96 |
| 7 | 128 | 192 |
| 8 | 256 | 384 |

**3番4辣辣上**, with the default 3–8 range:

| Fan | Ordinary-win amount (食糊分數) | Self-draw total (自摸分數) |
|---:|---:|---:|
| 3 | 4 | 6 |
| 4 | 8 | 12 |
| 5 | 16 | 24 |
| 6 | 32 | 48 |
| 7 | 64 | 96 |
| 8 | 128 | 192 |

With sliders at 1番起糊 / 13番滿糊, the same doubling continued. Demonstrated additional rows include 1: 1/1.5, 2: 2/3, and 6–13: 32/48 through 4096/6144 (13: 4096/6144). With 起糊 at 0 (leftmost), a 0-fan row 0.5/0.75 was shown, then 1: 1/1.5, 2: 2/3, 3: 4/6.

The following **半辣上** tables were opened through 13 (滿糊 at the right-hand end). Self-draw totals are the ordinary amount × 1.50 unless a different 自摸倍數 is set.

**3番4 半辣上** (3–13):

| Fan | Ordinary-win amount (食糊分數) | Self-draw total (自摸分數) |
|---:|---:|---:|
| 3 | 4 | 6 |
| 4 | 8 | 12 |
| 5 | 12 | 18 |
| 6 | 16 | 24 |
| 7 | 24 | 36 |
| 8 | 32 | 48 |
| 9 | 48 | 72 |
| 10 | 64 | 96 |
| 11 | 96 | 144 |
| 12 | 128 | 192 |
| 13 | 192 | 288 |

**二五雞 半辣上** (3–13):

| Fan | Ordinary-win amount (食糊分數) | Self-draw total (自摸分數) |
|---:|---:|---:|
| 3 | 8 | 12 |
| 4 | 16 | 24 |
| 5 | 24 | 36 |
| 6 | 32 | 48 |
| 7 | 48 | 72 |
| 8 | 64 | 96 |
| 9 | 96 | 144 |
| 10 | 128 | 192 |
| 11 | 192 | 288 |
| 12 | 256 | 384 |
| 13 | 384 | 576 |

**五一 半辣上** (3–13):

| Fan | Ordinary-win amount (食糊分數) | Self-draw total (自摸分數) |
|---:|---:|---:|
| 3 | 16 | 24 |
| 4 | 32 | 48 |
| 5 | 48 | 72 |
| 6 | 64 | 96 |
| 7 | 96 | 144 |
| 8 | 128 | 192 |
| 9 | 192 | 288 |
| 10 | 256 | 384 |
| 11 | 384 | 576 |
| 12 | 512 | 768 |
| 13 | 768 | 1152 |

**一二蚊 半辣上**, default 3起 / 8滿: 3: 32/48, 4: 64/96, 5: 96/144, 6: 128/192, and fan 8 peeked as 256/384. With sliders at 0起 / 13滿:

| Fan | Ordinary-win amount (食糊分數) | Self-draw total (自摸分數) |
|---:|---:|---:|
| 0 | 4 | 6 |
| 1 | 8 | 12 |
| 2 | 16 | 24 |
| 3 | 32 | 48 |
| 4 | 64 | 96 |
| 5 | 96 | 144 |
| 6 | 128 | 192 |
| 7 | 192 | 288 |
| 8 | 256 | 384 |
| 9 | 384 | 576 |
| 10 | 512 | 768 |
| 11 | 768 | 1152 |
| 12 | 1024 | 1536 |
| 13 | 1536 | 2304 |

A saved custom setup can be deleted: the reference asks 確定刪除嗎?, and after confirmation the custom list can show 未有自訂玩法. Adding a custom setup (增加玩法) creates another 新玩法. The default custom table starts at 3番起糊 with ordinary-win amount 4 and 8番滿糊, doubling each fan (3: 4/6, 4: 8/12, 5: 16/24, 6: 32/48). Extending 滿糊 to 13 kept doubling through 13: 4096/6144. Ordinary-win cells are individually editable; the matching 自摸分數 updates to ×1.50 of that cell. Editing one fan does not automatically recalculate later fans: after raising fans 3–6, fan 7 stayed 64/96, so 6 and 7 tied. That unsaved custom was then abandoned (放棄設定嗎? confirmed), returning to 未有自訂玩法. After configuration, 儲存此玩法嗎？ offers 取消, 直接使用, or 儲存; a saved setup appears under 自訂玩法.

台灣麻將, 日本麻雀, 碰槓牌（跑馬仔）, and 港式台灣麻將 are not in this release. They wait until after the second release. Do not invent their scoring tables before then.

### Player count and payment mode

**Taken from the local reference:**

- Player count is a format choice of four-player (四人麻雀) or three-player (三人麻雀), and is separate from how many people are on the session roster. Only four-player scoring was fully demonstrated.
- Payment modes in the reference include 全銃 and 半銃. Under demonstrated 全銃, an ordinary discard win transfers only the configured ordinary-win amount from the discarder to the winner; the other seated players are unchanged for that hand.
- Under demonstrated four-player 半銃, with 出銃者包自摸 and 出銃者包輸 off, an ordinary discard win is split as follows, where F is the ordinary-win amount (食糊分數) for the entered fan: the winner receives F; the discarder (出銃者) pays F/2; each of the other two losers pays F/4. In the demonstrated hands the dealer did not pay a different amount from the other non-discarder.

Demonstrated 11-fan 半銃 ordinary win, F = 4096, 出銃者 d. a was dealer (西圈西風) and paid the same 1024 as c, not double:

| Player | Before | After | Change |
|---|---:|---:|---:|
| a | 9716 | 8692 | −1024 |
| b | 10404 | 14500 | +4096 |
| c | 8428 | 7404 | −1024 |
| d | −28548 | −30596 | −2048 |

Demonstrated 4-fan 半銃 ordinary win, F = 32, 出銃者 d:

| Player | Before | After | Change |
|---|---:|---:|---:|
| a | 8692 | 8684 | −8 |
| b | 14500 | 14532 | +32 |
| c | 7404 | 7396 | −8 |
| d | −30596 | −30612 | −16 |

When F is not divisible by 4, the same split is used with decimals; there is no integer rounding. Demonstrated 3番 ordinary discard after 食糊分數 was edited 16 → 15, 出銃者 c, winner d, footer 總分 15:

| Player | Change |
|---|---:|
| a | −3.75 |
| b | −3.75 |
| c (出銃者) | −7.5 |
| d (winner) | +15 |

A later four-player 半銃 self-draw of 12 fan matched the already-recorded self-draw rule (winner total = ordinary amount × 1.50; each of the three opponents pays one third). 12-fan amounts: 8192 × 1.50 = 12288 total; each of a, b, and c paid 4096; d received 12288.

**Taken from the local reference (three-player):** a 3番4辣辣上 setup used as 三人麻雀, 全銃, 自摸倍數 ×1.33, had settings rows 3: 3/4, 4: 6/8, 5: 12/16, 6: 24/32. Fan 7 was not scrolled into view; fan 8 was peeked and then confirmed in play as 96/128.

Demonstrated three-player settlements:

- 3番, 出銃者 c, 總分 3: a +3, b 0, c −3, a 莊, 東圈南風.
- Then a 3番 自摸 (total 4; each of the other two paid 2): a +1, b −2, c +1, b 莊, 東圈西風.
- Then 4番 自摸, footer 6 × 1.33 = 8 (self-draw total equals F × 4/3; each of the two opponents paid 4): a −3, b +6, c −3, b 莊 with 連1, 東圈西風.

**MJLum product decision (16 November 2026).** Three-player 詐糊, 包自摸, and 包輸 use that setup’s own S and m. Three players are not forced to 4/3. 詐糊 with 賠位自摸 off: the offender pays 2S and each of the other two receives S. With 賠位自摸 on, those amounts are mS. 包自摸 pays mS from one named player and counts as 自摸. 包輸 pays S from one named player and counts as that player’s 出銃. The third player pays 0. 出銃者包自摸 and 出銃者包輸 cannot be on together, and neither combines with 一炮多響. Switching 二五雞, 五一, 一二蚊, or another four-player preset to three players keeps that preset’s S and m; a self-draw total is split across the two opponents. Only 3番4辣辣上 replaces the table and uses 4/3. On a 半銃 table, 包付 replaces the 半銃 split: 包自摸 pays mS from the named player, 包輸 pays S from the named player, and every other player pays 0. The same amounts apply to three and four players. The hand screen states that liability payment replaces the half-discard split (本手包付，半銃分攤不適用).

### Fan range and the score table

**Taken from the local reference:**

- Fan range has a minimum winning threshold (起糊) and a cap (滿糊). A two-handle range control is used in the reference. 起糊 can be moved to 0 (leftmost). 滿糊 was moved from 8 through 10 to 13, where the control sat at its right-hand end. No 14番 row and no cap above 13 were shown in the reference. No out-of-range typed fan entry was demonstrated (editing 食糊分數 16 → 15 is an ordinary-win cell edit, not an out-of-range fan).
- Ordinary-win amounts (食糊分數) are entered per fan level in the rules.
- Self-draw amounts (自摸分數) are derived as ordinary amount × the current 自摸倍數, and that figure is the winner’s **total** gain. The demonstrated default multiplier is ×1.50. The multiplier is editable: tapping the (×1.50) chip opens a 自摸倍數 dialog (value 1.5, keypad). Changing it to 2 made the chip (×2.00) and updated the 自摸 column (demonstrated 1: 1/2, 2: 2/4, 3: 4/8, 4: 8/16 on that table). In four-player self-draw, each of the three opponents pays one third of the winner’s total. A later 5番 自摸 at ×2.00 had footer 16 × 2.00 = 32; d +32; a, b, and c each −10.67 (32/3 shown to two decimals).
- Those table values belong to a given rules setup, not a single universal Hong Kong table.

The main demonstrated custom table, with minimum 3 and cap 10:

| Fan | Ordinary-win amount (食糊分數) | Self-draw total (自摸分數) |
|---:|---:|---:|
| 3 | 4 | 6 |
| 4 | 8 | 12 |
| 5 | 16 | 24 |
| 6 | 32 | 48 |
| 7 | 64 | 96 |
| 8 | 128 | 192 |
| 9 | 256 | 384 |
| 10 | 512 | 768 |

Example of the self-draw derivation: 512 × 1.50 = 768 total; 256 paid by each of the three opponents.

**MJLum product decision (16 November 2026).** 滿糊 may be set above 13. A declared fan above 滿糊 scores at the 滿糊 amount. If 滿糊 itself is set to 14 or higher, that fan’s cell must be filled before the session can start; the screen names the empty fans. Do not fill fan 14 from the previous cell, and do not keep doubling a 辣辣上 table past 13 unless the user typed the amount. Fans 9–13 are filled only for 一二蚊辣辣上 and 3番4半辣上（三人）, as recorded above. A three-player self-draw total is split across the two opponents.

The board and 找數 show at most two decimal places, half away from zero. 4.5 stays 4.5. −32/3 shows ≈−10.67. −10.665 shows −10.67. Tapping a score shows the exact fraction. The rounded text is not written back into the ledger. A jackpot of 200 split three ways stores 200/3 each.

### Jackpot

**Taken from the local reference:** Jackpot is an optional shared pool. When it is enabled, the rules specify how much each player contributes to the pool on a drawn hand.

In an opened 五一辣辣上 rule setup, Jackpot 啟用 was off by default. Turning it on reveals 流局時每位玩家須付彩池, which started at 0 and is editable. A typed 010 was used as 10.

**流局 contribution.** After a first confirmed 流局 with contribution 10, each of the four paid 10, Jackpot went 0 → 40, and 莊/圈風 advanced because 流局時過莊 was on (board a 24562.25, b 24562.25, c 24430.5, d −73595, 東圈西風, a 莊, following a prior 詐糊 settlement). A second 流局 put another −10 on everyone and left the pool at 80 (ledger 南 and 西 rows all −10). A later session with the same contribution and 過莊 on went from 東圈東風 / d 莊, Jackpot 0, after stacked 流局, to 東圈北風 / b 莊, all four −30, Jackpot 120.

**贏取Jackpot.** 食糊! has a 贏取Jackpot toggle. A 13番 自摸 with it on, pool 80, showed footer 16384 × 1.50 + Jackpot 80 = 總分 24656. Ledger 北: a, b, and c each −8192; d +24656. 8192 = 24576/3; the 80 comes from the pool, not from the other players. After confirm, that award path emptied the pool. No separate withdraw control was shown besides this toggle and 平分Jackpot.

**平分Jackpot.** Tapping the on-board Jackpot amount opens 請選擇 → 平分Jackpot → 平分給哪些玩家？ (在位玩家), then confirm. The control is available for a three-player table as well as a four-player table. Demonstrated all-four split: all four were −50, Jackpot 200, 南圈南風, c 莊; after confirm, all four were 0, Jackpot 0, same 莊 and 圈風 (200/4 = 50 each). A three-player split of 200 is 200/3 each.

The first release includes Jackpot as a visible option.

**MJLum product decision:** 平分Jackpot gives the whole current pool to one or more players who are sitting now. Nobody selected cannot confirm. Someone who has left the table is not a recipient. Taking only part of the pool is not in this scope. 找數 shows the pool remainder and marks a non-zero pool 尚未分配. It does not list transfers.

### Dealer, wind, and session progress

**Taken from the local reference:**

- Tracking dealer and circle/wind progress is an optional rules setting, independent of the point table. When it is on, a further setting controls whether the dealer passes on a drawn hand (流局時過莊).
- When 流局時過莊 is on, a recorded 流局 advances 莊 and 圈風. If Jackpot is off, balances are unchanged by the draw itself; if Jackpot is on, the contribution is applied as recorded above.
- When 流局時過莊 is off (紀錄莊家及圈風 still on), a confirmed 流局 leaves 莊 and 圈風 put. The dealer badge changes from a plain 莊 (no number) to 冧1, 冧2, 冧3, 冧4, and later 冧5 in the demonstration, using 冧 (U+51A7). Starting board: d 莊, 東圈東風, all scores 0. After those 流局, d remained dealer, 東圈東風 stayed, and scores stayed 0 (Jackpot was off). 詳細紀錄 (分數 tab) stayed in 東圈1 with 0 point rows. Opening 食糊! and cancelling it did not increment 冧.
- A dealer win causes 連莊. A demonstrated sequence showed d 連1 → 連2 → 連3. In another demonstration, d stayed 莊 into 南圈東風 after winning as 北 莊. A three-player dealer 自摸 left b 莊 with 連1 and the same 圈風. A non-dealer win passes 莊 (see the three-player 3番 自摸, and a dealer 詐糊 that caused 過莊: 東圈南風, c 莊).
- A dealer can be selected manually. When doing so, a consecutive-dealer count (連莊) can be reset, and circle/wind counting can be restarted, as separate choices.
- Session progress can be shown as circle/wind (for example 東圈東風) or as a hand count. The session can also show the active rules name, start date, and hand count (for example 玩法, 開始日期, 總局數, 牌局進度, and 進度顯示方式 圈風 or 局數). A consecutive-dealer mark (連N) can appear on the dealer tile after a consecutive dealer win; 連1 was shown. 冧X is the drawn-hand badge when 流局時過莊 is off; it is not the same mark as 連N.
- Mid-session rule values can be inspected. Whether they can be edited, and what that would do to already-recorded hands, is not established.

**MJLum product decision (16 November 2026).** An older hand can be revised after the rules have changed when every later row has a replayable action and the rules used for that hand were stored. Later hands keep their own rules. If a later row cannot be replayed, the edit is blocked and the message names that row.

### Seats, roster, and substitution

**Taken from the local reference:**

- A session has a live table of active seats (four in the demonstrated four-player game) and a separate roster that may include additional people.
- Each seated player has a name, an identifying avatar, and a running net balance starting at 0. A name is required before that player can be confirmed.
- A further person can be added to the roster without adding another live seat, then substituted into a seat. The departing player’s balances and history stay with that person and still count in settlement. The substitute starts that seat at 0 and does not inherit the previous occupant’s result. Players not currently seated do not pay for later hands.

**MJLum product decision (16 November 2026).** The roster has no maximum size. Three or four players sit; everyone else is a reserve. Only players sitting now can receive a jackpot split.

### Starting a session and starting a new session

**Taken from the local reference:**

- A first session begins with rules selection, then seats. If a session is already open, starting a new session is distinct from recording the next hand.
- Starting a new session can offer, independently, to reuse the current players and/or the current rules. With both reuse options off, the flow returns to rules selection and empty seats.

**Unspecified:** a separate user-chosen session title, distinct from the rules name and the start date; on-state behavior of the reuse options, including reserve players and seats; an explicit pause, complete, or discard action beyond viewing settlement and starting a new session; and how a previous session remains browsable after a new one starts.

### Score entry types

**Taken from the local reference:**

- **Ordinary win from a discard:** select the winner, the fan value, and the discarder (出銃者); review the calculated hand score and total; confirm. In the demonstrated custom table, a 5-fan ordinary win transfers 16 from the discarder only; the other seated players are unchanged for that hand. Demonstrated result: player c wins 5 fan from player b; b changes from −256 to −272; c changes from −240 to −224; a and d do not change for that hand.
- **Self-draw (自摸):** the same entry, with self-draw chosen instead of another player as the payer. The preview shows the fan amount, the self-draw multiplier, and the winner’s total gain. Demonstrated 10-fan self-draw from an all-zero table: 512 × 1.50 = 768 total; after confirmation, a is +768 and b, c, and d each pay 256. A later seated-only example also showed a self-draw worth 24 total costing each of the three seated opponents 8; a player who had left the table did not pay.
- **Multiple winners on one discard (一炮多響):** more than one player can win from the same discard, recorded together as one hand, with up to three winners in the demonstrated flow. Each additional winner has their own fan value; the same discarder pays. The demonstrated result matched each winner’s ordinary-win amount, with the discarder’s loss equal to the sum of those amounts:

| Player | Before | After | Change |
|---|---:|---:|---:|
| a | 752 | 880 | +128 |
| b | −272 | −660 | −388 |
| c | −224 | −220 | +4 |
| d | −256 | 0 | +256 |

Total received 128 + 4 + 256 = 388, matching b’s loss. The increments correspond to the configured 8-fan, 3-fan, and 9-fan ordinary-win amounts.

A later four-player 半銃 一炮多響 hand used a different split. Winners were d at 7 fan (F1 = 256) and b at 6 fan (F2 = 128), 出銃者 c, other loser a. The entry preview for the then-selected winner d showed 7番分數 256 and 總分 224 (that selected winner’s net, not a raw sum of the two ordinary amounts). After confirmation:

| Player | Before | After | Change |
|---|---:|---:|---:|
| a | 11876 | 11780 | −96 |
| b | 12388 | 12452 | +64 |
| c | 10684 | 10492 | −192 |
| d | −34948 | −34724 | +224 |

This matches: the discarder pays (F1 + F2) / 2 = 192; the other loser pays (F1 + F2) / 4 = 96; each winner’s net is their own ordinary amount minus a quarter of the other winner’s ordinary amount (256 − 32 = 224, and 128 − 64 = 64). The entry can add a second winner, and tapping a winner sets that winner’s fan.

- **False-win (詐糊):** a false or invalid win option in the entry. A related toggle, 詐糊賠位自摸, was shown.

Demonstrated 13-fan 詐糊, with 詐糊賠位自摸 off. The preview footer showed 13番分數 詐糊 −16384 ×3 and 總分 −49152. After confirmation, the false-win player d paid 16384 to each of a, b, and c:

| Player | Before | After | Change |
|---|---:|---:|---:|
| a | 116 | 16500 | +16384 |
| b | 488 | 16872 | +16384 |
| c | −508 | 15876 | +16384 |
| d | −96 | −49248 | −49152 |

詐糊賠位自摸 on was later confirmed. 詐糊番數 13, footer −16384 × 1.50 × 3 = 總分 −73728. Stable board from a session that already had decimal 半銃 scores: a 24572.25, b 24572.25, c 24440.5, d −73585 (each of a, b, and c received 24576). The false-win dealer d also caused 過莊: 東圈南風, c 莊.

- **Special payer options (出銃者包自摸 and 出銃者包輸):** two distinct toggles, now confirmed on a stable board, continuing from the F = 15 半銃 board (a −3.75, b −3.75, c −7.5, d +15).
  - 出銃者包自摸 on, 5番, 出銃者 c, footer 64 × 1.50 = 總分 96. Stable board: a −3.75, b −3.75, c −103.5, d +111 (only c paid 96). After these hands, statistics showed d with 3 食糊 and 1 自摸, so the 包自摸 hand counted as 自摸.
  - 出銃者包輸 on (包自摸 off), 4番, 出銃者 c, footer 總分 32. Stable board: a −3.75, b −3.75, c −135.5, d +143 (only c paid 32).
- **Drawn hand (流局):** used when a hand ends without a winner and should still be recorded as session progress, after confirmation. Dealer and wind behaviour depends on 流局時過莊, and pool behaviour depends on Jackpot, as recorded in the Dealer and Jackpot sections.

After confirmation, running totals, session progress, statistics, and the hand history update.

The first release includes 詐糊, 出銃者包自摸, and 出銃者包輸 as visible options. Confirmed settlements for 詐糊賠位自摸 off and on, 出銃者包自摸, and 出銃者包輸 are now recorded. Three-player amounts are in the Player count section. A 詐糊 does not count as 食糊, 自摸, or 出銃.

**例牌** records a normal win at the current 滿糊 amount. It still needs a winner and either 自摸 or a discarder. It does not add a second multiplier, and it is not a 流局. 例牌 with 詐糊 or 一炮多響 is refused.

**MJLum product decision (16 November 2026).** 相沖 is not in this release, and there is no automatic 相沖 payout. 調分 stays a separate correction of one player's balance. It stores a reason and does not change 食糊, 莊, 圈風, or the pool. It is not a 相沖 settlement, because a transfer between players has to record who gains and who loses in the same entry, with the amounts adding to 0. A later manual 相沖 would submit every related player's plus and minus together and reject an entry that does not total 0.

**MJLum product decision (16 November 2026).** 半銃 combined with 包自摸 or 包輸 keeps the full 包 amount. The named payer pays mS or S, and the other players pay 0. There is no extra 半銃 share.

**MJLum product decision (16 November 2026).** 包自摸 or 包輸 combined with 一炮多響 stays out of this release. A normal 全銃 or 半銃 一炮多響 is scored, and a single-winner 包 hand is scored. Opening 一炮多響 while 包付 is on does not clear 包付 or record an ordinary multi-win. The screen asks for 包付 to be turned off first. Inside 一炮多響, both 包 controls stay off and the screen says 一炮多響未支援包自摸或包輸.

### Undo

**Taken from the local reference:** the latest entry can be undone (還原分數), after confirmation, restoring the previous scores and the visible dealer/progress state. Undo restores a previous state; it is not an input for manually choosing a new balance. The practical correction is to undo and re-enter the correct result.

Demonstrated latest-entry undo, reversing a substitute’s self-draw of 24:

| Player | Before undo | After undo |
|---|---:|---:|
| a | 872 | 880 |
| b | −668 | −660 |
| d | −8 | 0 |
| e | 24 | 0 |

Redo is available until a new entry clears that branch. Editing an older hand is the rule in the Dealer section.

## Settlement

**Taken from the local reference:**

- Settlement (找數) is a user-requested, on-demand view of current **net** session balances, not an automatic end-of-hand, end-of-wind, or end-of-session trigger, and not a replay of each historical hand.
- It displays payment instructions as payer → recipient → amount, and must use the complete session roster, including a former player who still has a non-zero balance.
- If no player has a positive balance, the empty state is that there is no positive-balance recipient yet (未有玩家分數為正數). Opening settlement while everyone is at zero is normal.
- Settlement calculates and displays payment instructions. It does not itself mark payments as paid, move money, or expose a currency-code setting in the reference.

Demonstrated balances from before the undo above, including an unseated player:

| Player | Net balance |
|---|---:|
| a | +872 |
| b | −668 |
| c, no longer seated | −220 |
| d | −8 |
| e | +24 |

Demonstrated transfers:

| Who pays | Who receives | Payment |
|---|---|---:|
| c | e | 24 |
| c | a | 196 |
| b | a | 668 |
| d | a | 8 |

This reconciles: c pays 24 + 196 = 220; b pays 668; d pays 8; e receives 24; a receives 196 + 668 + 8 = 872. Total paid equals total received: 896. The four current table balances alone would not reconcile.

The transfer list above is what the local reference demonstrated. It is not a 麻雀諗 requirement.

**MJLum product decision:** settlement (找數) shows each non-zero net, including anyone who has left a seat with a balance, plus the Jackpot remainder. A zero is omitted. A non-zero pool is marked 尚未分配 and is not treated as another player. The user finishes payment themselves. 麻雀諗 does not compute payment instructions, does not choose a set of transfers, and does not need a transfer-choice algorithm, tie-breaking among transfer sets, or a currency label. Paid-tracking and payment execution stay out.

Settlement is checked in the app. When a second-release external display is connected, it is not checked on that display. That display shows 現時賽果 only, plus the planned Spotify now-playing info and phone status-bar info recorded in the External display section. The share-screen connection remains a local display connection, not a share of session data to another person or service.

## Statistics, titles, radar, dice, and fan-help

These utilities are part of the same-functionality first release, not extra features for a later release. Layout and visual design are left to later AI design. This section records established behavior, not a UI to copy.

**Taken from the local reference:**

- Statistics are session-wide. They include everyone on the roster, including a player who has left a seat and a reserve player added before taking a seat.
- The overview counts recorded wins (食糊), self-draw wins (自摸), and occasions of dealing a winning discard (出銃). In the demonstrated totals, 自摸 is a subset of 食糊, not an extra category added on top of it.
- Individual player details also show 平均番數, 食糊率, 自摸率, 出銃率, and 平均出銃番數. In demonstrated cards, 自摸率 matched 自摸/食糊 where 食糊 > 0. Exact denominators for 食糊率 and 出銃率, the 平均番數 formula, rounding, substitution treatment, and multiple-winner aggregation were not printed and are not established.
- Title badges summarize performance. Demonstrated titles include 自摸王, 出銃王, 食糊王, 大牌王, 細牌王, 陪跑員, and 冧莊王 (冧 U+51A7; shown on an empty-session card together with 陪跑員). More than one player can hold the same title at once, so a title is not automatically exclusive (in the demonstrated list, c and d both had 6 出銃 and both showed 出銃王). How 冧莊王 is awarded remains unspecified.
- A radar chart is a visual summary of a player across three labelled dimensions: 進攻, 牌力, and 防守. No numeric scale, weights, or formula was established in the reference; the 麻雀諗 mapping is recorded below as a product decision.
- A dice utility (擲骰) can be used at the table to roll dice. The demonstrated dialog is − / 擲骰 / +. The count ranges from 1 to 9. A roll shows a total and a seat label (對家, 自家, and 上家 were seen; 下家 did not appear in those rolls). Demonstrated rolls: 35 對家 (9 dice), 29 自家 (9), 20 上家 (6), 13 自家 (3), 9 自家 (3), 3 對家 (1). After the dialog closed, scores were still 0 and d was still 莊 with 東圈東風: the roll did not assign the dealer or write scores. The button label is 擲骰, not 重擲.
- Fan-help is opened from the 食糊! dialog by the circled ? beside 番數. It is not a separate page. The full demonstrated help text is only: title "Under the current settings" (現時設定下); body "Only enter the hand-pattern fan here" (這裏只需輸入牌型番數) (這裏 uses 裏 U+88CF, not 這裡). A separate page titled 番數說明 was not shown, and no further help content was opened. This help text is reference-demonstrated, not a 麻雀諗 invention.

Demonstrated statistics list in one session:

| Player | 食糊 | 自摸 | 出銃 | Titles shown |
|---|---:|---:|---:|---|
| a | 4 | 1 | 0 | 細牌王, 陪跑員 |
| b | 8 | 0 | 2 | 食糊王 |
| c | 2 | 0 | 6 | 出銃王 |
| d | 7 | 3 | 6 | 自摸王, 大牌王, 出銃王 |

The same session’s detail card for d showed 7食糊, 3自摸, 6出銃, 7平均番數, 37%食糊率, 43%自摸率, 32%出銃率, and 5平均出銃番數, plus a radar chart labelled 進攻, 牌力, and 防守. In that card, 43% 自摸率 matches 3/7. 37% 食糊率 and 32% 出銃率 are consistent with 7/19 and 6/19, but the card did not itself display the denominator, and an earlier session-info view in the same session had shown 總局數 8, so the denominators stay unspecified.

A later session’s board was a −64, b 132, c 68, d −136, 南圈北風, b 莊, Jackpot 0. Detail cards:

| Player | 食糊 | 自摸 | 出銃 | 平均番數 | 食糊率 | 自摸率 | 出銃率 | 平均出銃番數 | Titles shown |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| a | 1 | 0 | 1 | 5 | 4% | 0% | 4% | 3 | 陪跑員 |
| b | 2 | 0 | 0 | 3 | 9% | 0% | 0% | 0 | 陪跑員 |
| c | 3 | 1 | 0 | 3 | 13% | 33% | 0% | 0 | 食糊王, 自摸王, 大牌王 |
| d | 1 | 1 | 4 | 3 | 4% | 100% | 17% | 4 | 自摸王, 出銃王 |

In those cards, 自摸率 matched 自摸/食糊 where 食糊 > 0 (c 1/3, d 1/1). An empty-session card for d showed 0/0/0, 0 平均番數, 0% rates, 0 平均出銃番數, titles 冧莊王 and 陪跑員, and a radar labelled 進攻.

**MJLum product decision (15 November 2026).** Counts stay on the player, not the seat. H is a completed normal hand while seated, including a normal 流局, and excludes 詐糊, undo, a cancelled entry, a pure balance change, a pool payout, and a seat change. W includes 自摸. Z includes 出銃者包自摸, and that payer does not gain D. One 一炮多響 adds 1 to D and adds every winner’s scoring fan to L. F and L use the scoring fan. Rates are 自摸率 100×Z/W, 食糊率 100×W/H, 出銃率 100×D/H, 平均番數 F/W, and 平均出銃番數 L/D. A zero denominator is shown as 「—」. Display uses two-decimal half-up from the raw counts: floor(100x+0.5)/100, with the count fraction beside a percent, for example 33.33%（1/3）. 平均出銃番數 is labelled 多響番數合計.

Titles remain not automatically exclusive.

- **食糊王:** every player whose 食糊 count equals the highest 食糊 count, provided that highest count is at least 1. If every 食糊 count is 0, no one receives 食糊王.
- **自摸王:** every player whose 自摸 count equals the highest 自摸 count, provided that highest count is at least 1. If every 自摸 count is 0, no one receives 自摸王.
- **出銃王:** every player whose 出銃 count equals the highest 出銃 count, provided that highest count is at least 1. If every 出銃 count is 0, no one receives 出銃王. Ties share the title, as in the demonstrated list where c and d both had 6 出銃 and both showed 出銃王.
- **大牌王:** highest unrounded F/W among players with at least 3 食糊.
- **細牌王:** lowest unrounded F/W among those same players. If fewer than two players are eligible, or every eligible average is equal, neither title is awarded.
- **冧莊王:** longest automatic 留莊 of at least 3. The count starts at 0. A dealer win, including 一炮多響 that includes the dealer, or a 流局 while 流局時過莊 is off, adds 1. 過莊 returns it to 0. A manual dealer change does not add to the record. A non-dealer 詐糊 that leaves the dealer in place adds 1 and does not add W.
- **陪跑員:** every player who holds none of 食糊王, 自摸王, 出銃王, or 大牌王. Holding 細牌王 or 冧莊王 does not prevent 陪跑員. If every player holds at least one of those four titles, no one receives 陪跑員.

The demonstrated title list is consistent with this rule. Other players’ 平均番數 were not shown, so that screen does not independently prove the 大牌王 / 細牌王 averages.

**MJLum product decision (15 November 2026).** Each radar axis is 0–100 with no extra weights. 進攻 = 100×W/H. 防守 = 100×(1−D/H). 牌力 = 100×clamp((F/W−起糊)/(滿糊−起糊), 0, 1). H = 0 shows 未有資料 for 進攻 and 防守. W = 0 or 起糊 = 滿糊 shows 未有資料 for 牌力. A missing axis is not drawn as 0.

**MJLum product decision:** the dice utility is only a roll so players can see where they start collecting tiles from the four walls (bridges) in real life. Minimum 1 die, maximum 9 dice. It does not assign the dealer or write scores. This purpose sentence is not on-screen copy from the reference; the demonstrated UI is recorded above.

**Unspecified:** fan-help content beyond the short popup recorded above. Separate money attribution for a substitute, while the playing statistics stay with that person, is decided and not yet a control.

## Sharing

The app does not share metadata or session data, including results, history, player information, settlement, or other session information. It is a simple local tool.

The second-release share-screen control for an external display is a local display connection, not sharing of metadata. Do not add result-card, profile, or settlement sharing.

## Settings

Settings follow the local reference. This is a behavior and options inventory, not a UI to copy. Defaults are recorded only when the reference states them or clearly shows a remaining selected value in a documented flow. UI language is Traditional Chinese — Hong Kong only; a language-switch setting is not implied. The app is ad-free, and that is not an optional setting.

### Rule setup

| Setting | Meaning | Default, if stated |
|---|---|---|
| 玩法名稱 | Name of this rules setup | Demonstrated default: 新玩法 |
| 人數 | Game format: 四人麻雀 or 三人麻雀 | In the demonstrated custom-setup flow, four-player remained selected. Not independently labelled as a global product default. |
| 全銃 / 半銃 | How a discard-win loss is allocated. 全銃 is the winner receiving the ordinary amount from the discarder only. Four-player and three-player 半銃 splits are in the Player count section. 包付 on a 半銃 table replaces that split for the hand. | In one demonstrated custom-setup flow, 全銃 remained selected. A later edited 五一辣辣上 configuration was used with 半銃. Not independently labelled as a global default. |
| 番數設定 (min / max) | Minimum winning fan (起糊) and capped fan (滿糊) | Not generally stated. 起糊 can go to 0. 滿糊 was moved from 8 through 10 to 13, where the control sat at its right-hand end in the reference. For 麻雀諗, 滿糊 may be set above 13 (product decision); do not invent undemonstrated rows. |
| 食糊分數 (per fan) | Editable ordinary-win amount for each fan level in range | No universal default. Depends on the chosen preset or custom edits. The demonstrated custom 3–10 table is recorded in the Fan range section; opened 辣辣上 and 半辣上 tables are recorded in the Rules, presets section. Editing one cell does not automatically recalculate later fans. |
| 自摸分數 / 自摸倍數 | Displayed self-draw total, derived from the ordinary amount × the current multiplier | Demonstrated default ×1.50. The multiplier is editable (×2.00 was used in play). |
| Jackpot 啟用 | Optional shared pool associated with drawn hands. Included in the first release as a visible option. 流局 contributions, 贏取Jackpot, and 平分Jackpot are recorded in the Jackpot section. | Off in the opened 五一辣辣上 rule setup. |
| 流局時每位玩家須付彩池 | When Jackpot is on: numeric contribution each player owes the pool on a drawn hand | The field is hidden when Jackpot is off. When first revealed, the value started at 0 and is editable. A typed 010 was used as 10. Applying the contribution in play is recorded in the Jackpot section. |
| 紀錄莊家及圈風 | Enable dealer and circle/wind progress tracking (does not change score-table amounts) | On in the opened 五一辣辣上 rule setup, and enabled in the played reference sessions. Not independently labelled as a global product default. |
| 流局時過莊 | When dealer/wind tracking is on: whether the dealer passes on a drawn hand | On in some demonstrated setups; off in another. Both states are recorded in the Dealer section. |

After configuration, the setup is confirmed. An edited-preset path may offer to cancel, use the configuration once without saving, or save it as a custom rules entry.

### In-session controls

| Control | Meaning | Default / inspected state, if stated |
|---|---|---|
| Who is dealer | Select the current dealer | No default stated (chosen by the user) |
| 重置連莊數 | Reset consecutive-dealer count when manually setting the dealer | Shown on in the inspected reference dialog; downstream count behavior was not independently tested |
| 重新開始計算圈風 | Restart circle/wind counting when manually setting the dealer | Off leaves 圈風. On sets 東圈東風 immediately and can be undone. The change does not add a 留莊 record. |
| Progress display: 圈風 / 局數 | Display choice for session progress (not a score change) | Both options exist; alternative main-table formatting is unspecified |
| History emphasis: events / scores / combined | What the ledger emphasizes | No default stated |
| History order | Ledger order, forward or reverse | No default stated |

**Unspecified:** any preference layer beyond the rule setup and the in-session display/dealer controls listed.

## External display

External-display support is a decided 麻雀諗 product requirement for the **second release**, not first-release fulfilment: 現時賽果 can be shown on a smart TV wirelessly.

The following are decided for the second release (incorporating 21 December 2026, Asia/Hong Kong product decisions):

- The plan is a **free, local wireless** connection to a smart TV, targeting the broadest practical TV coverage across iOS and Android without requiring internet on the TV.
- On **iOS / iPhone**, the chosen path is **Hybrid** (updated 22 December 2026): **TV Browser (Embedded Local LAN Web Server)** — recommended when switching apps or locking the iPhone because the browser holds the last rendered 16:9 scoreboard unchanged and auto-resumes on return — **plus AirPlay** (`螢幕鏡像輸出`), which shows unique 現時賽果 while MJLum stays in the foreground (iOS mirrors whichever app is in the foreground once MJLum moves to the background).
- On **Android**, the chosen path is **Hybrid**: tapping the in-app share-screen button presents **two choices**:
  1. **Wireless Display (Miracast-class `Presentation`)** — one-tap native wireless display via the OS route picker where both phone and TV support Miracast.
  2. **TV Browser (Embedded Local LAN Web Server)** — HTTP + WebSocket server on the phone over local Wi-Fi, protected by a **4-digit numeric PIN regenerated every time sharing starts**, limited to **1 connected TV** at a time (a 2nd TV attempting to connect is rejected while 1 TV is active), to cover Android phones without Miracast (such as Google Pixel) and TVs/boxes without Miracast (such as Google TV / Android TV with a TV browser). If the phone has no active Wi-Fi or hotspot when this choice is tapped, the app prompts in Traditional Chinese (Hong Kong): title `未連接 Wi-Fi 或熱點`, message `請先連接與電視相同的 Wi-Fi 網絡，或開啟手機熱點並讓電視連接後再試。`.
  Google Cast is **not** chosen (requires US$5 registration, hosted HTTPS receiver, and internet). Unofficial or commercial Android AirPlay senders are not fulfilment. Official wired HDMI / USB-C Presentation is not the chosen fulfilment.
- The app detects the current OS automatically. On iOS, the share-screen sheet guides the user to connect via **iOS Control Center → Screen Mirroring (`螢幕鏡像輸出`)**, after which MJLum automatically switches the TV to its unique noninteractive **現時賽果** scene (since `AVRoutePickerView` only routes AirPlay audio/`AVPlayer` media). On Android, tapping it presents the two Hybrid choices above. Share-screen is a local display connection, not sharing of metadata.
- **TV 現時賽果 layout & content (confirmed 21 December 2026):** Uses a **16:9 Left-Right 70/30 Split** with a full-width top bar:
  - **Top bar (full width):** MJLum brand mark, rules name, and hand count on the left; the 7 phone status-bar fields on the right.
  - **Left 70% — Compass Table + Unseated Players Strip:** Seated players use the **compass table arrangement** matching the MJLum table: **北** at top center, **西** at middle left, **東** at middle right (dealer highlighted with an amber border and `莊` / `連N` / `冧X` badge), **南** at bottom center, and a **center hub** showing circle/wind (`東圈南風`), active wind indicator (`東 南 西 北`), and `彩池` (when Jackpot is enabled). Each seat card displays wind label, player avatar, player name, and tabular net score. In **3-player** mode, the top **北** slot stays empty while **東 / 南 / 西** and the center hub remain in their compass positions. Directly **underneath the left 70% compass table**, a compact horizontal strip displays all **unseated / former roster players** and their net balances (when any exist).
  - **Right 30% — Vertical Spotify Now-Playing Card:** Dedicated vertical card with Spotify attribution, large uncropped unobstructed 1:1 album artwork, song title, artist, real-time progress bar/duration, and display-only `⏸` (playing) / `▶` (paused) icon. When connected with nothing playing, this right 30% zone becomes empty space without shifting the left 70% scoreboard.
  - **Temporary overlays:** Shows the **latest recorded hand summary temporarily** (banner + per-seat score deltas) when a hand is recorded, and displays a centered **dice roll (`擲骰`)** overlay with animations, total, and seat label when rolled in the app.
  - **Deferred:** TV safe-area margins, OLED burn-in handling, exact light/dark TV theme default, and overlay auto-dismiss timings remain deferred / left to later AI UI polish.
- **Idle / no active session:** When the TV is connected before a session starts, or after a session finishes while the user is on Settlement or Rules Setup, the left 70% displays an **idle / waiting screen** (`等待開局`, not the previous session's scores), while keeping the top phone status bar and right 30% Spotify panel visible.
- **Connection drop, auto-reconnect, and no-mirror safeguard:**
  - When a wireless TV connection drops mid-session, the TV resets to its default screen (where the OS permits) and the user's phone posts a **system local notification** (so the user is alerted even if the phone is locked or in another app).
- On **iOS**, because AirPlay Screen Mirroring reverts to mirroring the foreground app once MJLum leaves the foreground (and official APIs cannot programmatically terminate AirPlay), the embedded **Local LAN Web Server** avoids background mirroring by holding the last rendered scoreboard in the TV/MacBook browser. If stopping AirPlay while it stays active, the TV unique scene displays a **black background with a centered Traditional Chinese (Hong Kong) error message and a suggested solution** (for example, disconnecting AirPlay from Control Center or reopening MJLum) instead of mirroring the phone UI.
- On **iOS & Android Local LAN Web Server**, when sharing is explicitly stopped (`停止投放`), the TV browser immediately displays the **black background error / disconnected screen** (in Traditional Chinese — Hong Kong, with a suggested solution). During transient disconnects (such as switching apps, locking the iPhone, or brief Wi-Fi drops lasting **under 30 minutes**), the TV browser **holds the last rendered 16:9 scoreboard unchanged** (pausing Spotify progress drift) and **auto-reconnects without re-entering the PIN** (using a temporary session token) once the phone returns; if the disconnect lasted **30 minutes or more**, it shows the disconnected screen / requires **re-entering the PIN**.
- **Phone sleep & backgrounding:** The user's phone sleeps normally; MJLum does not force the screen to stay awake.
  - **Ideal behavior:** Keep showing and updating the designed TV screen while the phone is locked or another app is open (Android Local LAN Web Server achieves this via a persistent **foreground service** keeping the server and Spotify sync alive).
  - **Fallback when OS suspends background rendering (iOS AirPlay / Android Miracast):** Let the phone lock normally, keep showing the **last rendered scene** on the TV while suspended (accepting that live updates pause until unlocked/resumed), and **automatically reconnect / resume** when the phone wakes up. *(Real-device hardware verification of last-frame retention vs. OS blanking on lock is tracked in `docs/development.md`.)*
- **Audio routing:** MJLum does not route or take over audio; audio output remains controlled by the user and OS (acknowledging that iOS AirPlay and Android Miracast may route system audio to the TV by default at the OS level, while the Local LAN Web Server keeps audio on the phone).
- The external display shows **現時賽果** (as defined above), plus display-only Spotify now-playing info and current phone status-bar info across both iOS and Android, as recorded below. Any other page must be opened in the app to check.
- The reason is that players and the user can check the score immediately, and the developer does not need to design interaction or controls for the external display.
- The structural TV layout above (full-width top bar, left 70% compass table + unseated strip underneath, right 30% vertical Spotify card) is confirmed (21 December 2026); detailed visual polish, exact theme default, and artwork remain left to later AI design. Do not invent TV controls.

**麻雀諗 product decisions on Spotify now-playing info (25 November 2026 and 21 December 2026, Asia/Hong Kong):** showing Spotify now-playing info on the unique 現時賽果 screen is planned work for the second release across **all OSes** (both iOS and Android). This is **display-only** on the TV; playback and controls stay on the user's phone. To read Spotify metadata, the user optionally logs in and grants Spotify authorization (an explicit optional exception to the general no-account rule for this feature only), and the app provides a **Disconnect Spotify** control that clears all local tokens and cached metadata.

- **Displayed metadata fields:** uncropped, unobstructed album artwork image, required Spotify attribution/mark (per Spotify Design & Branding Guidelines), song title, artist, real-time updating duration/progress, and a noninteractive playback-state symbol modeled on the iOS Lock Screen Now Playing card: **pause symbol (`⏸`) when playing**, **play symbol (`▶`) when paused**.
- **Display states:**
  - **Not connected / disconnected:** show a Traditional Chinese (Hong Kong) message informing the user that Spotify is not connected.
  - **Authorization expired or revoked mid-game:** show a **specific "Reconnect Spotify in app" error** in Traditional Chinese (Hong Kong) (distinct from the never-connected message).
  - **Playing:** show track metadata, artwork, real-time duration, and the **pause symbol (`⏸`)** (display-only).
  - **Paused:** keep showing track metadata, artwork, duration, and the **play symbol (`▶`)** (display-only).
  - **Connected, nothing playing:** show empty space.
  - **Podcasts and ads:** display them (do not hide).
  - **Phone offline:** if Spotify is playing a locally downloaded track, show the track info and cached album art; if the track is not downloaded and the phone has no internet, show a loading animation or a Traditional Chinese (Hong Kong) error message with a suggested solution.

This is not Version 1 · Release 1 (1.0.0) scope.

The official-doc / research-backed technical path is recorded in `docs/development.md`: the official Spotify Platform is required (App Remote SDK and/or Web API currently-playing / playback-state); Apple MediaPlayer / system Now Playing cannot officially read Spotify metadata; drawing the metadata is ordinary UI on the unique-display path (or proxied over local LAN to the TV browser on Android so the TV itself needs no internet); Expo Go and the Simulator cannot host App Remote; an iPad is not an official AirPlay receiver, and a 2018+ Mac with AirPlay Receiver remains a valid official development stand-in.

**麻雀諗 product decisions on phone status-bar info and notifications (25 November 2026 and 21 December 2026, Asia/Hong Kong):**

1. **Phone status-bar info (second release, all OSes):** moved into the second release across both iOS and Android on the unique 現時賽果 screen. The displayed fields are:
   - **Time** (default **24-hour**, configurable to 12-hour in Settings)
   - **Date**
   - **Battery level & charging / Low Power Mode** (iOS-style battery indicator: percentage, charging indicator, Low Power Mode yellow state, low-battery red state)
   - **Wi-Fi status** (connected/disconnected on iOS)
   - **Network type** (Wi-Fi / Cellular / Offline)
   Exact layout and artwork remain left to later AI UI design.
2. **AirPlay notification setting (removed):** the previously planned setting for showing notifications on the AirPlay screen (from 25 November 2026) was **removed** on 21 December 2026 due to privacy. No notifications are displayed on the TV screen.

The following items remain **open / unspecified** for second-release planning (not first-release blockers):

- **External Spotify Developer Policy compliance checks:** attribution and a required link back to the content; must not offer metadata as a standalone product; prohibition on synchronizing sound recordings with visual media; prohibition on creating a “game, including trivia quizzes.” Whether a Mahjong scorekeeper TV overlay plus now-playing falls under those last two is unsettleable from the public text.
- **OS lock-screen verification for iOS AirPlay and Android Miracast:** whether the TV screen can stay rendered while the phone sleeps on iOS AirPlay (`UISceneAccessory.externalNonInteractive`) and Android Miracast (`Presentation`) without OS suspension/blanking must be verified on real hardware in a development build.
- **Visual styling details** of the confirmed TV layout (exact theme default, overlay auto-dismiss timings, and final artwork polish remain deferred to later AI UI design).

The local reference does not demonstrate live external-display behavior. The share-screen flow, Hybrid Android + AirPlay iOS model, 現時賽果-only rule, display-only Spotify now-playing info, and phone status-bar info above remain the decided 麻雀諗 display model for the second release. Technical detail and hardware coverage boundaries are in `docs/development.md`.

**麻雀諗 product note (25 November 2026, Asia/Hong Kong), for later planning:** only YouTube is fine to share the AirPlay screen with 現時賽果. Netflix and Disney+ are not planned. He may split the AirPlay screen into two: one side shows 現時賽果, the other shows YouTube, so people can watch video or play an MV on the AirPlay screen during the game for background music or noise.

This is later planning, not AirPlay / second-release fulfilment, and not Version 1 · Release 1 (1.0.0) work. It does not cancel or move the second-release Spotify now-playing info or phone status-bar info.

Recording that he may split the screen is a planning note, not a decided layout. Exact split (which side, sizes, whether both are always visible), whether this uses the official unique-scene path or some other display mode, Android behaviour, accounts versus the recorded local-only / no-account rule, and any implementation path remain unspecified and must not be invented. This note does not invent a split-screen layout, control placement, or a “scores on one side, player on the other” design that claims to satisfy YouTube’s rules and the noninteractive unique-scene model at the same time.

The following official-doc / policy tensions are still **open** (do not invent a yes or no):

- Official docs do not describe placing a YouTube IFrame / YTPlayerView on the unique noninteractive AirPlay 現時賽果 scene.
- YouTube Developer Policies prohibit modifying, building upon, or blocking any portion of a YouTube player, separating audio and video, and playing from a background player (a player not displayed on the screen the user is viewing).
- Required Minimum Functionality forbids overlays or other visual elements in front of any part of the player, including controls, and requires a player with controls to be large enough to show them fully.
- The unique scene is documented as noninteractive. For the second release it is recorded as 現時賽果-only, plus display-only Spotify now-playing info and phone status-bar info. YouTube on that screen remains later planning.

Technical context is in `docs/development.md`.


## Unanswered questions

These decisions are still open and should be specified before implementation is treated as complete. The first release still includes the corresponding options and categories; the gaps below are missing formulas or flows, not a decision to omit the feature.

Resolved, 14 November 2026, and recorded in the sections above (kept here only as a pointer):

- Four-player 半銃 rounding when F is not divisible by 4 uses decimals and does not integer-round.
- 詐糊 with 詐糊賠位自摸 on, including a confirmed settlement and a dealer 過莊.
- 出銃者包自摸 and 出銃者包輸 confirmed four-player settlements.
- Jackpot 流局 contribution, 贏取Jackpot, and 平分Jackpot (all-four split).
- 起糊 can go to 0; 自摸倍數 is editable; decimal display to two places was shown.
- 流局時過莊 off: 莊 and 圈風 stay put, and 冧X increments.
- Opened 半辣上 tables (3番4, 二五雞, 五一, 一二蚊 including 0起/13滿) and further 3番4辣辣上 rows.
- Demonstrated three-player 3番4辣辣上 全銃 ×1.33 rows and hands.
- Dice UI and 1–9 limits; 番數? full text; statistics fields including 平均番數 and rates.
- Statistic formulas, denominators, two-decimal half-up display, 一炮多響 aggregation, and 冧莊王 (15 November 2026).
- 新牌局 reuse switches prefill the next session and do not block it. Both on keeps people, seats, and rules. Players only returns to 玩法設定 with those people. Rules only opens empty seats with the same rules. Both off opens 玩法設定 with empty seats. Scores, statistics, history, 連莊, and 圈風 reset. A non-zero Jackpot pool must be allocated or the old session kept; it is not carried silently. A change of seat count asks who sits, and anyone not chosen stays a reserve (15 November 2026).
- Settlement transfer-choice is not needed (麻雀諗 product decision).
- Second-release wireless TV decisions (21–22 December 2026): Hybrid architecture on both **iOS** (Local LAN Web Server TV/MacBook browser — used separately with AirPlay Screen Mirroring off — holding the last rendered scoreboard when switching apps with live updates such as battery, clock, network, and Spotify paused until returning to MJLum within 30 minutes, plus AirPlay `螢幕鏡像輸出` while MJLum stays in foreground; iOS Spotify OAuth anchored to the phone `.windowApplication` window) and **Android** (two explicit choices: Miracast `Presentation` or embedded Local LAN Web Server with persistent foreground service). Shared LAN rules: 4-digit PIN regenerated each share, 1 TV limit rejecting a 2nd TV, Traditional Chinese HK no-Wi-Fi/hotspot prompt, last rendered scoreboard held unchanged during transient disconnects under 30 minutes with token auto-reconnect, black error screen on explicit stop, PIN re-entry at 30+ minutes; Google Cast not chosen. Confirmed 16:9 TV Layout A (full-width top bar with session info left and 7 phone status-bar fields right; left 70% compass table with 北 top / 西 left / 東 right / 南 bottom + center wind/pool hub, empty 北 slot in 3-player, plus compact unseated-players strip directly underneath left 70%; right 30% vertical Spotify card that turns to empty space without shifting scores when nothing plays); temporary latest-hand summary and live dice roll animations + results (safe area and OLED burn-in deferred); idle/waiting TV screen on left 70% when no session is open; phone posts a **system local notification** on drop; iOS AirPlay no-mirror fallback shows a black background with a centered Traditional Chinese (Hong Kong) error message and suggested solution; phone sleeps normally; MJLum does not route audio; cross-OS display-only Spotify now-playing (optional Spotify login + Disconnect control; uncropped album artwork + Spotify branding attribution, song title, artist, real-time duration, iOS-style noninteractive `⏸`/`▶` status symbol; not-connected message, specific "Reconnect Spotify in app" error on token expiry/revocation, empty space when nothing playing, podcasts/ads shown, offline downloaded tracks via App Remote or loading/error with suggested fix); cross-OS phone status-bar info (24-hour default time configurable in Settings, date, iOS-style battery/charging/Low Power Mode indicator, Wi-Fi status, network type); AirPlay notification setting removed for privacy.

The technical approach for building the iOS and Android apps is Expo plus libraries. Details are in [`docs/development.md`](development.md).

Still open:

1. External Spotify Developer Policy compliance checks for second-release now-playing info (attribution/link-back, no standalone metadata product, synchronizing sound recordings with visual media, and “game, including trivia quizzes,” the last two unsettleable from the public text).
2. Real-device verification of phone sleep/lock behavior on iOS AirPlay (`UISceneAccessory.externalNonInteractive`) and Android Miracast (`Presentation`), plus final styling details (TV theme default, overlay timings, artwork polish) for the confirmed TV layout.
3. The still-open official-doc and player-policy tensions for the later-planning YouTube AirPlay-screen note, recorded in the External display section and in `docs/development.md`: official docs do not describe placing a YouTube IFrame / YTPlayerView on the unique noninteractive AirPlay 現時賽果 scene; YouTube Developer Policies (modifying, building upon, or blocking any portion of a player; separating audio and video; background players); Required Minimum Functionality (no overlays in front of any part of the player, including controls; a player with controls must be large enough to show them fully); and the unique scene being noninteractive and recorded for the second release as 現時賽果-only plus Spotify now-playing info and phone status-bar info. Exact split, display mode, Android, accounts versus local-only, and any implementation path also remain unspecified. Do not invent a layout that claims to satisfy both.

This list can grow as product decisions are made. New decided rules should be added to the sections above and removed from this still-open list.
