import { memo, useMemo } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { SvgXml } from "react-native-svg";

import { PLAYER_LOGOS, playerLogoSvg, type PlayerLogoId } from "@/constants/player-logos";
import { type AppPalette } from "@/constants/theme";
import { APP_LOCALE } from "@/locale";
import { usePalette, useThemedStyles } from "@/theme/app-theme-context";
import { GlassSurface } from "./glass-surface";
import { ThemedText } from "./themed-text";

export const PlayerAvatar = memo(function PlayerAvatar({
  avatar,
  size = 32,
  style,
}: {
  avatar: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const styles = useThemedStyles(createStyles);
  const svg = playerLogoSvg(avatar);
  if (svg) {
    return (
      <View style={[{ width: size, height: size }, style]} accessible={false}>
        <SvgXml xml={svg} width={size} height={size} />
      </View>
    );
  }
  const label = avatar.trim() || "?";
  return (
    <View
      style={[
        styles.fallbackCircle,
        { width: size, height: size, borderRadius: size / 2 },
        style,
      ]}
    >
      <ThemedText
        numberOfLines={1}
        style={[styles.fallbackText, { fontSize: Math.max(11, Math.round(size * 0.44)) }]}
      >
        {label}
      </ThemedText>
    </View>
  );
});

export const PlayerLogoPicker = memo(function PlayerLogoPicker({
  selected,
  disabledIds,
  onSelect,
  compact = false,
  elevated = false,
}: {
  selected: string;
  disabledIds?: readonly string[];
  onSelect: (logoId: PlayerLogoId) => void;
  compact?: boolean;
  elevated?: boolean;
}) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const iconSize = compact ? 38 : 44;
  const disabledSet = useMemo(() => new Set(disabledIds ?? []), [disabledIds]);
  return (
    <View style={[styles.grid, compact && styles.gridCompact]}>
      {PLAYER_LOGOS.map((logo) => {
        const active = selected === logo.id;
        const taken = !active && disabledSet.has(logo.id);
        return (
          <GlassSurface
            key={logo.id}
            isInteractive={!taken}
            elevated={false}
            tintColor={active ? palette.selected : undefined}
            fallbackStyle={
              active
                ? undefined
                : elevated
                  ? styles.optionFallbackElevated
                  : styles.optionFallback
            }
            style={[
              styles.optionGlass,
              compact && styles.optionCompact,
              active && styles.optionSelected,
              taken && styles.optionDisabled,
            ]}
          >
            <Pressable
              disabled={taken}
              accessibilityRole="button"
              accessibilityLabel={taken ? `頭像 ${logo.label}（已使用）` : `頭像 ${logo.label}`}
              accessibilityLanguage={APP_LOCALE}
              accessibilityState={{ selected: active, disabled: taken }}
              onPress={() => {
                if (!taken) onSelect(logo.id);
              }}
              style={({ pressed }) => [
                styles.optionInner,
                compact && styles.optionInnerCompact,
                pressed && !taken && { opacity: 0.75 },
              ]}
            >
              <PlayerAvatar avatar={logo.id} size={iconSize} />
              <ThemedText
                numberOfLines={1}
                style={[
                  styles.optionLabel,
                  compact && styles.optionLabelCompact,
                  active && styles.optionLabelSelected,
                ]}
              >
                {taken ? "已用" : logo.label}
              </ThemedText>
            </Pressable>
          </GlassSurface>
        );
      })}
    </View>
  );
});

const createStyles = (palette: AppPalette, isDark: boolean) =>
  StyleSheet.create({
    fallbackCircle: {
      backgroundColor: palette.selected,
      alignItems: "center",
      justifyContent: "center",
    },
    fallbackText: {
      color: palette.primary,
      fontWeight: "700",
    },
    grid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    gridCompact: {
      gap: 6,
    },
    optionGlass: {
      width: 64,
      borderRadius: 14,
      borderCurve: "continuous",
      borderWidth: 1.5,
      borderColor: isDark ? palette.controlBorder : "transparent",
    },
    optionFallback: {
      backgroundColor: palette.grouped,
    },
    optionFallbackElevated: {
      backgroundColor: palette.modalGrouped,
    },
    optionCompact: {
      width: 56,
      borderRadius: 12,
    },
    optionInner: {
      paddingVertical: 8,
      paddingHorizontal: 4,
      alignItems: "center",
      gap: 4,
    },
    optionInnerCompact: {
      paddingVertical: 6,
    },
    optionSelected: {
      borderColor: palette.primary,
    },
    optionDisabled: {
      opacity: 0.32,
    },
    optionLabel: {
      fontSize: 12,
      lineHeight: 16,
      color: palette.muted,
      fontWeight: "600",
    },
    optionLabelCompact: {
      fontSize: 11,
      lineHeight: 14,
    },
    optionLabelSelected: {
      color: palette.primary,
      fontWeight: "700",
    },
  });
