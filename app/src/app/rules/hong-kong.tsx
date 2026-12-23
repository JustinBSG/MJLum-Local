import { ChevronRight, Plus } from "@/components/icons";
import { GroupedCard, SectionHeader } from "@/components/table-ui";
import { router, Stack, useFocusEffect, type Href } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { type AppPalette } from "@/constants/theme";
import { useIPadLayout } from "@/hooks/use-ipad-layout";
import { APP_LOCALE } from "@/locale";
import { HONG_KONG_PRESETS, presetCaption } from "@/rules/presets";
import { useRuleRepository } from "@/rules/repository";
import type { RuleSetup } from "@/rules/types";
import { usePalette, useThemedStyles } from "@/theme/app-theme-context";

export default function HongKongRulesScreen() {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const repo = useRuleRepository();
  const { isWideLandscape } = useIPadLayout();
  const [saved, setSaved] = useState<RuleSetup[]>([]);
  const [active, setActive] = useState<RuleSetup | null>(null);

  useFocusEffect(
    useCallback(() => {
      let live = true;
      Promise.all([repo.listSaved(), repo.getActive()]).then(
        ([nextSaved, nextActive]) => {
          if (!live) return;
          setSaved(nextSaved);
          setActive(nextActive);
        },
      );
      return () => {
        live = false;
      };
    }, [repo]),
  );

  const presetsSection = (
    <View style={styles.sectionCol}>
      <SectionHeader title="預設玩法" />
      <GroupedCard>
        {HONG_KONG_PRESETS.map((preset, idx) => {
          const isCurrent = active?.name === preset.name;
          return (
            <View key={preset.id}>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  router.push(`/rules/edit?kind=preset&id=${preset.id}` as Href)
                }
                style={({ pressed }) => [
                  styles.row,
                  pressed && styles.rowPressed,
                ]}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <ThemedText style={{ fontWeight: "600" }}>{preset.name}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {presetCaption(preset)} · 全銃
                  </ThemedText>
                </View>
                {isCurrent ? (
                  <View style={styles.activeBadge}>
                    <ThemedText type="smallBold" style={styles.activeBadgeText}>
                      使用中
                    </ThemedText>
                  </View>
                ) : null}
                <ChevronRight color={palette.tertiary} size={18} aria-hidden />
              </Pressable>
              {idx < HONG_KONG_PRESETS.length - 1 ? <View style={styles.divider} /> : null}
            </View>
          );
        })}
      </GroupedCard>
    </View>
  );

  const customSection = (
    <View style={[styles.sectionCol, !isWideLandscape && { marginTop: 8 }]}>
      <SectionHeader title="自訂玩法" />
      <GroupedCard>
        {saved.length === 0 ? (
          <View>
            <View style={styles.emptyRow}>
              <ThemedText type="small" themeColor="textSecondary">
                未有自訂玩法
              </ThemedText>
            </View>
            <View style={styles.divider} />
          </View>
        ) : (
          saved.map((setup) => {
            const isCurrent = active?.id === setup.id;
            return (
              <View key={setup.id}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    router.push(`/rules/edit?kind=saved&id=${setup.id}` as Href)
                  }
                  style={({ pressed }) => [
                    styles.row,
                    pressed && styles.rowPressed,
                  ]}
                >
                  <ThemedText style={{ flex: 1, fontWeight: "600" }}>
                    {setup.name}
                  </ThemedText>
                  {isCurrent ? (
                    <View style={styles.activeBadge}>
                      <ThemedText type="smallBold" style={styles.activeBadgeText}>
                        使用中
                      </ThemedText>
                    </View>
                  ) : null}
                  <ChevronRight color={palette.tertiary} size={18} aria-hidden />
                </Pressable>
                <View style={styles.divider} />
              </View>
            );
          })
        )}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/rules/edit?kind=custom" as Href)}
          style={({ pressed }) => [
            styles.row,
            pressed && styles.rowPressed,
          ]}
        >
          <Plus color={palette.primary} size={18} aria-hidden />
          <ThemedText style={{ flex: 1, fontWeight: "600", color: palette.primary }}>
            增加玩法
          </ThemedText>
          <ChevronRight color={palette.tertiary} size={18} aria-hidden />
        </Pressable>
      </GroupedCard>
    </View>
  );

  return (
    <ThemedView style={styles.screen}>
      <Stack.Screen options={{ title: "香港" }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[
          styles.content,
          isWideLandscape && styles.contentLandscape,
        ]}
      >
        <View style={styles.statusRow}>
          <ThemedText accessibilityLanguage={APP_LOCALE} type="small" themeColor="textSecondary">
            現時玩法
          </ThemedText>
          <View style={styles.activeBadge}>
            <ThemedText type="smallBold" style={styles.activeBadgeText}>
              {active ? active.name : "未選擇"}
            </ThemedText>
          </View>
        </View>

        {isWideLandscape ? (
          <View style={styles.splitColumns}>
            <View style={{ flex: 1 }}>{presetsSection}</View>
            <View style={{ flex: 1 }}>{customSection}</View>
          </View>
        ) : (
          <>
            {presetsSection}
            {customSection}
          </>
        )}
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
    splitColumns: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 20,
    },
    sectionCol: {
      gap: 12,
    },
    statusRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingHorizontal: 16,
    },
    activeBadge: {
      backgroundColor: palette.selected,
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: 999,
    },
    activeBadgeText: {
      color: palette.primary,
    },
    row: {
      minHeight: 58,
      backgroundColor: palette.surface,
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 16,
      paddingVertical: 12,
      gap: 10,
    },
    emptyRow: {
      minHeight: 48,
      paddingHorizontal: 16,
      justifyContent: "center",
      backgroundColor: palette.surface,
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
