import { AmbientBackdrop, RuleCategoryBadge } from "@/components/apple-graphics";
import { ChevronRight, Grid2X2 } from "@/components/icons";
import { GroupedCard, SectionHeader } from "@/components/table-ui";
import { router, Stack, type Href } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { type AppPalette } from "@/constants/theme";
import { useIPadLayout } from "@/hooks/use-ipad-layout";
import { APP_LOCALE } from "@/locale";
import { RULE_FAMILIES } from "@/rules/presets";
import { usePalette, useThemedStyles } from "@/theme/app-theme-context";

export default function RulesScreen() {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const { isWideLandscape } = useIPadLayout();
  return (
    <ThemedView style={styles.screen}>
      <AmbientBackdrop variant="subtle" />
      <Stack.Screen options={{ title: "玩法設定" }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[
          styles.content,
          isWideLandscape && styles.contentLandscape,
        ]}
      >
        <SectionHeader title="麻雀地區" />
        <GroupedCard>
          {RULE_FAMILIES.map((family, idx) => (
            <View key={family.id}>
              <Pressable
                accessibilityLanguage={APP_LOCALE}
                accessibilityRole="button"
                onPress={() =>
                  router.push(
                    (family.id === "hong-kong"
                      ? "/rules/hong-kong"
                      : `/rules/family?id=${family.id}`) as Href,
                  )
                }
                style={({ pressed }) => [
                  styles.row,
                  pressed && styles.rowPressed,
                ]}
              >
                <RuleCategoryBadge
                  icon={Grid2X2}
                  color={family.id === "hong-kong" ? palette.primary : palette.grayTile}
                  size={32}
                />
                <ThemedText style={{ flex: 1, fontWeight: "600" }}>
                  {family.label}
                </ThemedText>
                <ChevronRight color={palette.tertiary} size={18} aria-hidden />
              </Pressable>
              {idx < RULE_FAMILIES.length - 1 ? <View style={styles.divider} /> : null}
            </View>
          ))}
        </GroupedCard>
      </ScrollView>
    </ThemedView>
  );
}

const createStyles = (palette: AppPalette) =>
  StyleSheet.create({
    screen: { flex: 1 },
    content: {
      width: "100%",
      maxWidth: 720,
      alignSelf: "center",
      padding: 20,
      gap: 12,
    },
    contentLandscape: {
      maxWidth: 1080,
    },
    row: {
      minHeight: 56,
      backgroundColor: palette.surface,
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 16,
      paddingVertical: 12,
      gap: 12,
    },
    rowPressed: {
      backgroundColor: palette.pressed,
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: palette.line,
      marginLeft: 16,
    },
  });
