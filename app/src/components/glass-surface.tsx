import { memo, useState, useSyncExternalStore, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Pressable,
  StyleSheet,
  View,
  type ColorValue,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import {
  GlassView,
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
} from "expo-glass-effect";
import { ChevronLeft, type LucideIcon } from "./icons";

import { type AppPalette } from "@/constants/theme";
import { useAppTheme, useThemedStyles } from "@/theme/app-theme-context";
import { ThemedText } from "./themed-text";

function createAccessibilityStore(
  read: () => Promise<boolean>,
  eventName: "reduceTransparencyChanged" | "reduceMotionChanged",
) {
  let snapshot = false;
  let initialized = false;
  const listeners = new Set<() => void>();
  const getSnapshot = () => snapshot;
  const notify = (next: boolean) => {
    if (next === snapshot) return;
    snapshot = next;
    listeners.forEach((listener) => listener());
  };
  const ensure = () => {
    if (initialized) return;
    initialized = true;
    read().then(notify).catch(() => {});
    AccessibilityInfo.addEventListener(eventName, notify);
  };
  const subscribe = (listener: () => void) => {
    ensure();
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };
  return () => useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export const useReduceTransparency = createAccessibilityStore(
  () => AccessibilityInfo.isReduceTransparencyEnabled(),
  "reduceTransparencyChanged",
);

export const useReduceMotion = createAccessibilityStore(
  () => AccessibilityInfo.isReduceMotionEnabled(),
  "reduceMotionChanged",
);

export function useGlassAvailability() {
  const reduceTransparency = useReduceTransparency();
  const canUseGlass =
    isLiquidGlassAvailable() && isGlassEffectAPIAvailable() && !reduceTransparency;
  return { canUseGlass, reduceTransparency };
}

export const GlassSurface = memo(function GlassSurface({
  children,
  style,
  fallbackStyle,
  isInteractive = false,
  elevated = true,
  tintColor,
  glassEffectStyle = "regular",
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  fallbackStyle?: StyleProp<ViewStyle>;
  isInteractive?: boolean;
  elevated?: boolean;
  tintColor?: ColorValue;
  glassEffectStyle?: "regular" | "clear";
}) {
  const { canUseGlass, reduceTransparency } = useGlassAvailability();
  const { colorScheme } = useAppTheme();
  const styles = useThemedStyles(createStyles);

  if (canUseGlass) {
    return (
      <GlassView
        glassEffectStyle={glassEffectStyle}
        colorScheme={colorScheme}
        isInteractive={isInteractive}
        tintColor={tintColor}
        style={[{ borderCurve: "continuous" }, style]}
      >
        {children}
      </GlassView>
    );
  }

  return (
    <View
      style={[
        styles.fallback,
        elevated && styles.fallbackElevated,
        tintColor !== undefined && { backgroundColor: tintColor },
        reduceTransparency && tintColor === undefined && styles.fallbackSolid,
        style,
        fallbackStyle,
      ]}
    >
      {children}
    </View>
  );
});

export const GlassPillButton = memo(function GlassPillButton({
  label,
  icon: Icon,
  onPress,
  accessibilityLabel,
  disabled = false,
  primary = false,
}: {
  label?: string;
  icon?: LucideIcon;
  onPress: () => void;
  accessibilityLabel?: string;
  disabled?: boolean;
  primary?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const { palette } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const iconColor = primary ? "#FFFFFF" : palette.primary;

  return (
    <GlassSurface
      isInteractive={!disabled}
      tintColor={primary ? palette.primary : undefined}
      fallbackStyle={primary ? styles.pillPrimary : undefined}
      style={styles.pillSurface}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={({ pressed }) => [
          styles.pillPressable,
          !label && styles.pillIconOnly,
          pressed && { opacity: 0.75 },
          disabled && { opacity: 0.4 },
          focused && styles.pillFocus,
        ]}
      >
        {Icon ? <Icon size={20} color={iconColor} aria-hidden /> : null}
        {label ? (
          <ThemedText
            numberOfLines={1}
            style={[styles.pillLabel, primary && { color: "#FFFFFF" }]}
          >
            {label}
          </ThemedText>
        ) : null}
      </Pressable>
    </GlassSurface>
  );
});

export const GlassBackButton = memo(function GlassBackButton({
  label = "返回",
  onPress,
}: {
  label?: string;
  onPress: () => void;
}) {
  return (
    <GlassPillButton
      label={label}
      icon={ChevronLeft}
      accessibilityLabel={label}
      onPress={onPress}
    />
  );
});

const createStyles = (palette: AppPalette, isDark: boolean) =>
  StyleSheet.create({
    fallback: {
      backgroundColor: palette.glassFallback,
      borderCurve: "continuous",
    },
    fallbackElevated: {
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.glassBorder,
      borderTopColor: palette.glassSpecular,
      boxShadow: isDark
        ? "0 8px 26px rgba(0, 0, 0, 0.52)"
        : "0 6px 20px rgba(0, 0, 0, 0.08)",
    },
    fallbackSolid: {
      backgroundColor: palette.surface,
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.glassBorder,
    },
    pillSurface: {
      borderRadius: 999,
    },
    pillPrimary: {
      backgroundColor: palette.primary,
    },
    pillPressable: {
      minHeight: 44,
      minWidth: 44,
      paddingHorizontal: 14,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      borderRadius: 999,
    },
    pillIconOnly: {
      paddingHorizontal: 10,
    },
    pillLabel: {
      fontSize: 15,
      lineHeight: 20,
      fontWeight: "600",
      color: palette.ink,
    },
    pillFocus: {
      outlineWidth: 3,
      outlineColor: palette.primary,
      outlineOffset: 2,
    },
  });
