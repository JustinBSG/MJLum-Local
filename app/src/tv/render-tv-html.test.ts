import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createCustomDraft } from '../rules/setup.ts';
import { startSession } from '../session/session.ts';
import { buildTvHtmlDocument, escapeHtml } from './render-tv-html.ts';
import { buildTvDisplayPayload } from './snapshot.ts';
import type { TvPhoneStatus, TvSpotifyState } from './types.ts';

const phone: TvPhoneStatus = {
  timeText: '22:30',
  dateText: '12月21日 週一',
  timeFormat: '24h',
  batteryPercent: 72,
  isCharging: false,
  isLowPowerMode: false,
  isLowBattery: false,
  wifiConnected: true,
  networkType: 'wifi',
};

const spotify: TvSpotifyState = {
  status: 'playing',
  isPlaying: true,
  title: '胭脂扣 <script>alert(1)</script>',
  artist: 'Novel & Friends',
  albumArtUrl: 'https://example.com/art.jpg',
  durationMs: 240_000,
  progressMs: 60_000,
  updatedAtMs: 1000,
};

describe('render-tv-html', () => {
  it('escapes HTML characters cleanly', () => {
    assert.equal(escapeHtml('<script>"a" & \'b\'</script>'), '&lt;script&gt;&quot;a&quot; &amp; &#39;b&#39;&lt;/script&gt;');
  });

  it('includes all confirmed 16:9 Layout A elements with zero external links', () => {
    const session = startSession({
      rules: createCustomDraft(),
      names: ['阿明', '家儀', '志豪', '嘉婷'],
      avatars: ['cat', 'dog', 'rabbit', 'mouse'],
      dealerIndex: 0,
      startedAt: '2026-12-21T14:00:00.000Z',
    });
    const payload = buildTvDisplayPayload({
      session,
      isOnActiveTable: true,
      latestHand: null,
      dice: null,
      spotify,
      phoneStatus: phone,
      theme: 'dark',
      error: null,
      nowMs: 1000,
    });

    const html = buildTvHtmlDocument(payload, { lanMode: false });
    for (const id of [
      'seat-north',
      'seat-east',
      'seat-south',
      'seat-west',
      'unseated-strip',
      'spotify-card',
      'black-error-scene',
      'dice-overlay',
      'hand-toast',
      'pin-overlay',
      'window.__mjlumUpdate',
    ]) {
      assert.ok(html.includes(id), `Expected HTML to include ${id}`);
    }
    // No external CDN scripts or stylesheets
    assert.equal(/<script[^>]+src=["']https?:\/\//i.test(html), false);
    assert.equal(/<link[^>]+href=["']https?:\/\//i.test(html), false);
    // Injected payload cannot break out of <script>
    assert.equal(html.includes('</script><script>'), false);
    assert.ok(html.includes('\\u003cscript\\u003e'));
    // In direct mode, pin overlay starts hidden
    assert.ok(html.includes('class="pin-overlay hidden" id="pin-overlay"'));
  });

  it('shows pin overlay in LAN mode and escapes error copy', () => {
    const payload = buildTvDisplayPayload({
      session: null,
      isOnActiveTable: false,
      latestHand: null,
      dice: null,
      spotify: { status: 'disconnected', isPlaying: false, updatedAtMs: 0 },
      phoneStatus: phone,
      theme: 'light',
      error: { title: '<b>斷線</b>', suggestion: '請重試 & 檢查' },
      nowMs: 1000,
    });

    const html = buildTvHtmlDocument(payload, { lanMode: true });
    assert.ok(html.includes('class="pin-overlay" id="pin-overlay"'));
    assert.ok(html.includes('class="tv-screen theme-light"'));
    assert.ok(html.includes('&lt;b&gt;斷線&lt;/b&gt;'));
    assert.ok(html.includes('請重試 &amp; 檢查'));
  });

  it('includes hold-last-frame transient disconnect handling and 30-minute reconnect window', () => {
    const payload = buildTvDisplayPayload({
      session: null,
      isOnActiveTable: false,
      latestHand: null,
      dice: null,
      spotify: { status: 'disconnected', isPlaying: false, updatedAtMs: 0 },
      phoneStatus: phone,
      theme: 'dark',
      error: null,
      nowMs: 1000,
    });

    const html = buildTvHtmlDocument(payload, { lanMode: true });
    assert.ok(html.includes('hasRenderedScoreboard'));
    assert.ok(html.includes('handleTransientDisconnect'));
    assert.ok(html.includes('RECONNECT_WINDOW_MS = 30 * 60 * 1000'));
    assert.ok(html.includes('if (LAN_MODE && !wsConnected) return;'));
  });

  it('renders latest iOS pill battery with clipped in-pill numeric value and charging bolt', () => {
    const payload = buildTvDisplayPayload({
      session: null,
      isOnActiveTable: false,
      latestHand: null,
      dice: null,
      spotify: { status: 'disconnected', isPlaying: false, updatedAtMs: 0 },
      phoneStatus: { ...phone, batteryPercent: 30, isCharging: true },
      theme: 'dark',
      error: null,
      nowMs: 1000,
    });

    const html = buildTvHtmlDocument(payload, { lanMode: false });
    assert.equal(html.includes('ios-battery-pct'), false);
    assert.ok(html.includes('id="batContentFill"'));
    assert.ok(html.includes('id="batText"'));
    assert.ok(html.includes('id="batTextFill"'));
    assert.ok(html.includes('id="batBolt"'));
    assert.ok(html.includes('id="batBoltFill"'));
    assert.ok(html.includes('bat-has-bolt'));
    assert.ok(html.includes('bat-full'));
    assert.ok(html.includes('clip-path'));
    assert.ok(html.includes("var batLabel = pct == null ? '--' : String(pct);"));
  });

  it('includes TV-side connect, reconnect, and disconnect status toast notifications', () => {
    const payload = buildTvDisplayPayload({
      session: null,
      isOnActiveTable: false,
      latestHand: null,
      dice: null,
      spotify: { status: 'disconnected', isPlaying: false, updatedAtMs: 0 },
      phoneStatus: phone,
      theme: 'dark',
      error: null,
      nowMs: 1000,
    });

    const html = buildTvHtmlDocument(payload, { lanMode: true });
    for (const marker of [
      'id="conn-toast"',
      'showConnToast',
      '已連接手機',
      '已重新連接',
      '已與手機斷線',
    ]) {
      assert.ok(html.includes(marker), `Expected HTML to include ${marker}`);
    }
  });

  it('animates Spotify progress smoothly via requestAnimationFrame and scaleX without 500ms interval snapping', () => {
    const payload = buildTvDisplayPayload({
      session: null,
      isOnActiveTable: false,
      latestHand: null,
      dice: null,
      spotify,
      phoneStatus: phone,
      theme: 'dark',
      error: null,
      nowMs: 1000,
    });

    const html = buildTvHtmlDocument(payload, { lanMode: false });
    assert.ok(html.includes('transform: scaleX(0);'));
    assert.ok(html.includes('transform-origin: left center;'));
    assert.ok(html.includes('requestAnimationFrame'));
    assert.ok(html.includes('syncSpotifyAnchor'));
    assert.equal(html.includes('setInterval(updateSpotifyProgress, 500)'), false);
  });

  it('places the animated 6-bar iOS-style waveform to the right of the song title', () => {
    const payload = buildTvDisplayPayload({
      session: null,
      isOnActiveTable: false,
      latestHand: null,
      dice: null,
      spotify,
      phoneStatus: phone,
      theme: 'dark',
      error: null,
      nowMs: 1000,
    });

    const html = buildTvHtmlDocument(payload, { lanMode: false });
    const rowIdx = html.indexOf('class="track-meta-row"');
    const titleIdx = html.indexOf('id="spTitle"');
    const waveIdx = html.indexOf('id="spWave"');
    assert.ok(rowIdx > -1 && titleIdx > rowIdx && waveIdx > titleIdx);
    const waveSnippet = html.slice(waveIdx, waveIdx + 120);
    assert.equal((waveSnippet.match(/<span><\/span>/g) ?? []).length, 6);
    assert.ok(html.includes('updateWaveform'));
    assert.ok(html.includes('scaleY('));
  });

  it('sizes player stage to table layout and locks Spotify panel to iPod ratio with marquee', () => {
    const payload = buildTvDisplayPayload({
      session: null,
      isOnActiveTable: false,
      latestHand: null,
      dice: null,
      spotify,
      phoneStatus: phone,
      theme: 'dark',
      error: null,
      nowMs: 1000,
    });

    const html = buildTvHtmlDocument(payload, { lanMode: false });
    assert.ok(html.includes('aspect-ratio: 21 / 20;'));
    assert.ok(html.includes('aspect-ratio: 618 / 1035;'));
    assert.ok(html.includes('width: min(100%, 20.5vw);'));
    assert.ok(html.includes('class="marquee-viewport track-title" id="spTitleWrap"'));
    assert.ok(html.includes('class="marquee-viewport track-artist" id="spArtistWrap"'));
    assert.ok(html.includes('@keyframes mjlumMarquee'));
    assert.ok(html.includes('scheduleMarqueeRefresh'));
  });

  it('renders a tightly cropped iPhone-style 3-bar Wi-Fi icon driven by wifiStrength', () => {
    const payload = buildTvDisplayPayload({
      session: null,
      isOnActiveTable: false,
      latestHand: null,
      dice: null,
      spotify: { status: 'disconnected', isPlaying: false, updatedAtMs: 0 },
      phoneStatus: { ...phone, wifiConnected: true, wifiStrength: 2 },
      theme: 'light',
      error: null,
      nowMs: 1000,
    });

    const html = buildTvHtmlDocument(payload, { lanMode: false });
    assert.ok(html.includes('id="stWifiIcon" viewBox="0 0 24 18"'));
    assert.ok(html.includes('id="wifiBar1"'));
    assert.ok(html.includes('id="wifiBar2"'));
    assert.ok(html.includes('id="wifiBar3"'));
    assert.ok(html.includes('ps.wifiStrength'));
  });

  it('enforces the iPad 19:26 portrait player card ratio on the compass board', () => {
    const payload = buildTvDisplayPayload({
      session: null,
      isOnActiveTable: false,
      latestHand: null,
      dice: null,
      spotify: { status: 'disconnected', isPlaying: false, updatedAtMs: 0 },
      phoneStatus: phone,
      theme: 'light',
      error: null,
      nowMs: 1000,
    });

    const html = buildTvHtmlDocument(payload, { lanMode: false });
    assert.ok(html.includes('grid-template-rows: repeat(3, minmax(0, 1fr));'));
    assert.ok(html.includes('aspect-ratio: 19 / 26;'));
  });

  it('auto-slides overflowing unseated players strip using the marquee viewport and signature guard', () => {
    const payload = buildTvDisplayPayload({
      session: null,
      isOnActiveTable: false,
      latestHand: null,
      dice: null,
      spotify: { status: 'disconnected', isPlaying: false, updatedAtMs: 0 },
      phoneStatus: phone,
      theme: 'light',
      error: null,
      nowMs: 1000,
    });

    const html = buildTvHtmlDocument(payload, { lanMode: false });
    assert.ok(html.includes('class="marquee-viewport unseated-viewport" id="unseatedWrap"'));
    assert.ok(html.includes('class="marquee-track unseated-list" id="unseatedList"'));
    assert.ok(html.includes('.marquee-track.unseated-list'));
    assert.ok(html.includes("measureMarquee('unseatedWrap', 'unseatedList',"));
    assert.ok(html.includes('@keyframes mjlumUnseatedMarquee'));
    assert.ok(html.includes('vwPerSec: 0.012'));
    assert.ok(html.includes('lastUnseatedSig'));
    assert.ok(html.includes("scheduleMarqueeRefresh('unseated')"));
  });

  it('applies Apple Liquid Glass styling, ambient album-art glow, and accessibility fallbacks', () => {
    const payload = buildTvDisplayPayload({
      session: null,
      isOnActiveTable: false,
      latestHand: null,
      dice: null,
      spotify,
      phoneStatus: phone,
      theme: 'dark',
      error: null,
      nowMs: 1000,
    });

    const html = buildTvHtmlDocument(payload, { lanMode: true });
    for (const marker of [
      '<meta name="color-scheme" content="dark light" />',
      'backdrop-filter:',
      '-webkit-backdrop-filter:',
      'saturate(',
      'inset 0 1px 0',
      'id="spAmbient"',
      'id="spAmbientImg"',
      'class="pin-card"',
      '@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))',
      '@media (prefers-reduced-transparency: reduce)',
      '@media (forced-colors: active)',
    ]) {
      assert.ok(html.includes(marker), `Expected HTML to include ${marker}`);
    }
    const errIdx = html.indexOf('.black-error-scene {');
    assert.ok(errIdx > -1);
    assert.ok(html.slice(errIdx, errIdx + 120).includes('background: #000000;'));
  });

  it('centers the scoreboard with reduced-motion-safe animation when Spotify is disconnected', () => {
    const disconnectedPayload = buildTvDisplayPayload({
      session: null,
      isOnActiveTable: false,
      latestHand: null,
      dice: null,
      spotify: { status: 'disconnected', isPlaying: false, updatedAtMs: 0 },
      phoneStatus: phone,
      theme: 'dark',
      error: null,
      nowMs: 1000,
    });
    const connectedPayload = buildTvDisplayPayload({
      session: null,
      isOnActiveTable: false,
      latestHand: null,
      dice: null,
      spotify,
      phoneStatus: phone,
      theme: 'dark',
      error: null,
      nowMs: 1000,
    });

    const disconnectedHtml = buildTvHtmlDocument(disconnectedPayload, { lanMode: false });
    const connectedHtml = buildTvHtmlDocument(connectedPayload, { lanMode: false });

    assert.ok(disconnectedHtml.includes('class="tv-main spotify-disconnected" id="tvMain"'));
    assert.ok(disconnectedHtml.includes('id="rightPane" aria-hidden="true"'));
    assert.ok(connectedHtml.includes('class="tv-main" id="tvMain"'));
    assert.equal(connectedHtml.includes('class="tv-main spotify-disconnected" id="tvMain"'), false);

    for (const marker of [
      '--tv-center-shift',
      'updateTvCenterShift',
      '.tv-main.tv-animated',
      '@media (prefers-reduced-motion: no-preference)',
      'translateX(var(--tv-center-shift))',
    ]) {
      assert.ok(disconnectedHtml.includes(marker), `Expected HTML to include ${marker}`);
    }
  });
});
