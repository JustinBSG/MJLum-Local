import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { LAN_RECONNECT_WINDOW_MS } from './constants.ts';
import { generateFourDigitPin, LanSessionGate } from './lan-session.ts';

describe('LanSessionGate', () => {
  it('generates a zero-padded 4-digit PIN and regenerates on each start', () => {
    assert.equal(generateFourDigitPin(() => 0), '0000');
    assert.equal(generateFourDigitPin(() => 0.042), '0420');
    assert.equal(generateFourDigitPin(() => 0.9999), '9999');

    const values = [0.1234, 0.5678];
    let idx = 0;
    const gate = new LanSessionGate(() => values[idx++ % values.length]!);

    const first = gate.startSession();
    assert.equal(first.pin, '1234');
    const second = gate.startSession();
    assert.equal(second.pin, '5678');
    assert.notEqual(first.pin, second.pin);
  });

  it('rejects invalid PIN and strictly enforces a single connected TV', () => {
    const gate = new LanSessionGate(() => 0.2589);
    const { pin } = gate.startSession();
    assert.equal(pin, '2589');

    const bad = gate.authenticateWithPin('0000', 'tv-1');
    assert.deepEqual(bad, { ok: false, reason: 'invalid_pin' });

    const ok1 = gate.authenticateWithPin('2589', 'tv-1');
    assert.equal(ok1.ok, true);
    assert.equal(gate.isClientConnected(), true);

    const occupied = gate.authenticateWithPin('2589', 'tv-2');
    assert.deepEqual(occupied, { ok: false, reason: 'tv_occupied' });
  });

  it('auto-reconnects with token under 30 minutes and requires PIN at 30+ minutes', () => {
    const gate = new LanSessionGate(() => 0.4321);
    const { pin } = gate.startSession();
    const auth = gate.authenticateWithPin(pin, 'tv-1');
    assert.equal(auth.ok, true);
    if (!auth.ok) return;

    const dropTime = 1_000_000;
    gate.markClientDisconnected('tv-1', dropTime);
    assert.equal(gate.isClientConnected(), false);

    // 29m 59.999s -> auto-reconnect allowed without PIN
    const under = gate.reconnectWithToken(
      auth.token,
      'tv-1',
      dropTime + LAN_RECONNECT_WINDOW_MS - 1,
    );
    assert.equal(under.ok, true);
    assert.equal(gate.isClientConnected(), true);

    // Drop again and wait exactly 30 minutes -> requires PIN again
    const dropTime2 = 2_000_000;
    gate.markClientDisconnected('tv-1', dropTime2);
    const expired = gate.reconnectWithToken(
      auth.token,
      'tv-1',
      dropTime2 + LAN_RECONNECT_WINDOW_MS,
    );
    assert.deepEqual(expired, { ok: false, reason: 'token_expired' });

    // Re-entering PIN works again
    const reAuth = gate.authenticateWithPin(pin, 'tv-1');
    assert.equal(reAuth.ok, true);
  });

  it('invalidates PIN and token on stopSession', () => {
    const gate = new LanSessionGate(() => 0.7777);
    const { pin } = gate.startSession();
    const auth = gate.authenticateWithPin(pin, 'tv-1');
    assert.equal(auth.ok, true);
    if (!auth.ok) return;

    gate.stopSession();
    assert.equal(gate.getPin(), null);
    assert.equal(gate.isAuthorizedToken(auth.token), false);
    assert.deepEqual(gate.authenticateWithPin(pin, 'tv-1'), { ok: false, reason: 'inactive' });
  });
});
