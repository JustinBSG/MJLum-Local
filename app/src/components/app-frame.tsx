import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, usePathname } from "expo-router";
import { RotateCw } from "./icons";
import { type AppPalette } from "@/constants/theme";
import { useIPadLayout } from "@/hooks/use-ipad-layout";
import { usePalette, useThemedStyles } from "@/theme/app-theme-context";
import { GlassBackButton } from "./glass-surface";
import { ThemedText } from "./themed-text";

export function AppFrame({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { isWideLandscape, requiresRotate } = useIPadLayout();
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const titles: Record<string, string> = {
    "/rules": "玩法設定",
    "/rules/hong-kong": "香港玩法",
    "/rules/family": "玩法",
    "/session/seat": "玩家入座",
  };
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: palette.background, paddingTop: 12 }}
    >
      {requiresRotate ? (
        <View style={styles.rotateWrap}>
          <View style={styles.rotateCard}>
            <View style={styles.rotateIconTile}>
              <RotateCw size={24} color="#FFFFFF" aria-hidden />
            </View>
            <ThemedText type="subtitle" style={{ textAlign: "center" }}>
              請橫向使用 iPad
            </ThemedText>
            <ThemedText themeColor="textSecondary" style={{ textAlign: "center" }}>
              麻雀諗 iPad 版只支援橫向模式。請旋轉 iPad 或調整視窗至橫向顯示。
            </ThemedText>
          </View>
        </View>
      ) : (
        <>
          {titles[path] ? (
            <View
              style={{
                width: "100%",
                maxWidth: isWideLandscape ? 1080 : 720,
                alignSelf: "center",
                paddingHorizontal: 20,
                paddingBottom: 12,
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
              }}
            >
              <GlassBackButton
                onPress={() =>
                  router.canGoBack() ? router.back() : router.replace("/")
                }
              />
              <ThemedText
                type="title"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                style={{ flex: 1, minWidth: 0 }}
              >
                {titles[path]}
              </ThemedText>
            </View>
          ) : null}
          {children}
        </>
      )}
    </SafeAreaView>
  );
}

const createStyles = (palette: AppPalette, isDark: boolean) =>
  StyleSheet.create({
    rotateWrap: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
    },
    rotateCard: {
      width: "100%",
      maxWidth: 420,
      alignItems: "center",
      gap: 12,
      padding: 28,
      borderRadius: 26,
      borderCurve: "continuous",
      backgroundColor: palette.surface,
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.cardBorder,
      boxShadow: `0 4px 20px ${palette.shadow}`,
    },
    rotateIconTile: {
      width: 48,
      height: 48,
      borderRadius: 12,
      borderCurve: "continuous",
      backgroundColor: palette.primary,
      alignItems: "center",
      justifyContent: "center",
    },
  });
