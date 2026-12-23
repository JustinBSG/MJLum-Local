import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState, Platform } from 'react-native';

import {
  getMjlumTvDisplayModule,
  isNativeTvSupported,
} from '../../modules/mjlum-tv-display';
import type { Session } from '../session/types.ts';
import {
  DEFAULT_LAN_PORT,
  DICE_OVERLAY_AUTO_HIDE_MS,
  IOS_DISCONNECTED_ERROR,
  LATEST_HAND_DURATION_MS,
  NO_WIFI_PROMPT_MESSAGE,
  NO_WIFI_PROMPT_TITLE,
  TV_STATUS_TOAST_DURATION_MS,
} from './constants.ts';
import {
  requestTvNotificationPermission,
  sendTvConnectedNotification,
  sendTvDisconnectedNotification,
  sendTvReconnectedNotification,
} from './notifications.ts';
import { canStartLanServer, isUsableLanIpv4 } from './phone-status-logic.ts';
import { buildTvHtmlDocument } from './render-tv-html.ts';
import { useTvSettingsRepository } from './settings-repository.ts';
import {
  DEFAULT_TV_SETTINGS,
  type TvSettings,
  type TvTheme,
  type TvTimeFormat,
} from './settings-types.ts';
import { buildTvDisplayPayload, computeLatestHand } from './snapshot.ts';
import {
  connectSpotifyWithPkce,
  disconnectSpotify as disconnectSpotifyClient,
  fetchSpotifyNowPlaying,
  loadSpotifyTokens,
  resolveSpotifyClientId,
} from './spotify-client.ts';
import {
  createDisconnectedSpotifyState,
  type SpotifyTokens,
} from './spotify-logic.ts';
import type {
  TvConnectionMode,
  TvConnectionNotice,
  TvDiceOverlay,
  TvDisplayPayload,
  TvErrorOverlay,
  TvLatestHand,
  TvSpotifyState,
} from './types.ts';
import { usePhoneStatus } from './use-phone-status.ts';

export type TvTemplateBuilder = (
  payload: TvDisplayPayload,
  options: { lanMode: boolean },
) => string;

let registeredTemplateBuilder: TvTemplateBuilder | null = null;

export function registerTvHtmlBuilder(builder: TvTemplateBuilder): void {
  registeredTemplateBuilder = builder;
}

function buildDefaultHtml(payload: TvDisplayPayload, options: { lanMode: boolean }): string {
  return registeredTemplateBuilder
    ? registeredTemplateBuilder(payload, options)
    : buildTvHtmlDocument(payload, options);
}

export type TvDisplayContextValue = {
  settings: TvSettings;
  nativeSupported: boolean;
  connectionMode: TvConnectionMode;
  connected: boolean;
  errorOverlayActive: boolean;
  lanUrl: string | null;
  lanPin: string | null;
  lanClientConnected: boolean;
  lanError: string | null;
  ipAddress: string | null;
  spotifyConnected: boolean;
  spotifyBusy: boolean;
  spotifyError: string | null;
  payload: TvDisplayPayload;
  setSessionContext: (session: Session | null, isOnActiveTable: boolean) => void;
  broadcastLatestHand: (session: Session) => void;
  broadcastDice: (dice: TvDiceOverlay | null) => void;
  updateSettings: (patch: Partial<TvSettings>) => Promise<void>;
  setTimeFormat: (format: TvTimeFormat) => Promise<void>;
  setTvTheme: (theme: TvTheme) => Promise<void>;
  openMiracastPicker: () => Promise<boolean>;
  startLanSharing: () => Promise<{ ok: boolean; title?: string; message?: string }>;
  stopLanSharing: () => Promise<void>;
  stopTvSharing: () => Promise<void>;
  resumeTvSharing: () => Promise<void>;
  connectSpotify: (clientIdOverride?: string) => Promise<void>;
  disconnectSpotify: () => Promise<void>;
};

const TvDisplayContext = createContext<TvDisplayContextValue | null>(null);

export function TvDisplayProvider({ children }: { children: ReactNode }) {
  const settingsRepo = useTvSettingsRepository();
  const [settings, setSettings] = useState<TvSettings>(DEFAULT_TV_SETTINGS);
  const [session, setSession] = useState<Session | null>(null);
  const [isOnActiveTable, setIsOnActiveTable] = useState(false);
  const [latestHand, setLatestHand] = useState<TvLatestHand | null>(null);
  const [dice, setDice] = useState<TvDiceOverlay | null>(null);
  const [errorOverlay, setErrorOverlay] = useState<TvErrorOverlay | null>(null);
  const [connectionNotice, setConnectionNotice] = useState<TvConnectionNotice | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [connectionMode, setConnectionMode] = useState<TvConnectionMode>(() => {
    const status = getMjlumTvDisplayModule()?.getDisplayStatus();
    if (status?.connected || status?.lanRunning) return status.mode;
    return 'idle';
  });
  const [connected, setConnected] = useState(() => {
    return Boolean(getMjlumTvDisplayModule()?.getDisplayStatus().connected);
  });
  const [lanPort, setLanPort] = useState<number | null>(() => {
    const status = getMjlumTvDisplayModule()?.getDisplayStatus();
    return status?.lanRunning && status.port ? status.port : null;
  });
  const [lanPin, setLanPin] = useState<string | null>(() => {
    const status = getMjlumTvDisplayModule()?.getDisplayStatus();
    return status?.lanRunning && status.pin ? status.pin : null;
  });
  const [lanClientConnected, setLanClientConnected] = useState(() => {
    return Boolean(getMjlumTvDisplayModule()?.getDisplayStatus().lanClientConnected);
  });
  const [lanError, setLanError] = useState<string | null>(null);
  const [nativeLanIp, setNativeLanIp] = useState<string | null>(() => {
    return getMjlumTvDisplayModule()?.getDisplayStatus().ip || null;
  });

  const [spotifyTokens, setSpotifyTokens] = useState<SpotifyTokens | null>(null);
  const [spotifyState, setSpotifyState] = useState<TvSpotifyState>(() =>
    createDisconnectedSpotifyState(Date.now()),
  );
  const [spotifyBusy, setSpotifyBusy] = useState(false);
  const [spotifyError, setSpotifyError] = useState<string | null>(null);

  const handTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const diceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const connNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hadConnectedModeRef = useRef<Record<'airplay' | 'miracast' | 'lan', boolean>>({
    airplay: false,
    miracast: false,
    lan: false,
  });
  const isConnectedByModeRef = useRef<Record<'airplay' | 'miracast' | 'lan', boolean>>({
    airplay: false,
    miracast: false,
    lan: false,
  });
  const templateLoadedRef = useRef(false);
  const lastPushedPayloadJsonRef = useRef<string | null>(null);
  const lastPushedArtRef = useRef<string | null | undefined>(undefined);

  const emitConnectionNotice = useCallback(
    (kind: TvConnectionNotice['kind'], title: string, message?: string) => {
      const notice: TvConnectionNotice = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        kind,
        title,
        message,
      };
      setConnectionNotice(notice);
      if (connNoticeTimerRef.current) clearTimeout(connNoticeTimerRef.current);
      connNoticeTimerRef.current = setTimeout(() => {
        setConnectionNotice(null);
      }, TV_STATUS_TOAST_DURATION_MS);
    },
    [],
  );

  const notifyConnected = useCallback(
    (mode: 'airplay' | 'miracast' | 'lan') => {
      if (isConnectedByModeRef.current[mode]) return;
      isConnectedByModeRef.current[mode] = true;
      const label =
        mode === 'airplay' ? 'AirPlay' : mode === 'miracast' ? '無線顯示' : '電視瀏覽器';
      const isReconnect = hadConnectedModeRef.current[mode];
      hadConnectedModeRef.current[mode] = true;
      void requestTvNotificationPermission().then(() => {
        if (isReconnect) {
          void sendTvReconnectedNotification(`${label} 已重新連接`);
        } else {
          void sendTvConnectedNotification(`${label} 已連接`);
        }
      });
      emitConnectionNotice(
        isReconnect ? 'reconnected' : 'connected',
        isReconnect ? '已重新連接' : '已連接電視',
        isReconnect ? `${label} 已恢復即時同步` : `${label} 已開始即時同步`,
      );
    },
    [emitConnectionNotice],
  );

  const notifyDisconnected = useCallback(
    (mode: 'airplay' | 'miracast' | 'lan', reason: string, explicitStop = false) => {
      const wasConnected = isConnectedByModeRef.current[mode];
      isConnectedByModeRef.current[mode] = false;
      if (explicitStop) {
        hadConnectedModeRef.current[mode] = false;
      }
      if (!wasConnected) return;
      void sendTvDisconnectedNotification(reason);
      emitConnectionNotice('disconnected', '已中斷連線', reason);
    },
    [emitConnectionNotice],
  );

  const nativeSupported = useMemo(() => isNativeTvSupported(), []);
  const { phoneStatus, ipAddress, refreshNow: refreshPhoneStatus } = usePhoneStatus(
    settings.timeFormat,
  );
  const lanUrl = useMemo(() => {
    const effectiveIp = isUsableLanIpv4(nativeLanIp) ? nativeLanIp : ipAddress;
    if (!lanPort || !effectiveIp) return null;
    return `http://${effectiveIp}:${lanPort}`;
  }, [lanPort, ipAddress, nativeLanIp]);

  // Load persisted TV settings and Spotify tokens on mount.
  useEffect(() => {
    let live = true;
    void settingsRepo.get().then((loaded) => {
      if (live) setSettings(loaded);
    });
    void loadSpotifyTokens().then((tokens) => {
      if (!live) return;
      if (tokens) {
        setSpotifyTokens(tokens);
      }
    });
    return () => {
      live = false;
    };
  }, [settingsRepo]);

  // Clear timers on unmount.
  useEffect(
    () => () => {
      if (handTimerRef.current) clearTimeout(handTimerRef.current);
      if (diceTimerRef.current) clearTimeout(diceTimerRef.current);
      if (connNoticeTimerRef.current) clearTimeout(connNoticeTimerRef.current);
    },
    [],
  );

  // Poll Spotify now-playing metadata when connected.
  useEffect(() => {
    if (!spotifyTokens) return;
    let live = true;
    const isOffline = phoneStatus.networkType === 'offline';
    const clientId = resolveSpotifyClientId(settings.spotifyClientId);

    async function poll() {
      const result = await fetchSpotifyNowPlaying({
        tokens: spotifyTokens,
        clientId,
        isOffline,
      });
      if (!live) return;
      setSpotifyState(result.state);
      if (result.state.status === 'expired') {
        setSpotifyError(result.state.suggestion ?? result.state.message ?? null);
      } else if (
        result.state.status === 'playing' ||
        result.state.status === 'paused' ||
        result.state.status === 'empty'
      ) {
        setSpotifyError(null);
      }
      if (result.tokens && result.tokens.accessToken !== spotifyTokens?.accessToken) {
        setSpotifyTokens(result.tokens);
      }
    }

    void poll();
    const interval = setInterval(() => {
      void poll();
    }, 5000);

    return () => {
      live = false;
      clearInterval(interval);
    };
  }, [spotifyTokens, phoneStatus.networkType, settings.spotifyClientId]);

  const payload = useMemo(
    () =>
      buildTvDisplayPayload({
        session,
        isOnActiveTable,
        latestHand,
        dice,
        spotify: spotifyState,
        phoneStatus,
        theme: settings.tvTheme,
        error: errorOverlay,
        connectionNotice,
        nowMs,
      }),
    [session, isOnActiveTable, latestHand, dice, spotifyState, phoneStatus, settings.tvTheme, errorOverlay, connectionNotice, nowMs],
  );

  const payloadRef = useRef<TvDisplayPayload>(payload);
  useEffect(() => {
    payloadRef.current = payload;
  }, [payload]);

  // Push payload updates to native module (iOS AirPlay / Android Miracast / Android LAN).
  useEffect(() => {
    const mod = getMjlumTvDisplayModule();
    if (!mod) return;
    if (!templateLoadedRef.current) {
      templateLoadedRef.current = true;
      const html = buildDefaultHtml(payload, { lanMode: false });
      void mod.setHtmlTemplate(html).catch(() => {});
    }
    if (!connected && !lanClientConnected && lanPin === null) return;
    const json = JSON.stringify(payload);
    if (json !== lastPushedPayloadJsonRef.current) {
      lastPushedPayloadJsonRef.current = json;
      void mod.updatePayload(json).catch(() => {});
    }
    const artUri = payload.spotify.albumArtDataUri ?? null;
    if (artUri !== lastPushedArtRef.current) {
      lastPushedArtRef.current = artUri;
      void mod.updateArtwork(artUri, null).catch(() => {});
    }
  }, [payload, connected, lanClientConnected, lanPin]);

  // Subscribe to native TV display lifecycle events.
  useEffect(() => {
    const mod = getMjlumTvDisplayModule();
    if (!mod) return;

    const stateSub = mod.addListener('onDisplayStateChange', (ev) => {
      setConnected(ev.connected);
      setConnectionMode(ev.connected ? ev.mode : 'idle');
      if (ev.connected) {
        setErrorOverlay(null);
        refreshPhoneStatus();
        const html = buildDefaultHtml(payloadRef.current, { lanMode: false });
        const json = JSON.stringify(payloadRef.current);
        lastPushedPayloadJsonRef.current = json;
        lastPushedArtRef.current = undefined;
        void mod.setHtmlTemplate(html).catch(() => {});
        void mod.updatePayload(json).catch(() => {});
        if (ev.mode === 'airplay' || ev.mode === 'miracast') {
          notifyConnected(ev.mode);
        }
      }
    });

    const disconnectSub = mod.addListener('onDisconnect', (ev) => {
      setConnected(false);
      if (ev.mode === 'lan') {
        setLanClientConnected(false);
      } else {
        setConnectionMode('idle');
      }
      notifyDisconnected(
        ev.mode,
        ev.mode === 'airplay'
          ? 'AirPlay 已中斷'
          : ev.mode === 'miracast'
            ? '無線顯示已中斷'
            : '電視瀏覽器已離線',
      );
    });

    const lanSub = mod.addListener('onLanStateChange', (ev) => {
      if (ev.running) {
        setConnectionMode('lan');
        setLanPin(ev.pin || null);
        setLanPort(ev.port || null);
        setLanClientConnected(ev.clientConnected);
        setConnected(ev.clientConnected);
        if (ev.clientConnected) {
          refreshPhoneStatus();
          notifyConnected('lan');
        } else {
          notifyDisconnected('lan', '電視瀏覽器已離線');
        }
      } else {
        setLanPin(null);
        setLanPort(null);
        setLanClientConnected(false);
        setConnected(false);
        setConnectionMode((prev) => (prev === 'lan' ? 'idle' : prev));
        notifyDisconnected('lan', '已停止區域網絡投放', true);
      }
    });

    return () => {
      stateSub.remove();
      disconnectSub.remove();
      lanSub.remove();
    };
  }, [notifyConnected, notifyDisconnected, refreshPhoneStatus]);

  // Resume live updates automatically when the app returns to foreground after phone sleep
  // or returning from another app / Control Center Screen Mirroring.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        setNowMs(Date.now());
        refreshPhoneStatus();
        const mod = getMjlumTvDisplayModule();
        if (mod) {
          const status = mod.getDisplayStatus();
          if (Platform.OS === 'ios') {
            setConnected(Boolean(status.connected));
            setConnectionMode(status.connected || status.lanRunning ? status.mode : 'idle');
            setLanPin(status.lanRunning && status.pin ? status.pin : null);
            setLanPort(status.lanRunning && status.port ? status.port : null);
            setLanClientConnected(Boolean(status.lanClientConnected));
            if (status.ip) {
              setNativeLanIp(status.ip);
            }
          }
          const json = JSON.stringify(payloadRef.current);
          const artUri = payloadRef.current.spotify.albumArtDataUri ?? null;
          lastPushedPayloadJsonRef.current = json;
          lastPushedArtRef.current = artUri;
          void mod.updatePayload(json).catch(() => {});
          void mod.updateArtwork(artUri, null).catch(() => {});
        }
      }
    });
    return () => sub.remove();
  }, [refreshPhoneStatus]);

  const setSessionContext = useCallback((nextSession: Session | null, onTable: boolean) => {
    setSession(nextSession);
    setIsOnActiveTable(onTable);
  }, []);

  const broadcastLatestHand = useCallback((nextSession: Session) => {
    const currentNow = Date.now();
    const hand = computeLatestHand(nextSession, currentNow, LATEST_HAND_DURATION_MS);
    setNowMs(currentNow);
    setSession(nextSession);
    setLatestHand(hand);
    if (handTimerRef.current) clearTimeout(handTimerRef.current);
    if (hand) {
      handTimerRef.current = setTimeout(() => {
        setNowMs(Date.now());
        setLatestHand(null);
      }, LATEST_HAND_DURATION_MS);
    }
  }, []);

  const broadcastDice = useCallback((nextDice: TvDiceOverlay | null) => {
    setDice(nextDice);
    if (diceTimerRef.current) {
      clearTimeout(diceTimerRef.current);
      diceTimerRef.current = null;
    }
    if (nextDice && !nextDice.rolling) {
      diceTimerRef.current = setTimeout(() => {
        setDice(null);
      }, DICE_OVERLAY_AUTO_HIDE_MS);
    }
  }, []);

  const updateSettings = useCallback(
    async (patch: Partial<TvSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        void settingsRepo.save(next);
        return next;
      });
    },
    [settingsRepo],
  );

  const setTimeFormat = useCallback(
    async (timeFormat: TvTimeFormat) => {
      await updateSettings({ timeFormat });
    },
    [updateSettings],
  );

  const setTvTheme = useCallback(
    async (tvTheme: TvTheme) => {
      await updateSettings({ tvTheme });
    },
    [updateSettings],
  );

  const openMiracastPicker = useCallback(async (): Promise<boolean> => {
    const mod = getMjlumTvDisplayModule();
    if (!mod || Platform.OS !== 'android') return false;
    await requestTvNotificationPermission();
    setLanError(null);
    return mod.openWirelessDisplayPicker();
  }, []);

  const stopLanSharing = useCallback(async (): Promise<void> => {
    const mod = getMjlumTvDisplayModule();
    notifyDisconnected('lan', '已停止區域網絡投放', true);
    await mod?.stopLanServer().catch(() => {});
    setLanPin(null);
    setLanPort(null);
    setLanClientConnected(false);
    setLanError(null);
    const status = mod?.getDisplayStatus();
    if (status?.connected && status.mode !== 'lan') {
      setConnectionMode(status.mode);
      setConnected(true);
    } else {
      setConnectionMode('idle');
      setConnected(false);
    }
  }, [notifyDisconnected]);

  const startLanSharing = useCallback(async (): Promise<{
    ok: boolean;
    title?: string;
    message?: string;
  }> => {
    if (Platform.OS !== 'android' && Platform.OS !== 'ios') {
      return { ok: false, title: '不支援網頁預覽', message: '區域網絡電視瀏覽器模式僅供 iOS 及 Android 裝置使用。' };
    }
    const mod = getMjlumTvDisplayModule();
    if (!mod) {
      const msg = '目前為 Expo Go 預覽模式，請使用 Development Build 以啟動區域網絡電視投放。';
      setLanError(msg);
      return { ok: false, title: '需要開發建置版本', message: msg };
    }
    const statusIp = mod.getDisplayStatus().ip || null;
    const effectiveIp = isUsableLanIpv4(statusIp) ? statusIp : ipAddress;
    if (!canStartLanServer(phoneStatus.networkType, effectiveIp)) {
      setLanError(NO_WIFI_PROMPT_MESSAGE);
      return { ok: false, title: NO_WIFI_PROMPT_TITLE, message: NO_WIFI_PROMPT_MESSAGE };
    }
    await requestTvNotificationPermission();
    setLanError(null);
    refreshPhoneStatus();
    const html = buildDefaultHtml(payloadRef.current, { lanMode: true });
    const json = JSON.stringify(payloadRef.current);
    const artUri = payloadRef.current.spotify.albumArtDataUri ?? null;
    lastPushedPayloadJsonRef.current = json;
    lastPushedArtRef.current = artUri;
    const res = await mod.startLanServer(
      DEFAULT_LAN_PORT,
      html,
      json,
    );
    if (!res.started || !res.pin || !res.port) {
      lastPushedPayloadJsonRef.current = null;
      lastPushedArtRef.current = undefined;
      const msg = '無法啟動區域網絡伺服器，請稍後再試。';
      setLanError(msg);
      return { ok: false, title: '啟動失敗', message: msg };
    }
    setNativeLanIp(res.ip || effectiveIp || null);
    setConnectionMode('lan');
    setLanPin(res.pin);
    setLanPort(res.port);
    setLanClientConnected(false);
    setErrorOverlay(null);
    void mod.updateArtwork(artUri, null).catch(() => {});
    return { ok: true };
  }, [phoneStatus.networkType, ipAddress, refreshPhoneStatus]);

  const stopTvSharing = useCallback(async (): Promise<void> => {
    if (connectionMode === 'lan' || lanPin !== null) {
      await stopLanSharing();
      return;
    }
    const mod = getMjlumTvDisplayModule();
    if (Platform.OS === 'android') {
      await stopLanSharing();
      return;
    }
    if (Platform.OS === 'ios') {
      // iOS cannot programmatically terminate the system AirPlay route.
      // Keep the unique scene showing a black error screen instead of mirroring the phone UI.
      setErrorOverlay({
        title: IOS_DISCONNECTED_ERROR.title,
        suggestion: IOS_DISCONNECTED_ERROR.suggestion,
      });
      await mod
        ?.showErrorFallback(IOS_DISCONNECTED_ERROR.title, IOS_DISCONNECTED_ERROR.suggestion)
        .catch(() => {});
    }
  }, [connectionMode, lanPin, stopLanSharing]);

  const resumeTvSharing = useCallback(async (): Promise<void> => {
    const mod = getMjlumTvDisplayModule();
    setErrorOverlay(null);
    if (!mod) return;
    const nextPayload = { ...payloadRef.current, error: null };
    const html = buildDefaultHtml(nextPayload, { lanMode: false });
    const json = JSON.stringify(nextPayload);
    lastPushedPayloadJsonRef.current = json;
    lastPushedArtRef.current = undefined;
    await mod.setHtmlTemplate(html).catch(() => {});
    await mod.updatePayload(json).catch(() => {});
  }, []);

  const connectSpotify = useCallback(
    async (clientIdOverride?: string) => {
      const resolvedId = resolveSpotifyClientId(clientIdOverride ?? settings.spotifyClientId);
      setSpotifyError(null);
      setSpotifyBusy(true);
      try {
        if (clientIdOverride !== undefined && clientIdOverride.trim() !== settings.spotifyClientId) {
          await updateSettings({ spotifyClientId: clientIdOverride.trim() });
        }
        const tokens = await connectSpotifyWithPkce(resolvedId);
        setSpotifyTokens(tokens);
      } catch (err) {
        setSpotifyError(err instanceof Error ? err.message : '無法連接 Spotify。');
      } finally {
        setSpotifyBusy(false);
      }
    },
    [settings.spotifyClientId, updateSettings],
  );

  const disconnectSpotify = useCallback(async () => {
    setSpotifyBusy(true);
    setSpotifyError(null);
    try {
      await disconnectSpotifyClient();
      setSpotifyTokens(null);
      setSpotifyState(createDisconnectedSpotifyState(Date.now()));
    } finally {
      setSpotifyBusy(false);
    }
  }, []);

  const value = useMemo<TvDisplayContextValue>(
    () => ({
      settings,
      nativeSupported,
      connectionMode,
      connected,
      errorOverlayActive: errorOverlay !== null,
      lanUrl,
      lanPin,
      lanClientConnected,
      lanError,
      ipAddress,
      spotifyConnected: spotifyTokens !== null,
      spotifyBusy,
      spotifyError,
      payload,
      setSessionContext,
      broadcastLatestHand,
      broadcastDice,
      updateSettings,
      setTimeFormat,
      setTvTheme,
      openMiracastPicker,
      startLanSharing,
      stopLanSharing,
      stopTvSharing,
      resumeTvSharing,
      connectSpotify,
      disconnectSpotify,
    }),
    [
      settings,
      nativeSupported,
      connectionMode,
      connected,
      errorOverlay,
      lanUrl,
      lanPin,
      lanClientConnected,
      lanError,
      ipAddress,
      spotifyTokens,
      spotifyBusy,
      spotifyError,
      payload,
      setSessionContext,
      broadcastLatestHand,
      broadcastDice,
      updateSettings,
      setTimeFormat,
      setTvTheme,
      openMiracastPicker,
      startLanSharing,
      stopLanSharing,
      stopTvSharing,
      resumeTvSharing,
      connectSpotify,
      disconnectSpotify,
    ],
  );

  return <TvDisplayContext.Provider value={value}>{children}</TvDisplayContext.Provider>;
}

export function useTvDisplay(): TvDisplayContextValue {
  const ctx = useContext(TvDisplayContext);
  if (!ctx) {
    throw new Error('useTvDisplay must be used inside TvDisplayProvider.');
  }
  return ctx;
}
