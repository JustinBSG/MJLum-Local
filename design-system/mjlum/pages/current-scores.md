# MJLum — current-scores

Overrides to ../MASTER.md for the physical-table Expo / React Native app.

- Keep Apple iOS System & Liquid Glass styling: 4/8-point spacing, iOS blue primary `#007AFF` with white CTA text, grouped canvas `#F2F2F7`, elevated `#FFFFFF` surfaces.
- Palette tokens: ink `#000000`, secondary `#6C6C70`, hairline separator `rgba(60, 60, 67, 0.14)`, selected `rgba(0, 122, 255, 0.12)`. Positive `#248A3D`, negative `#D70015`, always show signs or text.
- Use platform sans-serif (`system-ui` / `ui-rounded` / `ui-monospace`) with Hong Kong Traditional Chinese fallback, tabular numbers, and system font scaling.
- Mobile and landscape iPadOS physical-table tool layout, not FAQ/marketing layout. No search requirement for a four-person scoreboard.
- Touch controls >= 48pt, uniform full-label capsule `Action` buttons without truncation, explicit selected/disabled states, safe areas, and responsive phone/iPad layouts.
- Native Liquid Glass (`GlassSurface`, `GlassPillButton`, `GlassBackButton`, `GlassChip`) on buttons, chips, keypad, avatar tiles, and navigation chrome with automatic reduced-transparency fallback; Lucide SVG icons and 18 built-in SVG animal player avatars (no raw emoji chrome or decorative animation). Dice rolling respects reduced-motion preferences.
- Traditional Chinese (Hong Kong) UI only; use the pool label 彩池 for Jackpot UI.
- Product source: docs/guide.md as designated by docs/README.md. docs/product.md links to that guide; docs/features.md records the implemented Version 1 / Release 1 UI.
- Keep existing exact-score engine, local repositories, player attribution and statistics formulas. Settlement shows non-zero roster balances and unallocated pool; no transfer calculation or payment tracking.
