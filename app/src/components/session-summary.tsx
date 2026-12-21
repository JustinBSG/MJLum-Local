import { memo, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  ChartNoAxesColumn,
} from "./icons";

import type { Session } from "@/session/types";
import { Score } from "@/score/score";
import { formatBalance } from "@/session/session";
import { settlementRows, poolUnallocated } from "@/session/settlement";
import {
  rosterStatistics,
  formatAverage,
  formatCountRate,
} from "@/session/statistics";
import { formatAmount } from "@/rules/setup";
import { type AppPalette } from "@/constants/theme";
import { useIPadLayout } from "@/hooks/use-ipad-layout";
import { usePalette, useThemedStyles } from "@/theme/app-theme-context";
import { PlayerAvatar } from "./player-avatar";
import { Action } from "./table-ui";
import { ThemedText } from "./themed-text";

const ZERO = Score.fromString("0");

export const SettlementSummary = memo(function SettlementSummary({
  session,
  onPool,
}: {
  session: Session;
  onPool: () => void;
}) {
  const palette = usePalette();
  const s = useThemedStyles(createStyles);
  const { isWideLandscape } = useIPadLayout();
  const rows = useMemo(() => settlementRows(session), [session]);
  const avatarById = useMemo(
    () => new Map(session.players.map((player) => [player.id, player.avatar])),
    [session.players],
  );
  const netBalancesCard = (
    <View style={s.card}>
      {rows.length === 0 ? (
        <View style={s.empty}>
          <Wallet color={palette.muted} size={32} aria-hidden />
          <ThemedText type="subtitle">暫時毋須找數</ThemedText>
          <ThemedText themeColor="textSecondary">
            記錄食糊後，這裡會顯示各人淨額。
          </ThemedText>
        </View>
      ) : (
        rows.map((row, idx) => {
          const receive = Score.fromString(row.balance).compare(ZERO) > 0;
          const formattedBalance = formatBalance(row.balance);
          const Icon = receive ? ArrowDownLeft : ArrowUpRight;
          const avatar = avatarById.get(row.playerId);
          return (
            <View
              key={row.playerId}
              style={[s.netRow, idx < rows.length - 1 && s.netRowDivider]}
            >
              <View
                style={[
                  s.netIconBadge,
                  {
                    backgroundColor: receive
                      ? palette.positiveTint
                      : palette.negativeTint,
                  },
                ]}
              >
                <Icon
                  color={receive ? palette.positive : palette.negative}
                  size={20}
                  aria-hidden
                />
              </View>
              {avatar ? <PlayerAvatar avatar={avatar} size={34} /> : null}
              <View style={{ flex: 1, gap: 4 }}>
                <ThemedText style={{ fontWeight: "700" }}>
                  {row.name}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {receive ? "應收" : "應付"}
                </ThemedText>
              </View>
              <View style={{ alignItems: "flex-end", flexShrink: 1 }}>
                <ThemedText
                  style={[
                    s.net,
                    { color: receive ? palette.positive : palette.negative },
                  ]}
                >
                  {formattedBalance}
                </ThemedText>
                {formattedBalance.startsWith("≈") ? (
                  <ThemedText type="small">{`精確 ${formatAmount(row.balance)}`}</ThemedText>
                ) : null}
              </View>
            </View>
          );
        })
      )}
    </View>
  );

  const poolCard = (
    <View style={s.card}>
      <View style={s.line}>
        <ThemedText style={{ fontWeight: "700" }}>彩池餘額</ThemedText>
        <ThemedText style={s.net}>{formatBalance(session.pool)}</ThemedText>
      </View>
      {poolUnallocated(session) ? (
        <>
          <ThemedText themeColor="textSecondary">
            尚未分配，請先處理彩池再完成牌局。
          </ThemedText>
          <Action label="分配彩池" onPress={onPool} />
        </>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          沒有未分配彩池。
        </ThemedText>
      )}
    </View>
  );

  const footnote = (
    <ThemedText type="small" themeColor="textSecondary">
      此頁只列淨額，付款安排由玩家自行決定。
    </ThemedText>
  );

  return (
    <View style={s.stack}>
      <ThemedText themeColor="textSecondary">
        各人累積淨額。正數收取，負數支付。
      </ThemedText>
      {isWideLandscape ? (
        <View style={s.settleSplit}>
          <View style={s.settleLeft}>{netBalancesCard}</View>
          <View style={s.settleRight}>
            {poolCard}
            {footnote}
          </View>
        </View>
      ) : (
        <>
          {netBalancesCard}
          {poolCard}
          {footnote}
        </>
      )}
    </View>
  );
});

export const StatisticsSummary = memo(function StatisticsSummary({
  session,
}: {
  session: Session;
}) {
  const palette = usePalette();
  const s = useThemedStyles(createStyles);
  const { isWideLandscape } = useIPadLayout();
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set());
  const toggleExpanded = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const rows = useMemo(() => rosterStatistics(session), [session]);
  const avatarById = useMemo(
    () => new Map(session.players.map((player) => [player.id, player.avatar])),
    [session.players],
  );
  const hands = useMemo(
    () => Math.max(0, ...rows.map((row) => row.hands)),
    [rows],
  );
  const renderPlayerCard = (row: (typeof rows)[number]) => {
    const avatar = avatarById.get(row.playerId);
    const isOpen = expanded.has(row.playerId);
    return (
      <View style={s.card} key={row.playerId}>
        <View style={s.line}>
          <View style={s.playerHeading}>
            {avatar ? <PlayerAvatar avatar={avatar} size={34} /> : null}
            <ThemedText type="subtitle">{row.name}</ThemedText>
          </View>
          <ThemedText
            themeColor="textSecondary"
            type="small"
          >{`參與 ${row.hands} 手`}</ThemedText>
        </View>
        <View style={s.counts}>
          {[
            { label: "食糊", value: row.wins },
            { label: "自摸", value: row.selfDraws },
            { label: "出銃", value: row.discards },
          ].map((item) => (
            <View key={item.label} style={s.count}>
              <ThemedText style={s.countNumber}>{item.value}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {item.label}
              </ThemedText>
            </View>
          ))}
        </View>
        {row.titles.length ? (
          <View style={s.tags}>
            {row.titles.map((title) => (
              <ThemedText key={title} style={s.tag}>
                {title}
              </ThemedText>
            ))}
          </View>
        ) : null}
        <Action
          label={isOpen ? "收起詳細統計" : "查看詳細統計"}
          selected={isOpen}
          onPress={() => toggleExpanded(row.playerId)}
        />
        {isOpen ? (
          <>
            {[
              [
                "自摸率",
                formatCountRate(row.selfDrawRate, row.selfDraws, row.wins),
              ],
              ["食糊率", formatCountRate(row.winRate, row.wins, row.hands)],
              [
                "出銃率",
                formatCountRate(row.discardRate, row.discards, row.hands),
              ],
              ["平均番數", formatAverage(row.averageFan)],
              ["平均出銃番數", formatAverage(row.averageDiscardFan)],
            ].map(([label, value]) => (
              <View key={label} style={s.line}>
                <ThemedText themeColor="textSecondary">{label}</ThemedText>
                <ThemedText
                  style={{ fontWeight: "700", fontVariant: ["tabular-nums"] }}
                >
                  {value}
                </ThemedText>
              </View>
            ))}
            <ThemedText type="small" themeColor="textSecondary">
              平均出銃番數按同一手多響番數合計。
            </ThemedText>
          </>
        ) : null}
      </View>
    );
  };
  return (
    <View style={s.stack}>
      <View style={s.line}>
        <ThemedText themeColor="textSecondary">
          按每位玩家實際參與紀錄計算
        </ThemedText>
        <ChartNoAxesColumn size={24} color={palette.primary} aria-hidden />
      </View>
      {hands === 0 ? (
        <View style={s.card}>
          <ThemedText>未有有效手數</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            開始記分後會更新統計；沒有分母時顯示「—」。
          </ThemedText>
        </View>
      ) : null}
      {isWideLandscape ? (
        <View style={s.statsGrid}>
          <View style={s.statsColumn}>
            {rows.filter((_, idx) => idx % 2 === 0).map(renderPlayerCard)}
          </View>
          <View style={s.statsColumn}>
            {rows.filter((_, idx) => idx % 2 === 1).map(renderPlayerCard)}
          </View>
        </View>
      ) : (
        <View style={s.stack}>{rows.map(renderPlayerCard)}</View>
      )}
    </View>
  );
});

const createStyles = (palette: AppPalette, isDark: boolean) =>
  StyleSheet.create({
    stack: { gap: 16 },
    settleSplit: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 16,
    },
    settleLeft: {
      flex: 3,
    },
    settleRight: {
      flex: 2,
      gap: 12,
    },
    statsGrid: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 16,
    },
    statsColumn: {
      flex: 1,
      gap: 16,
    },
    card: {
      borderRadius: 24,
      borderCurve: "continuous",
      backgroundColor: palette.surface,
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.cardBorder,
      boxShadow: `0 2px 12px ${palette.shadow}`,
      padding: 20,
      gap: 16,
    },
    line: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 12,
      flexWrap: "wrap",
    },
    playerHeading: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      flexShrink: 1,
    },
    netRow: {
      minHeight: 76,
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      paddingVertical: 10,
    },
    netRowDivider: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: palette.line,
    },
    netIconBadge: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: "center",
      justifyContent: "center",
    },
    net: {
      fontSize: 28,
      lineHeight: 36,
      fontWeight: "700",
      fontVariant: ["tabular-nums"],
    },
    empty: { alignItems: "center", paddingVertical: 24, gap: 12 },
    counts: {
      flexDirection: "row",
      backgroundColor: palette.grouped,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: palette.cardBorder,
      borderRadius: 16,
      borderCurve: "continuous",
      paddingVertical: 16,
    },
    count: { flex: 1, alignItems: "center", gap: 4 },
    countNumber: {
      fontSize: 32,
      lineHeight: 40,
      fontWeight: "700",
      fontVariant: ["tabular-nums"],
    },
    tags: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    tag: {
      backgroundColor: palette.orangeTint,
      color: palette.orangeText,
      fontWeight: "600",
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderRadius: 999,
      overflow: "hidden",
      fontSize: 13,
    },
  });
