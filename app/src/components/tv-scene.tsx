import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Svg, { Circle, Defs, Path, RadialGradient, Rect, Stop } from "react-native-svg";

import { interpolateSpotifyProgress } from "@/tv/spotify-logic";
import type { TvBalanceSign, TvDisplayPayload, TvSeatCard } from "@/tv/types";
import { BrandMark } from "./brand-mark";
import { useReduceMotion } from "./glass-surface";
import { Pause, Play } from "./icons";
import { PlayerAvatar } from "./player-avatar";

const WIND_ITEMS = [
  ["east", "東"],
  ["south", "南"],
  ["west", "西"],
  ["north", "北"],
] as const;

const DICE_PIPS: number[][][] = [
  [],
  [[1, 1]],
  [
    [0, 0],
    [2, 2],
  ],
  [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  [
    [0, 0],
    [2, 0],
    [0, 2],
    [2, 2],
  ],
  [
    [0, 0],
    [2, 0],
    [1, 1],
    [0, 2],
    [2, 2],
  ],
  [
    [0, 0],
    [2, 0],
    [0, 1],
    [2, 1],
    [0, 2],
    [2, 2],
  ],
];

function formatDurationMs(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function IosWifiIcon({
  width,
  height,
  color,
  strength,
  connected,
}: {
  width: number;
  height: number;
  color: string;
  strength?: number;
  connected: boolean;
}) {
  const bars =
    typeof strength === "number"
      ? Math.max(0, Math.min(3, Math.round(strength)))
      : connected
        ? 3
        : 0;
  return (
    <Svg width={width} height={height} viewBox="0 0 24 18" fill="none" aria-hidden>
      <Path
        d="M 3.09 6.74 A 12.6 12.6 0 0 1 20.91 6.74"
        stroke={color}
        strokeWidth={2.6}
        strokeLinecap="round"
        opacity={bars >= 3 ? 1 : 0.24}
      />
      <Path
        d="M 6.56 10.21 A 7.7 7.7 0 0 1 17.44 10.21"
        stroke={color}
        strokeWidth={2.6}
        strokeLinecap="round"
        opacity={bars >= 2 ? 1 : 0.24}
      />
      <Circle cx={12} cy={14.05} r={2.2} fill={color} opacity={bars >= 1 ? 1 : 0.24} />
    </Svg>
  );
}

function IosBatteryBolt({
  width,
  height,
  color,
}: {
  width: number;
  height: number;
  color: string;
}) {
  return (
    <Svg width={width} height={height} viewBox="0 0 12 16" aria-hidden>
      <Path d="M7.2 0.8L1.4 9.1h4.1L4.6 15.2l6-8.4H6.5L7.2 0.8z" fill={color} />
    </Svg>
  );
}

function getTvColors(isLight: boolean) {
  if (isLight) {
    return {
      bg: "#EDF2F9",
      boardBg: "rgba(255, 255, 255, 0.56)",
      surface: "rgba(255, 255, 255, 0.72)",
      surface2: "rgba(255, 255, 255, 0.62)",
      capsule: "rgba(255, 255, 255, 0.68)",
      border: "rgba(255, 255, 255, 0.85)",
      borderStrong: "rgba(15, 23, 42, 0.14)",
      specular: "rgba(255, 255, 255, 0.95)",
      text: "#0F172A",
      muted: "rgba(30, 41, 59, 0.68)",
      accent: "#007AFF",
      dealerBg: "rgba(254, 243, 199, 0.84)",
      dealerBorder: "rgba(245, 158, 11, 0.85)",
      dealerText: "#92400E",
      pos: "#15803D",
      neg: "#B42318",
      poolBg: "rgba(254, 249, 195, 0.86)",
      poolBorder: "rgba(202, 138, 4, 0.28)",
      poolText: "#854D0E",
      pillBg: "rgba(15, 23, 42, 0.08)",
      track: "rgba(15, 23, 42, 0.14)",
      fill: "#0F172A",
      batteryTrack: "rgba(15, 23, 42, 0.44)",
      batteryCap: "rgba(15, 23, 42, 0.44)",
      batteryText: "#FFFFFF",
      batteryFill: "#0F172A",
      toastBg: "rgba(255, 255, 255, 0.88)",
      toastText: "#0F172A",
      toastSub: "rgba(30, 41, 59, 0.76)",
      overlayBg: "rgba(15, 23, 42, 0.36)",
    };
  }
  return {
    bg: "#060913",
    boardBg: "rgba(20, 30, 52, 0.56)",
    surface: "rgba(28, 40, 66, 0.62)",
    surface2: "rgba(46, 62, 98, 0.54)",
    capsule: "rgba(20, 30, 52, 0.64)",
    border: "rgba(255, 255, 255, 0.18)",
    borderStrong: "rgba(255, 255, 255, 0.3)",
    specular: "rgba(255, 255, 255, 0.32)",
    text: "#F8FAFC",
    muted: "rgba(226, 232, 240, 0.72)",
    accent: "#0A84FF",
    dealerBg: "rgba(255, 191, 36, 0.2)",
    dealerBorder: "rgba(251, 191, 36, 0.8)",
    dealerText: "#FFD666",
    pos: "#4ADE80",
    neg: "#FF6B6B",
    poolBg: "rgba(250, 204, 21, 0.18)",
    poolBorder: "rgba(253, 224, 71, 0.34)",
    poolText: "#FDE047",
    pillBg: "rgba(255, 255, 255, 0.12)",
    track: "rgba(255, 255, 255, 0.18)",
    fill: "#F8FAFC",
    batteryTrack: "rgba(255, 255, 255, 0.34)",
    batteryCap: "rgba(255, 255, 255, 0.38)",
    batteryText: "#0B1120",
    batteryFill: "#FFFFFF",
    toastBg: "rgba(16, 24, 42, 0.84)",
    toastText: "#F8FAFC",
    toastSub: "rgba(226, 232, 240, 0.8)",
    overlayBg: "rgba(2, 6, 23, 0.58)",
  };
}

function scoreColorFor(sign: TvBalanceSign | null, colors: ReturnType<typeof getTvColors>) {
  if (sign === "pos") return colors.pos;
  if (sign === "neg") return colors.neg;
  return colors.text;
}

function SpotifyLogo({ size = 12 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <Circle cx={12} cy={12} r={11} fill="#1DB954" />
      <Path
        d="M6.8 9.7c3.3-1 7.2-.8 10.2.8"
        fill="none"
        stroke="#0B1120"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Path
        d="M7.6 13.0c2.7-.8 5.9-.6 8.4.7"
        fill="none"
        stroke="#0B1120"
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <Path
        d="M8.5 16.0c2.1-.6 4.6-.4 6.6.6"
        fill="none"
        stroke="#0B1120"
        strokeWidth={1.4}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function MarqueeText({
  text,
  style,
}: {
  text: string;
  style: StyleProp<TextStyle>;
}) {
  const [containerWidth, setContainerWidth] = useState(0);
  const [textWidth, setTextWidth] = useState(0);
  const [translateX] = useState(() => new Animated.Value(0));

  useEffect(() => {
    translateX.stopAnimation();
    translateX.setValue(0);
    const overflow = Math.ceil(textWidth - containerWidth);
    if (containerWidth <= 0 || textWidth <= 0 || overflow <= 1) {
      return;
    }
    const travelMs = Math.max(2400, Math.min(14000, overflow * 36));
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(1800),
        Animated.timing(translateX, {
          toValue: -overflow,
          duration: travelMs,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.delay(1600),
        Animated.timing(translateX, {
          toValue: 0,
          duration: travelMs,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      translateX.setValue(0);
    };
  }, [text, containerWidth, textWidth, translateX]);

  return (
    <View
      style={styles.marqueeWrap}
      onLayout={(ev) => {
        const w = ev.nativeEvent.layout.width;
        if (w > 0) setContainerWidth((prev) => (Math.abs(w - prev) >= 1 ? w : prev));
      }}
    >
      <ScrollView
        horizontal
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.marqueeContent}
      >
        <Animated.Text
          numberOfLines={1}
          onLayout={(ev) => {
            const w = ev.nativeEvent.layout.width;
            if (w > 0) setTextWidth((prev) => (Math.abs(w - prev) >= 1 ? w : prev));
          }}
          style={[style, { transform: [{ translateX }] }]}
        >
          {text}
        </Animated.Text>
      </ScrollView>
    </View>
  );
}

function MarqueeStrip({
  contentKey,
  style,
  contentStyle,
  children,
}: {
  contentKey: string;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const [containerWidth, setContainerWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const [translateX] = useState(() => new Animated.Value(0));

  useEffect(() => {
    translateX.stopAnimation();
    translateX.setValue(0);
    const overflow = Math.ceil(contentWidth - containerWidth);
    if (containerWidth <= 0 || contentWidth <= 0 || overflow <= 1) {
      return;
    }
    const travelMs = Math.max(4500, Math.min(36000, overflow * 85));
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(2200),
        Animated.timing(translateX, {
          toValue: -overflow,
          duration: travelMs,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.delay(2200),
        Animated.timing(translateX, {
          toValue: 0,
          duration: travelMs,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      translateX.setValue(0);
    };
  }, [contentKey, containerWidth, contentWidth, translateX]);

  return (
    <View
      style={[styles.marqueeStripWrap, style]}
      onLayout={(ev) => {
        const w = ev.nativeEvent.layout.width;
        if (w > 0) setContainerWidth((prev) => (Math.abs(w - prev) >= 1 ? w : prev));
      }}
    >
      <ScrollView
        horizontal
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.marqueeContent}
      >
        <Animated.View
          onLayout={(ev) => {
            const w = ev.nativeEvent.layout.width;
            if (w > 0) setContentWidth((prev) => (Math.abs(w - prev) >= 1 ? w : prev));
          }}
          style={[contentStyle, { transform: [{ translateX }] }]}
        >
          {children}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

/**
 * 16:9 React Native preview of the confirmed MJLum TV Layout A v2.
 * Mirrors `src/tv/render-tv-html.ts` for in-app preview.
 */
export function TvScenePreview({ payload }: { payload: TvDisplayPayload }) {
  const [tickMs, setTickMs] = useState(() => payload.updatedAtMs);
  const [frameWidth, setFrameWidth] = useState(300);
  const [rightPaneWidth, setRightPaneWidth] = useState(0);
  const reduceMotion = useReduceMotion();
  const isSpotifyConnected = payload.spotify.status !== "disconnected";
  const [spotifyLayoutAnim] = useState(
    () => new Animated.Value(payload.spotify.status === "disconnected" ? 0 : 1),
  );
  const [progressAnim] = useState(() => new Animated.Value(0));
  const [waveAnims] = useState(() =>
    Array.from({ length: 6 }, () => new Animated.Value(0.18)),
  );
  const spAnchorRef = useRef({
    trackKey: "",
    isPlaying: false,
    elapsedMs: 0,
    perfMs: 0,
  });

  useEffect(() => {
    const target = isSpotifyConnected ? 1 : 0;
    spotifyLayoutAnim.stopAnimation();
    if (reduceMotion) {
      spotifyLayoutAnim.setValue(target);
      return;
    }
    const anim = Animated.timing(spotifyLayoutAnim, {
      toValue: target,
      duration: 420,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: true,
    });
    anim.start();
    return () => {
      anim.stop();
    };
  }, [isSpotifyConnected, reduceMotion, spotifyLayoutAnim]);

  useEffect(() => {
    const spState = payload.spotify;
    const isActiveTrack = spState.status === "playing" || spState.status === "paused";
    if (!isActiveTrack) {
      progressAnim.stopAnimation();
      progressAnim.setValue(0);
      spAnchorRef.current = { trackKey: "", isPlaying: false, elapsedMs: 0, perfMs: 0 };
      return;
    }

    const dur = Math.max(0, spState.durationMs ?? 0);
    const base = Math.max(0, spState.progressMs ?? 0);
    const nowPerf = typeof performance !== "undefined" ? performance.now() : Date.now();
    const trackKey = `${spState.title ?? ""}\u0000${spState.artist ?? ""}\u0000${dur}`;
    const prev = spAnchorRef.current;
    const trackChanged = trackKey !== prev.trackKey;
    const stateChanged = spState.isPlaying !== prev.isPlaying;

    let elapsedMs = base;
    if (!trackChanged && !stateChanged && spState.isPlaying) {
      const currentMs = prev.elapsedMs + Math.max(0, nowPerf - prev.perfMs);
      const drift = base - currentMs;
      if (Math.abs(drift) > 2500) {
        elapsedMs = base;
      } else if (drift > 0) {
        elapsedMs = currentMs + drift * 0.25;
      } else {
        elapsedMs = currentMs;
      }
    }
    if (dur > 0) elapsedMs = Math.min(dur, elapsedMs);

    spAnchorRef.current = {
      trackKey,
      isPlaying: spState.isPlaying,
      elapsedMs,
      perfMs: nowPerf,
    };

    const ratio = dur > 0 ? Math.min(1, Math.max(0, elapsedMs / dur)) : 0;
    progressAnim.stopAnimation();
    progressAnim.setValue(ratio);

    let anim: Animated.CompositeAnimation | null = null;
    if (spState.isPlaying && dur > 0 && elapsedMs < dur) {
      anim = Animated.timing(progressAnim, {
        toValue: 1,
        duration: Math.max(0, dur - elapsedMs),
        easing: Easing.linear,
        useNativeDriver: false,
      });
      anim.start();
    }

    return () => {
      anim?.stop();
    };
  }, [
    payload.spotify,
    progressAnim,
  ]);

  useEffect(() => {
    if (!payload.spotify.isPlaying) return;
    const timer = setInterval(() => {
      setTickMs(Date.now());
    }, 500);
    return () => clearInterval(timer);
  }, [payload.spotify.isPlaying]);

  useEffect(() => {
    if (payload.spotify.status !== "playing") {
      for (const anim of waveAnims) {
        anim.stopAnimation();
        anim.setValue(0.18);
      }
      return;
    }

    const weights = [0.55, 0.85, 1.0, 0.96, 0.82, 0.52];
    let live = true;
    let energy = 0.78;
    const energyTimer = setInterval(() => {
      energy = 0.45 + Math.random() * 0.55;
    }, 620);

    const runBar = (index: number) => {
      if (!live) return;
      const anim = waveAnims[index];
      if (!anim) return;
      const weight = weights[index] ?? 0.7;
      const target = Math.max(0.18, Math.min(1, (0.2 + Math.random() * 0.82) * weight * energy));
      const duration = 130 + Math.round(Math.random() * 150);
      Animated.timing(anim, {
        toValue: target,
        duration,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished && live) runBar(index);
      });
    };

    for (let i = 0; i < waveAnims.length; i += 1) {
      runBar(i);
    }

    return () => {
      live = false;
      clearInterval(energyTimer);
      for (const anim of waveAnims) {
        anim.stopAnimation();
      }
    };
  }, [payload.spotify.status, waveAnims]);

  const vw = frameWidth / 100;
  const centerShift = rightPaneWidth > 0 ? (rightPaneWidth + 2.4 * vw) / 2 : 0;
  const hasUnseated = (payload.session?.unseated.length ?? 0) > 0;
  const seatScale = hasUnseated ? 0.86 : 1;

  const isLight = payload.theme === "light";
  const colors = getTvColors(isLight);
  const ps = payload.phoneStatus;
  const sp = payload.spotify;
  const netLabel =
    ps.networkType === "wifi" ? "Wi-Fi" : ps.networkType === "cellular" ? "流動數據" : "離線";
  const pct = ps.batteryPercent;
  const batFillColor = ps.isLowPowerMode
    ? isLight
      ? "#FFCC00"
      : "#FFD60A"
    : ps.isCharging
      ? isLight
        ? "#34C759"
        : "#30D158"
      : ps.isLowBattery
        ? isLight
          ? "#FF3B30"
          : "#FF453A"
        : colors.batteryFill;
  const batFillTextColor = ps.isLowPowerMode
    ? "#0B1120"
    : ps.isCharging
      ? isLight
        ? "#FFFFFF"
        : "#0B1120"
      : ps.isLowBattery
        ? "#FFFFFF"
        : colors.batteryText;
  const batCapColor = pct === 100 ? batFillColor : colors.batteryCap;

  const isIdle = payload.scene !== "active" || !payload.session;
  const seats = payload.session?.seats ?? [];
  const byWind = {
    east: seats.find((s) => s.wind === "east") ?? null,
    south: seats.find((s) => s.wind === "south") ?? null,
    west: seats.find((s) => s.wind === "west") ?? null,
    north: payload.session?.playerFormat === "three" ? null : (seats.find((s) => s.wind === "north") ?? null),
  };

  function renderSeat(seat: TvSeatCard | null) {
    if (!seat) return <View style={styles.seatPlaceholder} />;
    const windFont = Math.max(4, 1.05 * vw * seatScale);
    const nameFont = Math.max(4.5, 1.3 * vw * seatScale);
    const scoreFont = Math.max(6, 2.15 * vw * seatScale);
    const badgeFont = Math.max(3.8, 0.88 * vw * seatScale);
    const deltaFont = Math.max(3.8, 0.88 * vw * seatScale);
    return (
      <View
        style={[
          styles.seatCard,
          {
            backgroundColor: seat.isDealer ? colors.dealerBg : colors.surface,
            borderColor: seat.isDealer ? colors.dealerBorder : colors.border,
            borderTopColor: seat.isDealer ? colors.dealerBorder : colors.specular,
            borderRadius: Math.max(5, 1.55 * vw),
            paddingHorizontal: 0.5 * vw,
            paddingVertical: 0.45 * vw * seatScale,
            gap: 0.15 * vw * seatScale,
          },
          seat.isDealer && styles.seatDealerBorder,
        ]}
      >
        {seat.isDealer && seat.dealerBadge ? (
          <View
            style={[
              styles.dealerBadge,
              {
                backgroundColor: colors.dealerBg,
                borderColor: colors.dealerBorder,
                top: 0.4 * vw,
                right: 0.5 * vw,
                paddingHorizontal: 0.45 * vw,
                paddingVertical: 0.1 * vw,
                borderRadius: Math.max(2, 0.45 * vw),
              },
            ]}
          >
            <Text
              style={[
                styles.dealerBadgeText,
                {
                  color: colors.dealerText,
                  fontSize: badgeFont,
                  lineHeight: Math.ceil(badgeFont * 1.2),
                },
              ]}
              numberOfLines={1}
            >
              {seat.dealerBadge}
            </Text>
          </View>
        ) : null}
        <Text
          style={[
            styles.seatWind,
            {
              color: colors.muted,
              fontSize: windFont,
              lineHeight: Math.ceil(Math.max(5.2, 1.4 * vw * seatScale)),
            },
          ]}
          numberOfLines={1}
        >
          {seat.windLabel}
        </Text>
        <PlayerAvatar
          avatar={seat.avatar}
          size={Math.max(7, Math.round(2.85 * vw * seatScale))}
        />
        <Text
          style={[
            styles.seatName,
            {
              color: colors.text,
              fontSize: nameFont,
              lineHeight: Math.ceil(Math.max(6, 1.75 * vw * seatScale)),
            },
          ]}
          numberOfLines={1}
        >
          {seat.name}
        </Text>
        <Text
          style={[
            styles.seatScore,
            {
              color: scoreColorFor(seat.balanceSign, colors),
              fontSize: scoreFont,
              lineHeight: Math.ceil(Math.max(8, 2.75 * vw * seatScale)),
            },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {seat.balanceText}
        </Text>
        {seat.deltaText ? (
          <View
            style={[
              styles.seatDelta,
              {
                backgroundColor: colors.pillBg,
                bottom: 0.4 * vw,
                right: 0.5 * vw,
                paddingHorizontal: 0.4 * vw,
                paddingVertical: 0.1 * vw,
                borderRadius: Math.max(2, 0.4 * vw),
              },
            ]}
          >
            <Text
              style={[
                styles.seatDeltaText,
                {
                  color: scoreColorFor(seat.deltaSign, colors),
                  fontSize: deltaFont,
                  lineHeight: Math.ceil(deltaFont * 1.15),
                },
              ]}
              numberOfLines={1}
            >
              {seat.deltaText}
            </Text>
          </View>
        ) : null}
      </View>
    );
  }

  const spProgress = interpolateSpotifyProgress(
    sp,
    sp.isPlaying ? Math.max(tickMs, sp.updatedAtMs) : sp.updatedAtMs,
  );
  const artUri = sp.albumArtDataUri ?? sp.albumArtUrl;

  const brandFont = Math.max(6, 1.9 * vw);
  const chipFont = Math.max(4.5, 1.25 * vw);
  const statusDateFont = Math.max(4.5, 1.25 * vw);
  const statusTimeFont = Math.max(5.5, 1.65 * vw);
  const netTagFont = Math.max(4, 1.05 * vw);
  const hubWindFont = Math.max(6, 1.95 * vw);
  const windPillSize = Math.max(7, Math.round(2.2 * vw));
  const windPillFont = Math.max(4, 1.15 * vw);
  const poolFont = Math.max(4.5, 1.15 * vw);
  const unseatedFont = Math.max(4.5, 1.15 * vw);
  const idleTitleFont = Math.max(9, 3.0 * vw);
  const idleSubFont = Math.max(5.5, 1.5 * vw);
  const spBrandFont = Math.max(4.5, 1.25 * vw);
  const spTitleFont = Math.max(5.5, 1.68 * vw);
  const spArtistFont = Math.max(4.5, 1.25 * vw);
  const spTimeFont = Math.max(4, 1.05 * vw);
  const spMsgTitleFont = Math.max(5.5, 1.55 * vw);
  const spMsgSubFont = Math.max(4.5, 1.15 * vw);
  const spStateSize = Math.max(10, Math.round(3.0 * vw));
  const batWidth = Math.max(12, Math.round(3.2 * vw));
  const batHeight = Math.max(6, Math.round(1.62 * vw));
  const batRadius = Math.max(2, 0.48 * vw);
  const batNumFont = Math.max(4, (ps.isCharging ? 0.94 : 1.06) * vw);
  const batBoltWidth = Math.max(3, Math.round(0.76 * vw));
  const batBoltHeight = Math.max(4, Math.round(0.98 * vw));
  const batLabel = pct === null ? "--" : String(pct);
  const waveColor =
    payload.theme === "light" ? "rgba(15, 23, 42, 0.62)" : "rgba(248, 250, 252, 0.78)";

  return (
    <View
      onLayout={(ev) => {
        const nextWidth = ev.nativeEvent.layout.width;
        if (nextWidth > 0) {
          setFrameWidth((prev) => (Math.abs(nextWidth - prev) >= 1 ? nextWidth : prev));
        }
      }}
      style={[
        styles.frame,
        {
          backgroundColor: colors.bg,
          borderColor: colors.borderStrong,
          borderRadius: Math.max(8, 2.2 * vw),
          paddingVertical: 2.0 * vw,
          paddingHorizontal: 2.4 * vw,
          gap: 1.3 * vw,
        },
      ]}
    >
      {/* Ambient Liquid Glass Mesh Backdrop */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 1600 900"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden
        >
          <Defs>
            <RadialGradient id="tvMeshBlue" cx="14%" cy="16%" rx="56%" ry="56%">
              <Stop
                offset="0%"
                stopColor={isLight ? "#7DBEFF" : "#3882F6"}
                stopOpacity={isLight ? "0.42" : "0.32"}
              />
              <Stop offset="100%" stopColor={isLight ? "#EDF2F9" : "#060913"} stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="tvMeshGreen" cx="86%" cy="20%" rx="50%" ry="52%">
              <Stop
                offset="0%"
                stopColor={isLight ? "#78E0B2" : "#1DB954"}
                stopOpacity={isLight ? "0.32" : "0.24"}
              />
              <Stop offset="100%" stopColor={isLight ? "#EDF2F9" : "#060913"} stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="tvMeshIndigo" cx="52%" cy="94%" rx="54%" ry="50%">
              <Stop
                offset="0%"
                stopColor={isLight ? "#C0B4FF" : "#6366F1"}
                stopOpacity={isLight ? "0.34" : "0.24"}
              />
              <Stop offset="100%" stopColor={isLight ? "#EDF2F9" : "#060913"} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x={0} y={0} width={1600} height={900} fill={colors.bg} />
          <Rect x={0} y={0} width={1600} height={900} fill="url(#tvMeshBlue)" />
          <Rect x={0} y={0} width={1600} height={900} fill="url(#tvMeshGreen)" />
          <Rect x={0} y={0} width={1600} height={900} fill="url(#tvMeshIndigo)" />
        </Svg>
      </View>

      {/* Top Bar */}
      <View
        style={[
          styles.topBar,
          {
            gap: 1.0 * vw,
          },
        ]}
      >
        <View style={[styles.topLeft, { gap: 0.75 * vw }]}>
          <View
            style={[
              styles.brandGroup,
              {
                backgroundColor: colors.capsule,
                borderColor: colors.border,
                borderTopColor: colors.specular,
                gap: 0.55 * vw,
                paddingHorizontal: 0.9 * vw,
                paddingVertical: 0.35 * vw,
              },
            ]}
          >
            <BrandMark size={Math.max(8, Math.round(2.1 * vw))} />
            <Text
              style={[
                styles.brandTitle,
                {
                  color: colors.text,
                  fontSize: brandFont,
                  lineHeight: Math.ceil(brandFont * 1.2),
                },
              ]}
              numberOfLines={1}
            >
              麻雀諗
            </Text>
          </View>
          {!isIdle && payload.session ? (
            <>
              <View
                style={[
                  styles.chip,
                  {
                    backgroundColor: colors.capsule,
                    borderColor: colors.border,
                    borderTopColor: colors.specular,
                    paddingHorizontal: 0.85 * vw,
                    paddingVertical: 0.35 * vw,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    {
                      color: colors.muted,
                      fontSize: chipFont,
                      lineHeight: Math.ceil(chipFont * 1.25),
                    },
                  ]}
                  numberOfLines={1}
                >
                  {`${payload.session.rulesName} · ${payload.session.paymentLabel}`}
                </Text>
              </View>
              <View
                style={[
                  styles.chip,
                  {
                    backgroundColor: colors.capsule,
                    borderColor: colors.border,
                    borderTopColor: colors.specular,
                    paddingHorizontal: 0.85 * vw,
                    paddingVertical: 0.35 * vw,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    {
                      color: colors.muted,
                      fontSize: chipFont,
                      lineHeight: Math.ceil(chipFont * 1.25),
                    },
                  ]}
                  numberOfLines={1}
                >
                  {`第 ${payload.session.handCount} 手`}
                </Text>
              </View>
            </>
          ) : null}
        </View>
        <View
          style={[
            styles.topRight,
            {
              backgroundColor: colors.capsule,
              borderColor: colors.border,
              borderTopColor: colors.specular,
              paddingHorizontal: 1.0 * vw,
              paddingVertical: 0.38 * vw,
              gap: 0.72 * vw,
            },
          ]}
        >
          <Text
            style={[
              styles.statusDate,
              {
                color: colors.muted,
                fontSize: statusDateFont,
                lineHeight: Math.ceil(statusDateFont * 1.2),
              },
            ]}
            numberOfLines={1}
          >
            {ps.dateText}
          </Text>
          <Text
            style={[
              styles.statusTime,
              {
                color: colors.text,
                fontSize: statusTimeFont,
                lineHeight: Math.ceil(statusTimeFont * 1.15),
              },
            ]}
            numberOfLines={1}
          >
            {ps.timeText}
          </Text>
          <View
            style={[
              styles.statusDivider,
              {
                height: Math.max(6, 1.5 * vw),
                backgroundColor: colors.borderStrong,
              },
            ]}
          />
          <View
            style={[
              styles.netTag,
              {
                backgroundColor: colors.pillBg,
                paddingHorizontal: 0.45 * vw,
                paddingVertical: 0.14 * vw,
                borderRadius: Math.max(2, 0.35 * vw),
              },
            ]}
          >
            <Text
              style={[
                styles.netTagText,
                {
                  color: colors.text,
                  fontSize: netTagFont,
                  lineHeight: Math.ceil(netTagFont * 1.2),
                },
              ]}
              numberOfLines={1}
            >
              {netLabel}
            </Text>
          </View>
          <IosWifiIcon
            width={Math.max(9, Math.round(2.04 * vw))}
            height={Math.max(7, Math.round(1.53 * vw))}
            color={colors.text}
            strength={ps.wifiStrength}
            connected={ps.wifiConnected}
          />
          <View style={[styles.batWrap, { gap: 0.16 * vw }]}>
            <View
              style={[
                styles.batBody,
                {
                  width: batWidth,
                  height: batHeight,
                  borderRadius: batRadius,
                  backgroundColor: colors.batteryTrack,
                },
              ]}
            >
              <View
                style={[styles.batContent, { width: batWidth, height: batHeight, gap: 0.08 * vw }]}
              >
                <Text
                  style={[
                    styles.batText,
                    {
                      color: "#FFFFFF",
                      fontSize: batNumFont,
                      lineHeight: Math.ceil(batNumFont * 1.1),
                    },
                  ]}
                  numberOfLines={1}
                >
                  {batLabel}
                </Text>
                {ps.isCharging ? (
                  <IosBatteryBolt width={batBoltWidth} height={batBoltHeight} color="#FFFFFF" />
                ) : null}
              </View>
              <View
                style={[
                  styles.batFill,
                  { width: `${pct ?? 0}%`, backgroundColor: batFillColor },
                ]}
              >
                <View
                  style={[styles.batContent, { width: batWidth, height: batHeight, gap: 0.08 * vw }]}
                >
                  <Text
                    style={[
                      styles.batText,
                      {
                        color: batFillTextColor,
                        fontSize: batNumFont,
                        lineHeight: Math.ceil(batNumFont * 1.1),
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {batLabel}
                  </Text>
                  {ps.isCharging ? (
                    <IosBatteryBolt
                      width={batBoltWidth}
                      height={batBoltHeight}
                      color={batFillTextColor}
                    />
                  ) : null}
                </View>
              </View>
            </View>
            <View
              style={[
                styles.batCap,
                {
                  width: Math.max(1, 0.22 * vw),
                  height: Math.max(2.5, 0.62 * vw),
                  backgroundColor: batCapColor,
                },
              ]}
            />
          </View>
        </View>
      </View>

      {/* Main Layout: Table Stage + iPod Spotify Card */}
      <View style={[styles.mainSplit, { gap: 2.4 * vw }]}>
        {/* Left 70% */}
        <Animated.View
          style={[
            styles.leftPane,
            {
              gap: 1.0 * vw,
              transform: [
                {
                  translateX: spotifyLayoutAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [centerShift, 0],
                  }),
                },
              ],
            },
          ]}
        >
          {isIdle || !payload.session ? (
            <View
              style={[
                styles.idleBox,
                {
                  backgroundColor: colors.boardBg,
                  borderColor: colors.border,
                  borderTopColor: colors.specular,
                  borderRadius: Math.max(6, 2.2 * vw),
                  gap: 1.1 * vw,
                  padding: 2.5 * vw,
                },
              ]}
            >
              <BrandMark size={Math.max(14, Math.round(6.0 * vw))} />
              <Text
                style={[
                  styles.idleTitle,
                  {
                    color: colors.text,
                    fontSize: idleTitleFont,
                    lineHeight: Math.ceil(idleTitleFont * 1.25),
                  },
                ]}
              >
                等待開局
              </Text>
              <Text
                style={[
                  styles.idleSub,
                  {
                    color: colors.muted,
                    fontSize: idleSubFont,
                    lineHeight: Math.ceil(idleSubFont * 1.35),
                  },
                ]}
              >
                開始牌局後將顯示「現時賽果」
              </Text>
            </View>
          ) : (
            <>
              <View
                style={[
                  styles.compassBoard,
                  {
                    backgroundColor: colors.boardBg,
                    borderColor: colors.border,
                    borderTopColor: colors.specular,
                    borderRadius: Math.max(6, 2.2 * vw),
                    paddingVertical: 1.1 * vw,
                    paddingHorizontal: 1.6 * vw,
                    gap: 0.55 * vw,
                  },
                ]}
              >
                <View style={styles.compassRowCenter}>{renderSeat(byWind.north)}</View>
                <View style={[styles.compassMiddleRow, { gap: 1.6 * vw }]}>
                  {renderSeat(byWind.west)}
                  <View style={[styles.hub, { gap: 0.6 * vw, minWidth: 13 * vw }]}>
                    {payload.session.trackDealer ? (
                      <>
                        <Text
                          style={[
                            styles.hubWind,
                            {
                              color: colors.text,
                              fontSize: hubWindFont,
                              lineHeight: Math.ceil(hubWindFont * 1.2),
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {payload.session.windText}
                        </Text>
                        <View
                          style={[
                            styles.windPills,
                            {
                              backgroundColor: colors.capsule,
                              borderColor: colors.border,
                              borderTopColor: colors.specular,
                              gap: 0.4 * vw,
                              padding: 0.35 * vw,
                            },
                          ]}
                        >
                          {WIND_ITEMS.map(([w, lbl]) => (
                            <View
                              key={w}
                              style={[
                                styles.windPill,
                                {
                                  width: windPillSize,
                                  height: windPillSize,
                                  borderRadius: windPillSize / 2,
                                },
                                payload.session?.seatWind === w && { backgroundColor: colors.accent },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.windPillText,
                                  {
                                    color:
                                      payload.session?.seatWind === w ? "#FFFFFF" : colors.muted,
                                    fontSize: windPillFont,
                                    lineHeight: Math.ceil(windPillFont * 1.15),
                                  },
                                ]}
                              >
                                {lbl}
                              </Text>
                            </View>
                          ))}
                        </View>
                      </>
                    ) : null}
                    {payload.session.jackpotEnabled ? (
                      <View
                        style={[
                          styles.poolBadge,
                          {
                            backgroundColor: colors.poolBg,
                            borderColor: colors.poolBorder,
                            paddingHorizontal: 0.8 * vw,
                            paddingVertical: 0.25 * vw,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.poolText,
                            {
                              color: colors.poolText,
                              fontSize: poolFont,
                              lineHeight: Math.ceil(poolFont * 1.2),
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {`彩池 ${payload.session.poolText}`}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  {renderSeat(byWind.east)}
                </View>
                <View style={styles.compassRowCenter}>{renderSeat(byWind.south)}</View>
              </View>

              {payload.session.unseated.length > 0 ? (
                <View
                  style={[
                    styles.unseatedStrip,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      borderTopColor: colors.specular,
                      borderRadius: 999,
                      paddingVertical: 0.62 * vw,
                      paddingHorizontal: 1.15 * vw,
                      gap: 0.9 * vw,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.unseatedLabel,
                      {
                        color: colors.muted,
                        fontSize: unseatedFont,
                        lineHeight: Math.ceil(unseatedFont * 1.2),
                        paddingRight: 0.7 * vw,
                        borderRightColor: colors.border,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {`未入座 (${payload.session.unseated.length})`}
                  </Text>
                  <MarqueeStrip
                    contentKey={payload.session.unseated
                      .map((p) => `${p.playerId}:${p.name}:${p.avatar}:${p.balanceText}`)
                      .join("|")}
                    style={styles.unseatedViewport}
                    contentStyle={[styles.unseatedTrack, { gap: 0.7 * vw }]}
                  >
                    {payload.session.unseated.map((p) => (
                      <View
                        key={p.playerId}
                        style={[
                          styles.unseatedPill,
                          {
                            backgroundColor: colors.surface2,
                            borderColor: colors.border,
                            borderTopColor: colors.specular,
                            gap: 0.45 * vw,
                            paddingHorizontal: 0.75 * vw,
                            paddingVertical: 0.28 * vw,
                          },
                        ]}
                      >
                        <PlayerAvatar
                          avatar={p.avatar}
                          size={Math.max(7, Math.round(1.9 * vw))}
                        />
                        <Text
                          style={[
                            styles.unseatedName,
                            {
                              color: colors.text,
                              fontSize: unseatedFont,
                              lineHeight: Math.ceil(unseatedFont * 1.2),
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {p.name}
                        </Text>
                        <Text
                          style={[
                            styles.unseatedScore,
                            {
                              color: scoreColorFor(p.balanceSign, colors),
                              fontSize: unseatedFont,
                              lineHeight: Math.ceil(unseatedFont * 1.2),
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {p.balanceText}
                        </Text>
                      </View>
                    ))}
                  </MarqueeStrip>
                </View>
              ) : null}
            </>
          )}
        </Animated.View>

        {/* Right: iPod-proportioned Spotify Card */}
        <Animated.View
          pointerEvents={isSpotifyConnected ? "auto" : "none"}
          onLayout={(ev) => {
            const w = ev.nativeEvent.layout.width;
            if (w > 0) setRightPaneWidth((prev) => (Math.abs(w - prev) >= 1 ? w : prev));
          }}
          style={[
            styles.rightPane,
            {
              borderRadius: Math.max(6, 2.2 * vw),
              padding: 1.4 * vw,
              opacity: spotifyLayoutAnim,
              transform: [
                {
                  translateX: spotifyLayoutAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [2.4 * vw, 0],
                  }),
                },
                {
                  scale: spotifyLayoutAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.95, 1],
                  }),
                },
              ],
            },
            sp.status === "empty"
              ? { backgroundColor: "transparent", borderColor: "transparent" }
              : {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderTopColor: colors.specular,
                },
          ]}
        >
          {(sp.status === "playing" || sp.status === "paused") && artUri ? (
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              <Image
                source={{ uri: artUri }}
                blurRadius={24}
                resizeMode="cover"
                accessible={false}
                style={[styles.spAmbientImg, { opacity: isLight ? 0.16 : 0.28 }]}
              />
            </View>
          ) : null}
          {sp.status === "playing" || sp.status === "paused" ? (
            <View style={[styles.spTrack, { gap: 0.75 * vw }]}>
              <View style={styles.spHeader}>
                <View style={[styles.spBrand, { gap: 0.45 * vw }]}>
                  <SpotifyLogo size={Math.max(7, Math.round(1.65 * vw))} />
                  <Text
                    style={[
                      styles.spBrandText,
                      {
                        color: colors.muted,
                        fontSize: spBrandFont,
                        lineHeight: Math.ceil(spBrandFont * 1.2),
                      },
                    ]}
                    numberOfLines={1}
                  >
                    Spotify
                  </Text>
                </View>
              </View>
              <View
                style={[
                  styles.spArtBox,
                  {
                    borderColor: colors.border,
                    backgroundColor: colors.surface2,
                    borderRadius: Math.max(4, 1.35 * vw),
                    maxHeight: 20 * vw,
                    maxWidth: 20 * vw,
                  },
                ]}
              >
                {artUri ? (
                  <Image source={{ uri: artUri }} style={styles.spArtImg} resizeMode="cover" />
                ) : (
                  <SpotifyLogo size={Math.max(12, Math.round(5.0 * vw))} />
                )}
              </View>
              <View style={[styles.spMetaRow, { gap: 0.6 * vw }]}>
                <View style={{ flex: 1, minWidth: 0, overflow: "hidden", gap: 0.2 * vw }}>
                  <MarqueeText
                    text={sp.title ?? ""}
                    style={[
                      styles.spTitle,
                      {
                        color: colors.text,
                        fontSize: spTitleFont,
                        lineHeight: Math.ceil(spTitleFont * 1.2),
                      },
                    ]}
                  />
                  <MarqueeText
                    text={sp.artist ?? ""}
                    style={[
                      styles.spArtist,
                      {
                        color: colors.muted,
                        fontSize: spArtistFont,
                        lineHeight: Math.ceil(spArtistFont * 1.2),
                      },
                    ]}
                  />
                </View>
                <View
                  style={[
                    styles.waveform,
                    { gap: Math.max(1, 0.2 * vw), height: Math.max(6, 1.8 * vw) },
                  ]}
                  aria-hidden
                >
                  {waveAnims.map((anim, idx) => (
                    <Animated.View
                      key={idx}
                      style={{
                        width: Math.max(1, 0.22 * vw),
                        height: "100%",
                        borderRadius: 99,
                        backgroundColor: waveColor,
                        opacity: sp.status === "paused" ? 0.38 : 1,
                        transform: [{ scaleY: anim }],
                      }}
                    />
                  ))}
                </View>
              </View>
              <View style={{ gap: 0.38 * vw }}>
                <View
                  style={[
                    styles.spTrackBar,
                    { backgroundColor: colors.track, height: Math.max(1.5, 0.48 * vw) },
                  ]}
                >
                  <Animated.View
                    style={[
                      styles.spTrackFill,
                      {
                        width: progressAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: ["0%", "100%"],
                        }),
                        backgroundColor: colors.fill,
                      },
                    ]}
                  />
                </View>
                <View style={styles.spTimes}>
                  <Text
                    style={[
                      styles.spTimeText,
                      {
                        color: colors.muted,
                        fontSize: spTimeFont,
                        lineHeight: Math.ceil(spTimeFont * 1.2),
                      },
                    ]}
                  >
                    {formatDurationMs(spProgress.elapsedMs)}
                  </Text>
                  <Text
                    style={[
                      styles.spTimeText,
                      {
                        color: colors.muted,
                        fontSize: spTimeFont,
                        lineHeight: Math.ceil(spTimeFont * 1.2),
                      },
                    ]}
                  >
                    {sp.durationMs ? `-${formatDurationMs(spProgress.remainingMs)}` : ""}
                  </Text>
                </View>
              </View>
              <View style={styles.spStateWrap}>
                <View
                  style={[
                    styles.spStateCircle,
                    {
                      width: spStateSize,
                      height: spStateSize,
                      borderRadius: spStateSize / 2,
                      backgroundColor: colors.capsule,
                      borderColor: colors.border,
                      borderTopColor: colors.specular,
                    },
                  ]}
                >
                  {sp.status === "playing" ? (
                    <Pause size={Math.max(5, Math.round(1.55 * vw))} color={colors.text} aria-hidden />
                  ) : (
                    <Play size={Math.max(5, Math.round(1.55 * vw))} color={colors.text} aria-hidden />
                  )}
                </View>
              </View>
            </View>
          ) : sp.status === "empty" ? null : (
            <View style={[styles.spMsgWrap, { gap: 0.8 * vw, paddingHorizontal: 0.8 * vw }]}>
              <SpotifyLogo size={Math.max(10, Math.round(3.0 * vw))} />
              {sp.status === "offline_loading" ? (
                <ActivityIndicator size="small" color="#1DB954" />
              ) : null}
              <Text
                style={[
                  styles.spMsgTitle,
                  {
                    color: colors.text,
                    fontSize: spMsgTitleFont,
                    lineHeight: Math.ceil(spMsgTitleFont * 1.3),
                  },
                ]}
                numberOfLines={2}
              >
                {sp.message ?? (sp.status === "expired" ? "Spotify 連線已過期" : "尚未連接 Spotify")}
              </Text>
              {sp.suggestion ? (
                <Text
                  style={[
                    styles.spMsgSub,
                    {
                      color: colors.muted,
                      fontSize: spMsgSubFont,
                      lineHeight: Math.ceil(spMsgSubFont * 1.35),
                    },
                  ]}
                  numberOfLines={2}
                >
                  {sp.suggestion}
                </Text>
              ) : null}
            </View>
          )}
        </Animated.View>
      </View>

      {/* Temporary Latest Hand Banner */}
      {payload.latestHand && !isIdle ? (
        <View
          style={[
            styles.handBanner,
            {
              backgroundColor: colors.toastBg,
              borderColor: "rgba(56, 189, 248, 0.56)",
              borderTopColor: colors.specular,
            },
          ]}
        >
          <View style={[styles.handTag, { backgroundColor: colors.accent }]}>
            <Text style={styles.handTagText}>最新一手</Text>
          </View>
          <Text style={[styles.handText, { color: colors.toastText }]} numberOfLines={1}>
            {payload.latestHand.summary}
          </Text>
        </View>
      ) : null}

      {/* Connection Status Toast */}
      {payload.connectionNotice && payload.scene !== "error" ? (
        <View
          style={[
            styles.connToast,
            {
              backgroundColor: colors.toastBg,
              borderTopColor: colors.specular,
              borderColor:
                payload.connectionNotice.kind === "connected"
                  ? "rgba(34, 197, 94, 0.68)"
                  : payload.connectionNotice.kind === "reconnected"
                    ? "rgba(56, 189, 248, 0.68)"
                    : "rgba(245, 158, 11, 0.72)",
            },
          ]}
        >
          <View
            style={[
              styles.connDot,
              {
                backgroundColor:
                  payload.connectionNotice.kind === "connected"
                    ? "#22C55E"
                    : payload.connectionNotice.kind === "reconnected"
                      ? "#38BDF8"
                      : "#F59E0B",
              },
            ]}
          />
          <Text style={[styles.connTitle, { color: colors.toastText }]}>
            {payload.connectionNotice.title}
          </Text>
          {payload.connectionNotice.message ? (
            <Text style={[styles.connMsg, { color: colors.toastSub }]} numberOfLines={1}>
              {payload.connectionNotice.message}
            </Text>
          ) : null}
        </View>
      ) : null}

      {/* Dice Overlay */}
      {payload.dice && !isIdle ? (
        <View style={[styles.diceOverlay, { backgroundColor: colors.overlayBg }]}>
          <View
            style={[
              styles.diceModal,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderTopColor: colors.specular,
              },
            ]}
          >
            <Text style={[styles.diceLabel, { color: colors.muted }]}>
              {payload.dice.rolling ? "擲骰中…" : "擲骰結果"}
            </Text>
            <View style={styles.diceRow}>
              {payload.dice.faces.slice(0, 9).map((f, idx) => (
                <Svg key={idx} width={20} height={20} viewBox="0 0 36 36" aria-hidden>
                  <Rect x={1} y={1} width={34} height={34} rx={7} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={2} />
                  {(DICE_PIPS[f] ?? []).map(([cx, cy], p) => (
                    <Circle
                      key={p}
                      cx={9 + cx * 9}
                      cy={9 + cy * 9}
                      r={3}
                      fill={f === 1 || f === 4 ? "#DC2626" : "#0F172A"}
                    />
                  ))}
                </Svg>
              ))}
            </View>
            {!payload.dice.rolling && payload.dice.total !== null ? (
              <Text style={[styles.diceTotal, { color: colors.text }]}>
                {`${payload.dice.total} · ${payload.dice.seat ?? ""}`}
              </Text>
            ) : null}
          </View>
        </View>
      ) : null}

      {/* Black Error Screen */}
      {payload.scene === "error" && payload.error ? (
        <View style={styles.errorScene}>
          <Text style={styles.errorTitle}>{payload.error.title}</Text>
          <Text style={styles.errorSub}>{payload.error.suggestion}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: 12,
    borderCurve: "continuous",
    borderWidth: 1,
    padding: 8,
    gap: 6,
    overflow: "hidden",
    position: "relative",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  topLeft: { flexDirection: "row", alignItems: "center", gap: 4, flex: 1, minWidth: 0 },
  brandGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    flexShrink: 0,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  brandTitle: { fontSize: 9, fontWeight: "800" },
  chip: { paddingHorizontal: 5, paddingVertical: 1, borderRadius: 999, borderWidth: StyleSheet.hairlineWidth, flexShrink: 1 },
  chipText: { fontSize: 6.5, fontWeight: "600" },
  topRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flexShrink: 0,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  statusDate: { fontSize: 6.5 },
  statusTime: { fontSize: 8, fontWeight: "700", fontVariant: ["tabular-nums"] },
  statusDivider: { width: StyleSheet.hairlineWidth, height: 8 },
  netTag: { paddingHorizontal: 3, paddingVertical: 1, borderRadius: 999 },
  netTagText: { fontSize: 6, fontWeight: "600" },
  batWrap: { flexDirection: "row", alignItems: "center", gap: 1.5 },
  batBody: {
    width: 20,
    height: 10,
    borderRadius: 3,
    overflow: "hidden",
    position: "relative",
  },
  batFill: { position: "absolute", left: 0, top: 0, bottom: 0, overflow: "hidden" },
  batContent: {
    position: "absolute",
    left: 0,
    top: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  batText: { fontSize: 6.5, fontWeight: "800", letterSpacing: -0.2, fontVariant: ["tabular-nums"] },
  batCap: { width: 1.5, height: 4, borderTopRightRadius: 1, borderBottomRightRadius: 1 },

  mainSplit: {
    flex: 1,
    flexDirection: "row",
    alignItems: "stretch",
    justifyContent: "center",
    gap: 6,
    minHeight: 0,
  },
  leftPane: {
    height: "100%",
    aspectRatio: 21 / 20,
    maxWidth: "56%",
    gap: 4,
    minHeight: 0,
    minWidth: 0,
  },
  compassBoard: {
    flex: 1,
    borderRadius: 10,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    padding: 5,
    justifyContent: "space-between",
  },
  compassRowCenter: { alignItems: "center", justifyContent: "center", flex: 1 },
  compassMiddleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    gap: 4,
  },
  seatPlaceholder: { height: "100%", aspectRatio: 19 / 26 },
  seatCard: {
    height: "100%",
    aspectRatio: 19 / 26,
    borderRadius: 7,
    borderCurve: "continuous",
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
    paddingVertical: 2,
    position: "relative",
    overflow: "hidden",
  },
  seatDealerBorder: { borderWidth: 1.5 },
  dealerBadge: {
    position: "absolute",
    top: 2,
    right: 2,
    paddingHorizontal: 3,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  dealerBadgeText: { fontSize: 5.5, fontWeight: "800" },
  seatDelta: {
    position: "absolute",
    bottom: 2,
    right: 2,
    paddingHorizontal: 3,
    borderRadius: 999,
  },
  seatDeltaText: { fontSize: 5, fontWeight: "800", fontVariant: ["tabular-nums"] },
  seatWind: { fontSize: 6, fontWeight: "600" },
  seatName: { fontSize: 7, fontWeight: "700" },
  seatScore: { fontSize: 10, fontWeight: "800", fontVariant: ["tabular-nums"] },
  hub: { alignItems: "center", justifyContent: "center", gap: 3 },
  hubWind: { fontSize: 9, fontWeight: "800" },
  windPills: {
    flexDirection: "row",
    gap: 2,
    padding: 2,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  windPill: { width: 11, height: 11, borderRadius: 6, alignItems: "center", justifyContent: "center" },
  windPillText: { fontSize: 6, fontWeight: "700" },
  poolBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  poolText: { fontSize: 6.5, fontWeight: "700", fontVariant: ["tabular-nums"] },

  unseatedStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 999,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    minWidth: 0,
    overflow: "hidden",
  },
  unseatedLabel: { fontSize: 6.5, fontWeight: "700", borderRightWidth: StyleSheet.hairlineWidth, flexShrink: 0 },
  unseatedViewport: { flex: 1, minWidth: 0, overflow: "hidden" },
  unseatedTrack: { flexDirection: "row", alignItems: "center" },
  unseatedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 4,
    paddingVertical: 1.5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  unseatedName: { fontSize: 6.5, fontWeight: "600" },
  unseatedScore: { fontSize: 6.5, fontWeight: "800", fontVariant: ["tabular-nums"] },

  idleBox: {
    flex: 1,
    borderRadius: 10,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    padding: 8,
  },
  idleTitle: { fontSize: 13, fontWeight: "800" },
  idleSub: { fontSize: 7.5, textAlign: "center" },

  rightPane: {
    height: "100%",
    aspectRatio: 618 / 1035,
    maxWidth: "32%",
    minHeight: 0,
    minWidth: 0,
    overflow: "hidden",
    borderRadius: 10,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    padding: 6,
    justifyContent: "space-between",
    position: "relative",
  },
  spAmbientImg: { width: "100%", height: "100%", transform: [{ scale: 1.2 }] },
  spTrack: { flex: 1, minWidth: 0, minHeight: 0, justifyContent: "space-between", gap: 3, zIndex: 1 },
  marqueeWrap: { width: "100%", overflow: "hidden" },
  marqueeStripWrap: { overflow: "hidden" },
  marqueeContent: { flexGrow: 0, alignItems: "center" },
  spHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  spBrand: { flexDirection: "row", alignItems: "center", gap: 3 },
  spBrandText: { fontSize: 6.5, fontWeight: "700" },
  waveform: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 1, height: 8, flexShrink: 0 },
  spMetaRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 4, minWidth: 0 },
  spArtBox: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 6,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  spArtImg: { width: "100%", height: "100%" },
  spTitle: { fontSize: 8.5, fontWeight: "800" },
  spArtist: { fontSize: 6.5 },
  spTrackBar: { height: 2.5, borderRadius: 2, overflow: "hidden" },
  spTrackFill: { height: "100%", borderRadius: 2 },
  spTimes: { flexDirection: "row", justifyContent: "space-between" },
  spTimeText: { fontSize: 5.5, fontVariant: ["tabular-nums"] },
  spStateWrap: { alignItems: "center", justifyContent: "center" },
  spStateCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  spMsgWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 4,
    zIndex: 1,
  },
  spMsgTitle: { fontSize: 7.5, fontWeight: "700", textAlign: "center" },
  spMsgSub: { fontSize: 6, textAlign: "center" },

  handBanner: {
    position: "absolute",
    left: 8,
    right: 8,
    bottom: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 999,
    borderCurve: "continuous",
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  handTag: { borderRadius: 999, paddingHorizontal: 5, paddingVertical: 1 },
  handTagText: { fontSize: 6.5, fontWeight: "800", color: "#FFFFFF" },
  handText: { flex: 1, fontSize: 8, fontWeight: "700" },

  connToast: {
    position: "absolute",
    top: 6,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    maxWidth: "78%",
  },
  connDot: { width: 5, height: 5, borderRadius: 2.5 },
  connTitle: { fontSize: 6.5, fontWeight: "800" },
  connMsg: { fontSize: 6, flexShrink: 1 },

  diceOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  diceModal: {
    borderRadius: 12,
    borderCurve: "continuous",
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: "center",
    gap: 6,
  },
  diceLabel: { fontSize: 7.5, fontWeight: "700" },
  diceRow: { flexDirection: "row", flexWrap: "wrap", gap: 4, justifyContent: "center" },
  diceTotal: { fontSize: 12, fontWeight: "800", fontVariant: ["tabular-nums"] },

  errorScene: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    gap: 6,
  },
  errorTitle: { fontSize: 13, fontWeight: "800", color: "#F8FAFC", textAlign: "center" },
  errorSub: { fontSize: 8, color: "#94A3B8", textAlign: "center", lineHeight: 12 },
});
