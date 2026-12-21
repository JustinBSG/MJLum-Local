# MJLum — tv-display (Version 1 · Release 2)

Visual and structural specification for the confirmed **16:9 Layout A v2** wireless TV display (`src/tv/render-tv-html.ts` and `src/components/tv-scene.tsx`).

## Layout structure (16:9 Left-Right 70/30 Split)

- **Full-width top bar:**
  - **Left:** MJLum red-dragon tile mark (`mahjongMark`), `麻雀諗`, active rules + payment mode chip (e.g., `五一辣辣上 · 全銃`), and hand-count chip (`第 N 手`). Hidden during Idle (`等待開局`).
  - **Right (7 phone status-bar fields):** HK Chinese date (`12月21日 週一`), time (`24h` default `22:28`, configurable to `12h` in Settings), network type tag (`Wi-Fi` / `流動數據` / `離線`), Wi-Fi icon (dimmed when disconnected), and iOS-style battery pill (percentage, green with bolt when charging, yellow in Low Power Mode, red when `<= 20%`).
- **Left 70% — Compass Table + Unseated Players Strip:**
  - Matches the MJLum iPad table compass arrangement: **北** at top center, **西** at middle left, **東** at middle right, **南** at bottom center.
  - **Center hub:** circle/wind label (`東圈南風`), active wind pills (`東 南 西 北`), and `彩池` badge when Jackpot is enabled.
  - **Seat card:** wind label, built-in animal SVG avatar (or initial fallback), player name, tabular signed score (`+` green / `-` red), dealer amber border with `莊` / `連N` / `冧X` badge, and temporary latest-hand delta pill.
  - **3-player mode:** hides the top **北** seat (`visibility: hidden`) while keeping **東 / 南 / 西** and the center hub in their compass positions.
  - **Unseated players strip (`未入座玩家`):** sits directly underneath the left 70% compass table whenever unseated/former players exist, displaying compact horizontal pills with mini avatar, name, and net balance.
- **Right 30% — Vertical Spotify Now-Playing Card (display-only):**
  - Spotify circular SVG mark + `Spotify` label (for Spotify Design & Branding compliance) + waveform indicator (paused flat state when paused).
  - Large uncropped, unobstructed 1:1 album artwork (no text or overlays on top). On Android Local LAN mode, served via local data URI or phone proxy `/api/artwork?token=...` so the TV never needs internet.
  - Song title, artist, real-time locally ticking progress bar (`0:00` / `-0:00`), and noninteractive iOS Lock Screen status glyph (**`⏸` when playing**, **`▶` when paused**).
  - Displays podcasts and ads without hiding them.
  - Clean borderless empty space when connected with nothing playing (preserving the left 70% layout).
  - Traditional Chinese (Hong Kong) message states for not connected (`尚未連接 Spotify`), expired/revoked mid-game (`Spotify 連線已過期…`), phone offline loading spinner, and offline uncached error with suggested fix.

## All 5 TV scenes & states

1. **Active Game (`現時賽果`):** Top bar + 70% compass table (4P or 3P) + unseated strip + 30% Spotify card.
2. **Temporary Overlays:**
   - **Latest hand (`最新一手`):** bottom summary banner + per-seat score deltas shown for 8 seconds after a win or draw is confirmed.
   - **Dice roll (`擲骰`):** centered overlay showing animated tumbling dice (`1` and `4` red pips), total, and seat label (`自家` / `下家` / `對家` / `上家`), auto-hiding 6 seconds after stopping or when the dice dialog closes.
3. **Idle / Waiting (`等待開局`):** Shown on the left 70% whenever no session is open or the phone is outside the active table view (Home, Settlement, Rules, History), while keeping the top phone status bar and right 30% Spotify panel live.
4. **Black Error / Disconnected Screen:** Solid `#000000` background with centered Traditional Chinese (Hong Kong) error title and suggested fix (iOS AirPlay no-mirror safeguard + Android Local LAN disconnect).
5. **Android Local LAN PIN Entry:** Full-screen dark prompt requesting the fresh 4-digit numeric PIN (`請輸入手機顯示的 4 位數驗證碼`), displaying single-TV occupied rejection (`409`) or 30-minute token expiry notices.

## Themes

- Supports **Dark** (`#0B1120` background, default for living-room TV viewing) and **Light** (`#F1F5F9` / `#FFFFFF`, matching the mobile/iPad theme), selectable in `電視投放` settings.
- TV safe-area margins and OLED burn-in mitigation remain deferred.
