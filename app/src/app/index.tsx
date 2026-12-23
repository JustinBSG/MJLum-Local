import Constants from "expo-constants";
import { router, useFocusEffect, type Href } from "expo-router";
import { useCallback, useState } from "react";
import { BrandMark } from "@/components/brand-mark";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  CirclePlus,
  History,
  Settings2,
  ArrowRight,
  ShieldCheck,
  SunMoon,
  Tv,
} from "@/components/icons";
import {
  AmbientBackdrop,
  HomeCardTileWatermark,
  MahjongHeroGraphic,
  RuleCategoryBadge,
} from "@/components/apple-graphics";
import { AppearancePicker } from "@/components/appearance-picker";
import { Action, GroupedCard, MenuRow } from "@/components/table-ui";

import { ThemedText } from "@/components/themed-text";
import { TvSharePopup } from "@/components/tv-share-popup";
import { type AppPalette } from "@/constants/theme";
import { MODAL_SUPPORTED_ORIENTATIONS, useIPadLayout } from "@/hooks/use-ipad-layout";

import { ui } from "@/locale";
import { useRuleRepository } from "@/rules/repository";
import { useSessionRepository } from "@/session/repository";
import { useAppTheme, useThemedStyles } from "@/theme/app-theme-context";
import { formatAppThemeLabel } from "@/theme/appearance-types";
import { useTvDisplay } from "@/tv/tv-display-context";

export default function HomeScreen() {
  const { palette, preference, colorScheme } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const rules = useRuleRepository();
  const sessions = useSessionRepository();
  const { setSessionContext: setTvSessionContext } = useTvDisplay();
  const insets = useSafeAreaInsets();
  const { isWideLandscape } = useIPadLayout();
  const [clearPrompt, setClearPrompt] = useState(false);
  const [tvOpen, setTvOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [hasRules, setHasRules] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let live = true;
      Promise.all([sessions.getOpen(), rules.getActive()]).then(
        ([open, active]) => {
          if (!live) return;
          setHasSession(open !== null);
          setHasRules(active !== null);
          setTvSessionContext(open, open !== null);
          setReady(true);
        },
      );
      return () => {
        live = false;
      };
    }, [rules, sessions, setTvSessionContext]),
  );

  const primaryActionCard = (
    <View style={styles.card}>
      <HomeCardTileWatermark />
      <View style={styles.cardHeaderRow}>
        <View style={styles.brand}>
          <RuleCategoryBadge
            icon={CirclePlus}
            color={hasSession ? palette.switchOn : palette.primary}
            size={36}
          />
          <ThemedText type="subtitle">
            {hasSession ? "牌局進行中" : "準備開枱"}
          </ThemedText>
        </View>
        <View
          style={[
            styles.cardStatusPill,
            {
              backgroundColor: hasSession ? palette.positiveTint : palette.selected,
              borderColor: hasSession ? palette.positiveBorder : palette.selectedBorder,
            },
          ]}
        >
          <ThemedText
            type="smallBold"
            style={{ color: hasSession ? palette.positive : palette.primary }}
          >
            {hasSession ? "進行中" : "新牌局"}
          </ThemedText>
        </View>
      </View>
      <ThemedText themeColor="textSecondary">
        {hasSession
          ? "返回牌桌，繼續記錄下一手。"
          : "先揀玩法，再邀請三位或四位玩家入座。"}
      </ThemedText>
      {hasSession ? (
        <Action
          label="清除現局並開新局"
          destructive
          onPress={() => setClearPrompt(true)}
        />
      ) : null}
      <Action
        primary
        icon={ArrowRight}
        disabled={!ready}
        label={!ready ? "讀取牌局中" : hasSession ? "繼續牌局" : "開始牌局"}
        onPress={() =>
          router.push(
            (hasSession
              ? "/session"
              : hasRules
                ? "/session/seat"
                : "/rules/hong-kong") as Href,
          )
        }
      />
    </View>
  );

  const menuGroup = (
    <GroupedCard>
      <MenuRow
        grouped
        showDivider
        title="玩法設定"
        description="番數、派彩方式及彩池"
        icon={Settings2}
        iconBg={palette.grayTile}
        onPress={() => router.push("/rules/hong-kong" as Href)}
      />
      <MenuRow
        grouped
        showDivider
        title="牌局紀錄"
        description="查看儲存在這部裝置嘅牌局"
        icon={History}
        iconBg={palette.indigo}
        onPress={() => router.push("/history" as Href)}
      />
      <MenuRow
        grouped
        showDivider
        title="電視投放"
        description="無線顯示現時賽果、Spotify 與狀態列"
        icon={Tv}
        iconBg={palette.positive}
        onPress={() => setTvOpen(true)}
      />
      <MenuRow
        grouped
        title="外觀主題"
        description={formatAppThemeLabel(preference, colorScheme)}
        icon={SunMoon}
        iconBg={palette.orange}
        onPress={() => setThemeOpen(true)}
      />
    </GroupedCard>
  );

  const appVersion = Constants.expoConfig?.version;

  const privacyNote = (
    <View style={styles.note}>
      <ShieldCheck aria-hidden size={18} color={palette.muted} />
      <ThemedText type="small" themeColor="textSecondary">
        毋須登入・紀錄只留在此裝置
      </ThemedText>
    </View>
  );

  const versionNote = appVersion ? (
    <ThemedText
      type="small"
      style={styles.versionText}
      accessibilityLabel={`版本 ${appVersion}`}
    >
      {`版本 ${appVersion}`}
    </ThemedText>
  ) : null;

  return (
    <View style={styles.safe}>
      <AmbientBackdrop variant="home" />
      <View
        style={[
          styles.container,
          isWideLandscape && styles.containerLandscape,
          { paddingBottom: Math.max(20, insets.bottom) },
        ]}
      >
        {isWideLandscape ? (
          <View style={styles.splitRow}>
            <View style={styles.leftHeroCol}>
              <View style={styles.headerLeft}>
                <MahjongHeroGraphic size={116} />
                <ThemedText style={styles.nameLarge}>{ui.appName}</ThemedText>
              </View>
              <View style={styles.eyebrowPill}>
                <ThemedText style={styles.eyebrow}>香港麻雀・牌桌計分</ThemedText>
              </View>
              <ThemedText style={styles.titleLarge}>
                好好打牌，{"\n"}記分交畀麻雀諗。
              </ThemedText>
              <ThemedText themeColor="textSecondary">
                開局、記分、找數。每一手都清清楚楚。
              </ThemedText>
              <View style={styles.footerLeft}>
                {privacyNote}
                {versionNote}
              </View>
            </View>
            <View style={styles.rightActionCol}>
              {primaryActionCard}
              {menuGroup}
            </View>
          </View>
        ) : (
          <>
            <View style={styles.header}>
              <View style={styles.brandHalo}>
                <BrandMark size={36} />
              </View>
              <ThemedText style={styles.name}>{ui.appName}</ThemedText>
            </View>
            <View style={styles.hero}>
              <View style={styles.eyebrowPill}>
                <ThemedText style={styles.eyebrow}>香港麻雀・牌桌計分</ThemedText>
              </View>
              <ThemedText type="title">好好打牌，{"\n"}記分交畀麻雀諗。</ThemedText>
              <ThemedText themeColor="textSecondary">
                開局、記分、找數。每一手都清清楚楚。
              </ThemedText>
            </View>
            {primaryActionCard}
            {menuGroup}
            <View style={styles.footer}>
              {privacyNote}
              {versionNote}
            </View>
          </>
        )}
      </View>
      <Modal
        visible={clearPrompt}
        transparent
        animationType="fade"
        supportedOrientations={MODAL_SUPPORTED_ORIENTATIONS}
        onRequestClose={() => setClearPrompt(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalDialog}>
            <ThemedText type="subtitle">清除現時牌局？</ThemedText>
            <ThemedText themeColor="textSecondary">
              目前牌局及彩池將會移除，不能還原。過往紀錄不受影響。
            </ThemedText>
            <View style={{ flexDirection: "row", alignItems: "stretch", gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Action label="取消" onPress={() => setClearPrompt(false)} />
              </View>
              <View style={{ flex: 1 }}>
                <Action
                  label="清除並開新局"
                  primary
                  destructive
                  onPress={async () => {
                    await sessions.clearOpen();
                    setTvSessionContext(null, false);
                    setClearPrompt(false);
                    setHasSession(false);
                    router.push("/rules/hong-kong");
                  }}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>
      <Modal
        visible={tvOpen}
        transparent
        animationType="fade"
        supportedOrientations={MODAL_SUPPORTED_ORIENTATIONS}
        onRequestClose={() => setTvOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="關閉"
            style={StyleSheet.absoluteFill}
            onPress={() => setTvOpen(false)}
          />
          <View
            accessibilityViewIsModal
            style={styles.tvModalDialog}
          >
            <TvSharePopup onClose={() => setTvOpen(false)} />
          </View>
        </View>
      </Modal>
      <Modal
        visible={themeOpen}
        transparent
        animationType="fade"
        supportedOrientations={MODAL_SUPPORTED_ORIENTATIONS}
        onRequestClose={() => setThemeOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="關閉"
            style={StyleSheet.absoluteFill}
            onPress={() => setThemeOpen(false)}
          />
          <View accessibilityViewIsModal style={styles.modalDialog}>
            <ThemedText type="subtitle">外觀主題</ThemedText>
            <ThemedText themeColor="textSecondary">
              選擇此裝置顯示淺色、深色或跟隨系統外觀。
            </ThemedText>
            <AppearancePicker />
            <Action label="關閉" onPress={() => setThemeOpen(false)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const createStyles = (palette: AppPalette, isDark: boolean) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: palette.background },
    container: {
      flex: 1,
      justifyContent: "center",
      width: "100%",
      maxWidth: 600,
      alignSelf: "center",
      paddingHorizontal: 20,
      paddingTop: 8,
      gap: 14,
    },
    containerLandscape: {
      maxWidth: 1020,
      paddingHorizontal: 32,
    },
    splitRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 36,
      width: "100%",
    },
    leftHeroCol: {
      flex: 5,
      alignItems: "flex-start",
      gap: 14,
    },
    rightActionCol: {
      flex: 6,
      gap: 16,
    },
    header: {
      flexDirection: "row",
      gap: 10,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 4,
    },
    headerLeft: {
      flexDirection: "row",
      gap: 14,
      alignItems: "center",
      marginBottom: 4,
    },
    brandHalo: {
      width: 54,
      height: 54,
      borderRadius: 17,
      borderCurve: "continuous",
      backgroundColor: palette.surface,
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.cardBorder,
      borderTopColor: palette.cardSpecular,
      alignItems: "center",
      justifyContent: "center",
      boxShadow: `0 4px 14px ${palette.shadow}`,
    },
    cardHeaderRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
    },
    cardStatusPill: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      borderWidth: StyleSheet.hairlineWidth,
    },
    brand: { flexDirection: "row", gap: 12, alignItems: "center", flexShrink: 1 },
    name: { fontWeight: "700", fontSize: 20, letterSpacing: -0.2 },
    nameLarge: { fontWeight: "700", fontSize: 28, lineHeight: 34, letterSpacing: -0.4 },
    titleLarge: { fontSize: 38, lineHeight: 46, fontWeight: "700", letterSpacing: -0.6 },
    eyebrowPill: {
      alignSelf: "flex-start",
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: palette.selected,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: palette.selectedBorder,
    },
    eyebrow: {
      fontSize: 13,
      lineHeight: 17,
      fontWeight: "600",
      color: palette.primary,
    },
    hero: { gap: 8, paddingHorizontal: 4 },
    card: {
      position: "relative",
      overflow: "hidden",
      backgroundColor: palette.surface,
      borderRadius: 26,
      borderCurve: "continuous",
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.cardBorder,
      borderTopColor: palette.cardSpecular,
      boxShadow: `0 4px 18px ${palette.shadow}`,
      padding: 18,
      gap: 14,
    },
    footer: { alignItems: "center", gap: 4, marginTop: 4 },
    footerLeft: { marginTop: 8, gap: 4 },
    note: { flexDirection: "row", alignItems: "center", gap: 6 },
    versionText: {
      fontSize: 12,
      lineHeight: 16,
      color: palette.muted,
      fontVariant: ["tabular-nums"],
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: palette.scrim,
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
    },
    modalDialog: {
      width: "100%",
      maxWidth: 480,
      padding: 24,
      gap: 18,
      borderRadius: 28,
      borderCurve: "continuous",
      backgroundColor: palette.dialogBg,
      borderWidth: 1,
      borderColor: palette.modalBorder,
      borderTopColor: palette.modalSpecular,
      boxShadow: isDark
        ? "0 24px 60px rgba(0, 0, 0, 0.65)"
        : "0 20px 50px rgba(0, 0, 0, 0.25)",
    },
    tvModalDialog: {
      width: "100%",
      maxWidth: 620,
      padding: 20,
      borderRadius: 30,
      borderCurve: "continuous",
      backgroundColor: palette.modalBg,
      borderWidth: 1,
      borderColor: palette.modalBorder,
      borderTopColor: palette.modalSpecular,
      boxShadow: isDark
        ? "0 24px 60px rgba(0, 0, 0, 0.65)"
        : "0 20px 50px rgba(0, 0, 0, 0.25)",
    },
  });
