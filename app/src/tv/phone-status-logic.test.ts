import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  buildPhoneStatus,
  canStartLanServer,
  formatTvDate,
  formatTvTime,
  mergeBatterySnapshot,
  normalizeBatteryLevel,
  rssiToWifiStrength,
} from './phone-status-logic.ts';

describe('phone-status-logic', () => {
  it('formats 24-hour default and 12-hour HK time correctly', () => {
    const morning = new Date(2026, 11, 21, 9, 5, 0);
    const midnight = new Date(2026, 11, 21, 0, 8, 0);
    const evening = new Date(2026, 11, 21, 22, 28, 0);

    assert.equal(formatTvTime(morning, '24h'), '09:05');
    assert.equal(formatTvTime(midnight, '24h'), '00:08');
    assert.equal(formatTvTime(evening, '24h'), '22:28');

    assert.equal(formatTvTime(morning, '12h'), '上午 9:05');
    assert.equal(formatTvTime(midnight, '12h'), '上午 12:08');
    assert.equal(formatTvTime(evening, '12h'), '下午 10:28');
  });

  it('formats HK Chinese date and weekday', () => {
    const date = new Date(2026, 11, 21, 14, 0, 0); // Mon 21 Dec 2026
    assert.equal(formatTvDate(date), '12月21日 週一');
  });

  it('clamps battery percentage and flags iOS <=20% low battery', () => {
    const low = buildPhoneStatus({
      now: new Date(2026, 11, 21, 22, 0, 0),
      timeFormat: '24h',
      batteryLevel: 0.2,
      isCharging: false,
      isLowPowerMode: true,
      wifiConnected: true,
      networkType: 'wifi',
    });
    assert.equal(low.batteryPercent, 20);
    assert.equal(low.isLowBattery, true);
    assert.equal(low.isLowPowerMode, true);
    assert.equal(low.isCharging, false);

    const normal = buildPhoneStatus({
      now: new Date(2026, 11, 21, 22, 0, 0),
      timeFormat: '24h',
      batteryLevel: 0.72,
      isCharging: true,
      isLowPowerMode: false,
      wifiConnected: false,
      networkType: 'cellular',
    });
    assert.equal(normal.batteryPercent, 72);
    assert.equal(normal.isLowBattery, false);
    assert.equal(normal.isCharging, true);

    const unknown = buildPhoneStatus({
      now: new Date(2026, 11, 21, 22, 0, 0),
      timeFormat: '24h',
      batteryLevel: null,
      isCharging: false,
      isLowPowerMode: false,
      wifiConnected: false,
      networkType: 'offline',
    });
    assert.equal(unknown.batteryPercent, null);
    assert.equal(unknown.isLowBattery, false);
  });

  it('allows LAN server on Wi-Fi or private hotspot IPv4 and blocks offline/loopback', () => {
    assert.equal(canStartLanServer('wifi', '192.168.1.42'), true);
    assert.equal(canStartLanServer('cellular', '192.168.43.1'), true);
    assert.equal(canStartLanServer('cellular', '10.0.0.5'), true);
    assert.equal(canStartLanServer('offline', '192.168.1.42'), false);
    assert.equal(canStartLanServer('wifi', '127.0.0.1'), false);
    assert.equal(canStartLanServer('wifi', '0.0.0.0'), false);
    assert.equal(canStartLanServer('wifi', null), false);
    assert.equal(canStartLanServer('cellular', '112.118.10.5'), false);
  });

  it('maps Wi-Fi RSSI dBm to 0-3 signal bars and defaults unknown connected Wi-Fi to 3', () => {
    assert.equal(rssiToWifiStrength(-50, false), 0);
    assert.equal(rssiToWifiStrength(-50, true), 3);
    assert.equal(rssiToWifiStrength(-60, true), 3);
    assert.equal(rssiToWifiStrength(-61, true), 2);
    assert.equal(rssiToWifiStrength(-72, true), 2);
    assert.equal(rssiToWifiStrength(-73, true), 1);
    assert.equal(rssiToWifiStrength(-85, true), 1);
    assert.equal(rssiToWifiStrength(null, true), 3);
    assert.equal(rssiToWifiStrength(undefined, true), 3);
    assert.equal(rssiToWifiStrength(-127, true), 3);
    assert.equal(rssiToWifiStrength(-2147483648, true), 3);
    assert.equal(rssiToWifiStrength(0, true), 3);

    const medium = buildPhoneStatus({
      now: new Date(2026, 11, 21, 22, 0, 0),
      timeFormat: '24h',
      batteryLevel: 0.5,
      isCharging: false,
      isLowPowerMode: false,
      wifiConnected: true,
      wifiRssi: -68,
      networkType: 'wifi',
    });
    assert.equal(medium.wifiStrength, 2);

    const connectedUnknown = buildPhoneStatus({
      now: new Date(2026, 11, 21, 22, 0, 0),
      timeFormat: '24h',
      batteryLevel: 0.5,
      isCharging: false,
      isLowPowerMode: false,
      wifiConnected: true,
      networkType: 'wifi',
    });
    assert.equal(connectedUnknown.wifiStrength, 3);

    const offline = buildPhoneStatus({
      now: new Date(2026, 11, 21, 22, 0, 0),
      timeFormat: '24h',
      batteryLevel: 0.5,
      isCharging: false,
      isLowPowerMode: false,
      wifiConnected: false,
      wifiRssi: -45,
      networkType: 'offline',
    });
    assert.equal(offline.wifiStrength, 0);
  });

  it('normalizes valid battery levels and preserves fallback for unavailable readings', () => {
    assert.equal(normalizeBatteryLevel(0, 0.5), 0);
    assert.equal(normalizeBatteryLevel(0.28, 0.5), 0.28);
    assert.equal(normalizeBatteryLevel(1, 0.5), 1);
    assert.equal(normalizeBatteryLevel(1.02, 0.5), 1);
    assert.equal(normalizeBatteryLevel(-1, 0.3), 0.3);
    assert.equal(normalizeBatteryLevel(Number.NaN, 0.3), 0.3);
    assert.equal(normalizeBatteryLevel(null, 0.3), 0.3);
    assert.equal(normalizeBatteryLevel(undefined, 0.3), 0.3);
    assert.equal(normalizeBatteryLevel(-1, null), null);
  });

  it('merges native battery snapshots while keeping prior valid level on unavailable readings', () => {
    const initial = { level: 0.3, isCharging: false, isLowPowerMode: false };
    assert.deepEqual(mergeBatterySnapshot(null, initial), initial);
    assert.deepEqual(
      mergeBatterySnapshot({ level: 0.25, isCharging: true, lowPowerMode: true }, initial),
      { level: 0.25, isCharging: true, isLowPowerMode: true },
    );
    assert.deepEqual(
      mergeBatterySnapshot({ level: -1, isCharging: true, lowPowerMode: false }, initial),
      { level: 0.3, isCharging: true, isLowPowerMode: false },
    );
    assert.deepEqual(mergeBatterySnapshot({ level: 0 }, initial), {
      level: 0,
      isCharging: false,
      isLowPowerMode: false,
    });
    assert.deepEqual(mergeBatterySnapshot({ level: 1.05 }, initial), {
      level: 1,
      isCharging: false,
      isLowPowerMode: false,
    });
    assert.equal(
      mergeBatterySnapshot({ level: 0.3, isCharging: false, lowPowerMode: false }, initial),
      initial,
    );
  });
});
