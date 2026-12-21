import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createCustomDraft, setPlayerFormat } from '../rules/setup.ts';
import { recordWin } from '../session/hand.ts';
import { addReserve, startSession, substitute } from '../session/session.ts';
import { buildTvDisplayPayload, computeLatestHand } from './snapshot.ts';
import type { TvPhoneStatus, TvSpotifyState } from './types.ts';

const basePhone: TvPhoneStatus = {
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

const baseSpotify: TvSpotifyState = {
  status: 'disconnected',
  isPlaying: false,
  updatedAtMs: 1000,
  message: '尚未連接 Spotify',
};

describe('TV snapshot builder', () => {
  it('shows idle scene when no session is open or not on active table', () => {
    const rules = createCustomDraft();
    const session = startSession({
      rules,
      names: ['阿明', '家儀', '志豪', '嘉婷'],
      avatars: ['cat', 'dog', 'rabbit', 'mouse'],
      dealerIndex: 0,
      startedAt: '2026-12-21T14:00:00.000Z',
    });

    const noSession = buildTvDisplayPayload({
      session: null,
      isOnActiveTable: false,
      latestHand: null,
      dice: null,
      spotify: baseSpotify,
      phoneStatus: basePhone,
      theme: 'dark',
      error: null,
      nowMs: 1000,
    });
    assert.equal(noSession.scene, 'idle');
    assert.equal(noSession.session, null);
    assert.equal(noSession.phoneStatus.timeText, '22:30');

    const onSettlement = buildTvDisplayPayload({
      session,
      isOnActiveTable: false,
      latestHand: null,
      dice: null,
      spotify: baseSpotify,
      phoneStatus: basePhone,
      theme: 'light',
      error: null,
      nowMs: 1000,
    });
    assert.equal(onSettlement.scene, 'idle');
    assert.equal(onSettlement.theme, 'light');
  });

  it('builds 4-player compass seats, unseated players, and temporary latest hand deltas', () => {
    const rules = createCustomDraft();
    let session = startSession({
      rules,
      names: ['阿明', '家儀', '志豪', '嘉婷'],
      avatars: ['cat', 'dog', 'rabbit', 'mouse'],
      dealerIndex: 0,
      startedAt: '2026-12-21T14:00:00.000Z',
    });
    session = addReserve(session, '阿強', 'panda');
    const reserveId = session.players.find((p) => p.name === '阿強')!.id;
    session = substitute(session, reserveId, 3, false);

    const winnerId = session.players[0]!.id;
    session = recordWin(session, {
      winnerId,
      fan: 3,
      discarderId: null,
    });

    const nowMs = 10_000;
    const latestHand = computeLatestHand(session, nowMs, 8000);
    assert.ok(latestHand !== null);

    const payload = buildTvDisplayPayload({
      session,
      isOnActiveTable: true,
      latestHand,
      dice: null,
      spotify: baseSpotify,
      phoneStatus: basePhone,
      theme: 'dark',
      error: null,
      nowMs: nowMs + 1000,
    });
    assert.equal(payload.scene, 'active');
    assert.ok(payload.session !== null);
    assert.equal(payload.session.seats.length, 4);
    assert.deepEqual(
      payload.session.seats.map((s) => s.wind),
      ['east', 'south', 'west', 'north'],
    );
    assert.equal(payload.session.seats[0]?.isDealer, true);
    assert.ok(payload.session.seats[0]?.avatarSvg?.includes('<svg'));
    assert.equal(payload.session.unseated.length, 1);
    assert.equal(payload.session.unseated[0]?.name, '嘉婷');
    assert.ok(payload.latestHand !== null);
    assert.equal(payload.session.seats[0]?.deltaSign, 'pos');

    // After expiration, latestHand disappears automatically
    const expired = buildTvDisplayPayload({
      session,
      isOnActiveTable: true,
      latestHand,
      dice: null,
      spotify: baseSpotify,
      phoneStatus: basePhone,
      theme: 'dark',
      error: null,
      nowMs: nowMs + 9000,
    });
    assert.equal(expired.latestHand, null);
    assert.equal(expired.session?.seats[0]?.deltaText, null);
  });

  it('omits north seat in 3-player mode while keeping east, south, west', () => {
    const rules = setPlayerFormat(createCustomDraft(), 'three');
    const session = startSession({
      rules,
      names: ['甲', '乙', '丙'],
      avatars: ['cat', 'dog', 'rabbit'],
      dealerIndex: 0,
      startedAt: '2026-12-21T14:00:00.000Z',
    });

    const payload = buildTvDisplayPayload({
      session,
      isOnActiveTable: true,
      latestHand: null,
      dice: null,
      spotify: baseSpotify,
      phoneStatus: basePhone,
      theme: 'dark',
      error: null,
      nowMs: 1000,
    });
    assert.equal(payload.scene, 'active');
    assert.equal(payload.session?.playerFormat, 'three');
    assert.deepEqual(
      payload.session?.seats.map((s) => s.wind),
      ['east', 'south', 'west'],
    );
  });

  it('renders error scene when error overlay is provided', () => {
    const payload = buildTvDisplayPayload({
      session: null,
      isOnActiveTable: false,
      latestHand: null,
      dice: null,
      spotify: baseSpotify,
      phoneStatus: basePhone,
      theme: 'dark',
      error: { title: '電視畫面已中斷', suggestion: '請重新開啟。' },
      nowMs: 1000,
    });
    assert.equal(payload.scene, 'error');
    assert.equal(payload.error?.title, '電視畫面已中斷');
  });
});
