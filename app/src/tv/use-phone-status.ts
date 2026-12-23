import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import {
  buildPhoneStatus,
  mergeBatterySnapshot,
  type RawBatterySnapshot,
} from './phone-status-logic.ts';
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
  refreshNow: () => void;
};

export function usePhoneStatus(timeFormat: TvTimeFormat): PhoneTelemetry {
  const [now, setNow] = useState(() => new Date());
  const [battery, setBattery] = useState<RawBatterySnapshot>({
    level: null,
    isCharging: false,
    isLowPowerMode: false,
  });
  const [networkType, setNetworkType] = useState<'wifi' | 'cellular' | 'offline'>('offline');
  const [wifiConnected, setWifiConnected] = useState(false);
  const [wifiRssi, setWifiRssi] = useState<number | null>(null);
  const [ipAddress, setIpAddress] = useState<string | null>(null);
  const refreshRef = useRef<() => void>(() => {});

  useEffect(() => {
    let live = true;

    async function refreshBattery() {
      try {
        const nativeInfo = await getMjlumTvDisplayModule()
          ?.getBatteryInfo?.()
          .catch(() => null);
        if (!live) return;
        if (nativeInfo && typeof nativeInfo.level === 'number' && nativeInfo.level >= 0) {
          setBattery((prev) => mergeBatterySnapshot(nativeInfo, prev));
          return;
        }
        const [level, state, lowPower] = await Promise.all([
          getBatteryLevelAsync().catch(() => -1),
          getBatteryStateAsync().catch(() => BatteryState.UNKNOWN),
          isLowPowerModeEnabledAsync().catch(() => false),
        ]);
        if (!live) return;
        setBattery((prev) =>
          mergeBatterySnapshot(
            {
              level,
              isCharging: state === BatteryState.CHARGING || state === BatteryState.FULL,
              lowPowerMode: lowPower,
            },
            prev,
          ),
        );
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
      const nextNow = new Date();
      setNow((prev) =>
        prev.getMinutes() === nextNow.getMinutes() &&
        prev.getHours() === nextNow.getHours() &&
        prev.getDate() === nextNow.getDate() &&
        prev.getMonth() === nextNow.getMonth() &&
        prev.getFullYear() === nextNow.getFullYear()
          ? prev
          : nextNow,
      );
      if (Platform.OS !== 'web') {
        void refreshBattery();
        void refreshNetwork();
      }
    }

    refreshRef.current = refreshAll;
    const interval = setInterval(refreshAll, 5_000);

    if (Platform.OS === 'web') {
      return () => {
        live = false;
        refreshRef.current = () => {};
        clearInterval(interval);
      };
    }

    void refreshBattery();
    void refreshNetwork();
    // Retry shortly after cold start in case UIKit battery monitoring was just enabled and returned -1.
    const coldStartRetry = setTimeout(() => {
      if (live) void refreshBattery();
    }, 1_200);

    const subs: { remove: () => void }[] = [
      AppState.addEventListener('change', (nextState) => {
        if (nextState === 'active') refreshAll();
      }),
      addBatteryLevelListener((ev) => {
        if (live) {
          setBattery((prev) => mergeBatterySnapshot({ level: ev.batteryLevel }, prev));
        }
      }),
      addBatteryStateListener((ev) => {
        if (live) {
          setBattery((prev) =>
            mergeBatterySnapshot(
              {
                isCharging:
                  ev.batteryState === BatteryState.CHARGING ||
                  ev.batteryState === BatteryState.FULL,
              },
              prev,
            ),
          );
          void refreshBattery();
        }
      }),
      addLowPowerModeListener((ev) => {
        if (live) {
          setBattery((prev) => mergeBatterySnapshot({ lowPowerMode: ev.lowPowerMode }, prev));
        }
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

    try {
      const nativeSub = getMjlumTvDisplayModule()?.addListener?.('onBatteryChange', (ev) => {
        if (live) setBattery((prev) => mergeBatterySnapshot(ev, prev));
      });
      if (nativeSub) subs.push(nativeSub);
    } catch {
      // Ignore on older native binaries without onBatteryChange.
    }

    return () => {
      live = false;
      refreshRef.current = () => {};
      clearInterval(interval);
      clearTimeout(coldStartRetry);
      for (const sub of subs) {
        sub.remove();
      }
    };
  }, []);

  const refreshNow = useCallback(() => {
    refreshRef.current();
  }, []);

  const phoneStatus = useMemo(
    () =>
      buildPhoneStatus({
        now,
        timeFormat,
        batteryLevel: battery.level,
        isCharging: battery.isCharging,
        isLowPowerMode: battery.isLowPowerMode,
        wifiConnected,
        wifiRssi,
        networkType,
      }),
    [now, timeFormat, battery, wifiConnected, wifiRssi, networkType],
  );

  return { phoneStatus, ipAddress, refreshNow };
}
