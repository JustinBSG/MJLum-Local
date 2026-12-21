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
    backgroundSelected: "rgba(10, 132, 255, 0.22)",
    textSecondary: "#8E8E93",
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: "system-ui",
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

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

export const palette = {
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
};
