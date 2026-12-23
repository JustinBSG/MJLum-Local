import { memo, useCallback, useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";
import { router, Stack, useFocusEffect, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronRight, Play, Trash2, X } from "@/components/icons";

import { AmbientBackdrop, EmptyStateGraphic } from "@/components/apple-graphics";
import { GlassBackButton } from "@/components/glass-surface";
import { LedgerControls, LedgerTable } from "@/components/ledger-table";
import { PlayerAvatar } from "@/components/player-avatar";
import { balanceColor, scoreSign } from "@/components/session-popups";
import { Action } from "@/components/table-ui";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { type AppPalette } from "@/constants/theme";
import { useIPadLayout } from "@/hooks/use-ipad-layout";
import { APP_LOCALE } from "@/locale";
import { useSessionRepository } from "@/session/repository";
import { usePalette, useThemedStyles } from "@/theme/app-theme-context";
import {
  formatBalance,
  resumeSession,
  sessionStatusLabel,
  type LedgerEmphasis,
} from "@/session/session";
import type { Session } from "@/session/types";

const HISTORY_DATE_FORMAT = new Intl.DateTimeFormat("zh-Hant-HK", {
  dateStyle: "medium",
  timeStyle: "short",
});

function sessionDate(session: Session): string {
  return HISTORY_DATE_FORMAT.format(new Date(session.startedAt));
}

function heading(session: Session): string {
  const when = sessionDate(session);
  return session.title ? `${session.title} · ${when}` : when;
}

function statusTone(
  status: Session["status"],
  palette: AppPalette,
): { bg: string; fg: string } {
  if (status === "paused") {
    return { bg: palette.orangeTint, fg: palette.orangeText };
  }
  if (status === "completed") {
    return { bg: palette.positiveTint, fg: palette.positive };
  }
  if (status === "void") {
    return { bg: palette.negativeTint, fg: palette.negative };
  }
  return { bg: palette.selected, fg: palette.primary };
}

export default function HistoryScreen() {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const repo = useSessionRepository();
  const { isWideLandscape } = useIPadLayout();
  const [open, setOpen] = useState<Session | null>(null);
  const [archived, setArchived] = useState<Session[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [ledgerMode, setLedgerMode] = useState<LedgerEmphasis>("events");
  const [ledgerReverse, setLedgerReverse] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(() => {
    let live = true;
    Promise.all([repo.getOpen(), repo.listArchived()]).then(
      ([current, history]) => {
        if (!live) return;
        setOpen(current);
        setArchived(history);
      },
    );
    return () => {
      live = false;
    };
  }, [repo]);

  useFocusEffect(load);

  const rows = useMemo(
    () => [
      ...(open ? [open] : []),
      ...archived.filter((session) => session.id !== open?.id),
    ],
    [archived, open],
  );
  const selected =
    rows.find((session) => session.id === selectedId) ??
    (isWideLandscape ? (rows[0] ?? null) : null);

  async function resume(session: Session) {
    if (session.status === "void") return;
    const current = await repo.getOpen();
    if (current && current.id !== session.id) {
      setNotice("請先完成現時牌局");
      return;
    }
    await repo.saveOpen(resumeSession(session));
    if (!current) await repo.deleteArchived(session.id);
    router.replace("/session" as Href);
  }

  async function remove(session: Session) {
    const current = await repo.getOpen();
    if (current?.id === session.id) {
      setNotice("進行中的牌局不能刪除");
      return;
    }
    await repo.deleteArchived(session.id);
    setSelectedId(null);
    setNotice(null);
    const history = await repo.listArchived();
    setArchived(history);
  }

  const countPill = (
    <View style={styles.countPill}>
      <ThemedText type="smallBold" style={{ color: palette.primary }}>
        {`共 ${rows.length} 局`}
      </ThemedText>
    </View>
  );

  const listHeaderRow = (
    <View style={styles.headerRow}>
      <GlassBackButton
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace("/")
        }
      />
      <ThemedText
        accessibilityLanguage={APP_LOCALE}
        type="title"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        style={{ flex: 1, minWidth: 0 }}
      >
        牌局紀錄
      </ThemedText>
      {rows.length > 0 ? countPill : null}
    </View>
  );

  const noticeBanner = notice ? (
    <View style={styles.noticeBanner}>
      <ThemedText
        accessibilityLiveRegion="polite"
        accessibilityLanguage={APP_LOCALE}
        style={styles.noticeText}
      >
        {notice}
      </ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="關閉"
        hitSlop={8}
        onPress={() => setNotice(null)}
      >
        <X size={16} color={palette.negative} aria-hidden />
      </Pressable>
    </View>
  ) : null;

  const emptyStateCard = (
    <View style={styles.emptyCard}>
      <EmptyStateGraphic kind="history" />
      <ThemedText type="subtitle">暫時未有牌局紀錄</ThemedText>
      <ThemedText
        type="small"
        themeColor="textSecondary"
        style={{ textAlign: "center" }}
      >
        開始牌局後，所有進行中及過往牌局都會顯示喺呢度。
      </ThemedText>
    </View>
  );

  const handleSelectSession = useCallback((id: string) => {
    setSelectedId(id);
    setNotice(null);
  }, []);

  const renderHistoryItem = useCallback(
    ({ item }: { item: Session }) => (
      <SessionHistoryCard
        session={item}
        active={isWideLandscape && selected?.id === item.id}
        onSelect={handleSelectSession}
      />
    ),
    [handleSelectSession, isWideLandscape, selected?.id],
  );

  const detailShell = selected ? (() => {
    const tone = statusTone(selected.status, palette);
    const when = sessionDate(selected);
    return (
      <View style={styles.detailShell}>
        <View style={styles.detailHeaderCard}>
          <View style={styles.cardTopRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <ThemedText
                accessibilityLanguage={APP_LOCALE}
                type="subtitle"
                numberOfLines={1}
              >
                {selected.title || when}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {`${selected.title ? `${when} · ` : ""}${selected.rules.name} · 第 ${selected.handCount} 手`}
              </ThemedText>
            </View>
            <View style={[styles.statusPill, { backgroundColor: tone.bg }]}>
              <ThemedText style={[styles.statusPillText, { color: tone.fg }]}>
                {sessionStatusLabel(selected.status)}
              </ThemedText>
            </View>
          </View>
          <View style={styles.detailActions}>
            {selected.status === "void" ? null : (
              <Action
                label="繼續牌局"
                icon={Play}
                primary
                onPress={() => {
                  void resume(selected);
                }}
                style={{ flex: 1 }}
              />
            )}
            <Action
              label="刪除"
              icon={Trash2}
              destructive
              onPress={() => {
                void remove(selected);
              }}
              style={{ flex: 1 }}
            />
          </View>
        </View>

        <LedgerControls
          mode={ledgerMode}
          reverse={ledgerReverse}
          onMode={setLedgerMode}
          onReverse={setLedgerReverse}
        />

        <LedgerTable
          session={selected}
          mode={ledgerMode}
          reverse={ledgerReverse}
          fillViewport
        />
      </View>
    );
  })() : null;

  return (
    <ThemedView style={styles.screen}>
      <AmbientBackdrop variant="subtle" />
      <Stack.Screen options={{ title: "牌局紀錄" }} />
      {isWideLandscape ? (
        <View
          style={[
            styles.splitShell,
            { paddingBottom: Math.max(16, insets.bottom) },
          ]}
        >
          <View style={styles.splitHeader}>
            {listHeaderRow}
            {noticeBanner}
          </View>
          {rows.length === 0 ? (
            <View style={styles.emptyWrap}>{emptyStateCard}</View>
          ) : (
            <View style={styles.splitColumns}>
              <FlatList
                data={rows}
                keyExtractor={(item) => item.id}
                renderItem={renderHistoryItem}
                extraData={selected?.id}
                initialNumToRender={12}
                maxToRenderPerBatch={10}
                windowSize={5}
                removeClippedSubviews
                contentInsetAdjustmentBehavior="automatic"
                style={styles.masterPane}
                contentContainerStyle={styles.paneContent}
              />
              <View style={styles.detailPane}>{detailShell}</View>
            </View>
          )}
        </View>
      ) : selected ? (
        <View
          style={[
            styles.phoneDetailShell,
            {
              paddingTop: Math.max(12, insets.top + 4),
              paddingBottom: Math.max(16, insets.bottom),
            },
          ]}
        >
          <View style={styles.headerRow}>
            <GlassBackButton
              label="列表"
              onPress={() => {
                setSelectedId(null);
                setNotice(null);
              }}
            />
            <ThemedText
              accessibilityLanguage={APP_LOCALE}
              type="title"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              style={{ flex: 1, minWidth: 0 }}
            >
              牌局明細
            </ThemedText>
          </View>
          {noticeBanner}
          {detailShell}
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(item) => item.id}
          renderItem={renderHistoryItem}
          ListHeaderComponent={
            <View style={styles.listHeaderWrap}>
              {listHeaderRow}
              {noticeBanner}
            </View>
          }
          ListEmptyComponent={emptyStateCard}
          initialNumToRender={12}
          maxToRenderPerBatch={10}
          windowSize={5}
          removeClippedSubviews
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(24, insets.bottom + 16) },
          ]}
        />
      )}
    </ThemedView>
  );
}

const SessionHistoryCard = memo(function SessionHistoryCard({
  session,
  active,
  onSelect,
}: {
  session: Session;
  active: boolean;
  onSelect: (id: string) => void;
}) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const tone = statusTone(session.status, palette);
  const when = sessionDate(session);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${heading(session)}，${session.rules.name}，${sessionStatusLabel(session.status)}`}
      accessibilityState={{ selected: active }}
      onPress={() => onSelect(session.id)}
      style={({ pressed }) => [
        styles.sessionCard,
        active && styles.sessionCardSelected,
        pressed && { opacity: 0.82 },
      ]}
    >
      <View style={styles.cardTopRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText numberOfLines={1} style={styles.cardTitle}>
            {session.title || when}
          </ThemedText>
          {session.title ? (
            <ThemedText type="small" themeColor="textSecondary">
              {when}
            </ThemedText>
          ) : null}
        </View>
        <View style={styles.cardTopRight}>
          <View style={[styles.statusPill, { backgroundColor: tone.bg }]}>
            <ThemedText style={[styles.statusPillText, { color: tone.fg }]}>
              {sessionStatusLabel(session.status)}
            </ThemedText>
          </View>
          <ChevronRight
            size={16}
            color={active ? palette.primary : palette.muted}
            aria-hidden
          />
        </View>
      </View>

      <View style={styles.cardMetaRow}>
        <View style={styles.rulePill}>
          <ThemedText style={styles.rulePillText}>
            {session.rules.name}
          </ThemedText>
        </View>
        <View style={styles.metaPill}>
          <ThemedText style={styles.metaPillText}>
            {`第 ${session.handCount} 手`}
          </ThemedText>
        </View>
        <View style={styles.metaPill}>
          <ThemedText style={styles.metaPillText}>
            {`${session.players.length} 位玩家`}
          </ThemedText>
        </View>
      </View>

      <View style={styles.playerGrid}>
        {session.players.map((player) => (
          <View key={player.id} style={styles.playerPill}>
            <PlayerAvatar avatar={player.avatar} size={20} />
            <ThemedText numberOfLines={1} style={styles.playerName}>
              {player.name}
            </ThemedText>
            <ThemedText
              style={[
                styles.playerBalance,
                { color: balanceColor(scoreSign(player.balance), palette.muted, palette) },
              ]}
            >
              {formatBalance(player.balance)}
            </ThemedText>
          </View>
        ))}
      </View>
    </Pressable>
  );
});

const createStyles = (palette: AppPalette, isDark: boolean) =>
  StyleSheet.create({
    screen: { flex: 1 },
    content: {
      width: "100%",
      maxWidth: 720,
      alignSelf: "center",
      padding: 20,
      gap: 14,
    },
    splitShell: {
      flex: 1,
      width: "100%",
      maxWidth: 1120,
      alignSelf: "center",
      paddingHorizontal: 24,
    },
    splitHeader: {
      paddingTop: 12,
      paddingBottom: 14,
      gap: 10,
    },
    splitColumns: {
      flex: 1,
      flexDirection: "row",
      gap: 20,
    },
    masterPane: {
      width: 390,
      flexGrow: 0,
      backgroundColor: palette.sidebarBg,
      borderRadius: 26,
      borderCurve: "continuous",
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.cardBorder,
      borderTopColor: palette.cardSpecular,
      overflow: "hidden",
      marginBottom: 8,
    },
    detailPane: {
      flex: 1,
    },
    paneContent: {
      gap: 10,
      padding: 10,
      paddingBottom: 20,
    },
    phoneDetailShell: {
      flex: 1,
      width: "100%",
      maxWidth: 720,
      alignSelf: "center",
      paddingHorizontal: 20,
      gap: 12,
    },
    detailShell: {
      flex: 1,
      gap: 12,
    },
    detailHeaderCard: {
      backgroundColor: palette.surface,
      borderRadius: 22,
      borderCurve: "continuous",
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.cardBorder,
      borderTopColor: palette.cardSpecular,
      padding: 16,
      gap: 12,
      boxShadow: `0 4px 16px ${palette.shadow}`,
    },
    detailActions: {
      flexDirection: "row",
      alignItems: "stretch",
      gap: 10,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    listHeaderWrap: {
      gap: 10,
    },
    countPill: {
      backgroundColor: palette.selected,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
    },
    noticeBanner: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      backgroundColor: palette.negativeTint,
      borderRadius: 14,
      borderCurve: "continuous",
      paddingHorizontal: 14,
      paddingVertical: 10,
    },
    noticeText: {
      flex: 1,
      color: palette.negative,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: "600",
    },
    sessionCard: {
      gap: 10,
      padding: 16,
      borderRadius: 22,
      borderCurve: "continuous",
      backgroundColor: palette.surface,
      borderWidth: 2,
      borderColor: isDark ? palette.cardBorder : "transparent",
      borderTopColor: palette.cardSpecular,
      boxShadow: `0 4px 14px ${palette.shadow}`,
    },
    sessionCardSelected: {
      borderColor: palette.primary,
      backgroundColor: palette.selectedCard,
    },
    cardTopRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
    },
    cardTopRight: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    cardTitle: {
      fontSize: 17,
      lineHeight: 22,
      fontWeight: "700",
      color: palette.ink,
    },
    statusPill: {
      paddingHorizontal: 9,
      paddingVertical: 3,
      borderRadius: 999,
    },
    statusPillText: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: "700",
    },
    cardMetaRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
    },
    rulePill: {
      backgroundColor: palette.selected,
      paddingHorizontal: 9,
      paddingVertical: 3,
      borderRadius: 999,
    },
    rulePillText: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: "700",
      color: palette.primary,
    },
    metaPill: {
      backgroundColor: palette.grouped,
      paddingHorizontal: 9,
      paddingVertical: 3,
      borderRadius: 999,
    },
    metaPillText: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: "600",
      color: palette.muted,
      fontVariant: ["tabular-nums"],
    },
    playerGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    playerPill: {
      flexBasis: "47%",
      flexGrow: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 6,
      backgroundColor: palette.grouped,
      borderRadius: 12,
      borderCurve: "continuous",
      paddingHorizontal: 8,
      paddingVertical: 6,
    },
    playerName: {
      fontSize: 14,
      lineHeight: 18,
      fontWeight: "600",
      color: palette.ink,
      flex: 1,
      minWidth: 0,
    },
    playerBalance: {
      fontSize: 14,
      lineHeight: 18,
      fontWeight: "700",
      fontVariant: ["tabular-nums"],
    },
    emptyWrap: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingBottom: 48,
    },
    emptyCard: {
      width: "100%",
      maxWidth: 420,
      alignItems: "center",
      justifyContent: "center",
      padding: 36,
      gap: 10,
      borderRadius: 24,
      borderCurve: "continuous",
      backgroundColor: palette.surface,
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.cardBorder,
      boxShadow: `0 2px 12px ${palette.shadow}`,
    },
  });
