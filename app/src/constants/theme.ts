/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import "@/global.css";

import { Platform } from "react-native";

export const Colors = {
  light: {
    text: "#000000",
    background: "#F2F2F7",
    backgroundElement: "#FFFFFF",
    backgroundSelected: "rgba(0, 122, 255, 0.12)",
    textSecondary: "#6C6C70",
  },
  dark: {
    text: "#FFFFFF",
    background: "#000000",
    backgroundElement: "#1C1C1E",
    backgroundSelected: "rgba(10, 132, 255, 0.24)",
    textSecondary: "#98989F",
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** Apple official system font (`SF Pro` + `PingFang HK`) */
    sans: "System",
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: "ui-serif",
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: "ui-rounded",
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "var(--font-display)",
    serif: "var(--font-serif)",
    rounded: "var(--font-rounded)",
    mono: "var(--font-mono)",
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const lightPalette = {
  ink: "#000000",
  muted: "#6C6C70",
  tertiary: "#AEAEB2",
  primary: "#007AFF",
  background: "#F2F2F7",
  surface: "#FFFFFF",
  grouped: "#F2F2F7",
  fill: "rgba(120, 120, 128, 0.12)",
  fillStrong: "#E5E5EA",
  line: "rgba(60, 60, 67, 0.14)",
  selected: "rgba(0, 122, 255, 0.12)",
  positive: "#248A3D",
  positiveTint: "rgba(52, 199, 89, 0.14)",
  switchOn: "#34C759",
  negative: "#D70015",
  destructive: "#FF3B30",
  negativeTint: "rgba(255, 59, 48, 0.12)",
  orange: "#FF9500",
  orangeText: "#C96A00",
  orangeTint: "rgba(255, 149, 0, 0.14)",
  indigo: "#5856D6",
  grayTile: "#8E8E93",
  pressed: "rgba(0, 0, 0, 0.05)",
  scrim: "rgba(0, 0, 0, 0.40)",
  grabber: "#C7C7CC",
  stageBg: "rgba(255, 255, 255, 0.55)",
  selectedCard: "#FAFBFD",
  glassFallback: "rgba(255, 255, 255, 0.88)",
  glassBorder: "rgba(0, 0, 0, 0.06)",
  switchOff: "#E9E9EA",
  stripe: "rgba(120, 120, 128, 0.05)",
  shadow: "rgba(0, 0, 0, 0.04)",
};

export type AppPalette = typeof lightPalette;

export const darkPalette: AppPalette = {
  ink: "#FFFFFF",
  muted: "#98989F",
  tertiary: "#636366",
  primary: "#0A84FF",
  background: "#000000",
  surface: "#1C1C1E",
  grouped: "#2C2C2E",
  fill: "rgba(120, 120, 128, 0.28)",
  fillStrong: "#3A3A3C",
  line: "rgba(84, 84, 88, 0.45)",
  selected: "rgba(10, 132, 255, 0.24)",
  positive: "#30D158",
  positiveTint: "rgba(48, 209, 88, 0.20)",
  switchOn: "#30D158",
  negative: "#FF453A",
  destructive: "#FF453A",
  negativeTint: "rgba(255, 69, 58, 0.20)",
  orange: "#FF9F0A",
  orangeText: "#FF9F0A",
  orangeTint: "rgba(255, 159, 10, 0.20)",
  indigo: "#5E5CE6",
  grayTile: "#636366",
  pressed: "rgba(255, 255, 255, 0.08)",
  scrim: "rgba(0, 0, 0, 0.65)",
  grabber: "#5A5A5E",
  stageBg: "rgba(28, 28, 30, 0.72)",
  selectedCard: "#1E2532",
  glassFallback: "rgba(36, 36, 38, 0.90)",
  glassBorder: "rgba(255, 255, 255, 0.12)",
  switchOff: "#39393D",
  stripe: "rgba(255, 255, 255, 0.04)",
  shadow: "rgba(0, 0, 0, 0.35)",
};

export const Palettes = {
  light: lightPalette,
  dark: darkPalette,
} as const;

export const palette = lightPalette;
