import { AmbientBackdrop } from "@/components/apple-graphics";
import { FanRange } from "@/components/fan-range";

import { NumberField as TextInput } from "@/components/number-field";
import { GlassBackButton } from "@/components/glass-surface";
import { GroupedCard, Action, SectionHeader } from "@/components/table-ui";
import { router, Stack, useLocalSearchParams, useNavigation } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Spacing, type AppPalette } from "@/constants/theme";
import { MODAL_SUPPORTED_ORIENTATIONS, useIPadLayout } from "@/hooks/use-ipad-layout";
import { useTheme } from "@/hooks/use-theme";
import { usePalette, useThemedStyles } from "@/theme/app-theme-context";
import { useRuleRepository } from "@/rules/repository";
import { useSessionRepository } from "@/session/repository";
import { seatCount, stageRules } from "@/session/session";
import { Score } from "@/score/score";
import {
  createCustomDraft,
  createPresetDraft,
  formatAmount,
  formatMultiplier,
  selfDrawAmount,
  selfDrawShare,
  setFanRange,
  setJackpotContribution,
  setJackpotEnabled,
  missingHighFans,
  prepareRuleName,
  setMultiplier,
  setName,
  setOrdinary,
  setPassDealerOnDraw,
  setPaymentMode,
  setPlayerFormat,
  setTrackDealer,
} from "@/rules/setup";
import type { RuleSetup } from "@/rules/types";

type Prompt = "save" | "abandon" | "delete" | "duplicate" | null;

export default function EditRuleSetupScreen() {
  const theme = useTheme();
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const navigation = useNavigation();
  const { isWideLandscape } = useIPadLayout();
  const params = useLocalSearchParams<{
    kind?: string | string[];
    id?: string | string[];
  }>();
  const kind = first(params.kind);
  const id = first(params.id);
  const repo = useRuleRepository();
  const sessions = useSessionRepository();
  const draftKey = `${kind ?? ""}:${id ?? ""}`;
  const [storedKey, setStoredKey] = useState("");
  const [setup, setSetup] = useState<RuleSetup | null>(null);
  const [missing, setMissing] = useState(false);
  const [prompt, setPrompt] = useState<Prompt>(null);
  const [duplicateId, setDuplicateId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draggingRange, setDraggingRange] = useState(false);
  const drafts = useRef<Record<string, string>>({});

  useEffect(() => {
    const parent = navigation.getParent();
    if (!parent) return;
    parent.setOptions({ gestureEnabled: false, fullScreenGestureEnabled: false });
    return () => {
      parent.setOptions({ gestureEnabled: true, fullScreenGestureEnabled: false });
    };
  }, [navigation]);

  if (storedKey !== draftKey) {
    setStoredKey(draftKey);
    setError(null);
    setPrompt(null);
    if (kind === "preset" && id) {
      try {
        setSetup(createPresetDraft(id));
        setMissing(false);
      } catch {
        setSetup(null);
        setMissing(true);
      }
    } else if (kind === "custom") {
      setSetup(createCustomDraft());
      setMissing(false);
    } else if (kind === "saved") {
      setSetup(null);
      setMissing(false);
    } else {
      setSetup(null);
      setMissing(true);
    }
  }

  useEffect(() => {
    if (kind !== "saved" || !id) return;
    let live = true;
    repo.listSaved().then((saved) => {
      if (!live) return;
      const found = saved.find((item) => item.id === id) ?? null;
      setSetup(found);
      setMissing(found === null);
    });
    return () => {
      live = false;
    };
  }, [draftKey, id, kind, repo]);

  function highFanError(setup: RuleSetup): boolean {
    const missing = missingHighFans(setup);
    if (missing.length === 0) return false;
    setError(`請先填 ${missing.join("、")} 番嘅食糊分數`);
    return true;
  }

  function namedSetup(setup: RuleSetup): RuleSetup | null {
    const prepared = prepareRuleName(setup.name);
    if ("error" in prepared) {
      setError(prepared.error);
      return null;
    }
    setError(null);
    return { ...setup, name: prepared.name };
  }

  async function stageOpen(named: RuleSetup): Promise<boolean> {
    const open = await sessions.getOpen();
    if (!open) return true;
    if (seatCount(named) !== seatCount(open.rules)) {
      setError("進行中的牌局不能改人數");
      return false;
    }
    await sessions.saveOpen(stageRules(open, named));
    return true;
  }

  async function useOnce() {
    if (!setup || highFanError(setup)) return;
    const named = namedSetup(setup);
    if (!named) return;
    if (!(await stageOpen(named))) return;
    await repo.setActive(named);
    router.replace("/session/seat");
  }

  async function save(overwriteId?: string) {
    if (!setup || highFanError(setup)) return;
    const named = namedSetup(setup);
    if (!named) return;
    const saved = await repo.listSaved();
    const clash = saved.find(
      (item) =>
        item.name === named.name &&
        item.id !== named.id &&
        item.id !== overwriteId,
    );
    if (!overwriteId && clash) {
      setDuplicateId(clash.id);
      setPrompt("duplicate");
      return;
    }
    const stored = overwriteId ? { ...named, id: overwriteId } : named;
    if (!(await stageOpen(stored))) return;
    await repo.save(stored);
    await repo.setActive(stored);
    router.replace("/session/seat");
  }

  async function remove() {
    if (!setup || kind !== "saved") return;
    await repo.deleteSaved(setup.id);
    router.back();
  }

  function commitExact(
    text: string,
    reportError: boolean,
    apply: (exact: string) => void,
    current: string,
  ) {
    const next = applyExact(text);
    if (next === null) {
      if (reportError) setError("不能用這個分數");
      return;
    }
    if (next === current) return;
    setError(null);
    apply(next);
  }

  function commitOrdinary(
    fan: number,
    current: string | null,
    text: string,
    reportError: boolean,
  ) {
    if (!setup) return;
    const trimmed = text.trim();
    if (trimmed === "") return;
    const next = applyExact(trimmed);
    if (next === null) {
      if (reportError) setError("不能用這個分數");
      return;
    }
    if (next === current) return;
    setError(null);
    setSetup(setOrdinary(setup, fan, next));
  }

  return (
    <ThemedView style={styles.screen}>
      <AmbientBackdrop variant="subtle" />
      <Stack.Screen
        options={{
          title: "玩法設定",
          gestureEnabled: false,
          fullScreenGestureEnabled: false,
          headerLeft: () => (
            <Pressable
              accessibilityRole="button"
              onPress={() => setPrompt("abandon")}
              style={styles.headerButton}
            >
              <ThemedText>返回</ThemedText>
            </Pressable>
          ),
        }}
      />
      <View
        style={{
          width: "100%",
          maxWidth: isWideLandscape ? 1080 : 720,
          alignSelf: "center",
          paddingHorizontal: 20,
          paddingVertical: 12,
          flexDirection: "row",
          gap: 12,
          alignItems: "center",
        }}
      >
        <GlassBackButton onPress={() => setPrompt("abandon")} />
        <ThemedText
          type="title"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          style={{ flex: 1, minWidth: 0 }}
        >
          玩法設定
        </ThemedText>
      </View>
      {missing || !setup ? (
        <ThemedText style={styles.missing}>未有自訂玩法</ThemedText>
      ) : (
        <ScrollView
          scrollEnabled={!draggingRange}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={[
            styles.content,
            isWideLandscape && styles.contentLandscape,
          ]}
        >
          <View style={styles.intro}>
            <ThemedText type="subtitle">揀好玩法，準備開枱</ThemedText>
            <ThemedText themeColor="textSecondary">
              按分數格可直接輸入；確認後再安排玩家入座。
            </ThemedText>
          </View>

          {(() => {
            const leftColumn = (
              <View style={styles.columnStack}>
                <SectionHeader title="基本設定" />
                <GroupedCard style={styles.groupBody}>
                  <View style={styles.fieldBlock}>
                    <ThemedText type="small" themeColor="textSecondary">
                      玩法名稱
                    </ThemedText>
                    <TextInput
                      accessibilityLabel="玩法名稱"
                      defaultValue={setup.name}
                      key={setup.id}
                      onChangeText={(text) => setSetup(setName(setup, text))}
                      style={[styles.input, { color: theme.text }]}
                    />
                  </View>
                  <View style={styles.choices}>
                    <Choice
                      label="四人麻雀"
                      selected={setup.playerFormat === "four"}
                      onPress={() => setSetup(setPlayerFormat(setup, "four"))}
                      style={{ flex: 1 }}
                    />
                    <Choice
                      label="三人麻雀"
                      selected={setup.playerFormat === "three"}
                      onPress={() => setSetup(setPlayerFormat(setup, "three"))}
                      style={{ flex: 1 }}
                    />
                  </View>
                  <View style={styles.choices}>
                    <Choice
                      label="全銃"
                      selected={setup.paymentMode === "full-discard"}
                      onPress={() => setSetup(setPaymentMode(setup, "full-discard"))}
                      style={{ flex: 1 }}
                    />
                    <Choice
                      label="半銃"
                      selected={setup.paymentMode === "half-discard"}
                      onPress={() => setSetup(setPaymentMode(setup, "half-discard"))}
                      style={{ flex: 1 }}
                    />
                  </View>
                </GroupedCard>

                <SectionHeader title="番數範圍" />
                <FanRange
                  min={setup.minFan}
                  max={setup.maxFan}
                  onChange={(min, max) => setSetup(setFanRange(setup, min, max))}
                  onDragChange={setDraggingRange}
                />

                <SectionHeader title="計分與莊家" />
                <GroupedCard style={styles.groupBody}>
                  <View style={styles.fieldBlock}>
                    <View style={styles.labelRow}>
                      <ThemedText type="small" themeColor="textSecondary">
                        自摸倍數
                      </ThemedText>
                      <View style={styles.multiplierBadge}>
                        <ThemedText type="smallBold" style={{ color: palette.primary }}>
                          {`×${formatMultiplier(setup.multiplier)}`}
                        </ThemedText>
                      </View>
                    </View>
                    <TextInput
                      accessibilityLabel="自摸倍數"
                      value={setup.multiplier}
                      key="multiplier"
                      onBlur={() => {
                        const text = drafts.current.multiplier;
                        if (text === undefined) return;
                        commitExact(
                          text,
                          true,
                          (next) => setSetup(setMultiplier(setup, next)),
                          setup.multiplier,
                        );
                      }}
                      onChangeText={(text) => {
                        drafts.current.multiplier = text;
                        commitExact(
                          text,
                          true,
                          (next) => setSetup(setMultiplier(setup, next)),
                          setup.multiplier,
                        );
                      }}
                      style={[styles.input, { color: theme.text }]}
                    />
                  </View>

                  <Choice
                    label={setup.jackpotEnabled ? "彩池 啟用" : "彩池 關閉"}
                    selected={setup.jackpotEnabled}
                    onPress={() =>
                      setSetup(setJackpotEnabled(setup, !setup.jackpotEnabled))
                    }
                  />
                  {setup.jackpotEnabled ? (
                    <View style={styles.fieldBlock}>
                      <ThemedText type="small" themeColor="textSecondary">
                        流局時每位玩家須付彩池
                      </ThemedText>
                      <TextInput
                        accessibilityLabel="流局時每位玩家須付彩池"
                        value={setup.jackpotContribution}
                        key="pool"
                        onBlur={() => {
                          const text = drafts.current.pool;
                          if (text === undefined) return;
                          commitExact(
                            text,
                            true,
                            (next) => setSetup(setJackpotContribution(setup, next)),
                            setup.jackpotContribution,
                          );
                        }}
                        onChangeText={(text) => {
                          drafts.current.pool = text;
                          commitExact(
                            text,
                            true,
                            (next) => setSetup(setJackpotContribution(setup, next)),
                            setup.jackpotContribution,
                          );
                        }}
                        style={[styles.input, { color: theme.text }]}
                      />
                    </View>
                  ) : null}

                  <Choice
                    label={
                      setup.trackDealer ? "紀錄莊家及圈風 開" : "紀錄莊家及圈風 關"
                    }
                    selected={setup.trackDealer}
                    onPress={() => setSetup(setTrackDealer(setup, !setup.trackDealer))}
                  />
                  {setup.trackDealer ? (
                    <Choice
                      label={setup.passDealerOnDraw ? "流局時過莊 開" : "流局時過莊 關"}
                      selected={setup.passDealerOnDraw}
                      onPress={() =>
                        setSetup(setPassDealerOnDraw(setup, !setup.passDealerOnDraw))
                      }
                    />
                  ) : null}
                </GroupedCard>

                {error ? (
                  <ThemedText style={{ color: palette.negative, paddingHorizontal: 4 }}>
                    {error}
                  </ThemedText>
                ) : null}

                {isWideLandscape ? (
                  <>
                    <Action label="放棄設定" onPress={() => setPrompt("abandon")} />
                    {kind === "saved" ? (
                      <Action label="刪除" destructive onPress={() => setPrompt("delete")} />
                    ) : null}
                  </>
                ) : null}
              </View>
            );

            const rightColumn = (
              <View style={styles.columnStack}>
                <SectionHeader title="番數分數表" />
                <View style={styles.tableCard}>
                  <View style={[styles.tableHead, setup.rows.length > 0 && styles.tableHeadDivider]}>
                    <View style={styles.fanCol}>
                      <ThemedText type="small" themeColor="textSecondary" style={styles.tableHeadText}>
                        番
                      </ThemedText>
                    </View>
                    <View style={styles.scoreCol}>
                      <ThemedText type="small" themeColor="textSecondary" style={styles.tableHeadText}>
                        食糊分數
                      </ThemedText>
                    </View>
                    <View style={styles.drawCol}>
                      <ThemedText type="small" themeColor="textSecondary" style={styles.tableHeadText}>
                        自摸分數
                      </ThemedText>
                    </View>
                  </View>
                  {setup.rows.map((row, idx) => (
                    <View
                      key={row.fan}
                      style={[
                        styles.tableRow,
                        idx < setup.rows.length - 1 && styles.tableRowDivider,
                      ]}
                    >
                      <View style={styles.fanCol}>
                        <ThemedText style={{ fontWeight: "700", fontVariant: ["tabular-nums"] }}>
                          {row.fan}
                        </ThemedText>
                      </View>
                      <View style={styles.scoreCol}>
                        <TextInput
                          accessibilityLabel={`${row.fan}番食糊分數`}
                          value={row.ordinary ?? ""}
                          key={row.fan}
                          onBlur={() => {
                            const text = drafts.current[row.fan];
                            if (text === undefined) return;
                            commitOrdinary(row.fan, row.ordinary, text, true);
                          }}
                          onChangeText={(text) => {
                            drafts.current[row.fan] = text;
                            commitOrdinary(row.fan, row.ordinary, text, true);
                          }}
                          placeholder="未有紀錄"
                          placeholderTextColor={theme.textSecondary}
                          style={[styles.cell, { color: theme.text }]}
                        />
                      </View>
                      <View style={styles.drawCol}>
                        <ThemedText style={{ fontVariant: ["tabular-nums"], fontWeight: "600" }}>
                          {formatAmount(selfDrawAmount(setup, row.fan))}
                        </ThemedText>
                        {setup.playerFormat === "three" &&
                        selfDrawShare(setup, row.fan) ? (
                          <ThemedText type="small">{`每人 ${formatAmount(selfDrawShare(setup, row.fan))}`}</ThemedText>
                        ) : null}
                      </View>
                    </View>
                  ))}
                </View>

                {!isWideLandscape ? (
                  <>
                    <Action label="放棄設定" onPress={() => setPrompt("abandon")} />
                    {kind === "saved" ? (
                      <Action label="刪除" destructive onPress={() => setPrompt("delete")} />
                    ) : null}
                  </>
                ) : null}
              </View>
            );

            return isWideLandscape ? (
              <View style={styles.splitColumns}>
                <View style={{ flex: 1 }}>{leftColumn}</View>
                <View style={{ flex: 1 }}>{rightColumn}</View>
              </View>
            ) : (
              <>
                {leftColumn}
                {rightColumn}
              </>
            );
          })()}
        </ScrollView>
      )}

      {setup && !prompt ? (
        <View style={styles.prompt}>
          <View style={isWideLandscape ? styles.promptInnerLandscape : undefined}>
            <Action label="確認玩法" primary onPress={() => setPrompt("save")} />
          </View>
        </View>
      ) : null}
      {(() => {
        const promptConfig =
          prompt === "save"
            ? {
                title: "儲存此玩法嗎？",
                actions: [
                  { label: "取消", onPress: () => setPrompt(null) },
                  { label: "直接使用", onPress: useOnce },
                  { label: "儲存", onPress: () => save(), primary: true },
                ],
              }
            : prompt === "abandon"
              ? {
                  title: "放棄設定並返回？",
                  actions: [
                    { label: "取消", onPress: () => setPrompt(null) },
                    {
                      label: "確定",
                      primary: true,
                      onPress: () =>
                        router.canGoBack()
                          ? router.back()
                          : router.replace("/rules/hong-kong"),
                    },
                  ],
                }
              : prompt === "duplicate"
                ? {
                    title: "已有同名玩法。覆寫原玩法，定係另存？",
                    actions: [
                      { label: "取消", onPress: () => setPrompt(null) },
                      {
                        label: "另存",
                        onPress: () => {
                          setPrompt(null);
                          setError("請改一個未用過嘅名稱");
                        },
                      },
                      {
                        label: "覆寫",
                        primary: true,
                        onPress: () => save(duplicateId ?? undefined),
                      },
                    ],
                  }
                : prompt === "delete"
                  ? {
                      title: "確定刪除嗎?",
                      actions: [
                        { label: "取消", onPress: () => setPrompt(null) },
                        {
                          label: "確定",
                          primary: true,
                          destructive: true,
                          onPress: remove,
                        },
                      ],
                    }
                  : null;
        if (!promptConfig) return null;
        return (
          <PromptBar
            onCancel={() => setPrompt(null)}
            title={promptConfig.title}
            actions={promptConfig.actions}
          />
        );
      })()}
    </ThemedView>
  );
}

function Choice({
  label,
  selected,
  onPress,
  style,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return <Action label={label} selected={selected} onPress={onPress} style={style} />;
}

function PromptBar({
  title,
  actions,
  onCancel,
}: {
  onCancel: () => void;
  title: string;
  actions: {
    label: string;
    onPress: () => void;
    primary?: boolean;
    destructive?: boolean;
  }[];
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <Modal
      transparent
      animationType="fade"
      visible
      supportedOrientations={MODAL_SUPPORTED_ORIENTATIONS}
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="關閉"
          style={StyleSheet.absoluteFill}
          onPress={onCancel}
        />
        <View accessibilityViewIsModal style={styles.dialog}>
          <ThemedText type="subtitle">{title}</ThemedText>
          <View style={styles.decision}>
            {actions.map((action) => (
              <Action
                key={action.label}
                label={action.label}
                onPress={action.onPress}
                primary={action.primary}
                destructive={action.destructive}
                style={{ flex: 1 }}
              />
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

function applyExact(source: string): string | null {
  try {
    return Score.fromString(source.trim()).toExact();
  } catch {
    return null;
  }
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

const createStyles = (palette: AppPalette, isDark: boolean) =>
  StyleSheet.create({
    screen: { flex: 1 },
    overlay: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
      backgroundColor: palette.scrim,
    },
    dialog: {
      width: "100%",
      maxWidth: 480,
      padding: 20,
      gap: 20,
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
    content: {
      width: "100%",
      maxWidth: 720,
      alignSelf: "center",
      padding: 20,
      gap: 14,
      paddingBottom: 64,
    },
    contentLandscape: {
      maxWidth: 1080,
    },
    splitColumns: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 20,
    },
    columnStack: {
      gap: 14,
    },
    promptInnerLandscape: {
      width: "100%",
      maxWidth: 1080,
      alignSelf: "center",
    },
    intro: { gap: 4, paddingHorizontal: 4 },
    groupBody: {
      padding: 16,
      gap: 12,
    },
    fieldBlock: {
      gap: 6,
    },
    labelRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    multiplierBadge: {
      backgroundColor: palette.selected,
      paddingHorizontal: 10,
      paddingVertical: 2,
      borderRadius: 999,
    },
    missing: { padding: Spacing.three },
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
    cell: {
      alignItems: "center",
      borderRadius: 12,
      borderCurve: "continuous",
      backgroundColor: palette.grouped,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: palette.inputBorder,
      color: palette.ink,
      minHeight: 44,
      width: 112,
      paddingHorizontal: Spacing.two,
      fontSize: 16,
      textAlign: "center",
    },
    choices: { flexDirection: "row", alignItems: "stretch", gap: 10 },
    decision: { flexDirection: "row", alignItems: "stretch", gap: 8 },
    tableCard: {
      borderRadius: 22,
      borderCurve: "continuous",
      backgroundColor: palette.surface,
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.cardBorder,
      borderTopColor: palette.cardSpecular,
      boxShadow: `0 4px 14px ${palette.shadow}`,
      paddingHorizontal: 16,
      paddingVertical: 6,
    },
    tableHead: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 10,
      backgroundColor: palette.surface,
    },
    tableHeadDivider: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: palette.line,
    },
    tableHeadText: {
      fontSize: 13,
      fontWeight: "600",
    },
    tableRow: {
      paddingVertical: 8,
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: palette.surface,
    },
    tableRowDivider: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: palette.line,
    },
    fanCol: { flex: 1, alignItems: "flex-start", justifyContent: "center" },
    scoreCol: { flex: 1, alignItems: "center", justifyContent: "center" },
    drawCol: { flex: 1, alignItems: "flex-end", justifyContent: "center" },
    headerButton: {
      minHeight: 44,
      justifyContent: "center",
      paddingHorizontal: Spacing.two,
    },
    prompt: {
      paddingHorizontal: 20,
      paddingTop: 14,
      paddingBottom: 28,
      gap: 16,
      backgroundColor: palette.background,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: palette.line,
      borderTopColor: palette.cardSpecular,
    },
  });
