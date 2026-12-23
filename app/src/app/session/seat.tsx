import { Action } from "@/components/table-ui";
import { router, Stack, useFocusEffect, type Href } from "expo-router";
import { Settings2 } from "@/components/icons";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";

import { AmbientBackdrop } from "@/components/apple-graphics";
import { GlassPillButton, GlassSurface } from "@/components/glass-surface";
import { PlayerAvatar, PlayerLogoPicker } from "@/components/player-avatar";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import {
  defaultPlayerLogo,
  isPlayerLogoId,
  nextUnusedPlayerLogo,
  type PlayerLogoId,
} from "@/constants/player-logos";
import { Spacing, type AppPalette } from "@/constants/theme";
import { useIPadLayout } from "@/hooks/use-ipad-layout";
import { useTheme } from "@/hooks/use-theme";
import { APP_LOCALE } from "@/locale";
import { useAppTheme, useThemedStyles } from "@/theme/app-theme-context";
import { useRuleRepository } from "@/rules/repository";
import type { RuleSetup } from "@/rules/types";
import {
  clearRoster,
  peekRoster,
  type StagedRoster,
} from "@/session/pending-roster";
import { useSessionRepository } from "@/session/repository";
import { missingHighFans } from "@/rules/setup";
import {
  canStart,
  claimOutbound,
  namedPlayer,
  seatCount,
  sessionFromRoster,
  startSession,
} from "@/session/session";

const SEAT_WINDS = ["東", "南", "西", "北"] as const;

export default function SeatScreen() {
  const theme = useTheme();
  const { palette } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const { isWideLandscape } = useIPadLayout();
  const rulesRepo = useRuleRepository();
  const sessions = useSessionRepository();
  const [rules, setRules] = useState<RuleSetup | null>(null);
  const [roster, setRoster] = useState<StagedRoster | null>(null);
  const [names, setNames] = useState<string[]>([]);
  const [avatars, setAvatars] = useState<PlayerLogoId[]>([]);
  const [chosen, setChosen] = useState<string[]>([]);
  const [extraNames, setExtraNames] = useState<string[]>([]);
  const [extraAvatars, setExtraAvatars] = useState<PlayerLogoId[]>([]);
  const [openPicker, setOpenPicker] = useState<number | null>(null);
  const [dealerIndex, setDealerIndex] = useState(0);

  const count = rules ? seatCount(rules) : 0;
  const matching = roster !== null && roster.seatedIds.length === count;
  if (!roster && rules && names.length !== count) {
    setNames(Array.from({ length: count }, () => ""));
    setAvatars(Array.from({ length: count }, (_, index) => defaultPlayerLogo(index)));
    setOpenPicker(null);
  }
  if (matching && roster && names.length !== count) {
    const used = roster.players
      .filter((player) => !roster.seatedIds.includes(player.id))
      .map((player) => player.avatar);
    setNames(
      roster.seatedIds.map(
        (id) => roster.players.find((player) => player.id === id)?.name ?? "",
      ),
    );
    setAvatars(
      roster.seatedIds.map((id) => {
        const existing = roster.players.find((player) => player.id === id)?.avatar;
        const picked =
          existing && isPlayerLogoId(existing) && !used.includes(existing)
            ? existing
            : nextUnusedPlayerLogo(used);
        used.push(picked);
        return picked;
      }),
    );
    setOpenPicker(null);
    setDealerIndex(0);
  }
  const openSeats = Math.max(0, count - chosen.length);
  if (roster && !matching && extraNames.length !== openSeats) {
    const used = roster.players.map((player) => player.avatar);
    const nextAvatars: PlayerLogoId[] = [];
    for (let i = 0; i < openSeats; i += 1) {
      const preserved = extraAvatars[i];
      const pick = preserved && !used.includes(preserved) ? preserved : nextUnusedPlayerLogo(used);
      nextAvatars.push(pick);
      used.push(pick);
    }
    setExtraNames(
      Array.from({ length: openSeats }, (_, index) => extraNames[index] ?? ""),
    );
    setExtraAvatars(nextAvatars);
    setOpenPicker(null);
  }

  useFocusEffect(
    useCallback(() => {
      let live = true;
      Promise.all([rulesRepo.getActive(), sessions.getOpen()]).then(
        ([active, open]) => {
          if (!live) return;
          if (open) {
            router.replace("/session" as Href);
            return;
          }
          if (!active) {
            router.replace("/rules" as Href);
            return;
          }
          setRules(active);
          setRoster(peekRoster());
        },
      );
      return () => {
        live = false;
      };
    }, [rulesRepo, sessions]),
  );

  async function start() {
    if (!rules) return;
    const startedAt = new Date().toISOString();
    if (roster && matching) {
      const players = roster.players.map((player) => {
        const seat = roster.seatedIds.indexOf(player.id);
        return seat >= 0
          ? {
              ...player,
              name: names[seat]?.trim() ?? player.name,
              avatar: avatars[seat] ?? player.avatar,
            }
          : player;
      });
      if (players.some((player) => player.name.trim() === "")) return;
      const session = sessionFromRoster({
        rules,
        players,
        seatPlayerIds: roster.seatedIds,
        dealerIndex: rules.trackDealer ? dealerIndex : null,
        startedAt,
      });
      clearRoster();
      await openClaimed(session);
      return;
    }
    if (roster) {
      const extras = extraNames.map((name) => name.trim());
      if (
        chosen.length + extras.length !== count ||
        extras.some((name) => name === "")
      )
        return;
      const players = [
        ...roster.players,
        ...extras.map((name, index) =>
          namedPlayer(name, roster.players.length + index, extraAvatars[index]),
        ),
      ];
      const session = sessionFromRoster({
        rules,
        players,
        seatPlayerIds: [
          ...chosen,
          ...players.slice(roster.players.length).map((player) => player.id),
        ],
        dealerIndex: rules.trackDealer ? dealerIndex : null,
        startedAt,
      });
      clearRoster();
      await openClaimed(session);
      return;
    }
    if (!canStart(rules, names, dealerIndex)) return;
    const session = startSession({
      rules,
      names,
      avatars,
      dealerIndex: rules.trackDealer ? dealerIndex : null,
      startedAt,
    });
    await openClaimed(session);
  }

  async function openClaimed(session: ReturnType<typeof startSession>) {
    const claimed = claimOutbound(session, await sessions.listArchived());
    await sessions.saveOpen(claimed.session);
    if (claimed.archive) await sessions.saveArchived(claimed.archive);
    router.replace("/session" as Href);
  }

  function toggle(playerId: string) {
    setChosen((current) => {
      if (current.includes(playerId))
        return current.filter((id) => id !== playerId);
      if (current.length >= count) return current;
      return [...current, playerId];
    });
    setDealerIndex(0);
  }

  return (
    <ThemedView style={styles.screen}>
      <AmbientBackdrop variant="subtle" />
      <Stack.Screen options={{ title: "入座" }} />
      {rules ? (
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          keyboardDismissMode="interactive"
          contentContainerStyle={[
            styles.content,
            isWideLandscape && styles.contentLandscape,
          ]}
        >
          <ThemedText type="subtitle">齊人就開枱</ThemedText>
          <ThemedText themeColor="textSecondary">
            輸入玩家名稱、揀選頭像，再揀邊位起莊。
          </ThemedText>
          <View style={styles.ruleRow}>
            <View style={styles.ruleInfo}>
              <ThemedText type="small" themeColor="textSecondary">
                現時玩法
              </ThemedText>
              <View style={styles.ruleBadge}>
                <ThemedText
                  accessibilityLanguage={APP_LOCALE}
                  type="smallBold"
                  style={styles.ruleBadgeText}
                >
                  {rules.name}
                </ThemedText>
              </View>
            </View>
            <GlassPillButton
              label="選擇玩法"
              icon={Settings2}
              onPress={() => router.push("/rules/hong-kong" as Href)}
            />
          </View>
          {missingHighFans(rules).length > 0 ? (
            <ThemedText
              accessibilityLanguage={APP_LOCALE}
              style={{ color: palette.negative }}
            >{`請先填 ${missingHighFans(rules).join("、")} 番嘅食糊分數`}</ThemedText>
          ) : null}
          {roster && !matching ? (
            <ThemedText accessibilityLanguage={APP_LOCALE} themeColor="textSecondary">
              請選出今局入座嘅人。未入座者留作後備。
            </ThemedText>
          ) : null}
          <View style={isWideLandscape ? styles.seatGrid : styles.seatStack}>
            {roster && !matching
              ? roster.players.map((player) => {
                  const seat = chosen.indexOf(player.id);
                  return (
                    <View
                      key={player.id}
                      style={[styles.seat, isWideLandscape && styles.seatGridCard]}
                    >
                      <View style={styles.rosterSeatRow}>
                        <PlayerAvatar avatar={player.avatar} size={36} />
                        <Action
                          label={`入座 ${player.name}`}
                          selected={seat >= 0}
                          onPress={() => toggle(player.id)}
                          style={{ flex: 1 }}
                        />
                      </View>
                      {seat >= 0 && rules.trackDealer ? (
                        <Action
                          label="起莊玩家"
                          selected={dealerIndex === seat}
                          onPress={() => setDealerIndex(seat)}
                        />
                      ) : null}
                    </View>
                  );
                })
              : null}
            {(roster && !matching ? extraNames : names).map((name, index) => {
              const avatarList = roster && !matching ? extraAvatars : avatars;
              const avatar = avatarList[index] ?? defaultPlayerLogo(index);
              const takenAvatars =
                roster && !matching
                  ? [
                      ...roster.players.map((player) => player.avatar),
                      ...extraAvatars.filter((_, itemIndex) => itemIndex !== index),
                    ]
                  : roster && matching
                    ? [
                        ...roster.players
                          .filter((player) => !roster.seatedIds.includes(player.id))
                          .map((player) => player.avatar),
                        ...avatars.filter((_, itemIndex) => itemIndex !== index),
                      ]
                    : avatars.filter((_, itemIndex) => itemIndex !== index);
              return (
                <SeatField
                  avatar={avatar}
                  disabledAvatars={takenAvatars}
                  dealerIndex={dealerIndex}
                  index={roster && !matching ? chosen.length + index : index}
                  key={`${roster && !matching ? "extra" : "seat"}-${index}`}
                  name={name}
                  onDealer={setDealerIndex}
                  onName={(text) => {
                    const source = roster && !matching ? extraNames : names;
                    const next = source.map((item, itemIndex) =>
                      itemIndex === index ? text : item,
                    );
                    if (roster && !matching) setExtraNames(next);
                    else setNames(next);
                  }}
                  onSelectAvatar={(logoId) => {
                    if (takenAvatars.includes(logoId)) return;
                    const next = avatarList.map((item, itemIndex) =>
                      itemIndex === index ? logoId : item,
                    );
                    if (roster && !matching) setExtraAvatars(next);
                    else setAvatars(next);
                    setOpenPicker(null);
                  }}
                  onTogglePicker={() =>
                    setOpenPicker((current) => (current === index ? null : index))
                  }
                  pickerOpen={openPicker === index}
                  showDealer={rules.trackDealer}
                  themeText={theme.text}
                  themeSecondary={theme.textSecondary}
                  gridCard={isWideLandscape}
                />
              );
            })}
          </View>
          <View style={isWideLandscape ? styles.ctaLandscape : undefined}>
            <Action
              label="開始記分"
              primary
              disabled={
                missingHighFans(rules).length > 0 ||
                (roster && !matching
                  ? chosen.length + extraNames.filter((n) => n.trim()).length !==
                    count
                  : names.some((n) => !n.trim()) || names.length !== count)
              }
              onPress={start}
            />
          </View>
        </ScrollView>
      ) : null}
    </ThemedView>
  );
}

function SeatField({
  avatar,
  disabledAvatars,
  name,
  index,
  dealerIndex,
  showDealer,
  pickerOpen,
  onName,
  onDealer,
  onTogglePicker,
  onSelectAvatar,
  themeText,
  themeSecondary,
  gridCard = false,
}: {
  avatar: PlayerLogoId;
  disabledAvatars: readonly string[];
  name: string;
  index: number;
  dealerIndex: number;
  showDealer: boolean;
  pickerOpen: boolean;
  onName: (text: string) => void;
  onDealer: (index: number) => void;
  onTogglePicker: () => void;
  onSelectAvatar: (logoId: PlayerLogoId) => void;
  themeText: string;
  themeSecondary: string;
  gridCard?: boolean;
}) {
  const { palette, isDark } = useAppTheme();
  const styles = useThemedStyles(createStyles);
  const isDealer = showDealer && dealerIndex === index;
  const windLabel = SEAT_WINDS[index];
  return (
    <View style={[styles.seat, gridCard && styles.seatGridCard, isDealer && styles.seatDealer]}>
      <View style={styles.seatHeader}>
        <View style={styles.seatLabelRow}>
          {windLabel ? (
            <View
              style={[
                styles.seatWindBadge,
                {
                  backgroundColor: isDealer ? palette.orangeTint : palette.selected,
                },
              ]}
            >
              <ThemedText
                type="smallBold"
                style={{ color: isDealer ? palette.orangeText : palette.primary }}
              >
                {windLabel}
              </ThemedText>
            </View>
          ) : null}
          <ThemedText
            type="small"
            themeColor="textSecondary"
          >{`座位 ${index + 1}`}</ThemedText>
        </View>
        <Pressable
          accessibilityRole="button"
          hitSlop={6}
          onPress={onTogglePicker}
        >
          <ThemedText type="small" style={styles.pickerHint}>
            {pickerOpen ? "收起頭像" : "揀選頭像"}
          </ThemedText>
        </Pressable>
      </View>
      <View style={styles.inputRow}>
        <GlassSurface
          isInteractive
          elevated={false}
          tintColor={pickerOpen ? palette.selected : undefined}
          fallbackStyle={pickerOpen ? undefined : styles.avatarFallback}
          style={[styles.avatarButton, pickerOpen && styles.avatarButtonActive]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`座位${index + 1}揀選頭像`}
            accessibilityLanguage={APP_LOCALE}
            accessibilityState={{ expanded: pickerOpen }}
            onPress={onTogglePicker}
            style={({ pressed }) => [
              styles.avatarPressable,
              pressed && { opacity: 0.75 },
            ]}
          >
            <PlayerAvatar avatar={avatar} size={42} />
          </Pressable>
        </GlassSurface>
        <TextInput
          accessibilityLabel={`座位${index + 1}玩家名稱`}
          accessibilityLanguage={APP_LOCALE}
          keyboardAppearance={isDark ? "dark" : "light"}
          onChangeText={onName}
          placeholder="玩家名稱"
          placeholderTextColor={themeSecondary}
          style={[styles.input, { flex: 1, color: themeText }]}
          value={name}
        />
      </View>
      {pickerOpen ? (
        <PlayerLogoPicker
          selected={avatar}
          disabledIds={disabledAvatars}
          onSelect={onSelectAvatar}
          compact
        />
      ) : null}
      {showDealer ? (
        <Action
          label="起莊玩家"
          selected={dealerIndex === index}
          onPress={() => onDealer(index)}
        />
      ) : null}
    </View>
  );
}

const createStyles = (palette: AppPalette, isDark: boolean) =>
  StyleSheet.create({
    screen: { flex: 1 },
    content: {
      width: "100%",
      maxWidth: 720,
      alignSelf: "center",
      padding: 20,
      gap: 14,
      paddingBottom: Spacing.six,
    },
    contentLandscape: {
      maxWidth: 1040,
    },
    seatStack: {
      gap: 14,
    },
    seatGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 14,
    },
    seatGridCard: {
      width: "48.8%",
    },
    ctaLandscape: {
      width: "100%",
      maxWidth: 420,
      alignSelf: "center",
      marginTop: 4,
    },
    ruleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      flexWrap: "wrap",
      gap: 10,
    },
    ruleInfo: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      flexShrink: 1,
    },
    ruleBadge: {
      alignSelf: "flex-start",
      backgroundColor: palette.selected,
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderRadius: 999,
    },
    ruleBadgeText: {
      color: palette.primary,
    },
    seat: {
      gap: 12,
      padding: 16,
      borderRadius: 22,
      borderCurve: "continuous",
      backgroundColor: palette.surface,
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.cardBorder,
      borderTopColor: palette.cardSpecular,
      boxShadow: `0 4px 14px ${palette.shadow}`,
    },
    seatDealer: {
      backgroundColor: palette.dealerSurface,
      borderWidth: 1.5,
      borderColor: palette.dealerBorder,
      boxShadow: `0 6px 18px ${palette.dealerShadow}`,
    },
    seatLabelRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    seatWindBadge: {
      width: 24,
      height: 24,
      borderRadius: 999,
      alignItems: "center",
      justifyContent: "center",
    },
    seatHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    pickerHint: {
      color: palette.primary,
      fontWeight: "600",
    },
    rosterSeatRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    inputRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    avatarButton: {
      width: 48,
      height: 48,
      borderRadius: 14,
      borderCurve: "continuous",
      borderWidth: 1.5,
      borderColor: isDark ? palette.controlBorder : "transparent",
    },
    avatarFallback: {
      backgroundColor: palette.grouped,
    },
    avatarButtonActive: {
      borderColor: palette.primary,
    },
    avatarPressable: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
    },
    input: {
      minHeight: 48,
      borderRadius: 12,
      borderCurve: "continuous",
      backgroundColor: palette.grouped,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: palette.inputBorder,
      color: palette.ink,
      paddingHorizontal: 14,
      fontSize: 17,
    },
  });
