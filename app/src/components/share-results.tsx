import { memo, useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator,
  Animated,
  LayoutAnimation,
  Pressable,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { Directory, File, Paths } from "expo-file-system";
import { captureRef, releaseCapture } from "react-native-view-shot";

import { type AppPalette } from "@/constants/theme";
import { useReduceMotion } from "./glass-surface";

import { ui } from "@/locale";
import { usePalette, useThemedStyles } from "@/theme/app-theme-context";
import {
  shareCards,
  shareFileName,
  type ShareCard,
  type ShareRank,
  type ShareSeat,
  type ShareStat,
  type ShareTransfer,
} from "@/session/share-cards";
import type { Session, Wind } from "@/session/types";
import { BrandMark } from "./brand-mark";
import { PlayerAvatar } from "./player-avatar";
import { Action } from "./table-ui";
import { ThemedText } from "./themed-text";

type CardNode = Parameters<typeof captureRef>[0];

export function ShareResults({
  session,
  onClose,
}: {
  session: Session;
  onClose: () => void;
}) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const cards = useMemo(() => shareCards(session), [session]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const views = useRef<Partial<Record<ShareCard["key"], CardNode | null>>>({});
  const alive = useRef(true);
  const current = cards[page] ?? cards[0];
  const registerCard = useCallback((key: ShareCard["key"], node: CardNode | null) => {
    views.current[key] = node;
  }, []);

  useEffect(() => {
    return () => {
      alive.current = false;
    };
  }, []);

  async function shareCurrent() {
    const view = current ? views.current[current.key] : null;
    if (!view || !current) {
      setError("未能輸出這張圖片。");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve(undefined))),
      );
      // Use drawViewHierarchyInRect (default) on iOS; CALayer.renderInContext ignores
      // zPosition and paints Fabric's negative-zPosition background layer over children.
      const captured = await captureRef(view, {
        format: "png",
        quality: 1,
        result: "tmpfile",
      });
      const source = captured.startsWith("file://") ? captured : `file://${captured}`;
      const directory = new Directory(Paths.cache, "share");
      if (!directory.exists) directory.create();
      const destination = new File(directory, shareFileName(current));
      if (destination.exists) destination.delete();
      try {
        await new File(source).copy(destination);
      } finally {
        releaseCapture(captured);
      }
      if (!alive.current) return;
      await File.preview(destination);
    } catch {
      if (alive.current) setError("未能輸出這張圖片。");
    } finally {
      if (alive.current) setBusy(false);
    }
  }

  return (
    <View style={styles.stack}>
      <ThemedText type="subtitle">分享賽果</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        左右掃換下一張。每張只出現一次。
      </ThemedText>
      <PhotoStrip
        cards={cards}
        page={page}
        onPage={setPage}
        onCard={registerCard}
      />
      {error ? (
        <ThemedText accessibilityLiveRegion="polite" style={{ color: palette.negative }}>
          {error}
        </ThemedText>
      ) : null}
      <View style={styles.decision}>
        <Action label="取消" onPress={onClose} style={styles.half} />
        {error ? (
          <Action
            label="重試"
            primary
            disabled={busy}
            onPress={() => {
              void shareCurrent();
            }}
            style={styles.half}
          />
        ) : (
          <Action
            label="分享"
            primary
            disabled={busy}
            onPress={() => {
              void shareCurrent();
            }}
            style={styles.half}
          />
        )}
      </View>
      {busy ? <ActivityIndicator color={palette.primary} /> : null}
    </View>
  );
}

const sheetWidth = 360;

function PhotoStrip({
  cards,
  page,
  onPage,
  onCard,
}: {
  cards: ShareCard[];
  page: number;
  onPage: (page: number) => void;
  onCard: (key: ShareCard["key"], node: CardNode | null) => void;
}) {
  const styles = useThemedStyles(createStyles);
  const scrollRef = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const [pageWidth, setPageWidth] = useState(0);
  const [heights, setHeights] = useState<Partial<Record<ShareCard["key"], number>>>({});
  const [scrollX] = useState(() => new Animated.Value(0));
  const reduceMotion = useReduceMotion();
  const pageRef = useRef(page);
  const current = cards[page] ?? cards[0];
  const frameHeight = current ? (heights[current.key] ?? 0) : 0;
  const cardCount = cards.length;

  useEffect(() => {
    pageRef.current = page;
  }, [page]);

  useEffect(() => {
    if (pageWidth <= 0) return;
    const x = pageRef.current * pageWidth;
    scrollRef.current?.scrollTo({ x, y: 0, animated: false });
    scrollX.setValue(x);
  }, [pageWidth, scrollX]);

  const handlePage = useCallback(
    (next: number) => {
      if (!reduceMotion) {
        LayoutAnimation.configureNext({
          duration: 200,
          update: { type: LayoutAnimation.Types.easeInEaseOut },
        });
      }
      onPage(next);
    },
    [onPage, reduceMotion],
  );

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const x = event.nativeEvent.contentOffset.x;
      scrollX.setValue(x);
      if (pageWidth <= 0) return;
      const next = Math.max(0, Math.min(cardCount - 1, Math.round(x / pageWidth)));
      if (next !== pageRef.current) {
        pageRef.current = next;
        handlePage(next);
      }
    },
    [cardCount, handlePage, pageWidth, scrollX],
  );

  return (
    <View
      onLayout={(event) => {
        const next = Math.floor(event.nativeEvent.layout.width);
        if (next > 0 && next !== pageWidth) {
          setPageWidth(next);
          setHeights({});
        }
      }}
    >
      {pageWidth > 0 ? (
        <Animated.ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          bounces={false}
          directionalLockEnabled
          nestedScrollEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={onScroll}
          contentContainerStyle={styles.pageRow}
          style={
            frameHeight > 0
              ? { width: pageWidth, height: frameHeight, flexGrow: 0 }
              : { width: pageWidth, flexGrow: 0 }
          }
        >
          {cards.map((card) => (
            <View
              key={card.key}
              style={[styles.page, { width: pageWidth }]}
            >
              <View
                onLayout={(event) => {
                  const next = Math.ceil(event.nativeEvent.layout.height);
                  if (next > 0) {
                    setHeights((prev) =>
                      prev[card.key] === next ? prev : { ...prev, [card.key]: next },
                    );
                  }
                }}
              >
                <ShareCardView
                  card={card}
                  width={pageWidth}
                  onCard={onCard}
                />
              </View>
            </View>
          ))}
        </Animated.ScrollView>
      ) : null}
      {current ? (
        <ThemedText type="small" style={styles.pageLabel}>
          {current.title} {page + 1}/{cards.length}
        </ThemedText>
      ) : null}
      <View style={styles.dots}>
        {cards.map((card, dot) => (
          <PageDot
            key={card.key}
            index={dot}
            label={`第 ${dot + 1} 張，${card.title}`}
            scrollX={scrollX}
            pageWidth={pageWidth}
            onPress={() => {
              if (pageWidth <= 0) return;
              scrollRef.current?.scrollTo({
                x: dot * pageWidth,
                y: 0,
                animated: true,
              });
            }}
          />
        ))}
      </View>
    </View>
  );
}

function PageDot({
  index,
  label,
  scrollX,
  pageWidth,
  onPress,
}: {
  index: number;
  label: string;
  scrollX: Animated.Value;
  pageWidth: number;
  onPress: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const safeWidth = Math.max(1, pageWidth);
  const center = index * safeWidth;
  const inputRange = [center - safeWidth, center, center + safeWidth];
  const width = scrollX.interpolate({
    inputRange,
    outputRange: [8, 20, 8],
    extrapolate: "clamp",
  });
  const opacity = scrollX.interpolate({
    inputRange,
    outputRange: [0.35, 1, 0.35],
    extrapolate: "clamp",
  });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={onPress}
      style={styles.dotHit}
    >
      <Animated.View style={[styles.dotPill, { width, opacity }]} />
    </Pressable>
  );
}

const ShareCardView = memo(function ShareCardView({
  card,
  onCard,
  width = sheetWidth,
}: {
  card: ShareCard;
  onCard?: (key: ShareCard["key"], node: CardNode | null) => void;
  width?: number;
}) {
  const styles = useThemedStyles(createStyles);
  const cardRef = useCallback(
    (node: CardNode | null) => {
      onCard?.(card.key, node);
    },
    [card.key, onCard],
  );
  return (
    <View ref={cardRef as never} collapsable={false} style={[styles.sheet, { width }]}>
      {card.key === "scores" ? <CompassSheet seats={card.seats} /> : null}
      {card.key === "rank" ? <RankSheet rows={card.rows} /> : null}
      {card.key === "stats" ? <StatsSheet players={card.players} /> : null}
      {card.key === "settlement" ? (
        <TransferSheet transfers={card.transfers} empty={card.empty} />
      ) : null}
      <View style={styles.brandRow}>
        <BrandMark size={22} />
        <ThemedText type="small" style={styles.brand}>
          {ui.appName}
        </ThemedText>
      </View>
    </View>
  );
});

function CompassSheet({ seats }: { seats: ShareSeat[] }) {
  const styles = useThemedStyles(createStyles);
  const seat = (wind: Wind) => seats.find((item) => item.wind === wind);
  return (
    <View style={styles.compass}>
      <CompassSeat seat={seat("north")} />
      <View style={styles.compassRow}>
        <CompassSeat seat={seat("west")} />
        <CompassSeat seat={seat("east")} />
      </View>
      <CompassSeat seat={seat("south")} />
    </View>
  );
}

function CompassSeat({ seat }: { seat: ShareSeat | undefined }) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  if (!seat) return <View style={styles.seatGap} />;
  return (
    <View style={styles.seat}>
      <PlayerAvatar avatar={seat.avatar} size={38} />
      <ThemedText style={styles.seatName}>{seat.name}</ThemedText>
      <ThemedText style={[styles.seatScore, { color: toneColor(seat.tone, palette) }]}>{seat.score}</ThemedText>
      {seat.title ? <TitleMark title={seat.title} /> : null}
    </View>
  );
}

function RankSheet({ rows }: { rows: ShareRank[] }) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.stackTight}>
      {rows.map((row) => (
        <View key={row.name} style={styles.rankCard}>
          <ThemedText style={[styles.place, row.crown && styles.placeFirst]}>
            {row.crown ? "1" : row.place}
          </ThemedText>
          <View style={styles.rankBody}>
            <View style={styles.personRow}>
              <PlayerAvatar avatar={row.avatar} size={26} />
              <ThemedText style={styles.person}>{row.name}</ThemedText>
            </View>
            <View style={styles.titleRow}>
              {row.titles.map((title) => (
                <TitleMark key={title} title={title} />
              ))}
            </View>
          </View>
          <ThemedText style={[styles.rankScore, { color: toneColor(row.tone, palette) }]}>{row.score}</ThemedText>
        </View>
      ))}
    </View>
  );
}

function StatsSheet({ players }: { players: ShareStat[] }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.stackTight}>
      {players.map((player) => (
        <View key={player.name} style={styles.statCard}>
          <View style={styles.rankRow}>
            <View style={styles.personRow}>
              <PlayerAvatar avatar={player.avatar} size={26} />
              <ThemedText style={styles.person}>{player.name}</ThemedText>
            </View>
            <View style={styles.titleRow}>
              {player.titles.map((title) => (
                <ThemedText key={title} style={styles.chip}>
                  {title}
                </ThemedText>
              ))}
            </View>
          </View>
          <View style={styles.countRow}>
            {player.counts.map((count) => (
              <View key={count.label} style={styles.count}>
                <ThemedText style={[styles.crown, count.crowned && styles.crownOn]}>
                  {count.crowned ? "王" : " "}
                </ThemedText>
                <ThemedText style={[styles.countValue, count.crowned && styles.countCrowned]}>
                  {count.value}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {count.label}
                </ThemedText>
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

function TransferSheet({ transfers, empty }: { transfers: ShareTransfer[]; empty?: string }) {
  const styles = useThemedStyles(createStyles);
  if (transfers.length === 0) {
    return <ThemedText style={styles.empty}>{empty}</ThemedText>;
  }
  return (
    <View style={styles.stackTight}>
      {transfers.map((transfer, index) => (
        <View key={`${transfer.fromName}-${transfer.toName}-${index}`} style={styles.transfer}>
          <View style={styles.personRow}>
            <PlayerAvatar avatar={transfer.fromAvatar} size={22} />
            <ThemedText style={styles.person}>{transfer.fromName}</ThemedText>
          </View>
          <ThemedText style={styles.arrow}>→</ThemedText>
          <View style={styles.personRow}>
            <PlayerAvatar avatar={transfer.toAvatar} size={22} />
            <ThemedText style={styles.person}>{transfer.toName}</ThemedText>
          </View>
          <ThemedText style={styles.transferAmount}>{transfer.amount}</ThemedText>
        </View>
      ))}
    </View>
  );
}

function TitleMark({ title }: { title: string }) {
  const styles = useThemedStyles(createStyles);
  return <ThemedText style={styles.chip}>{title}</ThemedText>;
}

function toneColor(tone: "positive" | "negative", palette: AppPalette) {
  return tone === "negative" ? palette.negative : palette.positive;
}

const createStyles = (palette: AppPalette, isDark: boolean) =>
  StyleSheet.create({
    stack: { gap: 16 },
    stackTight: { gap: 10 },
    decision: { flexDirection: "row", alignItems: "stretch", gap: 12 },
    half: { flex: 1 },
    page: { alignItems: "center" },
    pageRow: { alignItems: "flex-start" },
    pageLabel: { color: palette.primary, fontWeight: "700", textAlign: "center" },
    dots: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingTop: 6 },
    dotHit: { paddingHorizontal: 2, paddingVertical: 4 },
    dotPill: { height: 8, borderRadius: 4, backgroundColor: palette.primary },
    sheet: {
      backgroundColor: palette.background,
      borderRadius: 22,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: palette.modalBorder,
      borderTopColor: palette.primary,
      borderTopWidth: 4,
      gap: 16,
      padding: 20,
    },
    brandRow: { alignItems: "center", alignSelf: "flex-end", flexDirection: "row", gap: 6 },
    brand: { color: palette.primary, fontWeight: "700" },
    compass: { alignItems: "center", gap: 12 },
    compassRow: {
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "space-between",
      width: "100%",
    },
    seat: {
      alignItems: "center",
      backgroundColor: palette.surface,
      borderRadius: 16,
      borderCurve: "continuous",
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.cardBorder,
      boxShadow: `0 1px 4px ${palette.shadow}`,
      gap: 4,
      minHeight: 148,
      paddingHorizontal: 8,
      paddingVertical: 14,
      width: 108,
    },
    seatGap: { width: 108 },
    seatName: { color: palette.muted, fontWeight: "600" },
    seatScore: { fontSize: 28, fontWeight: "700", lineHeight: 34 },
    personRow: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 },
    rankCard: {
      alignItems: "center",
      backgroundColor: palette.surface,
      borderRadius: 16,
      borderCurve: "continuous",
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.cardBorder,
      boxShadow: `0 1px 4px ${palette.shadow}`,
      flexDirection: "row",
      gap: 8,
      padding: 12,
    },
    rankRow: { alignItems: "center", flexDirection: "row", gap: 8 },
    rankBody: { flex: 1, gap: 4 },
    place: { color: palette.muted, fontWeight: "700", width: 36 },
    placeFirst: { color: palette.orangeText, fontSize: 22 },
    person: { flexShrink: 1, fontWeight: "700" },
    titleRow: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
    rankScore: { fontSize: 22, fontWeight: "700" },
    statCard: {
      backgroundColor: palette.surface,
      borderRadius: 16,
      borderCurve: "continuous",
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.cardBorder,
      boxShadow: `0 1px 4px ${palette.shadow}`,
      gap: 8,
      padding: 12,
    },
    chip: {
      backgroundColor: palette.orangeTint,
      borderRadius: 999,
      color: palette.orangeText,
      fontSize: 12,
      fontWeight: "700",
      overflow: "hidden",
      paddingHorizontal: 8,
      paddingVertical: 2,
    },
    countRow: { flexDirection: "row" },
    count: { alignItems: "center", flex: 1, gap: 2 },
    crown: { color: palette.surface, fontSize: 12, fontWeight: "700", lineHeight: 16 },
    crownOn: { color: palette.orangeText },
    countValue: { fontSize: 22, fontWeight: "700" },
    countCrowned: { color: palette.primary },
    transfer: {
      alignItems: "center",
      backgroundColor: palette.surface,
      borderRadius: 16,
      borderCurve: "continuous",
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.cardBorder,
      boxShadow: `0 1px 4px ${palette.shadow}`,
      flexDirection: "row",
      gap: 8,
      padding: 12,
    },
    arrow: { color: palette.primary, fontWeight: "700" },
    transferAmount: { color: palette.primary, fontWeight: "700", marginLeft: "auto" },
    empty: { color: palette.muted, textAlign: "center" },
  });
