# MJLum UI implementation · Version 1 / Release 2

Visual design follows [MASTER.md](MASTER.md). Functionality and scoring follow [features.md](../../docs/features.md) and [guide.md](../../docs/guide.md). The current release baseline is `v1.5.0`.

## Screen mapping

- `/`: fixed non-scrolling Home screen to start or continue a session, confirm clearing the current session and starting another, choose rules, and open saved sessions.
- `/history`: archived session history (`牌局紀錄`) with virtualized (`FlatList`) tappable summary cards and a full-height internal-scroll ledger detail pane.
- `/rules/hong-kong` → `/rules/edit`: presets/custom rules, side-by-side player-count (`四人麻雀` / `三人麻雀`) and payment-mode (`全銃` / `半銃`) choice rows, dual-handle fan slider (`FanRange` with navigation swipe-back guard), editable score table, switches, and save/discard dialogs.
- `/session/seat`: player names, unique 18-animal `PlayerLogoPicker`, `選擇玩法` Liquid Glass pill button for switching rules after initial setup, and explicit starting-dealer selection.
- `/session`: internal panel state switching between Table (`牌桌`), History (`記錄`), Settlement (`找數`), and Statistics (`統計`) via the floating drag-to-swap `SessionTabBar` (`?view=` routes are not used), with responsive phone and two-column landscape iPadOS layouts (`useIPadLayout`).
- **Unified session modal host:** grouped-card popups for Win Entry (`食糊記分`), Substitution (`換人`), Dealer Settings (`莊家設定`), Session Rules (`牌局設定`), Score Adjustment (`調分`), Player Roster (`玩家管理`), Record Revision (`修改記錄`), Session Management (`牌局管理`), Table Tools (`牌桌工具`), Dice (`擲骰`), Share Results (`分享賽果` with dynamic height resizing), Wireless TV Display (`電視投放`), and draw/undo confirmations.
- **Wireless TV Display (Version 1 · Release 2, `pages/tv-display.md`):** self-contained 16:9 Layout A v2 rendered natively on iOS AirPlay (`WKWebView`), Android Miracast (`Presentation` `WebView`), and Android Local LAN TV Browser (HTTP + WebSocket server), plus in-app live preview.

## Shared components and constants

- **Components (`app/src/components/`):** `glass-surface.tsx` (native Liquid Glass `GlassSurface`, `GlassPillButton`, `GlassBackButton`, and shared `useSyncExternalStore` reduced-transparency/reduced-motion stores), `icons.ts` (46 direct Lucide icon subpath exports), `table-ui.tsx` (uniform full-label capsule `Action`, `GroupedCard`, `MenuRow`), `session-popups.tsx` (grouped-card session popups and `GlassChip`), `player-avatar.tsx` (`PlayerAvatar` and `PlayerLogoPicker`), `session-tab-bar.tsx` (drag-to-swap floating Liquid Glass tab bar via RN `Animated` + `PanResponder`), `ledger-table.tsx` (full-width `FlatList`-virtualized ledger with pinned headers), `share-results.tsx` (carousel with animated dots and dynamic card height), `tv-scene.tsx` (16:9 React Native `TvScenePreview`), `tv-share-popup.tsx` (`TvSharePopup` for iOS AirPlay, Android Hybrid Miracast + Local LAN PIN, Spotify OAuth/Disconnect, time-format/theme settings), `number-field.tsx` (Liquid Glass numeric keypad), `fan-range.tsx`, `dice-roller.tsx`, `brand-mark.tsx`, and `loading-screen.tsx`.
- **TV module (`app/src/tv/`):** `tv-display-context.tsx` (`TvDisplayProvider` / `useTvDisplay`), `render-tv-html.ts` (zero-CDN 16:9 Layout A HTML renderer with LAN PIN/WS client), `snapshot.ts`, `lan-session.ts`, `spotify-logic.ts`, `spotify-client.ts`, `phone-status-logic.ts`, `use-phone-status.ts`, `notifications.ts`, and SQLite v5 / web settings repositories (`settings-repository*.ts`).
- **Constants (`app/src/constants/`):** `theme.ts` (iOS system palette and spacing tokens), `brand.ts` (original red-dragon Mahjong mascot vector source), and `player-logos.ts` (18 face-forward SVG animal avatars).

Action icons use Lucide SVG; the Mahjong brand icon is original vector artwork. Production targets are iOS, iPadOS, and Android with local SQLite storage; the web version is a preview with an in-memory database. Both light and dark appearance modes (`跟隨系統` / `淺色` / `深色`) are supported.

Dependencies are pinned in `app/package-lock.json`. `@resvg/resvg-js` is a development dependency for brand-asset export, not an app native module. The in-app loading screen works in Expo Go; verify the native splash in a standalone installation.
