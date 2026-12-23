import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from "react";
import {
  LayoutAnimation,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { router, Stack, useFocusEffect, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ChartNoAxesColumn,
  Dices,
  Ellipsis,
  Grid2X2,
  History,
  Home,
  Plus,
  Share2,
  Tv,
  Undo2,
  Wallet,
  X,
} from "@/components/icons";

import { AmbientBackdrop, CompassTableGraphic } from "@/components/apple-graphics";
import { DiceRoller } from "@/components/dice-roller";
import { GlassBackButton, GlassPillButton, GlassSurface, useReduceMotion } from "@/components/glass-surface";
import { LedgerControls, LedgerTable } from "@/components/ledger-table";
import { PlayerAvatar } from "@/components/player-avatar";
import {
  AdjustPopup,
  balanceColor,
  Choice,
  DealerPopup,
  FreshPopup,
  LifePopup,
  Popup,
  RevisePopup,
  RosterPopup,
  RulesPopup,
  scoreSign,
  SplitPoolPopup,
  SwapPopup,
  ToolsPopup,
  WinPopup,
} from "@/components/session-popups";
import {
  SettlementSummary,
  StatisticsSummary,
} from "@/components/session-summary";
import { SessionTabBar } from "@/components/session-tab-bar";
import { ShareResults } from "@/components/share-results";
import { Action } from "@/components/table-ui";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { TvSharePopup } from "@/components/tv-share-popup";
import { type AppPalette } from "@/constants/theme";
import { useIPadLayout } from "@/hooks/use-ipad-layout";
import { usePalette, useThemedStyles } from "@/theme/app-theme-context";
import { useTvDisplay } from "@/tv/tv-display-context";
import { APP_LOCALE } from "@/locale";
import { useRuleRepository } from "@/rules/repository";
import { recordDraw } from "@/session/hand";
import { clearRoster, stageRoster } from "@/session/pending-roster";
import { useSessionRepository } from "@/session/repository";
import {
  compassLabel,
  compassWindForSeat,
  formatBalance,
  formatDealerBadge,
  formatStartDate,
  formatWind,
  markPoolTransfer,
  redoLatest,
  reopenSession,
  resumeSession,
  seatedPlayerIds,
  sessionStatusLabel,
  undoLatest,
  type LedgerEmphasis,
} from "@/session/session";
import type { Session } from "@/session/types";

type Panel =
  | "win"
  | "draw"
  | "swap"
  | "roster"
  | "dealer"
  | "undo"
  | "fresh"
  | "pool"
  | "split"
  | "settle"
  | "stats"
  | "dice"
  | "rules"
  | "life"
  | "revise"
  | "adjust"
  | "ledger"
  | null;

const POPUP_PANELS = new Set<Panel>([
  "win",
  "swap",
  "roster",
  "dealer",
  "fresh",
  "pool",
  "split",
  "dice",
  "rules",
  "life",
  "revise",
  "adjust",
]);

const WIDE_POPUP_KEYS = new Set<string>([
  "win",
  "swap",
  "rules",
  "adjust",
  "roster",
  "dealer",
  "more",
  "revise",
  "life",
  "tv",
]);

const COMPASS_WINDS = [
  ["east", "東"],
  ["south", "南"],
  ["west", "西"],
  ["north", "北"],
] as const;

const SESSION_TABS = [
  { key: null, label: "牌桌", icon: Grid2X2 },
  { key: "ledger", label: "記錄", icon: History },
  { key: "settle", label: "找數", icon: Wallet },
  { key: "stats", label: "統計", icon: ChartNoAxesColumn },
] as const;

export default function SessionScreen() {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight, isWideLandscape } = useIPadLayout();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const lastScrollY = useRef(0);
  const [barMinimized, setBarMinimized] = useState(false);
  const reduceMotion = useReduceMotion();
  const [more, setMore] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [tvOpen, setTvOpen] = useState(false);
  const [reservesOpen, setReservesOpen] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const repo = useSessionRepository();
  const rulesRepo = useRuleRepository();
  const {
    connected: tvConnected,
    lanClientConnected: tvLanConnected,
    setSessionContext: setTvSessionContext,
    broadcastLatestHand: tvBroadcastLatestHand,
    broadcastDice: tvBroadcastDice,
  } = useTvDisplay();
  const [session, setSession] = useState<Session | null>(null);
  const [panel, setPanelState] = useState<Panel>(null);
  const [direction, setDirection] = useState<"forward" | "reverse">("reverse");
  const [emphasis, setEmphasis] = useState<LedgerEmphasis>("events");

  const setPanel = useCallback((next: Panel) => {
    setMore(false);
    setBarMinimized(false);
    lastScrollY.current = 0;
    setPanelState(next);
  }, []);

  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    lastScrollY.current = 0;
  }, [panel]);

  useEffect(() => {
    if (!savedNotice) return;
    const timer = setTimeout(() => setSavedNotice(null), 3000);
    return () => clearTimeout(timer);
  }, [savedNotice]);

  useFocusEffect(
    useCallback(() => {
      let live = true;
      repo.getOpen().then((open) => {
        if (!live) return;
        if (!open) {
          router.replace("/session/seat" as Href);
          return;
        }
        setSession(open);
      });
      return () => {
        live = false;
      };
    }, [repo]),
  );

  const persist = useCallback(
    async (next: Session) => {
      setSession(next);
      await repo.saveOpen(next);
    },
    [repo],
  );

  const persistAndClose = useCallback(
    async (next: Session, closeModal = true) => {
      await persist(next);
      if (closeModal) setPanel(null);
    },
    [persist, setPanel],
  );

  const archiveAndLeave = useCallback(
    async (finalized: Session) => {
      await repo.saveOpen(finalized);
      await repo.archiveOpen();
      setSession(null);
      setTvSessionContext(null, false);
      router.replace("/history" as Href);
    },
    [repo, setTvSessionContext],
  );

  const confirmFresh = useCallback(
    async (reusePlayers: boolean, reuseRules: boolean, carry: boolean) => {
      if (!session) return;
      const source = carry ? markPoolTransfer(session) : session;
      const carried = carry ? session.pool : "0";
      if (reusePlayers && reuseRules) {
        const next = reopenSession(source, new Date().toISOString(), carried);
        const { outboundPool: _pool, ...archived } = source;
        await repo.saveOpen(archived);
        await repo.archiveOpen();
        await repo.saveOpen(next);
        setSession(next);
        setPanel(null);
        return;
      }
      if (reusePlayers) stageRoster(session);
      else clearRoster();
      if (!reusePlayers && reuseRules) await rulesRepo.setActive(session.rules);
      await repo.saveOpen(source);
      await repo.archiveOpen();
      setSession(null);
      setTvSessionContext(null, false);
      setPanel(null);
      router.replace(
        (reusePlayers ? "/rules" : reuseRules ? "/session/seat" : "/rules") as Href,
      );
    },
    [repo, rulesRepo, session, setPanel, setTvSessionContext],
  );

  const seated = useMemo(
    () => (session ? new Set(seatedPlayerIds(session)) : new Set<string>()),
    [session],
  );
  const reserves = useMemo(
    () => session?.players.filter((player) => !seated.has(player.id)) ?? [],
    [seated, session],
  );

  function compassCard(wind: "east" | "south" | "west" | "north", avatarSize = 32) {
    if (!session) return null;
    const seat = session.seats.find(
      (item) => compassWindForSeat(session, item.index) === wind,
    );
    const player = session.players.find((item) => item.id === seat?.playerId);
    if (!seat || !player) return null;
    const dealer = session.rules.trackDealer && player.id === session.dealerId;
    const sign = scoreSign(player.balance);
    return (
      <View
        accessibilityLabel={`${compassLabel(wind)}，${player.name}，${formatBalance(player.balance)}`}
        style={[styles.scoreCard, styles.compassCard, dealer && styles.compassDealer]}
      >
        {dealer ? (
          <ThemedText type="small" style={[styles.badge, styles.compassBadge]}>
            {formatDealerBadge(session.dealerMark)}
          </ThemedText>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary" style={styles.compassCenter}>
          {compassLabel(wind)}
        </ThemedText>
        <PlayerAvatar avatar={player.avatar} size={avatarSize} />
        <ThemedText numberOfLines={1} style={[styles.compassName, styles.compassCenter]}>
          {player.name}
        </ThemedText>
        <ThemedText
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.5}
          style={[
            styles.score,
            styles.compassScore,
            styles.compassCenter,
            { color: balanceColor(sign, palette.ink, palette) },
          ]}
        >
          {formatBalance(player.balance)}
        </ThemedText>
      </View>
    );
  }

  const showTable =
    panel === null || panel === "draw" || panel === "undo" || POPUP_PANELS.has(panel);

  useEffect(() => {
    if (session) {
      setTvSessionContext(session, true);
    }
  }, [session, setTvSessionContext]);

  const contentWidth = Math.min(720, windowWidth) - 32;
  const reservedHeight = insets.top + insets.bottom + 296;
  const availableCompassHeight = Math.max(240, windowHeight - reservedHeight);
  const maxTileHeight = Math.floor((availableCompassHeight - 24) / 3);
  const maxTileWidthFromHeight = Math.floor(maxTileHeight * (19 / 26));
  const maxTileWidthFromWidth = Math.floor(contentWidth * 0.28);
  const tileWidth = Math.max(
    84,
    Math.min(156, maxTileWidthFromWidth, maxTileWidthFromHeight),
  );
  const tileHeight = Math.round(tileWidth * (26 / 19));
  const needsTableScroll = tileHeight * 3 + 24 > availableCompassHeight + 12;
  const compassMaxWidth = Math.min(contentWidth, tileWidth * 3 + 180);

  const ipadAvailableHeight = Math.max(
    360,
    windowHeight - insets.top - insets.bottom - 148,
  );
  const ipadMaxTileHeight = Math.floor((ipadAvailableHeight - 24) / 3);
  const ipadTileWidth = Math.max(
    96,
    Math.min(148, Math.floor(ipadMaxTileHeight * (19 / 26))),
  );
  const ipadTileHeight = Math.round(ipadTileWidth * (26 / 19));
  const ipadCompassMaxWidth = Math.min(620, ipadTileWidth * 3 + 220);
  const ipadRailWidth = Math.min(380, Math.max(340, Math.round(windowWidth * 0.34)));
  const latestLedger = session?.ledger[session.ledger.length - 1] ?? null;

  const activeTitle = showTable
    ? "現時牌局"
    : panel === "settle"
      ? "找數"
      : panel === "stats"
        ? "統計數據"
        : "詳細記錄";

  const activeTabKey: (typeof SESSION_TABS)[number]["key"] = showTable
    ? null
    : panel === "ledger" || panel === "settle" || panel === "stats"
      ? panel
      : null;

  const topChromeActions = (
    <GlassSurface style={styles.topGlassGroup}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="首頁"
        onPress={() => router.replace("/")}
        style={({ pressed }) => [styles.topGlassItem, pressed && { opacity: 0.75 }]}
      >
        <Home size={16} color={palette.primary} aria-hidden />
        <ThemedText numberOfLines={1} style={styles.topGlassText}>
          首頁
        </ThemedText>
      </Pressable>
      <View style={styles.topGlassDivider} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tvConnected || tvLanConnected ? "電視投放中" : "電視投放"}
        onPress={() => setTvOpen(true)}
        style={({ pressed }) => [styles.topGlassItem, pressed && { opacity: 0.75 }]}
      >
        <Tv
          size={16}
          color={tvConnected || tvLanConnected ? palette.positive : palette.primary}
          aria-hidden
        />
        <ThemedText
          numberOfLines={1}
          style={[
            styles.topGlassText,
            (tvConnected || tvLanConnected) && { color: palette.positive },
          ]}
        >
          {tvConnected || tvLanConnected ? "投放中" : "電視"}
        </ThemedText>
      </Pressable>
      <View style={styles.topGlassDivider} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="更多"
        onPress={() => setMore(true)}
        style={({ pressed }) => [styles.topGlassItem, pressed && { opacity: 0.75 }]}
      >
        <Ellipsis size={16} color={palette.primary} aria-hidden />
        <ThemedText numberOfLines={1} style={styles.topGlassText}>
          更多
        </ThemedText>
      </Pressable>
    </GlassSurface>
  );

  function renderCompass(
    w: number,
    h: number,
    maxW: number,
    wrapStage = false,
  ) {
    if (!session) return null;
    const avatarSize = Math.max(24, Math.min(44, Math.round(w * 0.26)));
    const inner = (
      <View style={[styles.compass, { maxWidth: maxW }]}>
        <View style={styles.compassEnd}>
          <View style={{ width: w, height: h }}>{compassCard("north", avatarSize)}</View>
        </View>
        <View style={styles.compassMiddle}>
          <View style={{ width: w, height: h }}>{compassCard("west", avatarSize)}</View>
          <View style={styles.tableCenter}>
            {session.rules.trackDealer ? (
              <>
                <ThemedText style={styles.centerWind}>
                  {formatWind(session.roundWind, session.seatWind)}
                </ThemedText>
                <GlassSurface style={styles.centerWindsGlass}>
                  {COMPASS_WINDS.map(([wind, label]) => (
                    <View
                      key={wind}
                      style={[
                        styles.centerWindChip,
                        session.seatWind === wind && { backgroundColor: palette.primary },
                      ]}
                    >
                      <ThemedText
                        type="small"
                        style={{
                          fontWeight: "700",
                          color: session.seatWind === wind ? "#FFFFFF" : palette.muted,
                        }}
                      >
                        {label}
                      </ThemedText>
                    </View>
                  ))}
                </GlassSurface>
              </>
            ) : null}
            {session.rules.jackpotEnabled ? (
              panel === null && seated.size > 0 ? (
                <Choice
                  label={`彩池 ${formatBalance(session.pool)}`}
                  onPress={() => setPanel("pool")}
                  selected={false}
                  style={styles.centerChoice}
                />
              ) : (
                <ThemedText type="small">
                  {`彩池 ${formatBalance(session.pool)}`}
                </ThemedText>
              )
            ) : null}
          </View>
          <View style={{ width: w, height: h }}>{compassCard("east", avatarSize)}</View>
        </View>
        <View style={styles.compassEnd}>
          <View style={{ width: w, height: h }}>{compassCard("south", avatarSize)}</View>
        </View>
      </View>
    );
    if (!wrapStage) return inner;
    return (
      <View style={styles.phoneCompassStage}>
        <CompassTableGraphic
          seatWind={session.seatWind}
          trackDealer={session.rules.trackDealer}
        />
        {inner}
      </View>
    );
  }

  return (
    <ThemedView style={styles.screen}>
      <AmbientBackdrop variant="table" />
      <Stack.Screen options={{ headerShown: false }} />
      {savedNotice ? (
        <GlassSurface tintColor={palette.positiveTint} style={styles.noticeBar}>
          <ThemedText accessibilityLiveRegion="polite" style={styles.noticeText}>
            {savedNotice}
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="關閉"
            hitSlop={8}
            onPress={() => setSavedNotice(null)}
          >
            <X color={palette.positive} size={18} aria-hidden />
          </Pressable>
        </GlassSurface>
      ) : null}

      {session && isWideLandscape ? (
        <View style={styles.ipadTopBar}>
          <View style={styles.ipadTopLeft}>
            <ThemedText
              type="title"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {activeTitle}
            </ThemedText>
            <View style={styles.ipadMetaRow}>
              <View
                style={[
                  styles.ipadStatusDot,
                  {
                    backgroundColor:
                      session.status === "playing"
                        ? palette.positive
                        : session.status === "paused"
                          ? palette.orange
                          : palette.muted,
                  },
                ]}
              />
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {`${formatStartDate(session.startedAt)} · 第 ${session.handCount} 手 · ${sessionStatusLabel(session.status)}`}
              </ThemedText>
            </View>
          </View>
          <SessionTabBar
            tabs={SESSION_TABS}
            activeKey={activeTabKey}
            variant="top"
            onSelect={setPanel}
          />
          <View style={styles.ipadTopRight}>{topChromeActions}</View>
        </View>
      ) : null}

      {session && isWideLandscape && showTable ? (
        <View
          style={[styles.ipadStageWrap, { paddingBottom: Math.max(16, insets.bottom) }]}
        >
          <View style={styles.ipadStageRow}>
            <View style={styles.ipadCompassStage}>
              <CompassTableGraphic
                seatWind={session.seatWind}
                trackDealer={session.rules.trackDealer}
              />
              {session.pendingRules ? (
                <ThemedText
                  accessibilityLanguage={APP_LOCALE}
                  type="small"
                  style={{ color: palette.primary, fontWeight: "600" }}
                >
                  {`下一手 ${session.pendingRules.name}`}
                </ThemedText>
              ) : null}
              {renderCompass(ipadTileWidth, ipadTileHeight, ipadCompassMaxWidth)}
            </View>
            <View style={[styles.ipadRightRail, { width: ipadRailWidth }]}>
              <View style={styles.ipadRailCard}>
                <View style={styles.ipadRailHeaderRow}>
                  {session.rules.trackDealer ? (
                    <View style={styles.ipadRulePill}>
                      <ThemedText type="smallBold" style={{ color: palette.primary }}>
                        {formatWind(session.roundWind, session.seatWind)}
                      </ThemedText>
                    </View>
                  ) : (
                    <ThemedText style={styles.ipadCardHeading}>本手操作</ThemedText>
                  )}
                  <View style={styles.ipadHandPill}>
                    <ThemedText type="smallBold" style={{ color: palette.muted, fontVariant: ["tabular-nums"] }}>
                      {`第 ${session.handCount} 手`}
                    </ThemedText>
                  </View>
                </View>
                {session.status === "playing" ? (
                  <>
                    <Action
                      label="食糊記分"
                      primary
                      icon={Plus}
                      onPress={() => {
                        setSavedNotice(null);
                        setPanel("win");
                      }}
                      style={{ minHeight: 58 }}
                    />
                    <View style={styles.decision}>
                      <Action
                        label="流局"
                        onPress={() => setPanel("draw")}
                        style={styles.half}
                      />
                      <Action
                        label="還原"
                        icon={Undo2}
                        disabled={!session.ledger.length}
                        onPress={() => setPanel("undo")}
                        style={styles.half}
                      />
                    </View>
                  </>
                ) : session.status === "paused" ? (
                  <Action
                    label="繼續牌局"
                    primary
                    onPress={() => void persist(resumeSession(session))}
                  />
                ) : (
                  <ThemedText themeColor="textSecondary">
                    {`此牌局狀態：${sessionStatusLabel(session.status)}`}
                  </ThemedText>
                )}
              </View>

              <View style={styles.ipadRailCard}>
                <ThemedText style={styles.ipadCardHeading}>牌桌控制</ThemedText>
                <View style={styles.ipadControlGrid}>
                  <Action
                    label="換人"
                    onPress={() => setPanel("swap")}
                    style={styles.ipadGridButton}
                  />
                  {session.rules.trackDealer ? (
                    <Action
                      label="莊家設定"
                      onPress={() => setPanel("dealer")}
                      style={styles.ipadGridButton}
                    />
                  ) : null}
                  <Action
                    label="新牌局"
                    onPress={() => setPanel("fresh")}
                    style={styles.ipadGridButton}
                  />
                  <Action
                    label={reserves.length > 0 ? `未入座 (${reserves.length})` : "未入座"}
                    onPress={() => setReservesOpen(true)}
                    style={styles.ipadGridButton}
                  />
                </View>
              </View>

              <View style={styles.ipadRailCard}>
                <View style={styles.heading}>
                  <View style={styles.ipadRulePill}>
                    <ThemedText type="smallBold" style={{ color: palette.primary }}>
                      {session.rules.name}
                    </ThemedText>
                  </View>
                  {session.title ? (
                    <ThemedText
                      type="small"
                      themeColor="textSecondary"
                      numberOfLines={1}
                      style={{ flexShrink: 1 }}
                    >
                      {session.title}
                    </ThemedText>
                  ) : null}
                </View>
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                  {latestLedger ? `最近：${latestLedger.label}` : "尚未有記分記錄"}
                </ThemedText>
                <View style={styles.decision}>
                  <Action
                    label="擲骰"
                    icon={Dices}
                    onPress={() => setPanel("dice")}
                    style={styles.half}
                  />
                  <Action
                    label="分享賽果"
                    icon={Share2}
                    onPress={() => setShareOpen(true)}
                    style={styles.half}
                  />
                </View>
              </View>
            </View>
          </View>
        </View>
      ) : null}

      {session && panel === "ledger" ? (
        <View
          style={[
            styles.ledgerShell,
            isWideLandscape && styles.ledgerShellLandscape,
            { paddingBottom: (isWideLandscape ? 20 : 88) + insets.bottom },
          ]}
        >
          {!isWideLandscape ? (
            <>
              <View style={styles.heading}>
                <GlassBackButton label="牌桌" onPress={() => setPanel(null)} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <ThemedText
                    type="title"
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}
                  >
                    {activeTitle}
                  </ThemedText>
                </View>
                <GlassPillButton
                  label="首頁"
                  icon={Home}
                  onPress={() => router.replace("/")}
                />
              </View>
              <View style={styles.ledgerIntro}>
                <ThemedText themeColor="textSecondary">
                  按手次顯示各人事件與分數變化
                </ThemedText>
                <History size={24} color={palette.primary} aria-hidden />
              </View>
              <LedgerControls
                mode={emphasis}
                reverse={direction === "reverse"}
                onMode={setEmphasis}
                onReverse={(next) => setDirection(next ? "reverse" : "forward")}
              />
            </>
          ) : (
            <View style={styles.ledgerToolbarLandscape}>
              <ThemedText themeColor="textSecondary">
                按手次顯示各人事件與分數變化
              </ThemedText>
              <View style={styles.ledgerControlsLandscape}>
                <LedgerControls
                  mode={emphasis}
                  reverse={direction === "reverse"}
                  onMode={setEmphasis}
                  onReverse={(next) => setDirection(next ? "reverse" : "forward")}
                />
              </View>
            </View>
          )}
          <LedgerTable
            session={session}
            mode={emphasis}
            reverse={direction === "reverse"}
            fillViewport
          />
        </View>
      ) : null}

      {session && panel !== "ledger" && (!isWideLandscape || !showTable) ? (
        <ScrollView
          ref={scroll}
          bounces={!isWideLandscape && (!showTable || needsTableScroll)}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          scrollEnabled={isWideLandscape || !showTable || needsTableScroll}
          scrollEventThrottle={16}
          onScroll={(event) => {
            if (showTable || isWideLandscape) return;
            const y = event.nativeEvent.contentOffset.y;
            const delta = y - lastScrollY.current;
            lastScrollY.current = y;
            if ((y <= 16 || delta < -10) && barMinimized) {
              if (!reduceMotion) {
                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
              }
              setBarMinimized(false);
            } else if (y > 40 && delta > 10 && !barMinimized) {
              if (!reduceMotion) {
                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
              }
              setBarMinimized(true);
            }
          }}
          style={styles.tableScroll}
          contentContainerStyle={
            showTable
              ? [styles.tableContent, { paddingBottom: needsTableScroll ? 16 : 8 }]
              : [
                  styles.content,
                  isWideLandscape && styles.contentLandscape,
                  {
                    paddingTop: isWideLandscape ? 8 : 20,
                    paddingBottom: (isWideLandscape ? 32 : 112) + insets.bottom,
                  },
                ]
          }
        >
          {!isWideLandscape ? (
            <View style={styles.heading}>
              {showTable ? (
                <>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <ThemedText
                      type="title"
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.7}
                      style={styles.phoneTableTitle}
                    >
                      現時牌局
                    </ThemedText>
                  </View>
                  {topChromeActions}
                </>
              ) : (
                <>
                  <GlassBackButton label="牌桌" onPress={() => setPanel(null)} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <ThemedText
                      type="title"
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.7}
                    >
                      {activeTitle}
                    </ThemedText>
                  </View>
                  <GlassPillButton
                    label="首頁"
                    icon={Home}
                    onPress={() => router.replace("/")}
                  />
                </>
              )}
            </View>
          ) : null}
          {!isWideLandscape && showTable ? (
            <>
              <View style={styles.tableShortcuts}>
                <Action
                  label="換人"
                  onPress={() => setPanel("swap")}
                  style={styles.tableShortcut}
                />
                {session.rules.trackDealer ? (
                  <Action
                    label="莊家設定"
                    onPress={() => setPanel("dealer")}
                    style={styles.tableShortcut}
                  />
                ) : null}
                <Action
                  label="新牌局"
                  onPress={() => setPanel("fresh")}
                  style={styles.tableShortcut}
                />
                <Action
                  label="未入座"
                  onPress={() => setReservesOpen(true)}
                  style={styles.tableShortcut}
                />
              </View>
              <ThemedText type="small" themeColor="textSecondary">
                {`${formatStartDate(session.startedAt)} · 第 ${session.handCount} 手 · ${sessionStatusLabel(session.status)}`}
              </ThemedText>
            </>
          ) : null}
          {!isWideLandscape && (panel === null || panel === "draw" || panel === "undo") ? (
            <>
              {session.pendingRules ? (
                <ThemedText accessibilityLanguage={APP_LOCALE} type="small">
                  {`下一手 ${session.pendingRules.name}`}
                </ThemedText>
              ) : null}
              {renderCompass(tileWidth, tileHeight, compassMaxWidth, true)}
              {session.status === "paused" ? (
                <Action
                  label="繼續牌局"
                  primary
                  onPress={() => void persist(resumeSession(session))}
                />
              ) : session.status !== "playing" ? (
                <ThemedText>
                  {`此牌局狀態：${sessionStatusLabel(session.status)}`}
                </ThemedText>
              ) : null}
            </>
          ) : null}
          {panel === "settle" ? (
            <SettlementSummary session={session} onPool={() => setPanel("split")} />
          ) : null}
          {panel === "stats" ? <StatisticsSummary session={session} /> : null}
        </ScrollView>
      ) : null}

      {(() => {
        if (!session) return null;
        let popupKey: string | null = null;
        let onClosePopup = () => setPanel(null);
        let popupBody: ReactNode = null;

        if (more) {
          popupKey = "more";
          onClosePopup = () => setMore(false);
          popupBody = (
            <ToolsPopup
              session={session}
              isWideLandscape={isWideLandscape}
              onSelectPanel={setPanel}
              onRedo={() => {
                setMore(false);
                void persist(redoLatest(session));
              }}
              onShare={() => {
                setMore(false);
                setShareOpen(true);
              }}
              onTvShare={() => {
                setMore(false);
                setTvOpen(true);
              }}
              onClose={() => setMore(false)}
            />
          );
        } else if (tvOpen) {
          popupKey = "tv";
          onClosePopup = () => setTvOpen(false);
          popupBody = <TvSharePopup onClose={() => setTvOpen(false)} />;
        } else if (shareOpen) {
          popupKey = "share";
          onClosePopup = () => setShareOpen(false);
          popupBody = (
            <ShareResults session={session} onClose={() => setShareOpen(false)} />
          );
        } else if (reservesOpen) {
          popupKey = "reserves";
          onClosePopup = () => setReservesOpen(false);
          popupBody = (
            <>
              <ThemedText type="subtitle">未入座玩家</ThemedText>
              {reserves.length > 0 ? (
                reserves.map((player) => {
                  const sign = scoreSign(player.balance);
                  return (
                    <View
                      key={player.id}
                      accessible
                      accessibilityLabel={`${player.name}，未入座，累積分數 ${formatBalance(player.balance)}`}
                      style={styles.reserveCard}
                    >
                      <PlayerAvatar avatar={player.avatar} size={32} />
                      <ThemedText style={{ flex: 1, fontWeight: "700" }}>
                        {player.name}
                      </ThemedText>
                      <ThemedText
                        style={{
                          fontWeight: "700",
                          color: balanceColor(sign, palette.ink, palette),
                        }}
                      >
                        {formatBalance(player.balance)}
                      </ThemedText>
                    </View>
                  );
                })
              ) : (
                <ThemedText type="small" themeColor="textSecondary">
                  未有未入座玩家。
                </ThemedText>
              )}
              <Action label="關閉" onPress={() => setReservesOpen(false)} />
            </>
          );
        } else if (panel === "win") {
          popupKey = "win";
          popupBody = (
            <WinPopup
              session={session}
              isWideLandscape={isWideLandscape}
              onCommit={async (next, notice) => {
                setPanel(null);
                if (notice) setSavedNotice(notice);
                tvBroadcastLatestHand(next);
                await persist(next);
              }}
              onClose={() => setPanel(null)}
            />
          );
        } else if (panel === "pool") {
          popupKey = "pool";
          popupBody = (
            <View style={styles.panel}>
              <ThemedText accessibilityLanguage={APP_LOCALE}>請選擇</ThemedText>
              <Choice label="平分彩池" onPress={() => setPanel("split")} selected={false} />
              <Choice label="取消" onPress={() => setPanel(null)} selected={false} />
            </View>
          );
        } else if (panel === "split") {
          popupKey = "split";
          popupBody = (
            <SplitPoolPopup
              session={session}
              onPersist={persistAndClose}
              onClose={() => setPanel(null)}
            />
          );
        } else if (panel === "rules") {
          popupKey = "rules";
          popupBody = (
            <RulesPopup
              session={session}
              isWideLandscape={isWideLandscape}
              onChangeNextRules={() => {
                setPanel(null);
                router.push("/rules");
              }}
              onClose={() => setPanel(null)}
            />
          );
        } else if (panel === "adjust") {
          popupKey = "adjust";
          popupBody = (
            <AdjustPopup
              session={session}
              isWideLandscape={isWideLandscape}
              onPersist={persistAndClose}
              onClose={() => setPanel(null)}
            />
          );
        } else if (panel === "dice") {
          popupKey = "dice";
          popupBody = (
            <DiceRoller
              onClose={() => setPanel(null)}
              onRollEvent={tvBroadcastDice}
            />
          );
        } else if (panel === "swap") {
          popupKey = "swap";
          popupBody = (
            <SwapPopup
              session={session}
              reserves={reserves}
              isWideLandscape={isWideLandscape}
              onPersist={persistAndClose}
              onClose={() => setPanel(null)}
            />
          );
        } else if (panel === "roster") {
          popupKey = "roster";
          popupBody = (
            <RosterPopup
              session={session}
              isWideLandscape={isWideLandscape}
              onPersist={persist}
              onClose={() => setPanel(null)}
            />
          );
        } else if (panel === "dealer") {
          popupKey = "dealer";
          popupBody = (
            <DealerPopup
              session={session}
              isWideLandscape={isWideLandscape}
              onPersist={persistAndClose}
              onClose={() => setPanel(null)}
            />
          );
        } else if (panel === "life") {
          popupKey = "life";
          popupBody = (
            <LifePopup
              session={session}
              isWideLandscape={isWideLandscape}
              onPersist={persistAndClose}
              onArchive={archiveAndLeave}
              onClose={() => setPanel(null)}
            />
          );
        } else if (panel === "revise") {
          popupKey = "revise";
          popupBody = (
            <RevisePopup
              session={session}
              isWideLandscape={isWideLandscape}
              onPersist={persistAndClose}
              onClose={() => setPanel(null)}
            />
          );
        } else if (panel === "fresh") {
          popupKey = "fresh";
          popupBody = (
            <FreshPopup
              session={session}
              onConfirmFresh={confirmFresh}
              onOpenSplit={() => setPanel("split")}
              onClose={() => setPanel(null)}
            />
          );
        } else if (panel === "draw") {
          popupKey = "draw";
          popupBody = (
            <>
              <ThemedText type="subtitle">確認這手流局？</ThemedText>
              <ThemedText>
                {session.rules.passDealerOnDraw ? "流局後會過莊。" : "流局後會留莊。"}
              </ThemedText>
              <View style={styles.decision}>
                <Action label="取消" onPress={() => setPanel(null)} style={styles.half} />
                <Action
                  label="確認流局"
                  primary
                  onPress={() => {
                    const next = recordDraw(session);
                    tvBroadcastLatestHand(next);
                    void persistAndClose(next);
                  }}
                  style={styles.half}
                />
              </View>
            </>
          );
        } else if (panel === "undo") {
          popupKey = "undo";
          popupBody = (
            <>
              <ThemedText type="subtitle">還原上一筆？</ThemedText>
              <ThemedText>分數、彩池及牌局進度會回到上一筆記錄之前。</ThemedText>
              <View style={styles.decision}>
                <Action label="取消" onPress={() => setPanel(null)} style={styles.half} />
                <Action
                  label="確定還原"
                  primary
                  onPress={() => void persistAndClose(undoLatest(session))}
                  disabled={!session.ledger.length}
                  style={styles.half}
                />
              </View>
            </>
          );
        }

        if (!popupKey) return null;
        return (
          <Popup
            contentKey={popupKey}
            wide={WIDE_POPUP_KEYS.has(popupKey)}
            reduceMotion={reduceMotion}
            onClose={onClosePopup}
          >
            {popupBody}
          </Popup>
        );
      })()}

      {session && !isWideLandscape && showTable && session.status === "playing" ? (
        <View
          style={[
            styles.handActions,
            { paddingBottom: 84 + Math.max(10, insets.bottom) },
          ]}
        >
          <Action
            label="食糊記分"
            primary
            icon={Plus}
            onPress={() => {
              setSavedNotice(null);
              setPanel("win");
            }}
            style={styles.handActionWide}
          />
          <Action
            label="流局"
            onPress={() => setPanel("draw")}
            style={styles.handAction}
          />
          <Action
            label="還原"
            icon={Undo2}
            disabled={!session.ledger.length}
            onPress={() => setPanel("undo")}
            style={styles.handAction}
          />
        </View>
      ) : null}
      {!isWideLandscape ? (
        <SessionFloatingTabs
          panel={panel}
          showTable={showTable}
          minimized={barMinimized && !showTable}
          bottomInset={Math.max(10, insets.bottom)}
          onSelect={setPanel}
          onExpand={() => {
            if (!reduceMotion) {
              LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            }
            setBarMinimized(false);
          }}
        />
      ) : null}
    </ThemedView>
  );
}

function SessionFloatingTabs({
  panel,
  showTable,
  minimized,
  bottomInset,
  onSelect,
  onExpand,
}: {
  panel: Panel;
  showTable: boolean;
  minimized: boolean;
  bottomInset: number;
  onSelect: (next: Panel) => void;
  onExpand: () => void;
}) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const activeTab =
    SESSION_TABS.find((tab) => (showTable ? tab.key === null : tab.key === panel)) ??
    SESSION_TABS[0];

  return (
    <View
      pointerEvents="box-none"
      style={[styles.floatingTabWrap, { bottom: bottomInset }]}
    >
      {minimized ? (
        <GlassSurface isInteractive style={styles.minimizedTabPill}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`展開分頁列，現為${activeTab.label}`}
            onPress={onExpand}
            style={({ pressed }) => [
              styles.minimizedTabButton,
              pressed && { opacity: 0.75 },
            ]}
          >
            <activeTab.icon size={20} color={palette.primary} aria-hidden />
            <ThemedText style={styles.minimizedTabText}>{activeTab.label}</ThemedText>
          </Pressable>
        </GlassSurface>
      ) : (
        <SessionTabBar
          tabs={SESSION_TABS}
          activeKey={activeTab.key}
          variant="bottom"
          onSelect={onSelect}
        />
      )}
    </View>
  );
}

const createStyles = (palette: AppPalette, isDark: boolean) =>
  StyleSheet.create({
    screen: { flex: 1 },
    topGlassGroup: {
      flexDirection: "row",
      alignItems: "center",
      borderRadius: 999,
      paddingHorizontal: 4,
    },
    topGlassItem: {
      minHeight: 44,
      minWidth: 44,
      paddingHorizontal: 9,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      borderRadius: 999,
    },
    topGlassDivider: {
      width: StyleSheet.hairlineWidth,
      height: 20,
      backgroundColor: palette.line,
    },
    topGlassText: {
      fontSize: 14,
      lineHeight: 18,
      fontWeight: "600",
      color: palette.ink,
    },
    tableScroll: { flex: 1 },
    tableContent: {
      flexGrow: 1,
      width: "100%",
      maxWidth: 720,
      alignSelf: "center",
      paddingTop: 4,
      paddingBottom: 8,
      paddingHorizontal: 16,
      gap: 8,
    },
    tableShortcuts: { flexDirection: "row", alignItems: "stretch", gap: 6 },
    tableShortcut: { flex: 1, paddingHorizontal: 6 },
    content: {
      width: "100%",
      maxWidth: 720,
      alignSelf: "center",
      padding: 20,
      gap: 16,
      paddingBottom: 32,
    },
    contentLandscape: { maxWidth: 1080, paddingHorizontal: 24 },
    ipadTopBar: {
      width: "100%",
      maxWidth: 1120,
      alignSelf: "center",
      paddingHorizontal: 24,
      paddingTop: 4,
      paddingBottom: 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 16,
    },
    ipadTopLeft: { flex: 1, minWidth: 0, gap: 2 },
    ipadMetaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
    ipadStatusDot: { width: 7, height: 7, borderRadius: 4 },
    ipadTopRight: { flex: 1, alignItems: "flex-end" },
    ipadStageWrap: {
      flex: 1,
      width: "100%",
      maxWidth: 1120,
      alignSelf: "center",
      paddingHorizontal: 24,
    },
    ipadStageRow: { flex: 1, flexDirection: "row", alignItems: "stretch", gap: 20 },
    ipadCompassStage: {
      flex: 1.45,
      position: "relative",
      overflow: "hidden",
      backgroundColor: palette.stageBg,
      borderRadius: 28,
      borderCurve: "continuous",
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.cardBorder,
      borderTopColor: palette.cardSpecular,
      padding: 20,
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    },
    phoneCompassStage: {
      position: "relative",
      overflow: "hidden",
      backgroundColor: palette.stageBg,
      borderRadius: 26,
      borderCurve: "continuous",
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.cardBorder,
      borderTopColor: palette.cardSpecular,
      padding: 10,
      width: "100%",
      alignSelf: "center",
    },
    ipadRightRail: { justifyContent: "center", gap: 14 },
    ipadRailCard: {
      backgroundColor: palette.surface,
      borderRadius: 24,
      borderCurve: "continuous",
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.cardBorder,
      borderTopColor: palette.cardSpecular,
      boxShadow: `0 4px 16px ${palette.shadow}`,
      padding: 16,
      gap: 12,
    },
    ipadRailHeaderRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    ipadHandPill: {
      backgroundColor: palette.grouped,
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: 999,
    },
    ipadCardHeading: {
      fontSize: 13,
      lineHeight: 18,
      fontWeight: "600",
      color: palette.muted,
    },
    ipadControlGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    ipadGridButton: { width: "48%", flexGrow: 1 },
    ipadRulePill: {
      backgroundColor: palette.selected,
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: 999,
    },
    ledgerShell: {
      flex: 1,
      width: "100%",
      maxWidth: 720,
      alignSelf: "center",
      paddingHorizontal: 20,
      paddingTop: 12,
      gap: 12,
    },
    ledgerShellLandscape: { maxWidth: 1120, paddingHorizontal: 24, paddingTop: 4 },
    ledgerToolbarLandscape: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 16,
    },
    ledgerControlsLandscape: { flex: 1, maxWidth: 460 },
    ledgerIntro: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 12,
    },
    decision: { flexDirection: "row", alignItems: "stretch", gap: 12 },
    half: { flex: 1 },
    handActions: {
      flexDirection: "row",
      alignItems: "stretch",
      gap: 12,
      width: "100%",
      maxWidth: 720,
      alignSelf: "center",
      paddingHorizontal: 16,
      paddingBottom: 8,
    },
    handActionWide: { flex: 2, minHeight: 56 },
    handAction: { flex: 1, minHeight: 56, paddingHorizontal: 8 },
    panel: {
      gap: 14,
      padding: 18,
      borderRadius: 22,
      borderCurve: "continuous",
      backgroundColor: palette.modalCard,
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.modalCardBorder,
      boxShadow: `0 1px 4px ${palette.shadow}`,
    },
    heading: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    phoneTableTitle: {
      fontSize: 28,
      lineHeight: 34,
    },
    compass: { width: "100%", alignSelf: "center", gap: 12 },
    compassEnd: { alignItems: "center" },
    compassMiddle: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    tableCenter: {
      flex: 1,
      marginHorizontal: 8,
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
    },
    centerWind: {
      fontSize: 16,
      lineHeight: 24,
      fontWeight: "700",
      color: palette.ink,
      textAlign: "center",
    },
    centerChoice: { minHeight: 32, paddingVertical: 2, paddingHorizontal: 8 },
    centerWindsGlass: {
      flexDirection: "row",
      gap: 2,
      padding: 3,
      borderRadius: 999,
    },
    centerWindChip: {
      minWidth: 26,
      alignItems: "center",
      paddingVertical: 2,
      paddingHorizontal: 5,
      borderRadius: 999,
    },
    compassCard: {
      width: "100%",
      height: "100%",
      flexGrow: 0,
      padding: 6,
      gap: 2,
      borderRadius: 22,
      borderCurve: "continuous",
      boxShadow: `0 4px 16px ${palette.shadow}`,
      alignItems: "center",
      justifyContent: "center",
    },
    compassDealer: {
      backgroundColor: palette.dealerSurface,
      borderWidth: 2,
      borderColor: palette.dealerBorder,
      boxShadow: `0 6px 20px ${palette.dealerShadow}`,
    },
    compassCenter: { textAlign: "center", alignSelf: "stretch" },
    compassBadge: { position: "absolute", top: 6, right: 6 },
    compassName: { fontSize: 15, lineHeight: 20, fontWeight: "700" },
    compassScore: { fontSize: 26, lineHeight: 30 },
    reserveCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: 16,
      padding: 16,
      borderRadius: 18,
      borderCurve: "continuous",
      backgroundColor: palette.modalCard,
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.modalCardBorder,
      boxShadow: `0 1px 4px ${palette.shadow}`,
    },
    scoreCard: {
      width: "47%",
      flexGrow: 1,
      borderRadius: 22,
      borderCurve: "continuous",
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.cardBorder,
      borderTopColor: palette.cardSpecular,
      padding: 10,
      gap: 4,
      backgroundColor: palette.surface,
      boxShadow: `0 4px 16px ${palette.shadow}`,
    },
    noticeBar: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      marginHorizontal: 16,
      marginTop: 4,
      paddingVertical: 12,
      paddingLeft: 16,
      paddingRight: 12,
      borderRadius: 999,
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.positiveBorder,
    },
    noticeText: { flex: 1, color: palette.positive, fontWeight: "600" },
    score: {
      fontSize: 36,
      lineHeight: 44,
      fontWeight: "700",
      fontVariant: ["tabular-nums"],
    },
    badge: {
      backgroundColor: palette.orangeTint,
      color: palette.orangeText,
      fontWeight: "700",
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 999,
      overflow: "hidden",
    },
    floatingTabWrap: {
      position: "absolute",
      left: 16,
      right: 16,
      alignItems: "center",
    },
    minimizedTabPill: { borderRadius: 999 },
    minimizedTabButton: {
      minHeight: 48,
      paddingHorizontal: 18,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      borderRadius: 999,
    },
    minimizedTabText: {
      fontSize: 15,
      lineHeight: 20,
      fontWeight: "700",
      color: palette.primary,
    },
  });
