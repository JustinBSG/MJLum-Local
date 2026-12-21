import { useRef, useState, useEffect, useMemo } from "react";
import { PanResponder, Pressable, View, StyleSheet } from "react-native";
import { type AppPalette } from "@/constants/theme";
import { useAppTheme, useThemedStyles } from "@/theme/app-theme-context";
import { GlassSurface } from "./glass-surface";
import { ThemedText } from "./themed-text";

const BASE_EXTENT = 13;
const EXTENT_STEP = 13;

export function FanRange({
  min,
  max,
  onChange,
  onDragChange,
}: {
  min: number;
  max: number;
  onChange: (min: number, max: number) => void;
  onDragChange?: (dragging: boolean) => void;
}) {
  const { palette, isDark } = useAppTheme();
  const s = useThemedStyles(createStyles);
  const [width, setWidth] = useState(1);
  const [extent, setExtent] = useState(BASE_EXTENT);
  const minLimit = Math.max(BASE_EXTENT, max);
  const limit = Math.max(extent, minLimit);
  const canShowLess = limit > minLimit;
  const usable = Math.max(1, width - 48);
  function update(kind: "min" | "max", v: number) {
    v = Math.max(0, Math.min(limit, Math.round(v)));
    if (kind === "min") onChange(Math.min(v, max), max);
    else onChange(min, Math.max(min, v));
  }
  return (
    <View style={s.box}>
      <View style={s.labels}>
        <ThemedText style={s.label}>{`起糊 ${min} 番`}</ThemedText>
        <ThemedText style={s.label}>{`滿糊 ${max} 番`}</ThemedText>
      </View>
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{ height: 64 }}
      >
        <Pressable
          accessibilityLabel="按滑桿調整最近端點"
          onPress={(e) => {
            const v = (e.nativeEvent.locationX / usable) * limit;
            update(Math.abs(v - min) < Math.abs(v - max) ? "min" : "max", v);
          }}
          hitSlop={{ top: 18, bottom: 18 }}
          style={[s.track, { left: 24, right: 24 }]}
        />
        <View
          pointerEvents="none"
          style={[
            s.fill,
            {
              left: 24 + (min / limit) * usable,
              width: ((max - min) / limit) * usable,
            },
          ]}
        />
        <Handle
          label="起糊"
          value={min}
          left={(min / limit) * usable}
          limit={limit}
          usable={usable}
          onValue={(v) => update("min", v)}
          onDragChange={onDragChange}
        />
        <Handle
          label="滿糊"
          value={max}
          left={(max / limit) * usable}
          limit={limit}
          usable={usable}
          onValue={(v) => update("max", v)}
          onDragChange={onDragChange}
        />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        拖動兩端圓點，設定可選番數範圍。
      </ThemedText>
      <View style={s.buttonRow}>
        <GlassSurface
          isInteractive={canShowLess}
          elevated={false}
          tintColor={canShowLess ? palette.selected : undefined}
          fallbackStyle={canShowLess ? undefined : s.lessButtonDisabledFallback}
          style={[
            s.rangeButtonGlass,
            isDark && {
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: canShowLess ? palette.selectedBorder : palette.controlBorder,
            },
            !canShowLess && s.rangeButtonDisabled,
          ]}
        >
          <Pressable
            disabled={!canShowLess}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canShowLess }}
            accessibilityLabel={`顯示更少番數，目前滑桿範圍0至${limit}番`}
            onPress={() => setExtent(Math.max(minLimit, limit - EXTENT_STEP))}
            style={({ pressed }) => [
              s.rangeButton,
              pressed && canShowLess && { opacity: 0.72 },
            ]}
          >
            <ThemedText
              type="small"
              numberOfLines={1}
              style={{
                color: canShowLess ? palette.primary : palette.muted,
                fontWeight: "600",
              }}
            >
              顯示更少番數
            </ThemedText>
          </Pressable>
        </GlassSurface>
        <GlassSurface
          isInteractive
          elevated={false}
          tintColor={palette.selected}
          style={[
            s.rangeButtonGlass,
            isDark && {
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: palette.selectedBorder,
            },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`顯示更多番數，目前滑桿範圍0至${limit}番`}
            onPress={() => setExtent(limit + EXTENT_STEP)}
            style={({ pressed }) => [
              s.rangeButton,
              pressed && { opacity: 0.72 },
            ]}
          >
            <ThemedText
              type="small"
              numberOfLines={1}
              style={{ color: palette.primary, fontWeight: "600" }}
            >
              顯示更多番數
            </ThemedText>
          </Pressable>
        </GlassSurface>
      </View>
    </View>
  );
}
function Handle({
  label,
  value,
  left,
  limit,
  usable,
  onValue,
  onDragChange,
}: {
  label: string;
  value: number;
  left: number;
  limit: number;
  usable: number;
  onValue: (v: number) => void;
  onDragChange?: (dragging: boolean) => void;
}) {
  const s = useThemedStyles(createStyles);
  const latest = useRef({ value, limit, usable, onValue, onDragChange });
  useEffect(() => {
    latest.current = { value, limit, usable, onValue, onDragChange };
  }, [value, limit, usable, onValue, onDragChange]);
  useEffect(() => () => latest.current.onDragChange?.(false), []);
  const base = useRef(value);
  // PanResponder invokes these callbacks only during gestures, after render.
  // Keep one responder for the entire drag while reading the latest bounds.
  /* eslint-disable react-hooks/refs, react-hooks/preserve-manual-memoization */
  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponderCapture: () => true,
        onPanResponderGrant: () => {
          base.current = latest.current.value;
          latest.current.onDragChange?.(true);
        },
        onPanResponderMove: (_, g) =>
          latest.current.onValue(
            base.current +
              (g.dx / latest.current.usable) * latest.current.limit,
          ),
        onPanResponderRelease: () => latest.current.onDragChange?.(false),
        onPanResponderTerminate: () => latest.current.onDragChange?.(false),
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true,
      }),
    [],
  );
  /* eslint-enable react-hooks/refs, react-hooks/preserve-manual-memoization */
  return (
    <View
      {...responder.panHandlers}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{
        min: 0,
        max: limit,
        now: value,
        text: `${value}番`,
      }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) =>
        onValue(value + (e.nativeEvent.actionName === "increment" ? 1 : -1))
      }
      style={[s.handle, { left }]}
    >
      <View style={s.dot} />
    </View>
  );
}
const createStyles = (palette: AppPalette, isDark: boolean) =>
  StyleSheet.create({
    box: {
      gap: 8,
      padding: 16,
      borderRadius: 22,
      borderCurve: "continuous",
      backgroundColor: palette.surface,
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.cardBorder,
      boxShadow: `0 1px 6px ${palette.shadow}`,
    },
    labels: { flexDirection: "row", justifyContent: "space-between" },
    label: { fontWeight: "700", color: palette.primary },
    track: {
      position: "absolute",
      top: 29,
      height: 6,
      backgroundColor: palette.fillStrong,
      borderRadius: 999,
    },
    fill: {
      position: "absolute",
      top: 29,
      height: 6,
      backgroundColor: palette.primary,
      borderRadius: 999,
    },
    handle: {
      position: "absolute",
      top: 8,
      width: 48,
      height: 48,
      alignItems: "center",
      justifyContent: "center",
    },
    dot: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: "#FFFFFF",
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: "rgba(0, 0, 0, 0.14)",
      boxShadow: isDark
        ? "0 2px 10px rgba(0, 0, 0, 0.45)"
        : "0 2px 8px rgba(0, 0, 0, 0.20)",
    },
    buttonRow: {
      flexDirection: "row",
      alignItems: "stretch",
      gap: 10,
    },
    rangeButtonGlass: {
      flex: 1,
      borderRadius: 999,
    },
    rangeButtonDisabled: {
      opacity: 0.45,
    },
    lessButtonDisabledFallback: {
      backgroundColor: palette.fill,
    },
    rangeButton: {
      minHeight: 44,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 14,
      borderRadius: 999,
    },
  });
