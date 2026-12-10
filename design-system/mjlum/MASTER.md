# MJLum design system

This specification documents the implemented Apple iOS System & Liquid Glass design language for the physical-table mobile and iPadOS app. Product rules follow [the scoring guide](../../docs/guide.md); interface changes preserve scoring formulas.

## Direction

Apple iOS 26/27 System & Liquid Glass design with a light theme (`#F2F2F7` grouped canvas, borderless `#FFFFFF` elevated cards), one-handed physical-table ergonomics, responsive phone and landscape iPadOS layouts (`useIPadLayout`), and a Traditional Chinese (Hong Kong) interface. Interactive navigation chrome, capsule buttons, selection chips, numeric keypad keys, avatar picker tiles, selectable revision rows, and table tool tiles use native Liquid Glass (`expo-glass-effect`) via `GlassSurface`, `GlassPillButton`, `GlassBackButton`, and `GlassChip` with automatic high-contrast fallback when system Reduce Transparency is enabled. Avoid decorative animation and raw system emoji UI (the 18 built-in SVG animal logos are used strictly as player avatars).

## Colors

Defined as `palette` in [theme.ts](../../app/src/constants/theme.ts):

- **Primary / action focus:** `#007AFF` (white text on primary fill)
- **Canvas & surfaces:** grouped background `#F2F2F7`, elevated card surface `#FFFFFF`
- **Text:** primary ink `#000000`, secondary text `#6C6C70`, tertiary text `#AEAEB2`
- **Fills & separators:** subtle fill `rgba(120, 120, 128, 0.12)`, strong fill `#E5E5EA`, separator `rgba(60, 60, 67, 0.14)`, selected tint `rgba(0, 122, 255, 0.12)`
- **Semantic status:** positive `#248A3D` / switch `#34C759` / tint `rgba(52, 199, 89, 0.14)`, negative `#D70015` / destructive `#FF3B30` / tint `rgba(255, 59, 48, 0.12)`, warning/dealer orange `#FF9500` / `#C96A00` / tint `rgba(255, 149, 0, 0.14)`, indigo `#5856D6`, gray tile `#8E8E93`. Pair positive and negative colors with signs or text.

## Typography and spacing

Use platform system sans-serif (`system-ui` / `ui-rounded` / `ui-monospace` on iOS) with Hong Kong Traditional Chinese support, tabular numbers, and system font scaling. Spacing scale (`Spacing`): `4`, `8`, `16`, `24`, `32`; max content width (`MaxContentWidth`): `800` on phones/portrait, expanding cleanly to two-column landscape layouts on iPadOS (`useIPadLayout`). Action buttons (`Action`) use uniform capsule sizing (`minHeight: 48`, compact/standard pill heights) and display full labels without truncation (`numberOfLines` never clips short titles). Touch targets remain at least 48pt.

## Interactions

- **Navigation:** Floating drag-to-swap Liquid Glass `SessionTabBar` switches between Table (`牌桌`), History (`記錄`), Settlement (`找數`), and Statistics (`統計`). The Home screen (`/`) uses a fixed non-scrolling layout (`index.tsx`).
- **Setup:** Rule editing places player count (`四人麻雀` / `三人麻雀`) and payment mode (`全銃` / `半銃`) side by side in matching rows, uses native Switch controls, shares one dual-handle slider (`FanRange`) with accessible increment/decrement actions and a navigation swipe-back guard, and supports an editable fan table. Player seating (`/session/seat`) includes the unique 18-animal `PlayerLogoPicker` and a `選擇玩法` Liquid Glass pill button to switch rules directly even after rules were previously set.
- **Session popups & utilities:** Modal tools (`食糊記分`, `換人`, `莊家設定`, `牌局設定`, `調分`, `玩家管理`, `修改記錄`, `牌局管理`, and `牌桌工具`) use grouped section cards, live previews, and responsive two-column iPad layouts (`MODAL_SUPPORTED_ORIENTATIONS`). Amount inputs open a Liquid Glass numeric keypad (`NumberField`) with Done, Cancel, Delete, decimals, and exact fractions. `LedgerTable` fills card width and scrolls rows internally with pinned headers. `ShareResults` resizes dynamically to match each active exported card height.

## Accessibility

Expose control semantics, accessible names, localized accessibility language (`zh-Hant-HK`), and selected/disabled states. Share a single module-level `useSyncExternalStore` listener for `AccessibilityInfo.isReduceTransparencyEnabled()` / `reduceTransparencyChanged` inside `glass-surface.tsx` so all glass controls stay synchronized and fall back cleanly in Reduce Transparency mode. Functional dice animation respects reduced-motion preferences. Action icons use Lucide SVG. The delivered theme is light; dark mode tokens exist in `theme.ts` as palette definitions and are not claimed as a complete dark UI.

## Brand icon

Use an original rounded red-dragon Mahjong tile mascot with a white face, navy outline and smile, and dark-green tile base. The app icon has a solid navy background; Home and the splash screen use the transparent mascot. The vector source is `app/src/constants/brand.ts`. Run `npm run generate:brand` from `app` to export iOS, Android, web, and splash assets.
