import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import { type AppPalette } from "@/constants/theme";
import { usePalette, useThemedStyles } from "@/theme/app-theme-context";
import { AmbientBackdrop, MahjongHeroGraphic } from "./apple-graphics";
import { GlassSurface } from "./glass-surface";
import { ThemedText } from "./themed-text";

export function LoadingScreen() {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  return (
    <View
      style={styles.screen}
      onLayout={() => {
        void SplashScreen.hideAsync();
      }}
    >
      <AmbientBackdrop variant="launch" />
      <View style={styles.brand}>
        <MahjongHeroGraphic size={184} />
        <ThemedText style={styles.name}>麻雀諗</ThemedText>
        <ThemedText themeColor="textSecondary">
          好好打牌，記分交畀我。
        </ThemedText>
      </View>
      <View
        style={styles.statusWrap}
        accessibilityRole="progressbar"
        accessibilityLabel="正在讀取本機牌局"
      >
        <GlassSurface elevated={false} style={styles.statusPill}>
          <ActivityIndicator color={palette.muted} />
          <ThemedText type="small" themeColor="textSecondary">
            正在準備牌桌…
          </ThemedText>
        </GlassSurface>
      </View>
    </View>
  );
}

/** One brief launch cover per app mount; database initialization has its own fallback. */
export function StartupCover() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 650);
    return () => clearTimeout(timer);
  }, []);
  return visible ? (
    <View accessibilityViewIsModal style={StyleSheet.absoluteFill}>
      <LoadingScreen />
    </View>
  ) : null;
}

const createStyles = (palette: AppPalette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: palette.background,
      alignItems: "center",
      justifyContent: "center",
      padding: 32,
    },
    brand: { alignItems: "center", gap: 16 },
    name: {
      fontSize: 34,
      lineHeight: 42,
      fontWeight: "700",
      letterSpacing: -0.4,
      color: palette.ink,
    },
    statusWrap: {
      marginTop: 48,
    },
    statusPill: {
      flexDirection: "row",
      gap: 10,
      alignItems: "center",
      paddingHorizontal: 18,
      paddingVertical: 10,
      borderRadius: 999,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: palette.glassBorder,
    },
  });
