import type { TvTimeFormat } from './settings-types.ts';
import type { TvPhoneStatus, TvWifiStrength } from './types.ts';

const HK_WEEKDAYS = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'] as const;

export function formatTvTime(date: Date, timeFormat: TvTimeFormat): string {
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  if (timeFormat === '12h') {
    const period = hours < 12 ? '上午' : '下午';
    const hour12 = hours % 12 === 0 ? 12 : hours % 12;
    return `${period} ${hour12}:${minutes}`;
  }
  return `${String(hours).padStart(2, '0')}:${minutes}`;
}

export function formatTvDate(date: Date): string {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const weekday = HK_WEEKDAYS[date.getDay()] ?? '';
  return `${month}月${day}日 ${weekday}`;
}

export function rssiToWifiStrength(
  rssiDbm: number | null | undefined,
  wifiConnected: boolean,
): TvWifiStrength {
  if (!wifiConnected) return 0;
  if (
    rssiDbm === null ||
    rssiDbm === undefined ||
    !Number.isFinite(rssiDbm) ||
    rssiDbm >= 0 ||
    rssiDbm <= -127
  ) {
    return 3;
  }
  if (rssiDbm >= -60) return 3;
  if (rssiDbm >= -72) return 2;
  return 1;
}

export function normalizeBatteryLevel(
  level: number | null | undefined,
  fallback: number | null = null,
): number | null {
  if (typeof level === 'number' && Number.isFinite(level) && level >= 0) {
    return Math.min(1, level);
  }
  return fallback;
}

export type RawBatterySnapshot = {
  level: number | null;
  isCharging: boolean;
  isLowPowerMode: boolean;
};

export function mergeBatterySnapshot(
  incoming:
    | {
        level?: number | null;
        isCharging?: boolean;
        lowPowerMode?: boolean;
      }
    | null
    | undefined,
  prev: RawBatterySnapshot,
): RawBatterySnapshot {
  if (!incoming) return prev;
  const level = normalizeBatteryLevel(incoming.level, prev.level);
  const isCharging =
    typeof incoming.isCharging === 'boolean' ? incoming.isCharging : prev.isCharging;
  const isLowPowerMode =
    typeof incoming.lowPowerMode === 'boolean'
      ? incoming.lowPowerMode
      : prev.isLowPowerMode;
  if (
    level === prev.level &&
    isCharging === prev.isCharging &&
    isLowPowerMode === prev.isLowPowerMode
  ) {
    return prev;
  }
  return { level, isCharging, isLowPowerMode };
}

export function buildPhoneStatus(raw: {
  now: Date;
  timeFormat: TvTimeFormat;
  batteryLevel: number | null;
  isCharging: boolean;
  isLowPowerMode: boolean;
  wifiConnected: boolean;
  wifiRssi?: number | null;
  networkType: 'wifi' | 'cellular' | 'offline';
}): TvPhoneStatus {
  const batteryPercent =
    raw.batteryLevel !== null && Number.isFinite(raw.batteryLevel) && raw.batteryLevel >= 0
      ? Math.max(0, Math.min(100, Math.round(raw.batteryLevel * 100)))
      : null;

  return {
    timeText: formatTvTime(raw.now, raw.timeFormat),
    dateText: formatTvDate(raw.now),
    timeFormat: raw.timeFormat,
    batteryPercent,
    isCharging: raw.isCharging,
    isLowPowerMode: raw.isLowPowerMode,
    isLowBattery: batteryPercent !== null && batteryPercent <= 20,
    wifiConnected: raw.wifiConnected,
    wifiStrength: rssiToWifiStrength(raw.wifiRssi, raw.wifiConnected),
    networkType: raw.networkType,
  };
}

export function isUsableLanIpv4(ipAddress: string | null | undefined): boolean {
  if (!ipAddress) return false;
  const trimmed = ipAddress.trim();
  if (!trimmed || trimmed === '0.0.0.0' || trimmed === '127.0.0.1') return false;
  const parts = trimmed.split('.');
  if (parts.length !== 4) return false;
  return parts.every((part) => {
    if (!/^\d{1,3}$/.test(part)) return false;
    const n = Number(part);
    return n >= 0 && n <= 255;
  });
}

/**
 * Verifies the phone has a usable local LAN IPv4 address (Wi-Fi or hotspot)
 * before starting the Android embedded Local LAN Web Server.
 */
export function canStartLanServer(
  networkType: 'wifi' | 'cellular' | 'offline',
  ipAddress: string | null,
): boolean {
  if (networkType === 'offline') return false;
  if (!isUsableLanIpv4(ipAddress)) return false;
  // On Android hotspots, some OS versions report cellular or wifi alongside a private LAN IP.
  const trimmed = ipAddress!.trim();
  const isPrivateLan =
    trimmed.startsWith('192.168.') ||
    trimmed.startsWith('10.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(trimmed);
  return networkType === 'wifi' || isPrivateLan;
}
