# MJLum App

Version 1 · Release 2: app version `1.5.0`, iOS build `10`, Android version code `10`, and Expo extra release `2`. See the [release record](../docs/releases/v1.5.0.md).

## Environment and development

Use Node.js 22.13+ within 22.x or 24.3+ within 24.x, with npm. Dependency versions are pinned in `package-lock.json`. The app uses Expo SDK 58, React Native 0.88, Expo Router, and SQLite.

Run from this directory:

```powershell
npm ci
npx expo start --go --lan
```

Connect the phone and computer to the same Wi-Fi network, then scan the terminal QR code with Expo Go. Keep the terminal running while testing. If the interface looks outdated, first update the relevant Git branch, then run:

```powershell
npx expo start --go --lan --clear
```

## Standalone installation and development builds

Follow the [standalone installation guide](../docs/deployment.md) for Android APKs, free iPhone installation with Xcode Personal Team and seven-day signing renewal, EAS/TestFlight distribution, offline checks, and Xcode/Developer Mode troubleshooting. A standalone installation runs without Expo Go, Metro, or a computer on the same Wi-Fi network.

Native wireless TV display (`modules/mjlum-tv-display/`) cannot run in Expo Go. Build a development client after prebuild:

```powershell
npx expo prebuild
eas build --profile development --platform android
eas build --profile development --platform ios
```

For optional Spotify now-playing metadata, set `EXPO_PUBLIC_SPOTIFY_CLIENT_ID` (or enter it in the in-app `電視投放` popup). Redirect URI: `mjlum://spotify-callback`.

## Validation

```powershell
npm run lint
npx tsc --noEmit
npm test
```

## Source code and data

- `src/app/`: Expo Router screens. The table, scoring, history, settlement, and statistics share internal panels under `/session`.
- `src/session/`, `src/score/`, `src/rules/`: session state, exact-score arithmetic, and scoring rules.
- `src/storage/`: local SQLite storage on iOS and Android (schema v5 including `app_settings`).
- `src/tv/`: Version 1 · Release 2 wireless TV display logic, LAN PIN/session state machine, Spotify PKCE OAuth and display-only client, phone status-bar telemetry, self-contained 16:9 HTML renderer (`render-tv-html.ts`), notifications, and `TvDisplayProvider`.
- `modules/mjlum-tv-display/`: local Expo native module for iOS Hybrid display (`UISceneAccessory.externalNonInteractive` AirPlay `WKWebView` external scene + embedded `Network.NWListener` Local LAN HTTP/WebSocket server) and Android Hybrid display (Miracast `Presentation` + embedded Local LAN HTTP/WebSocket server & foreground service).
- `plugins/with-tv-display.js`: Expo config plugin registering iOS external display scene manifest, `spotify` query scheme, LAN usage text, and Android foreground service permissions.
- `src/components/`: Apple Liquid Glass controls (`glass-surface.tsx`), grouped-card session popups (`session-popups.tsx`), animal avatars and unique logo picker (`player-avatar.tsx`), drag-to-swap `SessionTabBar` (`session-tab-bar.tsx`), share result cards (`share-results.tsx`), TV preview and share popup (`tv-scene.tsx`, `tv-share-popup.tsx`), tables (`ledger-table.tsx`), numeric keypad (`number-field.tsx`), dual-handle slider (`fan-range.tsx`), dice animation (`dice-roller.tsx`), loading screen (`loading-screen.tsx`), and uniform full-label buttons (`table-ui.tsx`).
- `src/constants/`: `theme.ts` system palette and layout tokens, `brand.ts` mascot SVG source, and `player-logos.ts` 18 built-in animal SVG avatars.
- The web version uses an in-memory database for previews. Refreshing it clears that preview's data.

## Brand assets

After editing `src/constants/brand.ts`, run `npm run generate:brand` to generate the app icon, Android adaptive icons, splash artwork, and favicon. The export tool is a development dependency.

Expo Go supports interface testing and the in-app loading screen. Verify the native splash screen and home-screen icon in a standalone build. Native compilation, signing, and store distribution are separate release steps; pushing `main` does not create or upload installers.
