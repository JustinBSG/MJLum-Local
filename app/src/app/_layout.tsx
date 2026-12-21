import { AppFrame } from "@/components/app-frame";
import { StartupCover } from "@/components/loading-screen";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useMemo } from "react";
import { View } from "react-native";

import { ui } from "@/locale";
import { LocalStoreRoot } from "@/storage/local-store-root";
import { AppThemeProvider, useAppTheme } from "@/theme/app-theme-context";
import { TvDisplayProvider } from "@/tv/tv-display-context";

SplashScreen.preventAutoHideAsync();

function RootShell() {
  const { isDark, palette } = useAppTheme();

  const navigationTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: palette.primary,
        background: palette.background,
        card: palette.surface,
        text: palette.ink,
        border: palette.line,
      },
    };
  }, [isDark, palette]);

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <View style={{ flex: 1, backgroundColor: palette.background }}>
        <TvDisplayProvider>
          <AppFrame>
            <Stack
              screenOptions={{
                headerShown: false,
                title: ui.appName,
                gestureEnabled: true,
                fullScreenGestureEnabled: false,
                contentStyle: { backgroundColor: palette.background },
              }}
            />
          </AppFrame>
          <StartupCover />
        </TvDisplayProvider>
      </View>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <LocalStoreRoot>
      <AppThemeProvider>
        <RootShell />
      </AppThemeProvider>
    </LocalStoreRoot>
  );
}
