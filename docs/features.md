# Implemented interface features

The current version is **Version 1 · Release 1 (1.3.0)**. See the [release record](releases/v1.3.0.md) for this update and [v1.0.0](releases/v1.0.0.md) for the first release.

Product behavior follows [guide.md](guide.md); visual design follows [MASTER.md](../design-system/mjlum/MASTER.md).

- **Session setup:** choose rules, edit the fan table and switches, seat players with unique animal logos (`PlayerLogoPicker`), and select the starting dealer.
- **Table and navigation:** compass score cards, dealer indicators, win and drawn-hand actions, drag-to-swap `SessionTabBar` (`牌桌`, `記錄`, `找數`, `統計`), and responsive phone and landscape iPadOS layouts. Other tools open from the More menu or iPad control rail.
- **Unseated players:** separate cards show each reserve player's avatar, name, status, and accumulated balance, preserving signs and score colors.
- **Grouped-card session tools:** `食糊記分`, `換人` (with unique reserve logo selection), `牌局設定`, `調分`, `玩家管理` (with unique avatar changing), `修改記錄`, and `牌局管理` open in responsive modal cards with live previews, validation, and two-column iPad landscape layouts.
- **Share results:** horizontal carousel (`分享賽果`) with synchronized animated page dots, dynamic height resizing per card image, and PNG capture/export.
- **Dice:** roll one to nine dice with a short animation, then show individual faces, the total, and the direction. Repeated rolls and count changes are disabled during animation; leaving the panel cleans it up. Reduced-motion mode shows the result immediately. The existing random-number and direction algorithms are preserved.
- **Win entry:** choose winners, select from the full configured minimum-to-cap fan range, choose self-draw or the discarder, configure special rules (`詐糊`, `例牌`, `一炮多響`, `包自摸`, `包輸`), and confirm the live preview.
- **History and ledger:** full-width event, score, and combined ledger tables scroll internally with pinned player headers (`詳細記錄`), and the archived sessions screen (`牌局紀錄`) presents tappable summary cards alongside a full-height ledger detail pane.
- **Rule limits:** minimum and capped fan values share one dual-handle slider.
- **Draw confirmation:** a modal appears over the current table. Cancelling leaves the session unchanged.
- **Home:** continue the current session or confirm clearing it and starting another, while retaining other saved sessions.
- **Settlement:** player net balances and unallocated pool status.
- **Statistics:** existing counts, rates, titles, and radar charts; interface changes do not introduce new formulas.
- **Numeric input:** Done, Cancel, Delete, decimals, and exact fractions, with existing validation retained.
- **Startup:** the Mahjong mascot and a table-preparation message (正在準備牌桌) remain visible while the local database initializes. Expo Go displays the shared in-app loading screen; verify the complete native splash behavior in a standalone release build.
