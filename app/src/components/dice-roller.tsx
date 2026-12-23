import { useEffect, useId, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from "react-native-svg";
import { Minus, Plus } from "./icons";
import {
  clampDiceCount,
  MIN_DICE,
  MAX_DICE,
  rollDice,
  type DiceRoll,
} from "@/session/dice";
import { type AppPalette } from "@/constants/theme";
import type { TvDiceOverlay } from "@/tv/types";
import { useAppTheme, useThemedStyles } from "@/theme/app-theme-context";
import { useReduceMotion } from "./glass-surface";
import { Action } from "./table-ui";
import { ThemedText } from "./themed-text";

const PIPS = [
  [],
  [[24, 24]],
  [
    [12, 12],
    [36, 36],
  ],
  [
    [12, 12],
    [24, 24],
    [36, 36],
  ],
  [
    [12, 12],
    [36, 12],
    [12, 36],
    [36, 36],
  ],
  [
    [12, 12],
    [36, 12],
    [24, 24],
    [12, 36],
    [36, 36],
  ],
  [
    [12, 12],
    [36, 12],
    [12, 24],
    [36, 24],
    [12, 36],
    [36, 36],
  ],
];

export function DiceRoller({
  onClose,
  onRollEvent,
}: {
  onClose: () => void;
  onRollEvent?: (event: TvDiceOverlay | null) => void;
}) {
  const { palette } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const feltId = `${uid}trayFelt`;
  const dieGradId = `${uid}dieIvory`;
  const [count, setCount] = useState(MIN_DICE);
  const [faces, setFaces] = useState<number[]>([1]);
  const [result, setResult] = useState<DiceRoll | null>(null);
  const [rolling, setRolling] = useState(false);
  const reduceMotion = useReduceMotion();
  const [motion] = useState(() => new Animated.Value(0));
  const locked = useRef(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const animation = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) clearInterval(timer.current);
      animation.current?.stop();
      onRollEvent?.(null);
    },
    [onRollEvent],
  );

  function changeCount(next: number) {
    if (locked.current) return;
    const n = clampDiceCount(next);
    setCount(n);
    setFaces(Array(n).fill(1));
    setResult(null);
  }

  function roll() {
    if (locked.current) return;
    // Only this call determines the result; intermediate faces are decorative.
    const final = rollDice(count);
    if (reduceMotion) {
      setFaces(final.faces);
      setResult(final);
      onRollEvent?.({
        rolling: false,
        count: final.count,
        faces: final.faces,
        total: final.total,
        seat: final.seat,
        updatedAtMs: Date.now(),
      });
      return;
    }
    locked.current = true;
    setRolling(true);
    setResult(null);
    onRollEvent?.({
      rolling: true,
      count,
      faces: Array.from({ length: count }, (_, i) => 1 + (i % 6)),
      total: null,
      seat: null,
      updatedAtMs: Date.now(),
    });
    let frame = 0;
    timer.current = setInterval(() => {
      frame += 1;
      const nextFaces = Array.from(
        { length: count },
        (_, i) => 1 + ((frame + i * 2) % 6),
      );
      setFaces(nextFaces);
      onRollEvent?.({
        rolling: true,
        count,
        faces: nextFaces,
        total: null,
        seat: null,
        updatedAtMs: Date.now(),
      });
    }, 70);
    motion.setValue(0);
    animation.current = Animated.timing(motion, {
      toValue: 1,
      duration: 720,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.current.start(({ finished }) => {
      if (timer.current !== null) clearInterval(timer.current);
      timer.current = null;
      locked.current = false;
      if (!finished) return;
      setFaces(final.faces);
      setResult(final);
      setRolling(false);
      onRollEvent?.({
        rolling: false,
        count: final.count,
        faces: final.faces,
        total: final.total,
        seat: final.seat,
        updatedAtMs: Date.now(),
      });
    });
  }

  return (
    <View style={styles.panel}>
      <ThemedText type="subtitle">擲骰</ThemedText>
      <View style={styles.controls}>
        <Action
          label="減少"
          icon={Minus}
          onPress={() => changeCount(count - 1)}
          disabled={rolling || count === MIN_DICE}
        />
        <ThemedText style={styles.count}>{`${count} 粒`}</ThemedText>
        <Action
          label="增加"
          icon={Plus}
          onPress={() => changeCount(count + 1)}
          disabled={rolling || count === MAX_DICE}
        />
      </View>
      <View
        style={styles.tray}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%" viewBox="0 0 200 100" preserveAspectRatio="xMidYMid slice" aria-hidden>
            <Defs>
              <RadialGradient id={feltId} cx="50%" cy="50%" rx="60%" ry="60%">
                <Stop offset="0%" stopColor={palette.stageFelt} stopOpacity="1" />
                <Stop offset="100%" stopColor={palette.stageFelt} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect x={0} y={0} width={200} height={100} fill={`url(#${feltId})`} />
          </Svg>
        </View>
        {faces.map((face, i) => (
          <Animated.View
            key={i}
            style={{
              transform: [
                {
                  translateY: motion.interpolate({
                    inputRange: [0, 0.2, 0.4, 0.65, 0.85, 1],
                    outputRange: [0, -16, -4, -12, -2, 0],
                  }),
                },
                {
                  rotate: motion.interpolate({
                    inputRange: [0, 0.25, 0.5, 0.75, 1],
                    outputRange:
                      i % 2
                        ? ["0deg", "-100deg", "45deg", "-25deg", "0deg"]
                        : ["0deg", "100deg", "-45deg", "25deg", "0deg"],
                  }),
                },
              ],
            }}
          >
            <Svg width={56} height={56} viewBox="0 0 48 48" aria-hidden>
              <Defs>
                <LinearGradient id={`${dieGradId}${i}`} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor="#FFFFFF" />
                  <Stop offset="100%" stopColor="#EFF2F7" />
                </LinearGradient>
              </Defs>
              <Rect
                x={1}
                y={1}
                width={46}
                height={46}
                rx={10}
                fill={`url(#${dieGradId}${i})`}
                stroke="#CBD5E1"
                strokeWidth={1.6}
              />
              <Path
                d="M 5 11 Q 5 5 11 5 H 24"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth={2}
                strokeLinecap="round"
                opacity={0.9}
              />
              {PIPS[face].map(([cx, cy], p) => (
                <Circle
                  key={p}
                  cx={cx}
                  cy={cy}
                  r={3.5}
                  fill={
                    face === 1 || face === 4
                      ? "#DC2626"
                      : "#1C1C1E"
                  }
                />
              ))}
            </Svg>
          </Animated.View>
        ))}
      </View>
      <View
        style={styles.result}
        accessibilityLiveRegion="polite"
        accessible
        accessibilityLabel={
          rolling
            ? "擲骰中"
            : result
              ? `骰仔點數 ${result.faces.join("、")}，總點數 ${result.total}，${result.seat}`
              : "按擲骰開始"
        }
      >
        <ThemedText type="small" themeColor="textSecondary">
          {rolling ? "擲骰中…" : result ? "總點數" : "按擲骰開始"}
        </ThemedText>
        {result ? (
          <>
            <ThemedText style={styles.total}>{result.total}</ThemedText>
            <ThemedText style={styles.seat}>{result.seat}</ThemedText>
          </>
        ) : null}
      </View>
      <Action
        label={rolling ? "擲骰中…" : "擲骰"}
        primary
        onPress={roll}
        disabled={rolling}
      />
      <Action label="返回牌桌" onPress={onClose} />
    </View>
  );
}

const createStyles = (palette: AppPalette, isDark: boolean) =>
  StyleSheet.create({
    panel: {
      gap: 20,
      padding: 20,
      borderRadius: 24,
      borderCurve: "continuous",
      backgroundColor: palette.modalCard,
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.modalCardBorder,
      boxShadow: `0 1px 4px ${palette.shadow}`,
    },
    controls: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    count: { fontSize: 16, fontWeight: "700", fontVariant: ["tabular-nums"] },
    tray: {
      position: "relative",
      overflow: "hidden",
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 16,
      justifyContent: "center",
      padding: 20,
      paddingTop: 32,
      backgroundColor: palette.modalGrouped,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: palette.controlBorder,
      borderTopColor: palette.cardSpecular,
      borderRadius: 18,
      borderCurve: "continuous",
      minHeight: 112,
    },
    result: {
      alignItems: "center",
      justifyContent: "center",
      minHeight: 114,
      gap: 4,
    },
    total: {
      fontSize: 44,
      lineHeight: 52,
      fontWeight: "700",
      color: palette.primary,
      fontVariant: ["tabular-nums"],
    },
    seat: { fontSize: 16, fontWeight: "600" },
  });
