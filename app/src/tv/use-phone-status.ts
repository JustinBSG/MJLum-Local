import { useEffect, useMemo, useState } from 'react';
import { AppState, Platform } from 'react-native';
import {
  addBatteryLevelListener,
  addBatteryStateListener,
  addLowPowerModeListener,
  BatteryState,
  getBatteryLevelAsync,
  getBatteryStateAsync,
  isLowPowerModeEnabledAsync,
} from 'expo-battery';
import {
  addNetworkStateListener,
  getIpAddressAsync,
  getNetworkStateAsync,
  NetworkStateType,
} from 'expo-network';

import { getMjlumTvDisplayModule } from '../../modules/mjlum-tv-display';
import { buildPhoneStatus, normalizeBatteryLevel } from './phone-status-logic.ts';
import type { TvTimeFormat } from './settings-types.ts';
import type { TvPhoneStatus } from './types.ts';

function readWifiRssi(): number | null {
  try {
    const val = getMjlumTvDisplayModule()?.getWifiRssi?.();
    return typeof val === 'number' && Number.isFinite(val) ? val : null;
  } catch {
    return null;
  }
}

function mapNetworkType(
  type: NetworkStateType | undefined,
  isConnected: boolean | undefined,
): { networkType: 'wifi' | 'cellular' | 'offline'; wifiConnected: boolean } {
  if (isConnected === false) {
    return { networkType: 'offline', wifiConnected: false };
  }
  if (type === NetworkStateType.WIFI) {
    return { networkType: 'wifi', wifiConnected: true };
  }
  if (type === NetworkStateType.CELLULAR) {
    return { networkType: 'cellular', wifiConnected: false };
  }
  if (type === NetworkStateType.NONE || type === NetworkStateType.UNKNOWN) {
    return { networkType: 'offline', wifiConnected: false };
  }
  return { networkType: isConnected ? 'wifi' : 'offline', wifiConnected: Boolean(isConnected) };
}

export type PhoneTelemetry = {
  phoneStatus: TvPhoneStatus;
  ipAddress: string | null;
};

export function usePhoneStatus(timeFormat: TvTimeFormat): PhoneTelemetry {
  const [now, setNow] = useState(() => new Date());
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
  const [isCharging, setIsCharging] = useState(false);
  const [isLowPowerMode, setIsLowPowerMode] = useState(false);
  const [networkType, setNetworkType] = useState<'wifi' | 'cellular' | 'offline'>('offline');
  const [wifiConnected, setWifiConnected] = useState(false);
  const [wifiRssi, setWifiRssi] = useState<number | null>(null);
  const [ipAddress, setIpAddress] = useState<string | null>(null);

  useEffect(() => {
    let live = true;

    async function refreshBattery() {
      try {
        const [level, state, lowPower] = await Promise.all([
          getBatteryLevelAsync().catch(() => -1),
          getBatteryStateAsync().catch(() => BatteryState.UNKNOWN),
          isLowPowerModeEnabledAsync().catch(() => false),
        ]);
        if (!live) return;
        setBatteryLevel((prev) => normalizeBatteryLevel(level, prev));
        setIsCharging(state === BatteryState.CHARGING || state === BatteryState.FULL);
        setIsLowPowerMode(lowPower);
      } catch {
        // Ignore on unsupported simulators or previews.
      }
    }

    async function refreshNetwork() {
      try {
        const [net, ip] = await Promise.all([
          getNetworkStateAsync().catch(() => null),
          getIpAddressAsync().catch(() => null),
        ]);
        if (!live) return;
        if (net) {
          const mapped = mapNetworkType(net.type, net.isConnected);
          setNetworkType(mapped.networkType);
          setWifiConnected(mapped.wifiConnected);
        }
        setWifiRssi(readWifiRssi());
        setIpAddress(ip || null);
      } catch {
        // Ignore network query errors.
      }
    }

    function refreshAll() {
      if (!live) return;
      setNow(new Date());
      if (Platform.OS !== 'web') {
        void refreshBattery();
        void refreshNetwork();
      }
    }

    const interval = setInterval(refreshAll, 15_000);

    if (Platform.OS === 'web') {
      return () => {
        live = false;
        clearInterval(interval);
      };
    }

    void refreshBattery();
    void refreshNetwork();

    const subs = [
      AppState.addEventListener('change', (nextState) => {
        if (nextState === 'active') refreshAll();
      }),
      addBatteryLevelListener((ev) => {
        if (live) setBatteryLevel((prev) => normalizeBatteryLevel(ev.batteryLevel, prev));
      }),
      addBatteryStateListener((ev) => {
        if (live) {
          setIsCharging(
            ev.batteryState === BatteryState.CHARGING || ev.batteryState === BatteryState.FULL,
          );
          void refreshBattery();
        }
      }),
      addLowPowerModeListener((ev) => {
        if (live) setIsLowPowerMode(ev.lowPowerMode);
      }),
      addNetworkStateListener((ev) => {
        if (!live) return;
        const mapped = mapNetworkType(ev.type, ev.isConnected);
        setNetworkType(mapped.networkType);
        setWifiConnected(mapped.wifiConnected);
        setWifiRssi(readWifiRssi());
        void getIpAddressAsync()
          .then((ip) => {
            if (live) setIpAddress(ip || null);
          })
          .catch(() => {
            if (live) setIpAddress(null);
          });
      }),
    ];

    return () => {
      live = false;
      clearInterval(interval);
      for (const sub of subs) {
        sub.remove();
      }
    };
  }, []);

  const phoneStatus = useMemo(
    () =>
      buildPhoneStatus({
        now,
        timeFormat,
        batteryLevel,
        isCharging,
        isLowPowerMode,
        wifiConnected,
        wifiRssi,
        networkType,
      }),
    [now, timeFormat, batteryLevel, isCharging, isLowPowerMode, wifiConnected, wifiRssi, networkType],
  );

  return { phoneStatus, ipAddress };
}
