import { memo, useCallback, useMemo, useState } from "react";
import { ChevronDown, ChevronUp } from "./icons";
import { FlatList, Pressable, ScrollView, StyleSheet, View, type ViewStyle } from "react-native";

import { type AppPalette } from "@/constants/theme";
import {
  buildLedgerView,
  type LedgerCell,
  type LedgerColumn,
  type LedgerItem,
  type LedgerPillTone,
  type LedgerTone,
  type TimelineMarker,
} from "@/session/ledger-view";
import type { LedgerEmphasis } from "@/session/session";
import type { Session } from "@/session/types";
import { usePalette, useThemedStyles } from "@/theme/app-theme-context";
import { EmptyStateGraphic } from "./apple-graphics";
import { GlassSurface } from "./glass-surface";
import { PlayerAvatar } from "./player-avatar";
import { ThemedText } from "./themed-text";

const RAIL_WIDTH = 54;
const SCROLL_COL_WIDTH = 82;

const MODES: readonly { value: LedgerEmphasis; label: string }[] = [
  { value: "events", label: "事件" },
  { value: "scores", label: "分數" },
  { value: "combined", label: "完整" },
];

const DIRECTIONS: readonly { reverse: boolean; label: string }[] = [
  { reverse: false, label: "順序" },
  { reverse: true, label: "降序" },
];

export const LedgerControls = memo(function LedgerControls({
  mode,
  reverse,
  onMode,
  onReverse,
}: {
  mode: LedgerEmphasis;
  reverse: boolean;
  onMode: (next: LedgerEmphasis) => void;
  onReverse: (next: boolean) => void;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.controlsRow}>
      <GlassSurface
        elevated={false}
        style={[styles.segmentTrack, { flex: 3 }]}
        fallbackStyle={styles.segmentTrackFallback}
      >
        {MODES.map((item) => (
          <SegmentButton
            key={item.value}
            label={item.label}
            active={mode === item.value}
            onPress={() => onMode(item.value)}
          />
        ))}
      </GlassSurface>
      <GlassSurface
        elevated={false}
        style={[styles.segmentTrack, { flex: 2 }]}
        fallbackStyle={styles.segmentTrackFallback}
      >
        {DIRECTIONS.map((item) => (
          <SegmentButton
            key={item.label}
            label={item.label}
            active={reverse === item.reverse}
            onPress={() => onReverse(item.reverse)}
          />
        ))}
      </GlassSurface>
    </View>
  );
});

const SegmentButton = memo(function SegmentButton({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.segmentItem,
        active && styles.segmentItemActive,
        pressed && { opacity: 0.75 },
        focused && styles.segmentFocus,
      ]}
    >
      <ThemedText
        numberOfLines={1}
        style={[styles.segmentText, active && styles.segmentTextActive]}
      >
        {label}
      </ThemedText>
    </Pressable>
  );
});

export const LedgerTable = memo(function LedgerTable({
  session,
  mode = "combined",
  reverse = false,
  fillViewport = false,
}: {
  session: Session;
  mode?: LedgerEmphasis;
  reverse?: boolean;
  fillViewport?: boolean;
}) {
  const styles = useThemedStyles(createStyles);
  const [cardInnerWidth, setCardInnerWidth] = useState(0);
  const { columns, items } = useMemo(
    () => buildLedgerView(session, reverse),
    [session, reverse],
  );
  const minBoardWidth = RAIL_WIDTH + columns.length * SCROLL_COL_WIDTH;
  const horizontalScroll =
    columns.length > 4 &&
    (cardInnerWidth === 0 || minBoardWidth > cardInnerWidth);
  const colStyle = horizontalScroll ? styles.colFixed : styles.colFlex;

  const emptyContent = (
    <View style={styles.emptyWrap}>
      <EmptyStateGraphic kind="ledger" />
      <ThemedText type="subtitle">暫時未有記錄</ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.emptyText}>
        記錄食糊或流局後，這裡會按手次顯示詳細記錄。
      </ThemedText>
    </View>
  );

  const renderLedgerRow = useCallback(
    ({ item, index }: { item: LedgerItem; index: number }) => (
      <LedgerRowItem
        item={item}
        isLast={index === items.length - 1}
        mode={mode}
        reverse={reverse}
        colStyle={colStyle}
      />
    ),
    [colStyle, items.length, mode, reverse],
  );

  const timelineContent =
    items.length === 0 ? (
      emptyContent
    ) : (
      <View style={styles.timelineBody}>
        <View style={styles.railLine} />
        {items.map((item, idx) => (
          <LedgerRowItem
            key={item.id}
            item={item}
            isLast={idx === items.length - 1}
            mode={mode}
            reverse={reverse}
            colStyle={colStyle}
            withRail={false}
          />
        ))}
      </View>
    );

  const board = (
    <View
      style={[
        styles.grid,
        fillViewport && styles.fillFlex,
        horizontalScroll && {
          width: Math.max(minBoardWidth, cardInnerWidth),
        },
      ]}
    >
      <View style={[styles.columnsWrap, fillViewport && styles.fillFlex]}>
        <View style={styles.stripesLayer}>
          <View style={styles.railSpacer} />
          {columns.map((col, index) => (
            <View
              key={col.id}
              style={[colStyle, index % 2 === 0 && styles.stripeColumn]}
            />
          ))}
        </View>

        <View style={styles.headerRow}>
          <View style={styles.railHeaderSpacer}>
            {items.length > 0 ? <View style={styles.railTopCap} /> : null}
          </View>
          {columns.map((col) => (
            <HeaderCell key={col.id} column={col} style={colStyle} />
          ))}
        </View>

        {fillViewport ? (
          items.length === 0 ? (
            <View style={styles.verticalBody}>{emptyContent}</View>
          ) : (
            <FlatList
              data={items}
              keyExtractor={(item) => item.id}
              renderItem={renderLedgerRow}
              extraData={mode}
              initialNumToRender={20}
              maxToRenderPerBatch={15}
              windowSize={5}
              removeClippedSubviews
              nestedScrollEnabled
              showsVerticalScrollIndicator
              style={styles.verticalBody}
              contentContainerStyle={[styles.verticalBodyContent, styles.timelineBody]}
            />
          )
        ) : (
          timelineContent
        )}
      </View>
    </View>
  );

  return (
    <View
      onLayout={(event) => {
        const inner = Math.max(0, Math.floor(event.nativeEvent.layout.width) - 16);
        setCardInnerWidth((current) => (current === inner ? current : inner));
      }}
      style={[styles.card, fillViewport && styles.cardFill]}
    >
      {horizontalScroll ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={fillViewport ? styles.fillFlex : undefined}
          contentContainerStyle={fillViewport ? styles.horizontalGrow : undefined}
        >
          {board}
        </ScrollView>
      ) : (
        board
      )}
    </View>
  );
});

const LedgerRowItem = memo(function LedgerRowItem({
  item,
  isLast,
  mode,
  reverse,
  colStyle,
  withRail = true,
}: {
  item: LedgerItem;
  isLast: boolean;
  mode: LedgerEmphasis;
  reverse: boolean;
  colStyle: ViewStyle;
  withRail?: boolean;
}) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  if (item.kind === "round") {
    return (
      <View style={styles.roundRow}>
        <View style={styles.railCell}>
          {withRail ? <View style={styles.railRowLine} /> : null}
          <View style={styles.roundPill}>
            <ThemedText numberOfLines={1} style={styles.roundText}>
              {item.label}
            </ThemedText>
          </View>
        </View>
        <View style={[styles.roundSpan, !isLast && styles.rowDivider]} />
      </View>
    );
  }

  if (item.kind === "event") {
    const hasNonZeroDelta = item.cells.some((cell) => cell.delta !== "0");
    return (
      <View style={styles.row}>
        <View style={styles.railCell}>
          {withRail ? <View style={styles.railRowLine} /> : null}
          <TimelineNode marker={item.marker} reverse={reverse} />
        </View>
        <View style={[styles.cellsRow, !isLast && styles.rowDivider]}>
          {mode !== "events" && hasNonZeroDelta ? (
            item.cells.map((cell) => (
              <View key={cell.playerId} style={[colStyle, styles.cell]}>
                <ThemedText
                  numberOfLines={1}
                  style={[styles.delta, { color: toneColor(cell.deltaTone, palette) }]}
                >
                  {cell.delta}
                </ThemedText>
                {mode === "combined" ? (
                  <ThemedText numberOfLines={1} style={styles.eventSubLabel}>
                    {item.label}
                  </ThemedText>
                ) : null}
              </View>
            ))
          ) : (
            <View style={styles.eventSpan}>
              <View style={styles.eventPill}>
                <ThemedText numberOfLines={1} style={styles.eventText}>
                  {item.label}
                </ThemedText>
              </View>
            </View>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.row}>
      <View style={styles.railCell}>
        {withRail ? <View style={styles.railRowLine} /> : null}
        <TimelineNode marker={item.marker} reverse={reverse} />
      </View>
      <View style={[styles.cellsRow, !isLast && styles.rowDivider]}>
        {item.cells.map((cell) => (
          <HandCell key={cell.playerId} cell={cell} mode={mode} style={colStyle} />
        ))}
      </View>
    </View>
  );
});

const HeaderCell = memo(function HeaderCell({
  column,
  style,
}: {
  column: LedgerColumn;
  style: ViewStyle;
}) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[style, styles.headerCell]}>
      <PlayerAvatar avatar={column.avatar} size={32} />
      <ThemedText numberOfLines={1} style={styles.playerName}>
        {column.name}
      </ThemedText>
      <ThemedText
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.65}
        style={[styles.totalBalance, { color: toneColor(column.tone, palette) }]}
      >
        {column.balance}
      </ThemedText>
      {column.dealerBadge ? (
        <View style={[styles.pill, styles.dealerPill]}>
          <ThemedText numberOfLines={1} style={[styles.pillText, styles.dealerPillText]}>
            {column.dealerBadge}
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
});

const HandCell = memo(function HandCell({
  cell,
  mode,
  style,
}: {
  cell: LedgerCell;
  mode: LedgerEmphasis;
  style: ViewStyle;
}) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const showScores = mode !== "events";
  const showEvents = mode !== "scores";
  const hasEventContent = cell.pills.length > 0 || Boolean(cell.dealerBadge);

  return (
    <View style={[style, styles.cell]}>
      {showScores ? (
        <ThemedText numberOfLines={1} style={[styles.delta, { color: toneColor(cell.deltaTone, palette) }]}>
          {cell.delta}
        </ThemedText>
      ) : null}
      {showEvents ? (
        hasEventContent ? (
          <>
            {cell.pills.map((pill, idx) => {
              const look = pillLook(pill.tone, palette);
              return (
                <View
                  key={`${pill.label}-${idx}`}
                  style={[styles.pill, look.box]}
                >
                  <ThemedText
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                    style={[styles.pillText, { color: look.fg }]}
                  >
                    {pill.label}
                  </ThemedText>
                </View>
              );
            })}
            {cell.dealerBadge ? (
              <View style={[styles.pill, styles.dealerPill]}>
                <ThemedText
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={[styles.pillText, styles.dealerPillText]}
                >
                  {cell.dealerBadge}
                </ThemedText>
              </View>
            ) : null}
          </>
        ) : (
          <ThemedText style={styles.dash}>-</ThemedText>
        )
      ) : null}
    </View>
  );
});

const TimelineNode = memo(function TimelineNode({
  marker,
  reverse,
}: {
  marker: TimelineMarker;
  reverse: boolean;
}) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const Chevron = reverse ? ChevronUp : ChevronDown;
  if (marker.kind === "number") {
    return (
      <View style={styles.nodeCapsule}>
        <ThemedText numberOfLines={1} style={styles.nodeNumber}>
          {marker.label}
        </ThemedText>
      </View>
    );
  }
  return (
    <View style={styles.nodeCapsule}>
      <Chevron size={11} color={palette.primary} strokeWidth={2.25} aria-hidden />
      {marker.kind === "wind" ? (
        <ThemedText numberOfLines={1} style={styles.nodeWind}>
          {marker.label}
        </ThemedText>
      ) : (
        <View style={styles.nodeDot} />
      )}
    </View>
  );
});

function toneColor(tone: LedgerTone, palette: AppPalette): string {
  if (tone === "positive") return palette.positive;
  if (tone === "negative") return palette.negative;
  return palette.muted;
}

function pillLook(
  tone: LedgerPillTone,
  palette: AppPalette,
): {
  box: { backgroundColor: string; borderWidth?: number; borderColor?: string };
  fg: string;
} {
  switch (tone) {
    case "win":
      return { box: { backgroundColor: palette.positive }, fg: "#FFFFFF" };
    case "loss":
      return { box: { backgroundColor: palette.destructive }, fg: "#FFFFFF" };
    case "draw":
      return { box: { backgroundColor: palette.fill }, fg: palette.muted };
    case "dealer":
      return { box: { backgroundColor: palette.orangeTint }, fg: palette.orangeText };
    case "info":
      return { box: { backgroundColor: palette.primary }, fg: "#FFFFFF" };
  }
}

const createStyles = (palette: AppPalette, isDark: boolean) =>
  StyleSheet.create({
    controlsRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    segmentTrack: {
      flexDirection: "row",
      alignItems: "center",
      borderRadius: 999,
      padding: 3,
      minHeight: 44,
      gap: 2,
    },
    segmentTrackFallback: {
      backgroundColor: palette.fill,
    },
    segmentItem: {
      flex: 1,
      minHeight: 38,
      paddingHorizontal: 6,
      borderRadius: 999,
      alignItems: "center",
      justifyContent: "center",
    },
    segmentItemActive: {
      backgroundColor: isDark ? palette.fillStrong : palette.surface,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: palette.controlBorder,
      borderTopColor: palette.glassSpecular,
      boxShadow: isDark
        ? "0 1px 4px rgba(0, 0, 0, 0.35)"
        : "0 1px 4px rgba(0, 0, 0, 0.12)",
    },
    segmentFocus: {
      outlineWidth: 3,
      outlineColor: palette.primary,
      outlineOffset: 2,
    },
    segmentText: {
      fontSize: 15,
      lineHeight: 20,
      fontWeight: "500",
      color: palette.muted,
    },
    segmentTextActive: {
      color: palette.ink,
      fontWeight: "700",
    },
    card: {
      backgroundColor: palette.surface,
      borderRadius: 24,
      borderCurve: "continuous",
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.cardBorder,
      borderTopColor: palette.cardSpecular,
      boxShadow: `0 4px 16px ${palette.shadow}`,
      paddingVertical: 14,
      paddingHorizontal: 8,
    },
    cardFill: {
      flex: 1,
      overflow: "hidden",
    },
    fillFlex: {
      flex: 1,
    },
    horizontalGrow: {
      flexGrow: 1,
    },
    verticalBody: {
      flex: 1,
    },
    verticalBodyContent: {
      flexGrow: 1,
      paddingBottom: 8,
    },
    grid: {
      width: "100%",
    },
    columnsWrap: {
      position: "relative",
      width: "100%",
    },
    stripesLayer: {
      position: "absolute",
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      flexDirection: "row",
      pointerEvents: "none",
    },
    railSpacer: {
      width: RAIL_WIDTH,
    },
    colFlex: {
      flex: 1,
      minWidth: 0,
    },
    colFixed: {
      width: SCROLL_COL_WIDTH,
    },
    stripeColumn: {
      backgroundColor: palette.stripe,
      borderRadius: 14,
      borderCurve: "continuous",
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "stretch",
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: palette.line,
      marginBottom: 4,
    },
    row: {
      flexDirection: "row",
      alignItems: "stretch",
    },
    cellsRow: {
      flex: 1,
      flexDirection: "row",
      alignItems: "stretch",
    },
    rowDivider: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: palette.line,
    },
    railHeaderSpacer: {
      width: RAIL_WIDTH,
      alignItems: "center",
      justifyContent: "flex-end",
    },
    railTopCap: {
      width: 10,
      height: 5,
      borderTopLeftRadius: 5,
      borderTopRightRadius: 5,
      borderWidth: 1,
      borderBottomWidth: 0,
      borderColor: palette.fillStrong,
      backgroundColor: palette.surface,
    },
    headerCell: {
      alignItems: "center",
      paddingTop: 10,
      paddingBottom: 12,
      paddingHorizontal: 4,
      gap: 4,
    },
    playerName: {
      fontSize: 14,
      lineHeight: 18,
      fontWeight: "700",
      color: palette.ink,
    },
    totalBalance: {
      fontSize: 20,
      lineHeight: 24,
      fontWeight: "700",
      fontVariant: ["tabular-nums"],
    },
    emptyWrap: {
      alignItems: "center",
      paddingVertical: 28,
      paddingHorizontal: 16,
      gap: 10,
    },
    emptyText: {
      textAlign: "center",
    },
    timelineBody: {
      position: "relative",
      paddingVertical: 4,
    },
    railLine: {
      position: "absolute",
      left: 26,
      top: 0,
      bottom: 0,
      width: 2,
      backgroundColor: palette.fillStrong,
      pointerEvents: "none",
    },
    railRowLine: {
      position: "absolute",
      left: 26,
      top: 0,
      bottom: 0,
      width: 2,
      backgroundColor: palette.fillStrong,
    },
    railCell: {
      position: "relative",
      width: RAIL_WIDTH,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 6,
    },
    roundRow: {
      flexDirection: "row",
      alignItems: "stretch",
      minHeight: 38,
    },
    roundSpan: {
      flex: 1,
    },
    roundPill: {
      backgroundColor: palette.primary,
      borderRadius: 999,
      paddingHorizontal: 7,
      paddingVertical: 3,
    },
    roundText: {
      fontSize: 11,
      lineHeight: 14,
      fontWeight: "700",
      color: "#FFFFFF",
    },
    nodeCapsule: {
      minWidth: 28,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: isDark ? palette.grouped : palette.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: palette.cardBorder,
      boxShadow: isDark
        ? "0 1px 4px rgba(0, 0, 0, 0.35)"
        : "0 1px 4px rgba(0, 0, 0, 0.09)",
      borderRadius: 999,
      paddingHorizontal: 6,
      paddingVertical: 4,
      gap: 2,
    },
    nodeWind: {
      fontSize: 12,
      lineHeight: 15,
      fontWeight: "700",
      color: palette.ink,
    },
    nodeDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: palette.primary,
      marginVertical: 2,
    },
    nodeNumber: {
      fontSize: 11,
      lineHeight: 14,
      fontWeight: "700",
      color: palette.ink,
    },
    cell: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 10,
      paddingHorizontal: 3,
      gap: 4,
    },
    delta: {
      fontSize: 15,
      lineHeight: 19,
      fontWeight: "700",
      fontVariant: ["tabular-nums"],
    },
    pill: {
      minWidth: 44,
      maxWidth: "100%",
      borderRadius: 999,
      paddingHorizontal: 6,
      paddingVertical: 3,
      alignItems: "center",
      justifyContent: "center",
    },
    pillText: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: "700",
    },
    dealerPill: {
      backgroundColor: palette.orangeTint,
    },
    dealerPillText: {
      color: palette.orangeText,
    },
    dash: {
      fontSize: 14,
      lineHeight: 18,
      color: palette.muted,
      fontWeight: "600",
    },
    eventSpan: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 8,
      paddingHorizontal: 6,
    },
    eventPill: {
      backgroundColor: palette.selected,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    eventText: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: "600",
      color: palette.primary,
    },
    eventSubLabel: {
      fontSize: 11,
      lineHeight: 14,
      color: palette.muted,
    },
  });
