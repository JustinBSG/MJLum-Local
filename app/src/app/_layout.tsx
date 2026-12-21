import { AppFrame } from "@/components/app-frame";
import { StartupCover } from "@/components/loading-screen";
import { DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";

import { ui } from "@/locale";
import { LocalStoreRoot } from "@/storage/local-store-root";
import { TvDisplayProvider } from "@/tv/tv-display-context";

SplashScreen.preventAutoHideAsync();

const appleTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: "#007AFF",
    background: "#F2F2F7",
    card: "#FFFFFF",
    text: "#000000",
    border: "rgba(60, 60, 67, 0.14)",
  },
};

export default function RootLayout() {
  return (
    <ThemeProvider value={appleTheme}>
      <StatusBar style="dark" />
      <View style={{ flex: 1 }}>
        <LocalStoreRoot>
          <TvDisplayProvider>
            <AppFrame>
              <Stack
                screenOptions={{
                  headerShown: false,
                  title: ui.appName,
                  gestureEnabled: true,
                  fullScreenGestureEnabled: false,
                }}
              />
            </AppFrame>
            <StartupCover />
          </TvDisplayProvider>
        </LocalStoreRoot>
      </View>
    </ThemeProvider>
  );
}
