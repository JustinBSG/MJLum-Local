import { useState, type ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  Switch,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Check, ChevronRight, type LucideIcon } from "./icons";

import { type AppPalette } from "@/constants/theme";
import { useAppTheme, usePalette, useThemedStyles } from "@/theme/app-theme-context";
import { GlassSurface } from "./glass-surface";
import { ThemedText } from "./themed-text";

export { palette } from "@/constants/theme";

const OUTER_STYLE_KEYS = new Set<string>([
  "flex",
  "flexGrow",
  "flexShrink",
  "flexBasis",
  "width",
  "minWidth",
  "maxWidth",
  "alignSelf",
  "margin",
  "marginTop",
  "marginBottom",
  "marginLeft",
  "marginRight",
  "marginHorizontal",
  "marginVertical",
]);

function splitActionStyle(style: StyleProp<ViewStyle>): {
  outerStyle: ViewStyle;
  innerStyle: ViewStyle;
} {
  const flat = StyleSheet.flatten(style);
  if (!flat) return { outerStyle: {}, innerStyle: {} };
  const outerStyle: Record<string, unknown> = {};
  const innerStyle: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(flat)) {
    if (value === undefined) continue;
    if (OUTER_STYLE_KEYS.has(key)) {
      outerStyle[key] = value;
    } else {
      innerStyle[key] = value;
    }
  }
  return {
    outerStyle: outerStyle as ViewStyle,
    innerStyle: innerStyle as ViewStyle,
  };
}

export function Action({
  label,
  onPress,
  selected = false,
  disabled = false,
  primary = false,
  destructive = false,
  icon: Icon,
  style,
}: {
  label: string;
  onPress: () => void;
  selected?: boolean;
  disabled?: boolean;
  primary?: boolean;
  destructive?: boolean;
  icon?: LucideIcon;
  style?: StyleProp<ViewStyle>;
}) {
  const [focus, setFocus] = useState(false);
  const { palette, isDark } = useAppTheme();
  const s = useThemedStyles(createStyles);
  const toggle = / (開|關|啟用|關閉)$/.test(label);
  const title = label
    .replace(/ (開|關|啟用|關閉)$/, "")
    .replaceAll("Jackpot", "彩池");
  if (toggle)
    return (
      <View style={s.toggle}>
        <ThemedText style={{ flex: 1, fontWeight: "500" }}>{title}</ThemedText>
        <Switch
          accessibilityLabel={title}
          disabled={disabled}
          value={selected}
          onValueChange={onPress}
          thumbColor="#FFFFFF"
          ios_backgroundColor={palette.switchOff}
          hitSlop={8}
          trackColor={{ false: palette.switchOff, true: palette.switchOn }}
        />
      </View>
    );
  const { outerStyle, innerStyle } = splitActionStyle(style);
  const tintColor = primary
    ? destructive
      ? palette.destructive
      : palette.primary
    : destructive
      ? palette.negativeTint
      : selected
        ? palette.selected
        : undefined;
  const fgColor = primary
    ? "#FFFFFF"
    : destructive
      ? palette.negative
      : selected
        ? palette.primary
        : palette.ink;
  const iconColor = primary
    ? "#FFFFFF"
    : destructive
      ? palette.negative
      : palette.primary;
  const borderColor = primary
    ? "transparent"
    : destructive
      ? isDark
        ? palette.negativeBorder
        : "transparent"
      : selected
        ? isDark
          ? palette.selectedBorder
          : "transparent"
        : isDark
          ? palette.controlBorder
          : "transparent";

  return (
    <GlassSurface
      isInteractive={!disabled}
      elevated={false}
      tintColor={tintColor}
      fallbackStyle={
        tintColor === undefined
          ? s.secondaryFallback
          : primary
            ? s.primaryFallback
            : undefined
      }
      style={[
        s.glassBase,
        isDark && !primary && { borderWidth: StyleSheet.hairlineWidth, borderColor },
        disabled && { opacity: 0.4 },
        outerStyle,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ selected, disabled }}
        disabled={disabled}
        onPress={onPress}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        style={({ pressed }) => [
          s.action,
          pressed && { opacity: 0.72 },
          focus && s.focus,
          innerStyle,
        ]}
      >
        {Icon ? <Icon size={20} color={iconColor} aria-hidden /> : null}
        <ThemedText
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          style={[
            {
              flexShrink: 1,
              fontWeight: primary || selected ? "700" : "600",
              color: fgColor,
            },
          ]}
        >
          {title}
        </ThemedText>
        {selected ? (
          <Check size={18} color={primary ? "#FFFFFF" : palette.primary} aria-hidden />
        ) : null}
      </Pressable>
    </GlassSurface>
  );
}

export function GroupedCard({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const s = useThemedStyles(createStyles);
  return <View style={[s.groupedCard, style]}>{children}</View>;
}

export function SectionHeader({
  title,
  style,
}: {
  title: string;
  style?: StyleProp<ViewStyle>;
}) {
  const s = useThemedStyles(createStyles);
  return (
    <View style={[s.sectionHeaderWrap, style]}>
      <ThemedText style={s.sectionHeader}>{title}</ThemedText>
    </View>
  );
}

export function MenuRow({
  title,
  description,
  onPress,
  icon: Icon,
  iconBg,
  grouped = false,
  showDivider = false,
}: {
  title: string;
  description?: string;
  onPress: () => void;
  icon: LucideIcon;
  iconBg?: string;
  grouped?: boolean;
  showDivider?: boolean;
}) {
  const palette = usePalette();
  const s = useThemedStyles(createStyles);
  const resolvedIconBg = iconBg ?? palette.primary;
  return (
    <View style={grouped ? undefined : s.menuWrap}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [
          s.menu,
          grouped && s.menuGrouped,
          pressed && s.menuPressed,
        ]}
      >
        <View style={[s.menuIconTile, { backgroundColor: resolvedIconBg }]}>
          <Icon color="#FFFFFF" size={18} aria-hidden />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText style={{ fontWeight: "600" }}>{title}</ThemedText>
          {description ? (
            <ThemedText themeColor="textSecondary" type="small">
              {description}
            </ThemedText>
          ) : null}
        </View>
        <ChevronRight color={palette.tertiary} size={18} aria-hidden />
      </Pressable>
      {grouped && showDivider ? <View style={s.menuDivider} /> : null}
    </View>
  );
}

const createStyles = (palette: AppPalette, isDark: boolean) =>
  StyleSheet.create({
    glassBase: {
      borderRadius: 999,
      minWidth: 0,
    },
    secondaryFallback: {
      backgroundColor: palette.fill,
    },
    primaryFallback: {
      boxShadow: `0 2px 8px ${palette.primaryShadow}`,
    },
    action: {
      minHeight: 50,
      paddingHorizontal: 10,
      paddingVertical: 10,
      borderRadius: 999,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
    },
    focus: { outlineWidth: 3, outlineColor: palette.primary, outlineOffset: 3 },
    toggle: {
      minHeight: 52,
      flexDirection: "row",
      alignItems: "center",
      gap: 16,
      paddingVertical: 8,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: palette.line,
      width: "100%",
    },
    groupedCard: {
      backgroundColor: palette.surface,
      borderRadius: 22,
      borderCurve: "continuous",
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.cardBorder,
      borderTopColor: palette.cardSpecular,
      overflow: "hidden",
      boxShadow: `0 2px 10px ${palette.shadow}`,
    },
    sectionHeaderWrap: {
      paddingHorizontal: 16,
      marginBottom: -4,
    },
    sectionHeader: {
      fontSize: 13,
      lineHeight: 18,
      fontWeight: "600",
      color: palette.muted,
    },
    menuWrap: {
      backgroundColor: palette.surface,
      borderRadius: 22,
      borderCurve: "continuous",
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.cardBorder,
      borderTopColor: palette.cardSpecular,
      overflow: "hidden",
      boxShadow: `0 2px 10px ${palette.shadow}`,
    },
    menu: {
      minHeight: 64,
      paddingHorizontal: 16,
      paddingVertical: 12,
      backgroundColor: palette.surface,
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
    },
    menuGrouped: {
      borderRadius: 0,
    },
    menuPressed: {
      backgroundColor: palette.pressed,
    },
    menuIconTile: {
      width: 34,
      height: 34,
      borderRadius: 9,
      borderCurve: "continuous",
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: "rgba(255, 255, 255, 0.24)",
      alignItems: "center",
      justifyContent: "center",
      boxShadow: "0 2px 6px rgba(0, 0, 0, 0.14)",
    },
    menuDivider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: palette.line,
      marginLeft: 64,
    },
  });
