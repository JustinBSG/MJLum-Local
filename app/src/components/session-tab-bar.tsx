import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import type { LucideIcon } from "lucide-react-native";

import { palette } from "./table-ui";
import { GlassSurface } from "./glass-surface";
import { ThemedText } from "./themed-text";

type TabRect = { x: number; width: number };

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

function rubberBand(value: number, min: number, max: number, factor = 0.25): number {
  "worklet";
  if (value < min) {
    return min - (min - value) * factor;
  }
  if (value > max) {
    return max + (value - max) * factor;
  }
  return value;
}

function findTabIndexForX(rects: TabRect[], centerX: number): number {
  "worklet";
  if (rects.length === 0) return 0;
  let nearestIdx = 0;
  let nearestDist = Infinity;
  for (let i = 0; i < rects.length; i++) {
    const rect = rects[i];
    if (centerX >= rect.x && centerX <= rect.x + rect.width) {
      return i;
    }
    const tabCenter = rect.x + rect.width / 2;
    const dist = Math.abs(centerX - tabCenter);
    if (dist < nearestDist) {
      nearestDist = dist;
      nearestIdx = i;
    }
  }
  return nearestIdx;
}

function interpolateWidth(rects: TabRect[], leftX: number): number {
  "worklet";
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
      const t = (leftX - a.x) / span;
      return a.width + (b.width - a.width) * t;
    }
  }
  return last.width;
}

export function SessionTabBar<T extends string | null>({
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
  const activeIndex = Math.max(
    0,
    tabs.findIndex((tab) => tab.key === activeKey),
  );

  const rectsRef = useRef<TabRect[]>([]);
  const measuredRef = useRef(false);
  const positionedRef = useRef(false);
  const [measured, setMeasured] = useState(false);
  const [layoutTick, setLayoutTick] = useState(0);

  const latestRef = useRef({ tabs, onSelect });
  useEffect(() => {
    latestRef.current = { tabs, onSelect };
  }, [tabs, onSelect]);

  const selectByIndex = useCallback((index: number) => {
    const target = latestRef.current.tabs[index];
    if (target) {
      latestRef.current.onSelect(target.key);
    }
  }, []);

  const tabRects = useSharedValue<TabRect[]>([]);
  const pillX = useSharedValue(0);
  const pillWidth = useSharedValue(0);
  const pillScale = useSharedValue(1);
  const dragOffsetX = useSharedValue(0);
  const isDragging = useSharedValue(false);
  const lastIndex = useSharedValue(activeIndex);
  const activeIndexShared = useSharedValue(activeIndex);

  const handleTabLayout = useCallback(
    (index: number, event: LayoutChangeEvent) => {
      const { x, width } = event.nativeEvent.layout;
      const prev = rectsRef.current[index];
      if (prev && prev.x === x && prev.width === width) {
        return;
      }
      rectsRef.current[index] = { x, width };
      const ready =
        rectsRef.current.length === tabs.length &&
        rectsRef.current.every((r) => Boolean(r && r.width > 0));
      if (ready) {
        tabRects.set([...rectsRef.current]);
        if (!measuredRef.current) {
          measuredRef.current = true;
          setMeasured(true);
        } else {
          setLayoutTick((t) => t + 1);
        }
      }
    },
    [tabRects, tabs.length],
  );

  useEffect(() => {
    activeIndexShared.set(activeIndex);
    if (!measured || isDragging.get()) return;
    const rect = rectsRef.current[activeIndex];
    if (!rect) return;
    lastIndex.set(activeIndex);
    if (!positionedRef.current) {
      positionedRef.current = true;
      pillX.set(rect.x);
      pillWidth.set(rect.width);
      return;
    }
    pillX.set(
      withTiming(rect.x, {
        duration: 200,
        easing: EASE_OUT,
        reduceMotion: ReduceMotion.System,
      }),
    );
    pillWidth.set(
      withTiming(rect.width, {
        duration: 200,
        easing: EASE_OUT,
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [activeIndex, activeIndexShared, isDragging, lastIndex, layoutTick, measured, pillWidth, pillX]);

  const tabCount = tabs.length;
  // Gesture.Pan invokes these callbacks on the UI thread only during gestures, after render.
  // Keep one gesture instance across live tab swaps while reading the latest onSelect callback.
  /* eslint-disable react-hooks/refs */
  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-8, 8])
        .failOffsetY([-24, 24])
        .onStart((e) => {
          const rects = tabRects.get();
          if (rects.length < tabCount) return;
          const startIdx = activeIndexShared.get();
          isDragging.set(true);
          lastIndex.set(startIdx);
          pillScale.set(
            withSpring(1.04, {
              duration: 200,
              dampingRatio: 1,
              reduceMotion: ReduceMotion.System,
            }),
          );
          const currentLeft = pillX.get();
          const currentWidth = pillWidth.get();
          if (e.x >= currentLeft && e.x <= currentLeft + currentWidth) {
            dragOffsetX.set(e.x - currentLeft);
          } else {
            const half = currentWidth / 2;
            dragOffsetX.set(half);
            const first = rects[0];
            const last = rects[rects.length - 1];
            const snapped = Math.max(first.x, Math.min(last.x, e.x - half));
            pillX.set(snapped);
            pillWidth.set(interpolateWidth(rects, snapped));
          }
        })
        .onUpdate((e) => {
          const rects = tabRects.get();
          if (rects.length < tabCount) return;
          const first = rects[0];
          const last = rects[rects.length - 1];
          const rawX = e.x - dragOffsetX.get();
          const nextX = rubberBand(rawX, first.x, last.x);
          const nextWidth = interpolateWidth(rects, nextX);
          pillX.set(nextX);
          pillWidth.set(nextWidth);
          const hovered = findTabIndexForX(rects, nextX + nextWidth / 2);
          if (hovered !== lastIndex.get()) {
            lastIndex.set(hovered);
            scheduleOnRN(selectByIndex, hovered);
          }
        })
        .onEnd((e) => {
          const rects = tabRects.get();
          if (rects.length < tabCount) {
            isDragging.set(false);
            pillScale.set(
              withSpring(1, {
                duration: 200,
                dampingRatio: 1,
                reduceMotion: ReduceMotion.System,
              }),
            );
            return;
          }
          const projectedCenter =
            pillX.get() + pillWidth.get() / 2 + e.velocityX * 0.08;
          const targetIdx = findTabIndexForX(rects, projectedCenter);
          if (targetIdx !== lastIndex.get()) {
            lastIndex.set(targetIdx);
            scheduleOnRN(selectByIndex, targetIdx);
          }
          const target = rects[targetIdx];
          pillX.set(
            withSpring(target.x, {
              duration: 300,
              dampingRatio: 0.85,
              velocity: e.velocityX,
              overshootClamping: true,
              reduceMotion: ReduceMotion.System,
            }),
          );
          pillWidth.set(
            withSpring(target.width, {
              duration: 300,
              dampingRatio: 0.85,
              overshootClamping: true,
              reduceMotion: ReduceMotion.System,
            }),
          );
          pillScale.set(
            withSpring(1, {
              duration: 200,
              dampingRatio: 1,
              reduceMotion: ReduceMotion.System,
            }),
          );
          isDragging.set(false);
        })
        .onFinalize(() => {
          if (!isDragging.get()) return;
          isDragging.set(false);
          pillScale.set(
            withSpring(1, {
              duration: 200,
              dampingRatio: 1,
              reduceMotion: ReduceMotion.System,
            }),
          );
          const rects = tabRects.get();
          const target = rects[lastIndex.get()];
          if (target) {
            pillX.set(
              withSpring(target.x, {
                duration: 300,
                dampingRatio: 0.85,
                overshootClamping: true,
                reduceMotion: ReduceMotion.System,
              }),
            );
            pillWidth.set(
              withSpring(target.width, {
                duration: 300,
                dampingRatio: 0.85,
                overshootClamping: true,
                reduceMotion: ReduceMotion.System,
              }),
            );
          }
        }),
    [
      activeIndexShared,
      dragOffsetX,
      isDragging,
      lastIndex,
      pillScale,
      pillWidth,
      pillX,
      selectByIndex,
      tabCount,
      tabRects,
    ],
  );
  /* eslint-enable react-hooks/refs */

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pillX.get() }, { scale: pillScale.get() }],
    width: pillWidth.get(),
  }));

  const isTop = variant === "top";

  return (
    <GlassSurface style={isTop ? styles.topGlass : styles.bottomGlass}>
      <GestureDetector gesture={panGesture}>
        <View
          accessibilityRole="tablist"
          style={[styles.track, !isTop && styles.bottomTrack]}
        >
          {measured ? (
            <Animated.View
              pointerEvents="none"
              style={[styles.pill, pillStyle]}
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
                  style={
                    isTop
                      ? [
                          styles.topLabel,
                          {
                            fontWeight: selected ? "700" : "600",
                            color: selected ? palette.primary : palette.muted,
                          },
                        ]
                      : [
                          styles.bottomLabel,
                          {
                            fontWeight: selected ? "700" : "600",
                            color: selected ? palette.primary : palette.muted,
                          },
                        ]
                  }
                >
                  {tab.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      </GestureDetector>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  topGlass: {
    borderRadius: 999,
    padding: 4,
  },
  bottomGlass: {
    width: "100%",
    maxWidth: 460,
    borderRadius: 999,
    padding: 4,
  },
  track: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    position: "relative",
  },
  bottomTrack: {
    width: "100%",
  },
  pill: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 999,
    backgroundColor: palette.selected,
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
  topLabel: {
    fontSize: 14,
    lineHeight: 18,
  },
  bottomLabel: {
    fontSize: 12,
    lineHeight: 16,
  },
});
