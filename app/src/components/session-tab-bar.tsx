import { memo, useCallback, useEffect, useRef, useState, type ComponentRef, type ReactElement } from "react";
import {
  Animated,
  Easing,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from "react-native";
import type { LucideIcon } from "./icons";

import { type AppPalette } from "@/constants/theme";
import { usePalette, useThemedStyles } from "@/theme/app-theme-context";
import { GlassSurface, useReduceMotion } from "./glass-surface";
import { ThemedText } from "./themed-text";

type TabRect = { x: number; width: number };

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

function rubberBand(value: number, min: number, max: number, factor = 0.25): number {
  if (value < min) return min - (min - value) * factor;
  if (value > max) return max + (value - max) * factor;
  return value;
}

function findTabIndexForX(rects: TabRect[], centerX: number): number {
  if (rects.length === 0) return 0;
  let nearestIdx = 0;
  let nearestDist = Infinity;
  for (let i = 0; i < rects.length; i++) {
    const rect = rects[i];
    if (centerX >= rect.x && centerX <= rect.x + rect.width) return i;
    const dist = Math.abs(centerX - (rect.x + rect.width / 2));
    if (dist < nearestDist) {
      nearestDist = dist;
      nearestIdx = i;
    }
  }
  return nearestIdx;
}

function interpolateWidth(rects: TabRect[], leftX: number): number {
  if (rects.length === 0) return 0;
  if (leftX <= rects[0].x) return rects[0].width;
  const last = rects[rects.length - 1];
  if (leftX >= last.x) return last.width;
  for (let i = 0; i < rects.length - 1; i++) {
    const a = rects[i];
    const b = rects[i + 1];
    if (leftX >= a.x && leftX <= b.x) {
      const span = b.x - a.x;
      if (span <= 0) return a.width;
      return a.width + (b.width - a.width) * ((leftX - a.x) / span);
    }
  }
  return last.width;
}

export const SessionTabBar = memo(function SessionTabBar<T extends string | null>({
  tabs,
  activeKey,
  variant,
  onSelect,
}: {
  tabs: readonly { key: T; label: string; icon: LucideIcon }[];
  activeKey: T;
  variant: "top" | "bottom";
  onSelect: (key: T) => void;
}) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const activeIndex = Math.max(
    0,
    tabs.findIndex((tab) => tab.key === activeKey),
  );
  const reduceMotion = useReduceMotion();

  const trackRef = useRef<ComponentRef<typeof View>>(null);
  const trackLeftRef = useRef(0);
  const rectsRef = useRef<TabRect[]>([]);
  const measuredRef = useRef(false);
  const positionedRef = useRef(false);
  const isDraggingRef = useRef(false);
  const dragOffsetXRef = useRef(0);
  const currentPillXRef = useRef(0);
  const currentPillWidthRef = useRef(0);
  const lastIndexRef = useRef(activeIndex);
  const [measured, setMeasured] = useState(false);
  const [layoutTick, setLayoutTick] = useState(0);

  const stateRef = useRef({ tabs, onSelect, activeIndex, reduceMotion });
  useEffect(() => {
    stateRef.current = { tabs, onSelect, activeIndex, reduceMotion };
  }, [activeIndex, onSelect, reduceMotion, tabs]);

  const pillX = useRef(new Animated.Value(0)).current;
  const pillWidth = useRef(new Animated.Value(0)).current;
  const pillScale = useRef(new Animated.Value(1)).current;

  const measureTrack = useCallback(() => {
    trackRef.current?.measureInWindow((wx: number) => {
      if (Number.isFinite(wx)) trackLeftRef.current = wx;
    });
  }, []);

  const animatePill = useCallback(
    (target: TabRect, useSpring: boolean, velocityX = 0) => {
      pillX.stopAnimation();
      pillWidth.stopAnimation();
      pillScale.stopAnimation();
      currentPillXRef.current = target.x;
      currentPillWidthRef.current = target.width;

      if (stateRef.current.reduceMotion) {
        pillX.setValue(target.x);
        pillWidth.setValue(target.width);
        pillScale.setValue(1);
        return;
      }

      if (useSpring) {
        Animated.parallel([
          Animated.spring(pillX, {
            toValue: target.x,
            speed: 18,
            bounciness: 4,
            velocity: velocityX * 0.001,
            useNativeDriver: false,
          }),
          Animated.spring(pillWidth, {
            toValue: target.width,
            speed: 18,
            bounciness: 4,
            useNativeDriver: false,
          }),
          Animated.spring(pillScale, {
            toValue: 1,
            speed: 22,
            bounciness: 2,
            useNativeDriver: false,
          }),
        ]).start();
      } else {
        Animated.parallel([
          Animated.timing(pillX, {
            toValue: target.x,
            duration: 200,
            easing: EASE_OUT,
            useNativeDriver: false,
          }),
          Animated.timing(pillWidth, {
            toValue: target.width,
            duration: 200,
            easing: EASE_OUT,
            useNativeDriver: false,
          }),
        ]).start();
      }
    },
    [pillScale, pillWidth, pillX],
  );

  const handleTabLayout = useCallback(
    (index: number, event: LayoutChangeEvent) => {
      const { x, width } = event.nativeEvent.layout;
      const prev = rectsRef.current[index];
      if (prev && prev.x === x && prev.width === width) return;
      rectsRef.current[index] = { x, width };
      const ready =
        rectsRef.current.length === stateRef.current.tabs.length &&
        rectsRef.current.every((r) => Boolean(r && r.width > 0));
      if (ready) {
        measureTrack();
        if (!measuredRef.current) {
          measuredRef.current = true;
          setMeasured(true);
        } else {
          setLayoutTick((t) => t + 1);
        }
      }
    },
    [measureTrack],
  );

  useEffect(() => {
    if (!measured || isDraggingRef.current) return;
    const rect = rectsRef.current[activeIndex];
    if (!rect) return;
    lastIndexRef.current = activeIndex;
    if (!positionedRef.current || reduceMotion) {
      positionedRef.current = true;
      currentPillXRef.current = rect.x;
      currentPillWidthRef.current = rect.width;
      pillX.setValue(rect.x);
      pillWidth.setValue(rect.width);
      return;
    }
    animatePill(rect, false);
  }, [activeIndex, animatePill, layoutTick, measured, pillWidth, pillX, reduceMotion]);

  const finishDrag = useCallback(
    (vx: number) => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      const rects = rectsRef.current;
      if (rects.length < stateRef.current.tabs.length) {
        pillScale.setValue(1);
        return;
      }
      const projectedCenter =
        currentPillXRef.current + currentPillWidthRef.current / 2 + vx * 80;
      const targetIdx = findTabIndexForX(rects, projectedCenter);
      if (targetIdx !== lastIndexRef.current) {
        lastIndexRef.current = targetIdx;
        const targetTab = stateRef.current.tabs[targetIdx];
        if (targetTab) stateRef.current.onSelect(targetTab.key);
      }
      const target = rects[targetIdx];
      if (target) animatePill(target, true, vx);
    },
    [animatePill, pillScale],
  );

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gs) =>
        Math.abs(gs.dx) > 8 && Math.abs(gs.dx) > Math.abs(gs.dy) * 1.1,
      onMoveShouldSetPanResponderCapture: (_, gs) =>
        Math.abs(gs.dx) > 8 && Math.abs(gs.dx) > Math.abs(gs.dy) * 1.1,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (evt) => {
        const rects = rectsRef.current;
        if (rects.length < stateRef.current.tabs.length) return;
        measureTrack();
        isDraggingRef.current = true;
        lastIndexRef.current = stateRef.current.activeIndex;
        if (!stateRef.current.reduceMotion) {
          Animated.spring(pillScale, {
            toValue: 1.04,
            speed: 22,
            bounciness: 2,
            useNativeDriver: false,
          }).start();
        }
        const localX = evt.nativeEvent.pageX - trackLeftRef.current;
        const curLeft = currentPillXRef.current;
        const curWidth = currentPillWidthRef.current;
        if (localX >= curLeft && localX <= curLeft + curWidth) {
          dragOffsetXRef.current = localX - curLeft;
        } else {
          const half = curWidth / 2;
          dragOffsetXRef.current = half;
          const snapped = Math.max(rects[0].x, Math.min(rects[rects.length - 1].x, localX - half));
          const snappedW = interpolateWidth(rects, snapped);
          currentPillXRef.current = snapped;
          currentPillWidthRef.current = snappedW;
          pillX.setValue(snapped);
          pillWidth.setValue(snappedW);
        }
      },
      onPanResponderMove: (evt) => {
        const rects = rectsRef.current;
        if (!isDraggingRef.current || rects.length < stateRef.current.tabs.length) return;
        const localX = evt.nativeEvent.pageX - trackLeftRef.current;
        const nextX = rubberBand(
          localX - dragOffsetXRef.current,
          rects[0].x,
          rects[rects.length - 1].x,
        );
        const nextWidth = interpolateWidth(rects, nextX);
        currentPillXRef.current = nextX;
        currentPillWidthRef.current = nextWidth;
        pillX.setValue(nextX);
        pillWidth.setValue(nextWidth);
        const hovered = findTabIndexForX(rects, nextX + nextWidth / 2);
        if (hovered !== lastIndexRef.current) {
          lastIndexRef.current = hovered;
          const targetTab = stateRef.current.tabs[hovered];
          if (targetTab) stateRef.current.onSelect(targetTab.key);
        }
      },
      onPanResponderRelease: (_, gs) => finishDrag(gs.vx),
      onPanResponderTerminate: () => finishDrag(0),
    }),
  ).current;

  const isTop = variant === "top";

  return (
    <GlassSurface style={isTop ? styles.topGlass : styles.bottomGlass}>
      <View
        ref={trackRef}
        onLayout={measureTrack}
        accessibilityRole="tablist"
        style={[styles.track, !isTop && styles.bottomTrack]}
        {...panResponder.panHandlers}
      >
        {measured ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.pill,
              {
                width: pillWidth,
                transform: [{ translateX: pillX }, { scale: pillScale }],
              },
            ]}
          />
        ) : null}
        {tabs.map((tab, index) => {
          const selected = index === activeIndex;
          return (
            <Pressable
              key={tab.label}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onLayout={(e) => handleTabLayout(index, e)}
              onPress={() => onSelect(tab.key)}
              style={({ pressed }) => [
                isTop ? styles.topTabItem : styles.bottomTabItem,
                ((!measured && selected) || (pressed && !selected)) && {
                  backgroundColor: palette.selected,
                },
              ]}
            >
              <tab.icon
                size={isTop ? 17 : 20}
                color={selected ? palette.primary : palette.muted}
                aria-hidden
              />
              <ThemedText
                numberOfLines={1}
                style={[
                  isTop ? styles.topLabel : styles.bottomLabel,
                  {
                    fontWeight: selected ? "700" : "600",
                    color: selected ? palette.primary : palette.muted,
                  },
                ]}
              >
                {tab.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </GlassSurface>
  );
}) as <T extends string | null>(props: {
  tabs: readonly { key: T; label: string; icon: LucideIcon }[];
  activeKey: T;
  variant: "top" | "bottom";
  onSelect: (key: T) => void;
}) => ReactElement;

const createStyles = (palette: AppPalette, isDark: boolean) =>
  StyleSheet.create({
    topGlass: { borderRadius: 999, padding: 4 },
    bottomGlass: { width: "100%", maxWidth: 460, borderRadius: 999, padding: 4 },
    track: { flexDirection: "row", alignItems: "center", gap: 4, position: "relative" },
    bottomTrack: { width: "100%" },
    pill: {
      position: "absolute",
      top: 0,
      bottom: 0,
      left: 0,
      borderRadius: 999,
      backgroundColor: isDark ? "rgba(255, 255, 255, 0.14)" : "rgba(255, 255, 255, 0.88)",
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: isDark ? "rgba(255, 255, 255, 0.14)" : "rgba(0, 0, 0, 0.05)",
      borderTopColor: palette.glassSpecular,
      boxShadow: isDark
        ? "0 2px 10px rgba(0, 0, 0, 0.35)"
        : "0 2px 8px rgba(0, 0, 0, 0.08)",
    },
    topTabItem: {
      minHeight: 40,
      paddingHorizontal: 14,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      borderRadius: 999,
    },
    bottomTabItem: {
      flex: 1,
      minHeight: 48,
      alignItems: "center",
      justifyContent: "center",
      gap: 2,
      borderRadius: 999,
    },
    topLabel: { fontSize: 14, lineHeight: 18 },
    bottomLabel: { fontSize: 12, lineHeight: 16 },
  });
