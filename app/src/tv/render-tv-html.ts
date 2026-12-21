import { mahjongMark } from '../constants/brand.ts';
import type { TvDisplayPayload } from './types.ts';

export function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function serializeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

const DEFAULT_INITIAL_PAYLOAD: TvDisplayPayload = {
  version: 1,
  updatedAtMs: 0,
  scene: 'idle',
  theme: 'dark',
  error: null,
  session: null,
  latestHand: null,
  dice: null,
  spotify: {
    status: 'disconnected',
    isPlaying: false,
    updatedAtMs: 0,
    message: '尚未連接 Spotify',
  },
  phoneStatus: {
    timeText: '--:--',
    dateText: '',
    timeFormat: '24h',
    batteryPercent: null,
    isCharging: false,
    isLowPowerMode: false,
    isLowBattery: false,
    wifiConnected: false,
    networkType: 'offline',
  },
};

const SPOTIFY_SVG =
  '<svg viewBox="0 0 24 24" class="sp-logo" aria-hidden="true">' +
  '<circle cx="12" cy="12" r="11" fill="#1db954"/>' +
  '<path d="M6.8 9.7c3.3-1 7.2-.8 10.2.8" fill="none" stroke="#0b1120" stroke-width="1.8" stroke-linecap="round"/>' +
  '<path d="M7.6 13.0c2.7-.8 5.9-.6 8.4.7" fill="none" stroke="#0b1120" stroke-width="1.6" stroke-linecap="round"/>' +
  '<path d="M8.5 16.0c2.1-.6 4.6-.4 6.6.6" fill="none" stroke="#0b1120" stroke-width="1.4" stroke-linecap="round"/>' +
  '</svg>';

/**
 * Generates a fully self-contained 16:9 HTML document for the confirmed MJLum TV Layout A v2.
 * Zero external CDNs, scripts, or fonts are loaded.
 */
export function buildTvHtmlDocument(
  initialPayload: TvDisplayPayload = DEFAULT_INITIAL_PAYLOAD,
  options: { lanMode?: boolean } = {},
): string {
  const lanMode = Boolean(options.lanMode);
  const initialJson = serializeJsonForScript(initialPayload);
  const safeTitle = escapeHtml(
    initialPayload.error?.title ?? '電視畫面已中斷',
  );
  const safeSuggestion = escapeHtml(
    initialPayload.error?.suggestion ??
      '請檢查手機與電視的連線狀態，或重新開啟麻雀諗以恢復「現時賽果」畫面。',
  );
  const initialRulesText = initialPayload.session
    ? escapeHtml(`${initialPayload.session.rulesName} · ${initialPayload.session.paymentLabel}`)
    : '';
  const initialHandsText = initialPayload.session
    ? escapeHtml(`第 ${initialPayload.session.handCount} 手`)
    : '';
  const initialThemeClass = initialPayload.theme === 'light' ? ' theme-light' : '';

  return `<!DOCTYPE html>
<html lang="zh-Hant-HK">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>麻雀諗 現時賽果</title>
<style>
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #0b1120;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "PingFang HK", "Noto Sans TC", "Microsoft JhengHei", system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }
  .tv-screen {
    --tv-bg: #0b1120;
    --tv-board-bg: #10182b;
    --tv-surface: #16213a;
    --tv-surface-2: #1e2c4a;
    --tv-border: rgba(148, 163, 184, 0.18);
    --tv-border-strong: rgba(148, 163, 184, 0.34);
    --tv-text: #f8fafc;
    --tv-muted: #94a3b8;
    --tv-accent: #2563eb;
    --tv-dealer-bg: rgba(245, 158, 11, 0.16);
    --tv-dealer-border: #f59e0b;
    --tv-dealer-text: #fbbf24;
    --tv-pos: #4ade80;
    --tv-neg: #f87171;
    --tv-pool-bg: rgba(250, 204, 21, 0.14);
    --tv-pool-text: #fde047;
    --tv-pill-bg: rgba(148, 163, 184, 0.14);
    --tv-progress-track: rgba(255, 255, 255, 0.16);
    --tv-progress-fill: #f8fafc;
    --tv-spotify-green: #1db954;
    --tv-overlay-bg: rgba(2, 6, 23, 0.8);
    --tv-shadow: 0 6px 20px rgba(0, 0, 0, 0.28);

    width: 100%;
    height: 100%;
    background: var(--tv-bg);
    color: var(--tv-text);
    padding: 2.0vw 2.4vw;
    display: flex;
    flex-direction: column;
    gap: 1.5vw;
    position: relative;
    user-select: none;
  }
  .tv-screen.theme-light {
    --tv-bg: #f1f5f9;
    --tv-board-bg: #f8fafc;
    --tv-surface: #ffffff;
    --tv-surface-2: #f1f5f9;
    --tv-border: #e2e8f0;
    --tv-border-strong: #cbd5e1;
    --tv-text: #0f172a;
    --tv-muted: #64748b;
    --tv-accent: #007aff;
    --tv-dealer-bg: #fef3c7;
    --tv-dealer-border: #f59e0b;
    --tv-dealer-text: #b45309;
    --tv-pos: #166534;
    --tv-neg: #b42318;
    --tv-pool-bg: #fef9c3;
    --tv-pool-text: #854d0e;
    --tv-pill-bg: #e2e8f0;
    --tv-progress-track: #cbd5e1;
    --tv-progress-fill: #0f172a;
    --tv-spotify-green: #15803d;
    --tv-overlay-bg: rgba(15, 23, 42, 0.6);
    --tv-shadow: 0 4px 16px rgba(15, 23, 42, 0.06);
  }
  .tv-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1.4vw;
    padding-bottom: 1.0vw;
    border-bottom: 1px solid var(--tv-border);
    flex-shrink: 0;
  }
  .top-left { display: flex; align-items: center; gap: 1.0vw; min-width: 0; }
  .brand-group { display: flex; align-items: center; gap: 0.65vw; }
  .brand-group svg { width: 2.3vw; height: 2.3vw; flex-shrink: 0; }
  .brand-title { font-size: 1.9vw; font-weight: 800; letter-spacing: 0.02em; white-space: nowrap; }
  .session-chip {
    display: inline-flex; align-items: center; gap: 0.45vw;
    padding: 0.35vw 0.95vw; border-radius: 999px;
    background: var(--tv-surface); border: 1px solid var(--tv-border);
    font-size: 1.3vw; font-weight: 600; color: var(--tv-muted); white-space: nowrap;
  }
  .top-right-status {
    display: flex; align-items: center; gap: 1.0vw;
    font-size: 1.35vw; font-weight: 600; font-variant-numeric: tabular-nums; flex-shrink: 0;
  }
  .status-date { color: var(--tv-muted); font-weight: 500; white-space: nowrap; line-height: 1; }
  .status-time { font-size: 1.75vw; font-weight: 700; white-space: nowrap; line-height: 1; }
  .status-divider { width: 1px; height: 1.5vw; background: var(--tv-border-strong); flex-shrink: 0; }
  .status-net { display: inline-flex; align-items: center; gap: 0.5vw; font-size: 1.2vw; line-height: 1; }
  .net-tag { display: inline-flex; align-items: center; justify-content: center; padding: 0.22vw 0.52vw; border-radius: 0.4vw; background: var(--tv-pill-bg); font-size: 1.05vw; line-height: 1; }
  .wifi-icon { display: block; width: 2.04vw; height: 1.53vw; flex-shrink: 0; }
  .wifi-icon .wifi-bar { transition: opacity 0.2s ease; }
  .ios-battery {
    --bat-track: rgba(255, 255, 255, 0.34);
    --bat-fill: #ffffff;
    --bat-cap: rgba(255, 255, 255, 0.38);
    --bat-track-text: #ffffff;
    --bat-fill-text: #0b1120;
    display: inline-flex; align-items: center; gap: 0.16vw; line-height: 1;
  }
  .theme-light .ios-battery {
    --bat-track: rgba(15, 23, 42, 0.44);
    --bat-fill: #0f172a;
    --bat-cap: rgba(15, 23, 42, 0.44);
    --bat-track-text: #ffffff;
    --bat-fill-text: #ffffff;
  }
  .ios-battery.bat-charging {
    --bat-fill: #30d158;
    --bat-fill-text: #0b1120;
  }
  .theme-light .ios-battery.bat-charging {
    --bat-fill: #34c759;
    --bat-fill-text: #ffffff;
  }
  .ios-battery.bat-low {
    --bat-fill: #ff453a;
    --bat-fill-text: #ffffff;
  }
  .theme-light .ios-battery.bat-low {
    --bat-fill: #ff3b30;
    --bat-fill-text: #ffffff;
  }
  .ios-battery.bat-lpm {
    --bat-fill: #ffd60a;
    --bat-fill-text: #0b1120;
  }
  .theme-light .ios-battery.bat-lpm {
    --bat-fill: #ffcc00;
    --bat-fill-text: #0b1120;
  }
  .ios-battery.bat-full {
    --bat-cap: var(--bat-fill);
  }
  .ios-battery-body {
    position: relative; width: 3.2vw; height: 1.62vw; border-radius: 0.48vw;
    display: inline-flex; align-items: center; justify-content: center; overflow: hidden;
    background: var(--bat-track);
  }
  .ios-battery-fill { position: absolute; left: 0; top: 0; bottom: 0; background: var(--bat-fill); }
  .ios-battery-content {
    position: absolute; inset: 0;
    display: flex; align-items: center; justify-content: center; gap: 0.08vw;
    font-size: 1.06vw; font-weight: 800; letter-spacing: -0.03em; line-height: 1;
    font-variant-numeric: tabular-nums; pointer-events: none;
  }
  .ios-battery.bat-has-bolt .ios-battery-content { font-size: 0.94vw; }
  .ios-battery-content-track { z-index: 1; color: var(--bat-track-text); }
  .ios-battery-content-fill { z-index: 2; color: var(--bat-fill-text); }
  .ios-battery-bolt { display: block; width: 0.76vw; height: 0.98vw; flex-shrink: 0; }
  .ios-battery-cap {
    width: 0.22vw; height: 0.62vw; border-radius: 0 0.22vw 0.22vw 0;
    background: var(--bat-cap); flex-shrink: 0;
  }

  .tv-main { flex: 1; min-height: 0; display: flex; align-items: stretch; justify-content: center; gap: 2.4vw; }
  .left-pane {
    display: flex; flex-direction: column; gap: 1.0vw;
    height: 100%; min-height: 0; min-width: 0;
    width: auto; aspect-ratio: 21 / 20; max-width: 56vw; flex: 0 0 auto;
  }
  .compass-board {
    flex: 1; min-height: 0; background: var(--tv-board-bg);
    border: 1.5px solid var(--tv-border); border-radius: 1.8vw; padding: 1.2vw 1.8vw;
    display: grid; grid-template-columns: 1fr auto 1fr; grid-template-rows: repeat(3, minmax(0, 1fr));
    grid-template-areas: ". north ." "west center east" ". south .";
    align-items: center; justify-items: center; gap: 0.7vw 1.6vw;
  }
  .seat-north { grid-area: north; justify-self: center; }
  .seat-south { grid-area: south; justify-self: center; }
  .seat-west { grid-area: west; justify-self: end; }
  .seat-east { grid-area: east; justify-self: start; }
  .table-hub { grid-area: center; padding: 0 0.4vw; }

  .seat-card {
    height: 100%; max-height: 15.6vw; width: auto; max-width: 100%;
    aspect-ratio: 19 / 26; min-width: 0; min-height: 0; overflow: hidden;
    background: var(--tv-surface); border: 1.5px solid var(--tv-border); border-radius: 1.45vw;
    padding: 0.65vw 0.6vw; display: flex; flex-direction: column; align-items: center;
    justify-content: center; gap: 0.3vw; position: relative; box-shadow: var(--tv-shadow); text-align: center;
  }
  .seat-card.is-dealer {
    border: 2px solid var(--tv-dealer-border);
    background: linear-gradient(180deg, var(--tv-dealer-bg) 0%, var(--tv-surface) 42%);
  }
  .seat-dealer-badge {
    position: absolute; top: 0.5vw; right: 0.5vw; padding: 0.12vw 0.42vw;
    border-radius: 0.45vw; background: var(--tv-dealer-bg); border: 1px solid var(--tv-dealer-border);
    color: var(--tv-dealer-text); font-size: 0.9vw; font-weight: 800; line-height: 1.2; white-space: nowrap;
  }
  .seat-wind { font-size: 1.1vw; font-weight: 600; color: var(--tv-muted); line-height: 1; }
  .seat-avatar { width: 3.1vw; height: 3.1vw; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; overflow: hidden; }
  .seat-avatar svg { width: 100%; height: 100%; }
  .seat-avatar-fallback {
    width: 100%; height: 100%; border-radius: 50%; background: var(--tv-surface-2);
    color: var(--tv-text); display: flex; align-items: center; justify-content: center;
    font-size: 1.3vw; font-weight: 800;
  }
  .seat-name { font-size: 1.35vw; font-weight: 700; line-height: 1.15; width: 100%; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .seat-score { font-size: 2.35vw; font-weight: 800; line-height: 1.05; font-variant-numeric: tabular-nums; letter-spacing: -0.02em; }
  .score-pos { color: var(--tv-pos); }
  .score-neg { color: var(--tv-neg); }
  .score-zero { color: var(--tv-text); }
  .seat-delta {
    position: absolute; bottom: 0.4vw; right: 0.5vw; font-size: 0.9vw; font-weight: 800;
    font-variant-numeric: tabular-nums; padding: 0.1vw 0.38vw; border-radius: 0.4vw; background: var(--tv-pill-bg);
  }

  .table-hub { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.7vw; text-align: center; }
  .hub-wind-title { font-size: 2.0vw; font-weight: 800; letter-spacing: 0.04em; }
  .wind-pills {
    display: inline-flex; align-items: center; gap: 0.45vw; padding: 0.35vw 0.55vw;
    border-radius: 999px; background: var(--tv-surface); border: 1px solid var(--tv-border); box-shadow: var(--tv-shadow);
  }
  .wind-pill { width: 2.3vw; height: 2.3vw; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-size: 1.25vw; font-weight: 700; color: var(--tv-muted); }
  .wind-pill.active-wind { background: var(--tv-accent); color: #ffffff; }
  .hub-pool-sub {
    display: inline-flex; align-items: center; gap: 0.4vw; padding: 0.28vw 0.85vw;
    border-radius: 999px; background: var(--tv-pool-bg); color: var(--tv-pool-text);
    font-size: 1.25vw; font-weight: 700; font-variant-numeric: tabular-nums;
  }

  .unseated-strip {
    background: var(--tv-surface); border: 1px solid var(--tv-border); border-radius: 1.2vw;
    padding: 0.78vw 1.3vw; display: flex; align-items: center; gap: 1.1vw; flex-shrink: 0;
    min-width: 0; overflow: hidden;
  }
  .unseated-label { font-size: 1.2vw; font-weight: 700; color: var(--tv-muted); white-space: nowrap; padding-right: 0.85vw; border-right: 1px solid var(--tv-border); flex-shrink: 0; }
  .marquee-viewport.unseated-viewport { flex: 1; width: auto; min-width: 0; }
  .marquee-viewport.unseated-viewport.is-scrolling {
    -webkit-mask-image: linear-gradient(to right, transparent 0%, #000 1.5%, #000 97%, transparent 100%);
    mask-image: linear-gradient(to right, transparent 0%, #000 1.5%, #000 97%, transparent 100%);
  }
  .marquee-track.unseated-list {
    display: inline-flex; align-items: center; gap: 0.9vw; flex-wrap: nowrap;
    width: max-content; padding: 0 0.4vw;
  }
  .unseated-pill {
    display: inline-flex; align-items: center; gap: 0.55vw; padding: 0.35vw 0.9vw 0.35vw 0.5vw;
    border-radius: 999px; background: var(--tv-surface-2); border: 1px solid var(--tv-border); white-space: nowrap; flex-shrink: 0;
  }
  .mini-avatar { width: 2.0vw; height: 2.0vw; border-radius: 50%; overflow: hidden; display: inline-flex; align-items: center; justify-content: center; font-size: 0.95vw; font-weight: 800; background: var(--tv-pill-bg); flex-shrink: 0; }
  .mini-avatar svg { width: 100%; height: 100%; }
  .unseated-name { font-size: 1.32vw; font-weight: 600; }
  .unseated-score { font-size: 1.42vw; font-weight: 800; font-variant-numeric: tabular-nums; }

  .left-idle {
    height: 100%; min-height: 0; min-width: 0;
    width: auto; aspect-ratio: 21 / 20; max-width: 56vw; flex: 0 0 auto;
    background: var(--tv-board-bg); border: 1.5px solid var(--tv-border); border-radius: 1.8vw;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 1.3vw; text-align: center; padding: 3vw;
  }
  .left-idle svg { width: 6.2vw; height: 6.2vw; }
  .idle-title { font-size: 3.1vw; font-weight: 800; }
  .idle-sub { font-size: 1.6vw; color: var(--tv-muted); max-width: 75%; }

  .right-pane {
    display: flex; flex-direction: column;
    height: 100%; min-height: 0; min-width: 0;
    width: auto; aspect-ratio: 618 / 1035; max-width: 32vw;
    flex: 0 0 auto; overflow: hidden;
  }
  .spotify-card {
    flex: 1; background: var(--tv-surface); border: 1.5px solid var(--tv-border); border-radius: 2.0vw;
    padding: 1.45vw; display: flex; flex-direction: column; justify-content: space-between;
    gap: 0.9vw; min-height: 0; min-width: 0; overflow: hidden; box-shadow: var(--tv-shadow);
  }
  .spotify-card.is-empty { background: transparent; border-color: transparent; box-shadow: none; }
  .spotify-header { display: flex; align-items: center; justify-content: space-between; }
  .spotify-brand { display: inline-flex; align-items: center; gap: 0.5vw; font-size: 1.28vw; font-weight: 700; color: var(--tv-muted); }
  .sp-logo { width: 1.65vw; height: 1.65vw; flex-shrink: 0; }
  .waveform {
    display: inline-flex; align-items: center; justify-content: center;
    gap: 0.2vw; height: 1.9vw; flex-shrink: 0;
  }
  .waveform span {
    width: 0.22vw; height: 100%; border-radius: 999px;
    background: rgba(248, 250, 252, 0.78);
    transform-origin: center center;
    transform: scaleY(0.18);
    will-change: transform;
    transition: opacity 0.2s ease;
  }
  .theme-light .waveform span { background: rgba(15, 23, 42, 0.62); }
  .waveform.paused span { opacity: 0.38; }
  .album-art-frame {
    width: min(100%, 20.5vw); aspect-ratio: 1 / 1; flex-shrink: 0; border-radius: 1.1vw;
    overflow: hidden; margin: 0 auto; border: 1px solid var(--tv-border); background: var(--tv-surface-2);
    display: flex; align-items: center; justify-content: center;
  }
  .album-art-frame img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .track-meta-row { display: flex; align-items: center; justify-content: space-between; gap: 0.9vw; min-width: 0; }
  .track-meta { flex: 1; display: flex; flex-direction: column; gap: 0.22vw; min-width: 0; overflow: hidden; }
  .marquee-viewport {
    width: 100%; max-width: 100%; overflow: hidden; white-space: nowrap;
    position: relative;
  }
  .marquee-viewport.is-scrolling {
    -webkit-mask-image: linear-gradient(to right, transparent 0%, #000 3%, #000 95%, transparent 100%);
    mask-image: linear-gradient(to right, transparent 0%, #000 3%, #000 95%, transparent 100%);
  }
  .marquee-track {
    display: inline-block; white-space: nowrap; will-change: transform;
    transform: translateX(0);
  }
  .marquee-viewport.is-scrolling .marquee-track {
    animation: mjlumMarquee var(--marquee-dur, 10s) ease-in-out infinite;
  }
  @keyframes mjlumMarquee {
    0%, 16% { transform: translateX(0); }
    58%, 74% { transform: translateX(var(--marquee-shift, 0px)); }
    100% { transform: translateX(0); }
  }
  .marquee-viewport.unseated-viewport.is-scrolling .marquee-track {
    animation: mjlumUnseatedMarquee var(--marquee-dur, 18s) ease-in-out infinite;
  }
  @keyframes mjlumUnseatedMarquee {
    0%, 10% { transform: translateX(0); }
    50%, 60% { transform: translateX(var(--marquee-shift, 0px)); }
    100% { transform: translateX(0); }
  }
  .track-title { font-size: 1.75vw; font-weight: 800; line-height: 1.2; }
  .track-artist { font-size: 1.3vw; color: var(--tv-muted); font-weight: 500; line-height: 1.25; }
  .progress-wrap { display: flex; flex-direction: column; gap: 0.42vw; }
  .progress-bar { width: 100%; height: 0.52vw; border-radius: 99px; background: var(--tv-progress-track); overflow: hidden; }
  .progress-fill { width: 100%; height: 100%; border-radius: 99px; background: var(--tv-progress-fill); transform-origin: left center; transform: scaleX(0); will-change: transform; }
  .progress-times { display: flex; justify-content: space-between; font-size: 1.1vw; color: var(--tv-muted); font-variant-numeric: tabular-nums; }
  .spotify-state-icon { display: flex; align-items: center; justify-content: center; }
  .state-glyph {
    width: 3.2vw; height: 3.2vw; border-radius: 50%; background: var(--tv-surface-2);
    border: 1px solid var(--tv-border); display: inline-flex; align-items: center; justify-content: center; color: var(--tv-text);
  }
  .state-glyph svg { width: 1.65vw; height: 1.65vw; }
  .spotify-msg-box {
    flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
    text-align: center; gap: 0.9vw; padding: 1.0vw;
  }
  .spotify-msg-box .sp-logo { width: 3.0vw; height: 3.0vw; }
  .spotify-msg-title { font-size: 1.65vw; font-weight: 700; }
  .spotify-msg-sub { font-size: 1.2vw; color: var(--tv-muted); line-height: 1.45; }
  .spinner {
    width: 2.8vw; height: 2.8vw; border-radius: 50%;
    border: 0.35vw solid var(--tv-border-strong); border-top-color: var(--tv-spotify-green);
    animation: spin 0.9s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }

  .hand-toast {
    position: absolute; left: 2.4vw; right: 2.4vw; bottom: 2.2vw;
    background: rgba(15, 23, 42, 0.94); border: 1.5px solid #38bdf8; color: #f8fafc;
    border-radius: 1.2vw; padding: 1.15vw 1.8vw; display: flex; align-items: center;
    justify-content: space-between; gap: 1.4vw; box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45); z-index: 10;
  }
  .hand-toast-left { display: flex; align-items: center; gap: 1.1vw; min-width: 0; }
  .hand-tag { padding: 0.3vw 0.8vw; border-radius: 0.55vw; background: #0284c7; color: #fff; font-size: 1.25vw; font-weight: 800; white-space: nowrap; }
  .hand-summary { font-size: 1.7vw; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  .conn-toast {
    position: absolute; left: 50%; top: 1.5vw; transform: translateX(-50%);
    background: rgba(15, 23, 42, 0.94); border: 1.5px solid #475569; color: #f8fafc;
    border-radius: 999px; padding: 0.55vw 1.4vw; display: inline-flex; align-items: center;
    gap: 0.7vw; box-shadow: 0 10px 26px rgba(0, 0, 0, 0.42); z-index: 25;
    max-width: 72%; white-space: nowrap; pointer-events: none;
  }
  .conn-toast.is-connected { border-color: #22c55e; }
  .conn-toast.is-reconnected { border-color: #38bdf8; }
  .conn-toast.is-disconnected { border-color: #f59e0b; }
  .conn-dot { width: 0.75vw; height: 0.75vw; border-radius: 50%; flex-shrink: 0; background: #94a3b8; }
  .conn-toast.is-connected .conn-dot { background: #22c55e; }
  .conn-toast.is-reconnected .conn-dot { background: #38bdf8; }
  .conn-toast.is-disconnected .conn-dot { background: #f59e0b; }
  .conn-toast-title { font-size: 1.25vw; font-weight: 800; }
  .conn-toast-msg { font-size: 1.15vw; font-weight: 500; color: #cbd5e1; overflow: hidden; text-overflow: ellipsis; }

  .dice-overlay {
    position: absolute; inset: 0; background: var(--tv-overlay-bg);
    display: flex; align-items: center; justify-content: center; z-index: 20;
  }
  .dice-modal {
    background: var(--tv-surface); border: 2px solid var(--tv-border-strong); border-radius: 2.0vw;
    padding: 2.6vw 3.8vw; display: flex; flex-direction: column; align-items: center; gap: 1.6vw;
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5); max-width: 82%;
  }
  .dice-label { font-size: 1.65vw; font-weight: 700; color: var(--tv-muted); letter-spacing: 0.08em; }
  .dice-row { display: flex; flex-wrap: wrap; justify-content: center; gap: 1.4vw; }
  .die {
    width: 6.2vw; height: 6.2vw; border-radius: 1.2vw; background: #ffffff; border: 2px solid #cbd5e1;
    display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: repeat(3, 1fr);
    padding: 0.85vw; gap: 0.38vw; box-shadow: inset 0 -0.28vw 0 rgba(15, 23, 42, 0.12);
  }
  .die.rolling { animation: tumble 0.28s linear infinite alternate; }
  @keyframes tumble { from { transform: rotate(-10deg) translateY(-0.3vw); } to { transform: rotate(10deg) translateY(0.2vw); } }
  .pip { border-radius: 50%; background: #0f172a; width: 100%; height: 100%; }
  .pip.red { background: #dc2626; }
  .pip.off { background: transparent; }
  .dice-result { display: flex; align-items: baseline; gap: 1.2vw; }
  .dice-total { font-size: 4.2vw; font-weight: 900; font-variant-numeric: tabular-nums; }
  .dice-seat {
    font-size: 2.3vw; font-weight: 800; padding: 0.35vw 1.3vw; border-radius: 999px;
    background: var(--tv-dealer-bg); border: 1.5px solid var(--tv-dealer-border); color: var(--tv-dealer-text);
  }

  .black-error-scene {
    position: absolute; inset: 0; background: #000000; color: #f8fafc;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    text-align: center; gap: 1.3vw; padding: 4vw; z-index: 30;
  }
  .black-error-scene svg { width: 4.5vw; height: 4.5vw; }
  .err-title { font-size: 2.9vw; font-weight: 800; }
  .err-suggest { font-size: 1.65vw; color: #94a3b8; max-width: 72%; line-height: 1.55; }

  .pin-overlay {
    position: absolute; inset: 0; background: #0b1120; color: #f8fafc;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 1.5vw; padding: 4vw; z-index: 40; text-align: center;
  }
  .pin-overlay svg { width: 5vw; height: 5vw; }
  .pin-title { font-size: 2.6vw; font-weight: 800; }
  .pin-sub { font-size: 1.5vw; color: #94a3b8; }
  .pin-form { display: flex; align-items: center; gap: 1.0vw; }
  .pin-input {
    width: 14vw; padding: 0.8vw 1.2vw; font-size: 2.4vw; font-weight: 800; letter-spacing: 0.35em;
    text-align: center; border-radius: 1vw; border: 2px solid #334155; background: #16213a; color: #f8fafc;
  }
  .pin-btn {
    padding: 0.95vw 2.0vw; font-size: 1.6vw; font-weight: 800; border-radius: 1vw;
    border: none; background: #2563eb; color: #ffffff; cursor: pointer;
  }
  .pin-error { font-size: 1.4vw; color: #f87171; min-height: 2vw; }

  .hidden { display: none !important; }
  .invisible-seat { visibility: hidden; pointer-events: none; }
</style>
</head>
<body>
  <div class="tv-screen${initialThemeClass}" id="tvScreen">
    <div class="tv-topbar">
      <div class="top-left">
        <div class="brand-group">${mahjongMark}<span class="brand-title">麻雀諗</span></div>
        <span class="session-chip hidden" id="chipRules">${initialRulesText}</span>
        <span class="session-chip hidden" id="chipHands">${initialHandsText}</span>
      </div>
      <div class="top-right-status">
        <span class="status-date" id="stDate"></span>
        <span class="status-time" id="stTime">--:--</span>
        <span class="status-divider"></span>
        <span class="status-net">
          <span class="net-tag" id="stNetTag">離線</span>
          <svg class="wifi-icon" id="stWifiIcon" viewBox="0 0 24 18" fill="none" aria-hidden="true">
            <path class="wifi-bar" id="wifiBar3" d="M 3.09 6.74 A 12.6 12.6 0 0 1 20.91 6.74" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
            <path class="wifi-bar" id="wifiBar2" d="M 6.56 10.21 A 7.7 7.7 0 0 1 17.44 10.21" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
            <circle class="wifi-bar" id="wifiBar1" cx="12" cy="14.05" r="2.2" fill="currentColor"/>
          </svg>
        </span>
        <span class="ios-battery" id="iosBattery">
          <span class="ios-battery-body" id="batBody">
            <span class="ios-battery-fill" id="batFill" style="width:0%;"></span>
            <span class="ios-battery-content ios-battery-content-track" aria-hidden="true">
              <span class="ios-battery-num" id="batText">--</span>
              <svg class="ios-battery-bolt hidden" id="batBolt" viewBox="0 0 12 16" aria-hidden="true">
                <path d="M7.2 0.8L1.4 9.1h4.1L4.6 15.2l6-8.4H6.5L7.2 0.8z" fill="currentColor"/>
              </svg>
            </span>
            <span class="ios-battery-content ios-battery-content-fill" id="batContentFill" style="clip-path: inset(0 100% 0 0); -webkit-clip-path: inset(0 100% 0 0);" aria-hidden="true">
              <span class="ios-battery-num" id="batTextFill">--</span>
              <svg class="ios-battery-bolt hidden" id="batBoltFill" viewBox="0 0 12 16" aria-hidden="true">
                <path d="M7.2 0.8L1.4 9.1h4.1L4.6 15.2l6-8.4H6.5L7.2 0.8z" fill="currentColor"/>
              </svg>
            </span>
          </span>
          <span class="ios-battery-cap" id="batCap"></span>
        </span>
      </div>
    </div>

    <div class="tv-main">
      <div class="left-pane" id="leftActive">
        <div class="compass-board">
          <div class="seat-card seat-north" id="seat-north"></div>
          <div class="seat-card seat-west" id="seat-west"></div>
          <div class="table-hub" id="tableHub">
            <div class="hub-wind-title" id="hubWindTitle"></div>
            <div class="wind-pills" id="hubWindPills"></div>
            <div class="hub-pool-sub hidden" id="hubPool"></div>
          </div>
          <div class="seat-card seat-east" id="seat-east"></div>
          <div class="seat-card seat-south" id="seat-south"></div>
        </div>
        <div class="unseated-strip hidden" id="unseated-strip">
          <span class="unseated-label" id="unseatedLabel">未入座玩家</span>
          <div class="marquee-viewport unseated-viewport" id="unseatedWrap">
            <div class="marquee-track unseated-list" id="unseatedList"></div>
          </div>
        </div>
      </div>

      <div class="left-idle hidden" id="left-idle">
        ${mahjongMark}
        <div class="idle-title">等待開局</div>
        <div class="idle-sub">請在手機開始新牌局，電視將自動顯示「現時賽果」</div>
      </div>

      <div class="right-pane">
        <div class="spotify-card" id="spotify-card">
          <div id="spTrackView" class="hidden" style="display:flex;flex-direction:column;justify-content:space-between;flex:1;gap:0.9vw;min-width:0;min-height:0;">
            <div class="spotify-header">
              <span class="spotify-brand">${SPOTIFY_SVG}<span>Spotify</span></span>
            </div>
            <div class="album-art-frame"><img id="spArtImg" alt="" class="hidden" /></div>
            <div class="track-meta-row">
              <div class="track-meta">
                <div class="marquee-viewport track-title" id="spTitleWrap"><span class="marquee-track" id="spTitle"></span></div>
                <div class="marquee-viewport track-artist" id="spArtistWrap"><span class="marquee-track" id="spArtist"></span></div>
              </div>
              <div class="waveform paused" id="spWave" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span></div>
            </div>
            <div class="progress-wrap">
              <div class="progress-bar"><div class="progress-fill" id="spProgressFill"></div></div>
              <div class="progress-times"><span id="spElapsed">0:00</span><span id="spRemain">-0:00</span></div>
            </div>
            <div class="spotify-state-icon">
              <span class="state-glyph" aria-hidden="true">
                <svg id="glyphPause" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4.2" height="16" rx="1.2"/><rect x="13.8" y="4" width="4.2" height="16" rx="1.2"/></svg>
                <svg id="glyphPlay" class="hidden" viewBox="0 0 24 24" fill="currentColor" style="margin-left:0.18vw;"><path d="M7 4.8v14.4c0 .8.9 1.3 1.6.9l11.2-7.2c.6-.4.6-1.4 0-1.8L8.6 3.9C7.9 3.5 7 4 7 4.8z"/></svg>
              </span>
            </div>
          </div>
          <div class="spotify-msg-box hidden" id="spMsgView">
            ${SPOTIFY_SVG}
            <div class="spinner hidden" id="spSpinner"></div>
            <div class="spotify-msg-title" id="spMsgTitle"></div>
            <div class="spotify-msg-sub" id="spMsgSub"></div>
          </div>
        </div>
      </div>
    </div>

    <div class="hand-toast hidden" id="hand-toast">
      <div class="hand-toast-left">
        <span class="hand-tag">最新一手</span>
        <span class="hand-summary" id="handSummary"></span>
      </div>
    </div>

    <div class="conn-toast hidden" id="conn-toast" role="status" aria-live="polite">
      <span class="conn-dot" aria-hidden="true"></span>
      <span class="conn-toast-title" id="connToastTitle"></span>
      <span class="conn-toast-msg" id="connToastMsg"></span>
    </div>

    <div class="dice-overlay hidden" id="dice-overlay">
      <div class="dice-modal">
        <div class="dice-label" id="diceLabel">擲骰結果</div>
        <div class="dice-row" id="diceRow"></div>
        <div class="dice-result hidden" id="diceResult">
          <span class="dice-total" id="diceTotal"></span>
          <span class="dice-seat" id="diceSeat"></span>
        </div>
      </div>
    </div>

    <div class="black-error-scene hidden" id="black-error-scene">
      <svg viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <rect x="2" y="4" width="20" height="14" rx="2"/>
        <path d="M8 21h8"/>
        <path d="M12 18v3"/>
        <path d="M9.5 8.5l5 5M14.5 8.5l-5 5" stroke="#f87171"/>
      </svg>
      <div class="err-title" id="errTitle">${safeTitle}</div>
      <div class="err-suggest" id="errSuggest">${safeSuggestion}</div>
    </div>

    <div class="pin-overlay${lanMode ? '' : ' hidden'}" id="pin-overlay">
      ${mahjongMark}
      <div class="pin-title">麻雀諗 電視瀏覽器連線</div>
      <div class="pin-sub">請輸入手機顯示的 4 位數驗證碼</div>
      <form class="pin-form" id="pinForm">
        <input class="pin-input" id="pinInput" type="text" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" placeholder="0000" autocomplete="off" />
        <button class="pin-btn" type="submit">連線</button>
      </form>
      <div class="pin-error" id="pinError"></div>
    </div>
  </div>

<script>
(function() {
  var LAN_MODE = ${lanMode ? 'true' : 'false'};
  var currentPayload = ${initialJson};
  var lanToken = null;
  var ws = null;
  var pollTimer = null;
  var reconnectTimer = null;
  var wsConnected = !LAN_MODE;
  var hasRenderedScoreboard = false;
  var stoppedByHost = false;
  var disconnectedSinceMs = null;
  var RECONNECT_WINDOW_MS = 30 * 60 * 1000;
  var connToastTimer = null;
  var lastNoticeId = null;
  var hasConnectedOnce = false;
  var wasLanDisconnected = false;
  var spTrackKey = '';
  var spAnchorProgressMs = 0;
  var spAnchorPerfMs = 0;
  var spAnchorDurationMs = 0;
  var spAnchorPlaying = false;
  var spLastPayloadUpdatedAt = 0;
  var spLastElapsedSec = -1;
  var spLastRemainSec = -1;
  var spRafId = null;
  var WAVE_WEIGHTS = [0.55, 0.85, 1.0, 0.96, 0.82, 0.52];
  var waveCur = [0.18, 0.18, 0.18, 0.18, 0.18, 0.18];
  var waveTgt = [0.18, 0.18, 0.18, 0.18, 0.18, 0.18];
  var waveRetargetAt = [0, 0, 0, 0, 0, 0];
  var waveEnergy = 0.75;
  var waveEnergyAt = 0;
  var waveLastPerf = 0;
  var waveBarEls = null;
  var lastMarqueeTitle = null;
  var lastMarqueeArtist = null;
  var spTrackWasVisible = false;
  var lastUnseatedSig = null;
  var unseatedWasVisible = false;
  var marqueePending = { spotify: false, unseated: false };
  var marqueeRafId = null;

  function measureMarquee(wrapId, trackId, opts) {
    var wrap = document.getElementById(wrapId);
    var track = document.getElementById(trackId);
    if (!wrap || !track) return;
    wrap.classList.remove('is-scrolling');
    wrap.style.removeProperty('--marquee-shift');
    wrap.style.removeProperty('--marquee-dur');
    var overflowPx = Math.ceil(track.scrollWidth - wrap.clientWidth);
    if (overflowPx > 2) {
      var vwPerSec = (opts && opts.vwPerSec) || 0.032;
      var minPxPerSec = (opts && opts.minPxPerSec) || 28;
      var travelRatio = (opts && opts.travelRatio) || 0.42;
      var minDurSec = (opts && opts.minDurSec) || 6;
      var maxDurSec = (opts && opts.maxDurSec) || 48;
      var pxPerSec = Math.max(minPxPerSec, (window.innerWidth || 1280) * vwPerSec);
      var durSec = Math.max(minDurSec, Math.min(maxDurSec, (overflowPx / pxPerSec) / travelRatio));
      wrap.style.setProperty('--marquee-shift', '-' + overflowPx + 'px');
      wrap.style.setProperty('--marquee-dur', durSec.toFixed(2) + 's');
      wrap.classList.add('is-scrolling');
    }
  }

  function scheduleMarqueeRefresh(scope) {
    var target = typeof scope === 'string' ? scope : 'all';
    if (target === 'all' || target === 'spotify') marqueePending.spotify = true;
    if (target === 'all' || target === 'unseated') marqueePending.unseated = true;
    if (marqueeRafId !== null && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(marqueeRafId);
    }
    var run = function() {
      marqueeRafId = null;
      var doSpotify = marqueePending.spotify;
      var doUnseated = marqueePending.unseated;
      marqueePending.spotify = false;
      marqueePending.unseated = false;
      if (doSpotify) {
        measureMarquee('spTitleWrap', 'spTitle');
        measureMarquee('spArtistWrap', 'spArtist');
      }
      if (doUnseated) {
        measureMarquee('unseatedWrap', 'unseatedList', {
          vwPerSec: 0.012,
          minPxPerSec: 14,
          travelRatio: 0.4,
          minDurSec: 12,
          maxDurSec: 90,
        });
      }
    };
    if (typeof window.requestAnimationFrame === 'function') {
      marqueeRafId = window.requestAnimationFrame(run);
    } else {
      run();
    }
  }

  function paintWaveformBars() {
    if (!waveBarEls) {
      var wrap = document.getElementById('spWave');
      if (!wrap) return;
      waveBarEls = wrap.querySelectorAll('span');
    }
    for (var i = 0; i < waveBarEls.length && i < waveCur.length; i++) {
      waveBarEls[i].style.transform = 'scaleY(' + waveCur[i].toFixed(3) + ')';
    }
  }

  function resetWaveformToRest() {
    for (var i = 0; i < waveCur.length; i++) {
      waveCur[i] = 0.18;
      waveTgt[i] = 0.18;
      waveRetargetAt[i] = 0;
    }
    waveLastPerf = 0;
    paintWaveformBars();
  }

  function updateWaveform(nowPerf) {
    var dt = waveLastPerf ? Math.min(0.08, Math.max(0.004, (nowPerf - waveLastPerf) / 1000)) : 0.016;
    waveLastPerf = nowPerf;
    if (nowPerf >= waveEnergyAt) {
      waveEnergy = 0.42 + Math.random() * 0.58;
      waveEnergyAt = nowPerf + 420 + Math.random() * 630;
    }
    var ease = 1 - Math.exp(-dt * 15);
    for (var i = 0; i < waveCur.length; i++) {
      if (nowPerf >= waveRetargetAt[i]) {
        var raw = (0.2 + Math.random() * 0.82) * WAVE_WEIGHTS[i] * waveEnergy;
        waveTgt[i] = Math.max(0.18, Math.min(1, raw));
        waveRetargetAt[i] = nowPerf + 110 + Math.random() * 170;
      }
      waveCur[i] += (waveTgt[i] - waveCur[i]) * ease;
    }
    paintWaveformBars();
  }

  function getPerfNow() {
    return window.performance && typeof window.performance.now === 'function'
      ? window.performance.now()
      : Date.now();
  }

  function hideConnToast() {
    if (connToastTimer) { clearTimeout(connToastTimer); connToastTimer = null; }
    var el = document.getElementById('conn-toast');
    if (el) el.classList.add('hidden');
  }

  function showConnToast(kind, title, message, persist) {
    var el = document.getElementById('conn-toast');
    if (!el) return;
    if (connToastTimer) { clearTimeout(connToastTimer); connToastTimer = null; }
    el.className = 'conn-toast is-' + (kind || 'connected');
    document.getElementById('connToastTitle').textContent = title || '';
    var msgEl = document.getElementById('connToastMsg');
    msgEl.textContent = message || '';
    msgEl.classList.toggle('hidden', !message);
    if (!persist) {
      connToastTimer = setTimeout(function() {
        el.classList.add('hidden');
        connToastTimer = null;
      }, 2000);
    }
  }

  var PIP_MAPS = [
    [],
    [[0,0,0],[0,1,0],[0,0,0]],
    [[1,0,0],[0,0,0],[0,0,1]],
    [[1,0,0],[0,1,0],[0,0,1]],
    [[1,0,1],[0,0,0],[1,0,1]],
    [[1,0,1],[0,1,0],[1,0,1]],
    [[1,0,1],[1,0,1],[1,0,1]]
  ];

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtMs(ms) {
    var total = Math.max(0, Math.floor(ms / 1000));
    var m = Math.floor(total / 60);
    var s = total % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function scoreClass(sign) {
    if (sign === 'pos') return 'score-pos';
    if (sign === 'neg') return 'score-neg';
    return 'score-zero';
  }

  function renderSeat(elId, seat) {
    var el = document.getElementById(elId);
    if (!el) return;
    if (!seat) {
      el.classList.add('invisible-seat');
      el.classList.remove('is-dealer');
      el.innerHTML = '';
      return;
    }
    el.classList.remove('invisible-seat');
    el.classList.toggle('is-dealer', Boolean(seat.isDealer));
    var badgeHtml = seat.isDealer && seat.dealerBadge
      ? '<span class="seat-dealer-badge">' + esc(seat.dealerBadge) + '</span>'
      : '';
    var avatarHtml = seat.avatarSvg
      ? seat.avatarSvg
      : '<div class="seat-avatar-fallback">' + esc((seat.avatar || '?').slice(0, 1)) + '</div>';
    var deltaHtml = seat.deltaText
      ? '<span class="seat-delta ' + scoreClass(seat.deltaSign) + '">' + esc(seat.deltaText) + '</span>'
      : '';
    el.innerHTML =
      badgeHtml +
      '<div class="seat-wind">' + esc(seat.windLabel) + '</div>' +
      '<div class="seat-avatar">' + avatarHtml + '</div>' +
      '<div class="seat-name">' + esc(seat.name) + '</div>' +
      '<div class="seat-score ' + scoreClass(seat.balanceSign) + '">' + esc(seat.balanceText) + '</div>' +
      deltaHtml;
  }

  function getCurrentSpotifyElapsedMs() {
    var delta = spAnchorPlaying && !(LAN_MODE && !wsConnected)
      ? Math.max(0, getPerfNow() - spAnchorPerfMs)
      : 0;
    var elapsed = spAnchorProgressMs + delta;
    return spAnchorDurationMs > 0 ? Math.min(spAnchorDurationMs, elapsed) : elapsed;
  }

  function stopSpotifyLoop() {
    if (spRafId !== null && typeof window.cancelAnimationFrame === 'function') {
      window.cancelAnimationFrame(spRafId);
    }
    spRafId = null;
  }

  function paintSpotifyProgress() {
    var fill = document.getElementById('spProgressFill');
    var eEl = document.getElementById('spElapsed');
    var rEl = document.getElementById('spRemain');
    var dur = spAnchorDurationMs;
    var elapsed = getCurrentSpotifyElapsedMs();
    var rem = dur > 0 ? Math.max(0, dur - elapsed) : 0;
    var ratio = dur > 0 ? Math.min(1, Math.max(0, elapsed / dur)) : 0;
    if (fill) fill.style.transform = 'scaleX(' + ratio.toFixed(5) + ')';
    var elapsedSec = Math.max(0, Math.floor(elapsed / 1000));
    var remainSec = Math.max(0, Math.floor(rem / 1000));
    if (elapsedSec !== spLastElapsedSec) {
      spLastElapsedSec = elapsedSec;
      if (eEl) eEl.textContent = fmtMs(elapsed);
    }
    if (remainSec !== spLastRemainSec) {
      spLastRemainSec = remainSec;
      if (rEl) rEl.textContent = dur > 0 ? '-' + fmtMs(rem) : '';
    }
  }

  function spotifyLoopStep() {
    if (!spAnchorPlaying || (LAN_MODE && !wsConnected)) {
      spRafId = null;
      return;
    }
    paintSpotifyProgress();
    updateWaveform(getPerfNow());
    if (typeof window.requestAnimationFrame === 'function') {
      spRafId = window.requestAnimationFrame(spotifyLoopStep);
    } else {
      spRafId = null;
    }
  }

  function startSpotifyLoop() {
    if (!spAnchorPlaying || (LAN_MODE && !wsConnected)) return;
    if (spRafId !== null) return;
    waveLastPerf = 0;
    if (typeof window.requestAnimationFrame === 'function') {
      spRafId = window.requestAnimationFrame(spotifyLoopStep);
    }
  }

  function syncSpotifyAnchor(sp, payloadUpdatedAtMs) {
    var dur = Math.max(0, sp.durationMs || 0);
    var base = Math.max(0, sp.progressMs || 0);
    var phoneAge = (payloadUpdatedAtMs && sp.updatedAtMs && payloadUpdatedAtMs >= sp.updatedAtMs)
      ? Math.min(15000, payloadUpdatedAtMs - sp.updatedAtMs)
      : 0;
    var incomingMs = sp.isPlaying
      ? (dur > 0 ? Math.min(dur, base + phoneAge) : base + phoneAge)
      : base;
    var trackKey = (sp.title || '') + '\\u0000' + (sp.artist || '') + '\\u0000' + dur;
    var nowPerf = getPerfNow();
    var trackChanged = trackKey !== spTrackKey;
    var stateChanged = Boolean(sp.isPlaying) !== spAnchorPlaying;
    var freshPoll = (sp.updatedAtMs || 0) !== spLastPayloadUpdatedAt;

    if (trackChanged || stateChanged) {
      spTrackKey = trackKey;
      spAnchorDurationMs = dur;
      spAnchorPlaying = Boolean(sp.isPlaying);
      spAnchorProgressMs = incomingMs;
      spAnchorPerfMs = nowPerf;
      spLastPayloadUpdatedAt = sp.updatedAtMs || 0;
      spLastElapsedSec = -1;
      spLastRemainSec = -1;
    } else if (sp.isPlaying && freshPoll) {
      var currentMs = getCurrentSpotifyElapsedMs();
      var drift = incomingMs - currentMs;
      if (Math.abs(drift) > 2500) {
        spAnchorProgressMs = incomingMs;
        spAnchorPerfMs = nowPerf;
      } else if (drift > 0) {
        spAnchorProgressMs = currentMs + drift * 0.25;
        spAnchorPerfMs = nowPerf;
      }
      spLastPayloadUpdatedAt = sp.updatedAtMs || 0;
    } else if (!sp.isPlaying && freshPoll) {
      spAnchorProgressMs = incomingMs;
      spAnchorPerfMs = nowPerf;
      spLastPayloadUpdatedAt = sp.updatedAtMs || 0;
    }

    paintSpotifyProgress();
    if (spAnchorPlaying && !(LAN_MODE && !wsConnected)) {
      startSpotifyLoop();
    } else {
      stopSpotifyLoop();
      resetWaveformToRest();
    }
  }

  function updateSpotifyProgress() {
    if (LAN_MODE && !wsConnected) return;
    paintSpotifyProgress();
  }

  function render(payload) {
    if (!payload || typeof payload !== 'object') return;
    currentPayload = payload;
    var screen = document.getElementById('tvScreen');
    screen.classList.toggle('theme-light', payload.theme === 'light');

    // Top-right 7 phone status items
    var ps = payload.phoneStatus || {};
    document.getElementById('stDate').textContent = ps.dateText || '';
    document.getElementById('stTime').textContent = ps.timeText || '--:--';
    var netTag = ps.networkType === 'wifi' ? 'Wi-Fi' : ps.networkType === 'cellular' ? '流動數據' : '離線';
    document.getElementById('stNetTag').textContent = netTag;
    var wifiBars = typeof ps.wifiStrength === 'number'
      ? Math.max(0, Math.min(3, Math.round(ps.wifiStrength)))
      : (ps.wifiConnected ? 3 : 0);
    var wb1 = document.getElementById('wifiBar1');
    var wb2 = document.getElementById('wifiBar2');
    var wb3 = document.getElementById('wifiBar3');
    if (wb1) wb1.style.opacity = wifiBars >= 1 ? '1' : '0.24';
    if (wb2) wb2.style.opacity = wifiBars >= 2 ? '1' : '0.24';
    if (wb3) wb3.style.opacity = wifiBars >= 3 ? '1' : '0.24';

    var batWrap = document.getElementById('iosBattery');
    var batFill = document.getElementById('batFill');
    var batContentFill = document.getElementById('batContentFill');
    var batText = document.getElementById('batText');
    var batTextFill = document.getElementById('batTextFill');
    var batBolt = document.getElementById('batBolt');
    var batBoltFill = document.getElementById('batBoltFill');
    var pct = typeof ps.batteryPercent === 'number' ? Math.max(0, Math.min(100, Math.round(ps.batteryPercent))) : null;
    batWrap.className = 'ios-battery';
    if (ps.isLowPowerMode) batWrap.classList.add('bat-lpm');
    else if (ps.isCharging) batWrap.classList.add('bat-charging');
    else if (ps.isLowBattery) batWrap.classList.add('bat-low');
    if (ps.isCharging) batWrap.classList.add('bat-has-bolt');
    if (pct === 100) batWrap.classList.add('bat-full');
    var fillPct = pct == null ? 0 : pct;
    var clipVal = 'inset(0 ' + (100 - fillPct) + '% 0 0)';
    batFill.style.width = fillPct + '%';
    if (batContentFill) {
      batContentFill.style.clipPath = clipVal;
      batContentFill.style.webkitClipPath = clipVal;
    }
    var batLabel = pct == null ? '--' : String(pct);
    batText.textContent = batLabel;
    if (batTextFill) batTextFill.textContent = batLabel;
    if (batBolt) batBolt.classList.toggle('hidden', !ps.isCharging);
    if (batBoltFill) batBoltFill.classList.toggle('hidden', !ps.isCharging);

    // Error scene
    var errEl = document.getElementById('black-error-scene');
    if (payload.scene === 'error' && payload.error) {
      if (LAN_MODE) {
        stoppedByHost = true;
        wsConnected = false;
        lanToken = null;
        sessionStorage.removeItem('mjlum_lan_token');
        if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
        if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
      }
      document.getElementById('errTitle').textContent = payload.error.title || '電視畫面已中斷';
      document.getElementById('errSuggest').textContent = payload.error.suggestion || '';
      spAnchorPlaying = false;
      spTrackKey = '';
      spTrackWasVisible = false;
      unseatedWasVisible = false;
      stopSpotifyLoop();
      resetWaveformToRest();
      hideConnToast();
      errEl.classList.remove('hidden');
      return;
    }
    if (LAN_MODE && lanToken) {
      hasRenderedScoreboard = true;
    }
    errEl.classList.add('hidden');

    if (!LAN_MODE && payload.connectionNotice && payload.connectionNotice.id !== lastNoticeId) {
      lastNoticeId = payload.connectionNotice.id;
      showConnToast(
        payload.connectionNotice.kind,
        payload.connectionNotice.title,
        payload.connectionNotice.message || '',
        false
      );
    }

    // Idle vs Active left 70%
    var isIdle = payload.scene !== 'active' || !payload.session;
    document.getElementById('leftActive').classList.toggle('hidden', isIdle);
    document.getElementById('left-idle').classList.toggle('hidden', !isIdle);
    var chipRules = document.getElementById('chipRules');
    var chipHands = document.getElementById('chipHands');
    if (isIdle) {
      chipRules.classList.add('hidden');
      chipHands.classList.add('hidden');
      unseatedWasVisible = false;
    } else {
      var s = payload.session;
      chipRules.textContent = s.rulesName + ' · ' + s.paymentLabel;
      chipHands.textContent = '第 ' + s.handCount + ' 手';
      chipRules.classList.remove('hidden');
      chipHands.classList.remove('hidden');

      var byWind = {};
      (s.seats || []).forEach(function(item) { byWind[item.wind] = item; });
      renderSeat('seat-east', byWind.east || null);
      renderSeat('seat-south', byWind.south || null);
      renderSeat('seat-west', byWind.west || null);
      renderSeat('seat-north', s.playerFormat === 'three' ? null : (byWind.north || null));

      var windTitle = document.getElementById('hubWindTitle');
      var windPills = document.getElementById('hubWindPills');
      if (s.trackDealer) {
        windTitle.textContent = s.windText || '';
        windTitle.classList.remove('hidden');
        var winds = [['east','東'],['south','南'],['west','西'],['north','北']];
        windPills.innerHTML = winds.map(function(pair) {
          var cls = pair[0] === s.seatWind ? 'wind-pill active-wind' : 'wind-pill';
          return '<span class="' + cls + '">' + pair[1] + '</span>';
        }).join('');
        windPills.classList.remove('hidden');
      } else {
        windTitle.classList.add('hidden');
        windPills.classList.add('hidden');
      }

      var poolEl = document.getElementById('hubPool');
      if (s.jackpotEnabled) {
        poolEl.textContent = '彩池 ' + s.poolText;
        poolEl.classList.remove('hidden');
      } else {
        poolEl.classList.add('hidden');
      }

      var unseated = s.unseated || [];
      var strip = document.getElementById('unseated-strip');
      if (unseated.length > 0) {
        strip.classList.remove('hidden');
        document.getElementById('unseatedLabel').textContent = '未入座玩家 (' + unseated.length + ')';
        var unseatedSig = unseated.map(function(p) {
          return (p.playerId || '') + '\\u0000' + (p.name || '') + '\\u0000' + (p.avatar || '') + '\\u0000' + (p.balanceText || '') + '\\u0000' + (p.balanceSign || '');
        }).join('\\u0001');
        var unseatedChanged = unseatedSig !== lastUnseatedSig;
        if (unseatedChanged) {
          lastUnseatedSig = unseatedSig;
          document.getElementById('unseatedList').innerHTML = unseated.map(function(p) {
            var av = p.avatarSvg ? p.avatarSvg : esc((p.avatar || '?').slice(0, 1));
            return '<div class="unseated-pill"><span class="mini-avatar">' + av + '</span>' +
              '<span class="unseated-name">' + esc(p.name) + '</span>' +
              '<span class="unseated-score ' + scoreClass(p.balanceSign) + '">' + esc(p.balanceText) + '</span></div>';
          }).join('');
        }
        if (unseatedChanged || !unseatedWasVisible) {
          scheduleMarqueeRefresh('unseated');
        }
        unseatedWasVisible = true;
      } else {
        strip.classList.add('hidden');
        if (lastUnseatedSig !== '') {
          lastUnseatedSig = '';
          document.getElementById('unseatedList').innerHTML = '';
        }
        var uWrap = document.getElementById('unseatedWrap');
        if (uWrap) uWrap.classList.remove('is-scrolling');
        unseatedWasVisible = false;
      }
    }

    // Spotify right 30%
    var sp = payload.spotify || { status: 'disconnected' };
    var spCard = document.getElementById('spotify-card');
    var spTrack = document.getElementById('spTrackView');
    var spMsg = document.getElementById('spMsgView');
    var spSpinner = document.getElementById('spSpinner');
    spCard.classList.remove('is-empty');
    spTrack.classList.add('hidden');
    spMsg.classList.add('hidden');
    spSpinner.classList.add('hidden');

    if (sp.status === 'playing' || sp.status === 'paused') {
      spTrack.classList.remove('hidden');
      var isPaused = sp.status === 'paused';
      document.getElementById('spWave').classList.toggle('paused', isPaused);
      document.getElementById('glyphPause').classList.toggle('hidden', isPaused);
      document.getElementById('glyphPlay').classList.toggle('hidden', !isPaused);
      var nextTitle = sp.title || '';
      var nextArtist = sp.artist || '';
      var titleChanged = nextTitle !== lastMarqueeTitle;
      var artistChanged = nextArtist !== lastMarqueeArtist;
      if (titleChanged) {
        lastMarqueeTitle = nextTitle;
        document.getElementById('spTitle').textContent = nextTitle;
      }
      if (artistChanged) {
        lastMarqueeArtist = nextArtist;
        document.getElementById('spArtist').textContent = nextArtist;
      }
      if (titleChanged || artistChanged || !spTrackWasVisible) {
        scheduleMarqueeRefresh('spotify');
      }
      spTrackWasVisible = true;
      var artImg = document.getElementById('spArtImg');
      var artSrc = '';
      if (LAN_MODE) {
        artSrc = sp.albumArtDataUri || (sp.albumArtUrl && lanToken ? '/api/artwork?token=' + encodeURIComponent(lanToken) + '&v=' + (sp.updatedAtMs || 0) : '');
      } else {
        artSrc = sp.albumArtDataUri || sp.albumArtUrl || '';
      }
      if (artSrc) {
        if (artImg.getAttribute('data-src') !== artSrc) {
          artImg.setAttribute('data-src', artSrc);
          artImg.src = artSrc;
        }
        artImg.classList.remove('hidden');
      } else {
        artImg.removeAttribute('data-src');
        artImg.classList.add('hidden');
      }
      syncSpotifyAnchor(sp, payload.updatedAtMs || 0);
    } else if (sp.status === 'empty') {
      spAnchorPlaying = false;
      spTrackKey = '';
      spTrackWasVisible = false;
      stopSpotifyLoop();
      resetWaveformToRest();
      spCard.classList.add('is-empty');
    } else if (sp.status === 'offline_loading') {
      spAnchorPlaying = false;
      spTrackKey = '';
      spTrackWasVisible = false;
      stopSpotifyLoop();
      resetWaveformToRest();
      spMsg.classList.remove('hidden');
      spSpinner.classList.remove('hidden');
      document.getElementById('spMsgTitle').textContent = sp.message || '正在讀取歌曲資訊…';
      document.getElementById('spMsgSub').textContent = '';
    } else {
      spAnchorPlaying = false;
      spTrackKey = '';
      spTrackWasVisible = false;
      stopSpotifyLoop();
      resetWaveformToRest();
      spMsg.classList.remove('hidden');
      document.getElementById('spMsgTitle').textContent = sp.message || (sp.status === 'expired' ? 'Spotify 連線已過期' : '尚未連接 Spotify');
      document.getElementById('spMsgSub').textContent = sp.suggestion || (sp.status === 'expired' ? '請在手機應用程式內重新連接 Spotify' : '可在手機「電視投放」登入 Spotify 以顯示現正播放資訊');
    }

    // Latest hand toast
    var handEl = document.getElementById('hand-toast');
    if (payload.latestHand && payload.latestHand.summary && !isIdle) {
      document.getElementById('handSummary').textContent = payload.latestHand.summary;
      handEl.classList.remove('hidden');
    } else {
      handEl.classList.add('hidden');
    }

    // Dice overlay
    var diceEl = document.getElementById('dice-overlay');
    if (payload.dice && !isIdle) {
      var d = payload.dice;
      document.getElementById('diceLabel').textContent = d.rolling ? '擲骰中…' : '擲骰結果';
      var faces = Array.isArray(d.faces) ? d.faces : [];
      document.getElementById('diceRow').innerHTML = faces.map(function(f) {
        var grid = PIP_MAPS[f] || PIP_MAPS[1];
        var isRed = (f === 1 || f === 4);
        var cls = d.rolling ? 'die rolling' : 'die';
        var pips = '';
        for (var r = 0; r < 3; r++) {
          for (var c = 0; c < 3; c++) {
            pips += grid[r][c] ? '<span class="pip' + (isRed ? ' red' : '') + '"></span>' : '<span class="pip off"></span>';
          }
        }
        return '<div class="' + cls + '">' + pips + '</div>';
      }).join('');
      var resEl = document.getElementById('diceResult');
      if (!d.rolling && d.total != null) {
        document.getElementById('diceTotal').textContent = String(d.total);
        document.getElementById('diceSeat').textContent = d.seat || '';
        resEl.classList.remove('hidden');
      } else {
        resEl.classList.add('hidden');
      }
      diceEl.classList.remove('hidden');
    } else {
      diceEl.classList.add('hidden');
    }
  }

  window.__mjlumUpdate = render;
  render(currentPayload);
  window.addEventListener('resize', function() { scheduleMarqueeRefresh('all'); });

  if (LAN_MODE) {
    var pinOverlay = document.getElementById('pin-overlay');
    var pinForm = document.getElementById('pinForm');
    var pinInput = document.getElementById('pinInput');
    var pinError = document.getElementById('pinError');

    function showPinScreen(msg) {
      pinOverlay.classList.remove('hidden');
      pinError.textContent = msg || '';
    }

    function showLanError(title, suggestion) {
      document.getElementById('errTitle').textContent = title;
      document.getElementById('errSuggest').textContent = suggestion;
      document.getElementById('black-error-scene').classList.remove('hidden');
    }

    function handleTransientDisconnect() {
      spAnchorProgressMs = getCurrentSpotifyElapsedMs();
      spAnchorPerfMs = getPerfNow();
      stopSpotifyLoop();
      resetWaveformToRest();
      wsConnected = false;
      if (stoppedByHost || !lanToken) return;
      if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
      if (disconnectedSinceMs === null) disconnectedSinceMs = Date.now();
      if (!hasRenderedScoreboard || (Date.now() - disconnectedSinceMs >= RECONNECT_WINDOW_MS)) {
        hideConnToast();
        showLanError('電視連線已中斷', '請檢查手機與電視是否連接同一 Wi-Fi 網絡；如斷線超過 30 分鐘，請重新輸入驗證碼。');
      } else {
        wasLanDisconnected = true;
        showConnToast('disconnected', '已與手機斷線', '保留最後畫面，等待自動重連…', true);
      }
      if (reconnectTimer) clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(attemptTokenReconnect, 3000);
    }

    function startPolling() {
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = setInterval(function() {
        if (!lanToken || stoppedByHost) return;
        fetch('/api/state?token=' + encodeURIComponent(lanToken))
          .then(function(r) {
            if (r.status === 401) {
              sessionStorage.removeItem('mjlum_lan_token');
              lanToken = null;
              hasRenderedScoreboard = false;
              hasConnectedOnce = false;
              wasLanDisconnected = false;
              wsConnected = false;
              clearInterval(pollTimer);
              pollTimer = null;
              hideConnToast();
              showPinScreen('已斷線超過 30 分鐘，請重新輸入驗證碼。');
              return null;
            }
            return r.ok ? r.json() : null;
          })
          .then(function(data) {
            if (data) render(data);
          })
          .catch(function() {
            handleTransientDisconnect();
          });
      }, 2000);
    }

    function connectWs() {
      if (!lanToken || stoppedByHost) return;
      if (ws) { try { ws.close(); } catch (e) {} }
      var proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
      try {
        ws = new WebSocket(proto + '//' + location.host + '/ws?token=' + encodeURIComponent(lanToken));
        ws.onopen = function() {
          wsConnected = true;
          disconnectedSinceMs = null;
          stoppedByHost = false;
          pinOverlay.classList.add('hidden');
          document.getElementById('black-error-scene').classList.add('hidden');
          if (!hasConnectedOnce) {
            hasConnectedOnce = true;
            wasLanDisconnected = false;
            showConnToast('connected', '已連接手機', '畫面已開始即時同步', false);
          } else if (wasLanDisconnected) {
            wasLanDisconnected = false;
            showConnToast('reconnected', '已重新連接', '已恢復與手機的即時同步', false);
          }
          if (spAnchorPlaying) {
            spAnchorPerfMs = getPerfNow();
            startSpotifyLoop();
          }
          if (!pollTimer) startPolling();
        };
        ws.onmessage = function(ev) {
          try { render(JSON.parse(ev.data)); } catch (e) {}
        };
        ws.onclose = function() {
          if (stoppedByHost || !lanToken) return;
          handleTransientDisconnect();
        };
      } catch (e) {
        startPolling();
      }
    }

    function attemptTokenReconnect() {
      if (stoppedByHost) return;
      var saved = sessionStorage.getItem('mjlum_lan_token');
      if (!saved) { showPinScreen(''); return; }
      fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: saved })
      })
        .then(function(r) { return r.json().then(function(j) { return { status: r.status, body: j }; }); })
        .then(function(res) {
          if (res.status === 200 && res.body.token) {
            lanToken = res.body.token;
            sessionStorage.setItem('mjlum_lan_token', lanToken);
            document.getElementById('black-error-scene').classList.add('hidden');
            connectWs();
          } else if (res.status === 409) {
            showPinScreen(res.body.message || '已有另一部電視連線中，目前只支援 1 部電視同時顯示。');
          } else {
            sessionStorage.removeItem('mjlum_lan_token');
            lanToken = null;
            hasRenderedScoreboard = false;
            wsConnected = false;
            document.getElementById('black-error-scene').classList.add('hidden');
            showPinScreen(res.body.message || '請重新輸入 4 位數驗證碼。');
          }
        })
        .catch(function() {
          if (!hasRenderedScoreboard || (disconnectedSinceMs !== null && Date.now() - disconnectedSinceMs >= RECONNECT_WINDOW_MS)) {
            showLanError('電視連線已中斷', '請檢查手機與電視是否連接同一 Wi-Fi 網絡；如斷線超過 30 分鐘，請重新輸入驗證碼。');
          }
          if (reconnectTimer) clearTimeout(reconnectTimer);
          reconnectTimer = setTimeout(attemptTokenReconnect, 3000);
        });
    }

    pinForm.addEventListener('submit', function(ev) {
      ev.preventDefault();
      var code = (pinInput.value || '').trim();
      if (!/^\\d{4}$/.test(code)) {
        pinError.textContent = '請輸入 4 位數字驗證碼。';
        return;
      }
      pinError.textContent = '';
      fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: code })
      })
        .then(function(r) { return r.json().then(function(j) { return { status: r.status, body: j }; }); })
        .then(function(res) {
          if (res.status === 200 && res.body.token) {
            stoppedByHost = false;
            disconnectedSinceMs = null;
            lanToken = res.body.token;
            sessionStorage.setItem('mjlum_lan_token', lanToken);
            pinOverlay.classList.add('hidden');
            document.getElementById('black-error-scene').classList.add('hidden');
            connectWs();
          } else {
            pinError.textContent = res.body.message || '驗證碼不正確，請再試一次。';
          }
        })
        .catch(function() {
          pinError.textContent = '無法連接手機，請檢查 Wi-Fi 連線。';
        });
    });

    if (sessionStorage.getItem('mjlum_lan_token')) {
      attemptTokenReconnect();
    }
  }
})();
</script>
</body>
</html>`;
}
