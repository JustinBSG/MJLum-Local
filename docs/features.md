# Implemented interface features

The current version is **Version 1 · Release 1 (1.4.0)**. See the [release record](releases/v1.4.0.md) for this update and [v1.0.0](releases/v1.0.0.md) for the first release.

Product behavior follows [guide.md](guide.md); visual design follows [MASTER.md](../design-system/mjlum/MASTER.md).

- **Session setup:** choose rules (with side-by-side `四人麻雀` / `三人麻雀` and `全銃` / `半銃` rows when editing), edit the fan table and switches, seat players with unique animal logos (`PlayerLogoPicker`), switch rules directly from the seating screen via the `選擇玩法` Liquid Glass pill button even after rules were previously configured, and select the starting dealer.
- **Table and navigation:** compass score cards, dealer indicators, win and drawn-hand actions, top shortcut row (`換人`, `莊家設定`, `新牌局`, `未入座`), drag-to-swap `SessionTabBar` (`牌桌`, `記錄`, `找數`, `統計`), and responsive phone and landscape iPadOS layouts. Other tools open from the More menu or iPad control rail.
- **Unseated players:** separate cards show each reserve player's avatar, name, status, and accumulated balance, preserving signs and score colors.
- **Grouped-card session tools:** `食糊記分`, `換人` (with unique reserve logo selection), `莊家設定` (dealer selection, consecutive-dealer streak / circle-wind reset toggles, and live preview), `牌局設定`, `調分`, `玩家管理` (with unique avatar changing), `修改記錄`, `牌局管理`, and `牌桌工具` (`牌局與玩家` and `記錄與工具` tile sections) open in responsive modal cards with live previews, validation, and two-column iPad landscape layouts.
- **Share results:** horizontal carousel (`分享賽果`) with synchronized animated page dots, dynamic height resizing per card image, and PNG capture/export.
- **Dice:** roll one to nine dice with a short animation, then show individual faces, the total, and the direction. Repeated rolls and count changes are disabled during animation; leaving the panel cleans it up. Reduced-motion mode shows the result immediately. The existing random-number and direction algorithms are preserved.
- **Win entry:** choose winners, select from the full configured minimum-to-cap fan range, choose self-draw or the discarder, configure special rules (`詐糊`, `例牌`, `一炮多響`, `包自摸`, `包輸`), and confirm the live preview.
- **History and ledger:** full-width event, score, and combined ledger tables virtualized with `FlatList` scroll internally with pinned player headers (`詳細記錄`), and the archived sessions screen (`牌局紀錄`) virtualizes tappable summary cards alongside a full-height ledger detail pane.
- **Rule limits:** minimum and capped fan values share one dual-handle slider.
- **Draw confirmation:** a modal appears over the current table. Cancelling leaves the session unchanged.
- **Home:** fixed non-scrolling home screen layout (`index.tsx`) to continue the current session or confirm clearing it and starting another, while retaining other saved sessions.
- **Settlement:** player net balances and unallocated pool status.
- **Statistics:** existing counts, rates, and titles with multi-card expansion and independent two-column iPad landscape columns; interface changes do not introduce new formulas.
- **Numeric input:** Done, Cancel, Delete, decimals, and exact fractions, with existing validation retained.
- **Apple Liquid Glass & button ergonomics:** native interactive Liquid Glass surfaces (`GlassSurface`, `GlassPillButton`, `GlassBackButton`, `GlassChip`) across navigation chrome, buttons, selection chips, keypad keys, avatar picker tiles, selectable revision rows, and tool tiles backed by a shared reduced-transparency store (`useSyncExternalStore`), paired with uniform capsule `Action` sizing that displays full labels without truncation.
- **Startup:** the Mahjong mascot and a table-preparation message (正在準備牌桌) remain visible while the local database initializes. Expo Go displays the shared in-app loading screen; verify the complete native splash behavior in a standalone release build.
