import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from "react";
import {
  LayoutAnimation,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import {
  ArrowLeftRight,
  ArrowRight,
  Ban,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Dices,
  Flag,
  Pause,
  PencilLine,
  Plus,
  Redo2,
  Settings2,
  Share2,
  SlidersHorizontal,
  Tv,
  Undo2,
  Users,
  type LucideIcon,
} from "./icons";

import { nextUnusedPlayerLogo, type PlayerLogoId } from "@/constants/player-logos";
import { lightPalette, type AppPalette } from "@/constants/theme";
import { MODAL_SUPPORTED_ORIENTATIONS, useIPadLayout } from "@/hooks/use-ipad-layout";
import { useTheme } from "@/hooks/use-theme";
import { APP_LOCALE } from "@/locale";
import { formatAmount, formatMultiplier, selfDrawAmount } from "@/rules/setup";
import type { FanRow } from "@/rules/types";
import { Score } from "@/score/score";
import {
  eligibleJackpotIds,
  formatWinPreview,
  previewWin,
  recordWin,
  splitJackpot,
  winRefusal,
} from "@/session/hand";
import { reviseEntry } from "@/session/history";
import {
  addReserve,
  adjustScore,
  canRemovePlayer,
  compassLabel,
  compassWindForSeat,
  completeSession,
  formatBalance,
  formatDealerBadge,
  formatStartDate,
  formatWind,
  nextDealerId,
  pauseSession,
  removePlayer,
  renamePlayer,
  selectDealer,
  sessionStatusLabel,
  setPlayerAvatar,
  setSessionTitle,
  substitute,
  swapSeats,
  voidSession,
} from "@/session/session";
import type { Player, Session } from "@/session/types";
import { usePalette, useThemedStyles } from "@/theme/app-theme-context";
import { AppearancePicker } from "./appearance-picker";
import { GlassSurface } from "./glass-surface";
import { NumberField as TextInput } from "./number-field";
import { PlayerAvatar, PlayerLogoPicker } from "./player-avatar";
import { Action } from "./table-ui";
import { ThemedText } from "./themed-text";

type Payer = "self-draw" | string | null;

export const ZERO_SCORE = Score.fromString("0");

export function scoreSign(value: string): -1 | 0 | 1 {
  return Score.fromString(value).compare(ZERO_SCORE);
}

export function balanceColor(
  sign: -1 | 0 | 1,
  zeroColor?: string,
  colors: Pick<AppPalette, "positive" | "negative" | "muted"> = lightPalette,
): string {
  return sign > 0 ? colors.positive : sign < 0 ? colors.negative : (zeroColor ?? colors.muted);
}

export function readFan(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const fan = Number(trimmed);
  return Number.isSafeInteger(fan) ? fan : null;
}

export function Popup({
  contentKey,
  wide = false,
  reduceMotion = false,
  onClose,
  children,
}: {
  contentKey?: string;
  wide?: boolean;
  reduceMotion?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const s = useThemedStyles(createStyles);
  const { width: windowWidth, height: windowHeight, isWideLandscape } = useIPadLayout();
  const maxWidth = isWideLandscape
    ? wide
      ? Math.min(840, Math.round(windowWidth * 0.84))
      : Math.min(640, Math.round(windowWidth * 0.72))
    : Math.min(600, Math.round(windowWidth * 0.92));
  const maxHeight = Math.round(windowHeight * (isWideLandscape ? 0.88 : 0.85));
  const [contentSize, setContentSize] = useState<{ key?: string; height: number }>({
    key: contentKey,
    height: 0,
  });
  const contentHeight = contentSize.key === contentKey ? contentSize.height : 0;
  const contentHeightRef = useRef(0);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    contentHeightRef.current = 0;
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [contentKey]);
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gesture) =>
          gesture.dy > 6 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy > 60 || gesture.vy > 0.6) onClose();
        },
      }),
    [onClose],
  );
  const overflows = contentHeight + 2 > maxHeight;
  const outerHeight = contentHeight > 0 ? Math.min(contentHeight + 2, maxHeight) : undefined;
  return (
    <Modal
      transparent
      animationType="fade"
      visible
      supportedOrientations={MODAL_SUPPORTED_ORIENTATIONS}
      onRequestClose={onClose}
    >
      <View style={s.popupOverlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="關閉"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View
          accessibilityViewIsModal
          style={[s.popupCard, { width: maxWidth, maxWidth, maxHeight, height: outerHeight }]}
        >
          <ScrollView
            ref={scroll}
            keyboardShouldPersistTaps="handled"
            bounces={false}
            scrollEnabled={overflows}
            style={outerHeight !== undefined ? s.popupScrollFill : s.popupScrollAuto}
          >
            <View
              style={s.popupBody}
              onLayout={(event) => {
                const next = Math.ceil(event.nativeEvent.layout.height);
                const prev = contentHeightRef.current;
                if (next < prev) scroll.current?.scrollTo({ y: 0, animated: false });
                contentHeightRef.current = next;
                if (!reduceMotion && prev > 0 && next !== prev) {
                  LayoutAnimation.configureNext({
                    duration: 200,
                    update: { type: LayoutAnimation.Types.easeInEaseOut },
                  });
                }
                setContentSize((current) =>
                  current.key === contentKey && current.height === next
                    ? current
                    : { key: contentKey, height: next },
                );
              }}
            >
              <View {...panResponder.panHandlers} style={s.popupGrabberZone}>
                <View style={s.popupGrabber} />
              </View>
              {children}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export function Choice({
  label,
  selected,
  disabled = false,
  onPress,
  style,
}: {
  label: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Action
      label={label}
      selected={selected}
      disabled={disabled}
      onPress={onPress}
      primary={label === "確定" || label === "確認記分" || label === "食糊!"}
      style={style}
    />
  );
}

function StatusPill({
  label,
  active = true,
}: {
  label: string;
  active?: boolean;
}) {
  const palette = usePalette();
  const s = useThemedStyles(createStyles);
  return (
    <View style={active ? s.badge : s.badgeMuted}>
      <ThemedText
        style={[s.badgeText, { color: active ? palette.primary : palette.muted }]}
      >
        {label}
      </ThemedText>
    </View>
  );
}

function SectionCard({
  title,
  badge,
  liveRegion,
  children,
}: {
  title: string;
  badge?: ReactNode;
  preview?: boolean;
  liveRegion?: "none" | "polite" | "assertive";
  children: ReactNode;
}) {
  const s = useThemedStyles(createStyles);
  return (
    <View
      accessibilityLiveRegion={liveRegion}
      style={s.card}
    >
      <View style={s.sectionHeader}>
        <ThemedText style={s.sectionTitle}>{title}</ThemedText>
        {badge}
      </View>
      {children}
    </View>
  );
}

function PopupShell({
  title,
  subtitle,
  badge,
  isWideLandscape,
  left,
  right,
  leftStyle,
  rightStyle,
  stack,
  footer,
}: {
  title: string;
  subtitle: string;
  badge: string;
  isWideLandscape: boolean;
  left: ReactNode;
  right: ReactNode;
  leftStyle?: StyleProp<ViewStyle>;
  rightStyle?: StyleProp<ViewStyle>;
  stack?: ReactNode;
  footer: ReactNode;
}) {
  const palette = usePalette();
  const s = useThemedStyles(createStyles);
  return (
    <View style={s.root}>
      <View style={s.header}>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText type="subtitle" accessibilityLanguage={APP_LOCALE}>
            {title}
          </ThemedText>
          <ThemedText
            type="small"
            themeColor="textSecondary"
            accessibilityLanguage={APP_LOCALE}
          >
            {subtitle}
          </ThemedText>
        </View>
        <View style={s.badge}>
          <ThemedText type="smallBold" style={{ color: palette.primary }}>
            {badge}
          </ThemedText>
        </View>
      </View>

      {isWideLandscape ? (
        <View style={s.columns}>
          <View style={leftStyle ?? s.leftCol}>{left}</View>
          <View style={rightStyle ?? s.col}>{right}</View>
        </View>
      ) : (
        <View style={s.stack}>{stack ?? <>{left}{right}</>}</View>
      )}

      <View style={s.footer}>{footer}</View>
    </View>
  );
}

function PopupFooter({
  onCancel,
  primaryLabel,
  primaryDisabled = false,
  onPrimary,
}: {
  onCancel: () => void;
  primaryLabel: string;
  primaryDisabled?: boolean;
  onPrimary: () => void;
}) {
  const s = useThemedStyles(createStyles);
  return (
    <>
      <Action label="取消" onPress={onCancel} style={s.half} />
      <Action
        label={primaryLabel}
        primary
        disabled={primaryDisabled}
        onPress={onPrimary}
        style={s.half}
      />
    </>
  );
}

function AvatarInputRow({
  avatar,
  pickerOpen,
  disabled = false,
  onTogglePicker,
  avatarLabel,
  inputLabel,
  placeholder,
  value,
  onChangeText,
  onSubmitEditing,
  returnKeyType,
  textColor,
  placeholderTextColor,
  trailing,
  pickerSelected,
  pickerDisabledIds,
  onSelectLogo,
}: {
  avatar: string;
  pickerOpen: boolean;
  disabled?: boolean;
  onTogglePicker: () => void;
  avatarLabel: string;
  inputLabel: string;
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  onSubmitEditing?: () => void;
  returnKeyType?: "done";
  textColor: string;
  placeholderTextColor: string;
  trailing?: ReactNode;
  pickerSelected: string;
  pickerDisabledIds: readonly string[];
  onSelectLogo: (id: PlayerLogoId) => void;
}) {
  const palette = usePalette();
  const s = useThemedStyles(createStyles);
  return (
    <>
      <View style={s.addRow}>
        <GlassSurface
          isInteractive={!disabled}
          elevated={false}
          tintColor={pickerOpen ? palette.selected : undefined}
          fallbackStyle={pickerOpen ? undefined : s.glassChipFallback}
          style={[
            s.avatarButton,
            disabled && { opacity: 0.45 },
            pickerOpen && s.avatarButtonActive,
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={avatarLabel}
            accessibilityLanguage={APP_LOCALE}
            accessibilityState={disabled ? { disabled: true } : { expanded: pickerOpen }}
            disabled={disabled}
            onPress={onTogglePicker}
            style={({ pressed }) => [
              s.avatarInner,
              pressed && !disabled && { opacity: 0.72 },
            ]}
          >
            <PlayerAvatar avatar={avatar} size={38} />
          </Pressable>
        </GlassSurface>
        <TextInput
          accessibilityLabel={inputLabel}
          accessibilityLanguage={APP_LOCALE}
          editable={!disabled}
          onChangeText={onChangeText}
          onSubmitEditing={onSubmitEditing}
          returnKeyType={returnKeyType}
          placeholder={placeholder}
          placeholderTextColor={placeholderTextColor}
          style={[s.input, s.addInput, disabled && { opacity: 0.55 }, { color: textColor }]}
          value={value}
        />
        {trailing}
      </View>
      {pickerOpen && !disabled ? (
        <PlayerLogoPicker
          selected={pickerSelected}
          disabledIds={pickerDisabledIds}
          onSelect={onSelectLogo}
          compact
          elevated
        />
      ) : null}
    </>
  );
}

function GlassChip({
  selected,
  editing = false,
  accessibilityLabel,
  onPress,
  style,
  innerStyle,
  children,
}: {
  selected: boolean;
  editing?: boolean;
  accessibilityLabel: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  innerStyle?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const palette = usePalette();
  const s = useThemedStyles(createStyles);
  return (
    <GlassSurface
      isInteractive
      elevated={false}
      tintColor={selected ? palette.selected : undefined}
      fallbackStyle={selected ? undefined : s.glassChipFallback}
      style={[
        s.chipGlass,
        style,
        selected && s.chipSelected,
        editing && s.chipEditing,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ selected }}
        onPress={onPress}
        style={({ pressed }) => [
          s.chipInner,
          innerStyle,
          pressed && { opacity: 0.72 },
        ]}
      >
        {children}
      </Pressable>
    </GlassSurface>
  );
}

function PlayerChip({
  avatar,
  meta,
  name,
  balance,
  tag,
  selected,
  onPress,
  accessibilityLabel,
}: {
  avatar?: string;
  meta: string;
  name: string;
  balance?: string;
  tag?: { label: string; tone: "dealer" | "removable" | "active" };
  selected: boolean;
  onPress: () => void;
  accessibilityLabel: string;
}) {
  const palette = usePalette();
  const s = useThemedStyles(createStyles);
  const sign = balance !== undefined ? scoreSign(balance) : 0;
  return (
    <GlassSurface
      isInteractive
      elevated={false}
      tintColor={selected ? palette.selected : undefined}
      fallbackStyle={selected ? undefined : s.glassChipFallback}
      style={[s.seatChipGlass, selected && s.chipSelected]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ selected }}
        onPress={onPress}
        style={({ pressed }) => [
          s.seatChipInner,
          pressed && { opacity: 0.72 },
        ]}
      >
        <View style={s.seatMeta}>
          <ThemedText numberOfLines={1} style={s.seatMetaText}>
            {meta}
          </ThemedText>
          {tag ? (
            <View
              style={
                tag.tone === "active"
                  ? [s.miniBadge, s.miniBadgeActive]
                  : tag.tone === "removable"
                    ? s.removableTag
                    : s.dealerTag
              }
            >
              <ThemedText
                style={
                  tag.tone === "active"
                    ? [s.miniBadgeText, { color: "#FFFFFF" }]
                    : tag.tone === "removable"
                      ? s.removableTagText
                      : s.dealerTagText
                }
              >
                {tag.label}
              </ThemedText>
            </View>
          ) : null}
        </View>
        <View style={s.seatMain}>
          <View style={s.seatIdentity}>
            {avatar ? <PlayerAvatar avatar={avatar} size={22} /> : null}
            <ThemedText
              numberOfLines={1}
              style={[s.chipText, selected && s.chipTextSelected]}
            >
              {name}
            </ThemedText>
          </View>
          {balance !== undefined ? (
            <ThemedText style={[s.balanceText, { color: balanceColor(sign, palette.muted, palette) }]}>
              {formatBalance(balance)}
            </ThemedText>
          ) : null}
        </View>
      </Pressable>
    </GlassSurface>
  );
}

function TransferPreview({
  leftLabel,
  leftValue,
  leftFilled,
  leftColor,
  rightLabel,
  rightValue,
  rightFilled,
  rightColor,
  ready,
  icon: Icon = ArrowRight,
}: {
  leftLabel: string;
  leftValue: string;
  leftFilled: boolean;
  leftColor?: string;
  rightLabel: string;
  rightValue: string;
  rightFilled: boolean;
  rightColor?: string;
  ready: boolean;
  icon?: LucideIcon;
}) {
  const palette = usePalette();
  const s = useThemedStyles(createStyles);
  const placeholder = (filled: boolean, color?: string) =>
    filled || color ? (color ? { color } : undefined) : s.slotPlaceholder;
  return (
    <View style={s.transferRow}>
      <View style={[s.slotBox, leftFilled && s.slotFilled]}>
        <ThemedText numberOfLines={1} style={s.slotLabel}>
          {leftLabel}
        </ThemedText>
        <ThemedText
          numberOfLines={1}
          style={[s.slotName, s.tabular, placeholder(leftFilled, leftColor)]}
        >
          {leftValue}
        </ThemedText>
      </View>
      <View style={[s.arrowCircle, ready && s.arrowCircleReady]}>
        <Icon size={16} color={ready ? "#FFFFFF" : palette.muted} aria-hidden />
      </View>
      <View style={[s.slotBox, rightFilled && s.slotFilled]}>
        <ThemedText numberOfLines={1} style={s.slotLabel}>
          {rightLabel}
        </ThemedText>
        <ThemedText
          numberOfLines={1}
          style={[s.slotName, s.tabular, placeholder(rightFilled, rightColor)]}
        >
          {rightValue}
        </ThemedText>
      </View>
    </View>
  );
}

function FanChipGrid({
  rows,
  minFan,
  maxFan,
  selectedFan,
  disabled = false,
  onSelect,
  accessibilityLabel,
}: {
  rows: FanRow[];
  minFan: number;
  maxFan: number;
  selectedFan: number | null;
  disabled?: boolean;
  onSelect: (fan: number) => void;
  accessibilityLabel?: string;
}) {
  const palette = usePalette();
  const s = useThemedStyles(createStyles);
  return (
    <View accessibilityLabel={accessibilityLabel} style={s.row}>
      {rows
        .filter((row) => row.fan >= minFan && row.fan <= maxFan)
        .map((row) => {
          const active = selectedFan === row.fan;
          return (
            <GlassSurface
              key={row.fan}
              isInteractive={!disabled}
              elevated={false}
              tintColor={active ? palette.selected : undefined}
              fallbackStyle={active ? undefined : s.glassChipFallback}
              style={[
                s.fanChipGlass,
                active && s.chipSelected,
                disabled && { opacity: 0.45 },
              ]}
            >
              <Pressable
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel={`${row.fan}番`}
                accessibilityState={{ selected: active, disabled }}
                onPress={() => onSelect(row.fan)}
                style={({ pressed }) => [
                  s.fanChipInner,
                  pressed && !disabled && { opacity: 0.72 },
                ]}
              >
                <ThemedText style={[s.fanText, active && s.chipTextSelected]}>
                  {`${row.fan}番`}
                </ThemedText>
              </Pressable>
            </GlassSurface>
          );
        })}
    </View>
  );
}

export function WinPopup({
  session,
  isWideLandscape,
  onCommit,
  onClose,
}: {
  session: Session;
  isWideLandscape: boolean;
  onCommit: (next: Session, savedNotice?: string) => Promise<void>;
  onClose: () => void;
}) {
  const palette = usePalette();
  const s = useThemedStyles(createStyles);
  const [winnerId, setWinnerId] = useState<string | null>(null);
  const [fanText, setFanText] = useState("");
  const [payer, setPayer] = useState<Payer>(null);
  const [multi, setMulti] = useState(false);
  const [winnerIds, setWinnerIds] = useState<string[]>([]);
  const [selectedWinnerId, setSelectedWinnerId] = useState<string | null>(null);
  const [fans, setFans] = useState<Record<string, string>>({});
  const [falseWin, setFalseWin] = useState(false);
  const [falseWinAsSelfDraw, setFalseWinAsSelfDraw] = useState(false);
  const [discarderPaysSelfDraw, setDiscarderPaysSelfDraw] = useState(false);
  const [discarderPaysLoss, setDiscarderPaysLoss] = useState(false);
  const [takeJackpot, setTakeJackpot] = useState(false);
  const [limitHand, setLimitHand] = useState(false);
  const [special, setSpecial] = useState(false);
  const [winNotice, setWinNotice] = useState<string | null>(null);

  const previewWinnerId = multi ? selectedWinnerId : winnerId;
  const previewFan = limitHand
    ? session.rules.maxFan
    : multi
      ? selectedWinnerId
        ? readFan(fans[selectedWinnerId] ?? "")
        : null
      : readFan(fanText);
  const also = useMemo(
    () =>
      multi
        ? winnerIds.flatMap((id) => {
            if (id === selectedWinnerId) return [];
            const value = readFan(fans[id] ?? "");
            return value === null ? [] : [{ playerId: id, fan: value }];
          })
        : [],
    [fans, multi, selectedWinnerId, winnerIds],
  );
  const alsoComplete =
    !multi ||
    also.length === winnerIds.filter((id) => id !== selectedWinnerId).length;
  const winPreview = useMemo(
    () =>
      previewWinnerId &&
      previewFan !== null &&
      alsoComplete &&
      (falseWin || payer !== null)
        ? previewWin(session, {
            winnerId: previewWinnerId,
            fan: previewFan,
            discarderId:
              falseWin || payer === "self-draw" || payer === null ? null : payer,
            also: falseWin ? [] : also,
            falseWin,
            falseWinAsSelfDraw,
            discarderPaysSelfDraw,
            discarderPaysLoss,
            takeJackpot:
              session.rules.jackpotEnabled && !falseWin && !multi && takeJackpot,
            limitHand,
          })
        : null,
    [
      also,
      alsoComplete,
      discarderPaysLoss,
      discarderPaysSelfDraw,
      falseWin,
      falseWinAsSelfDraw,
      limitHand,
      multi,
      payer,
      previewFan,
      previewWinnerId,
      session,
      takeJackpot,
    ],
  );

  function toggleMulti() {
    if (multi) {
      setMulti(false);
      setWinNotice(null);
      if (selectedWinnerId) {
        setWinnerId(selectedWinnerId);
        setFanText(fans[selectedWinnerId] ?? "");
      }
      return;
    }
    if (discarderPaysSelfDraw || discarderPaysLoss) {
      setWinNotice("請先取消包付，先可以開一炮多響");
      return;
    }
    setWinNotice(null);
    setMulti(true);
    setLimitHand(false);
    setTakeJackpot(false);
    if (payer === "self-draw") setPayer(null);
    if (winnerId) {
      setWinnerIds([winnerId]);
      setSelectedWinnerId(winnerId);
      setFans({ [winnerId]: fanText });
    } else {
      setWinnerIds([]);
      setSelectedWinnerId(null);
    }
  }

  function chooseWinner(playerId: string) {
    if (!multi) {
      setWinnerId(playerId);
      if (payer === playerId) setPayer(null);
      return;
    }
    if (
      (discarderPaysSelfDraw || discarderPaysLoss) &&
      !winnerIds.includes(playerId)
    ) {
      setWinNotice("請先取消包付，先可以加入另一個贏家");
      return;
    }
    if (payer === playerId) setPayer(null);
    if (!winnerIds.includes(playerId) && winnerIds.length >= session.seats.length - 1) {
      return;
    }
    setSelectedWinnerId(playerId);
    if (!winnerIds.includes(playerId)) setWinnerIds([...winnerIds, playerId]);
  }

  function toggleFalseWin() {
    if (!falseWin) {
      if (multi && selectedWinnerId) {
        setWinnerId(selectedWinnerId);
        setFanText(fans[selectedWinnerId] ?? "");
      }
      setMulti(false);
      setDiscarderPaysSelfDraw(false);
      setDiscarderPaysLoss(false);
      setTakeJackpot(false);
      setLimitHand(false);
    }
    setFalseWin((current) => !current);
  }

  function toggleLimitHand() {
    setLimitHand((current) => {
      if (!current) {
        setFalseWin(false);
        setMulti(false);
      }
      return !current;
    });
  }

  function toggleCover(kind: "self-draw" | "loss") {
    if (multi) return;
    setWinNotice(null);
    const setter =
      kind === "self-draw" ? setDiscarderPaysSelfDraw : setDiscarderPaysLoss;
    const otherSetter =
      kind === "self-draw" ? setDiscarderPaysLoss : setDiscarderPaysSelfDraw;
    setter((current) => {
      if (!current) {
        otherSetter(false);
        if (payer === "self-draw") setPayer(null);
      }
      return !current;
    });
  }

  async function confirm() {
    if (falseWin) {
      if (!winnerId) return;
      const fan = readFan(fanText);
      if (fan === null) return;
      const next = recordWin(session, {
        winnerId,
        fan,
        discarderId: null,
        falseWin: true,
        falseWinAsSelfDraw,
      });
      if (next !== session) await onCommit(next);
      return;
    }
    if (payer === null) return;
    if (multi) {
      if (discarderPaysSelfDraw || discarderPaysLoss) return;
      if (!selectedWinnerId || payer === "self-draw") return;
      const fan = readFan(fans[selectedWinnerId] ?? "");
      if (fan === null) return;
      if (also.length !== winnerIds.filter((id) => id !== selectedWinnerId).length) return;
      const next = recordWin(session, {
        winnerId: selectedWinnerId,
        fan,
        discarderId: payer,
        also,
      });
      if (next !== session) await onCommit(next);
      return;
    }
    if (!winnerId) return;
    const fan = limitHand ? session.rules.maxFan : readFan(fanText);
    if (fan === null) return;
    const next = recordWin(session, {
      winnerId,
      fan,
      discarderId: payer === "self-draw" ? null : payer,
      discarderPaysSelfDraw,
      discarderPaysLoss,
      takeJackpot: session.rules.jackpotEnabled && takeJackpot,
      limitHand,
    });
    if (next !== session) await onCommit(next, "已記錄這手，分數已更新。");
  }

  const selectedWinnerName = selectedWinnerId
    ? session.players.find((p) => p.id === selectedWinnerId)?.name
    : undefined;
  const activeSpecialTags = [
    falseWin ? "詐糊" : null,
    limitHand ? "例牌" : null,
    falseWin && falseWinAsSelfDraw ? "賠位自摸" : null,
    !falseWin && multi ? "一炮多響" : null,
    !falseWin && discarderPaysSelfDraw ? "包自摸" : null,
    !falseWin && discarderPaysLoss ? "包輸" : null,
  ].filter((tag): tag is string => tag !== null);
  const winWarnings = [
    winRefusal(session.rules, [previewFan ?? NaN, ...also.map((item) => item.fan)])
      ? "番數不足"
      : null,
    session.rules.paymentMode === "half-discard" &&
    (discarderPaysSelfDraw || discarderPaysLoss)
      ? "本手包付，半銃分攤不適用"
      : null,
    discarderPaysSelfDraw && discarderPaysLoss
      ? "包自摸同包輸不能同時開"
      : null,
    multi
      ? winnerIds.length < 2
        ? "多響請選至少兩位贏家，並分別填寫番數。"
        : "一炮多響未支援包自摸或包輸"
      : null,
    winNotice,
    limitHand && (falseWin || multi)
      ? "例牌未支援詐糊或一炮多響"
      : null,
  ].filter((msg): msg is string => Boolean(msg));

  const winnerCard = (
    <SectionCard
      title={falseWin ? "1 · 詐糊玩家" : multi ? "1 · 贏家（可多選）" : "1 · 贏家"}
      badge={
        multi && selectedWinnerId ? (
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => {
              const next = winnerIds.filter((id) => id !== selectedWinnerId);
              setWinnerIds(next);
              setSelectedWinnerId(next[0] ?? null);
            }}
          >
            <ThemedText type="smallBold" style={{ color: palette.negative }}>
              移除此贏家
            </ThemedText>
          </Pressable>
        ) : undefined
      }
    >
      <View style={s.row}>
        {session.seats.map((seat) => {
          const player = session.players.find((item) => item.id === seat.playerId);
          if (!player) return null;
          const chosen = multi ? winnerIds.includes(player.id) : winnerId === player.id;
          const editingThis = multi && player.id === selectedWinnerId;
          const multiFan = multi ? fans[player.id] : undefined;
          return (
            <GlassChip
              key={player.id}
              selected={chosen}
              editing={editingThis}
              accessibilityLabel={editingThis ? `${player.name} · 番數` : player.name}
              onPress={() => chooseWinner(player.id)}
              style={isWideLandscape ? s.chipQuarter : s.chipHalf}
            >
              <PlayerAvatar avatar={player.avatar} size={24} />
              <ThemedText
                numberOfLines={1}
                style={[s.chipText, chosen && s.chipTextSelected]}
              >
                {player.name}
              </ThemedText>
              {multi && chosen ? (
                <View style={[s.miniBadge, editingThis && s.miniBadgeActive]}>
                  <ThemedText
                    style={[s.miniBadgeText, editingThis && { color: "#FFFFFF" }]}
                  >
                    {multiFan ? `${multiFan}番` : "待選"}
                  </ThemedText>
                </View>
              ) : null}
            </GlassChip>
          );
        })}
      </View>
    </SectionCard>
  );

  const fanCard = (
    <SectionCard
      title="2 · 番數"
      badge={
        multi && selectedWinnerName ? (
          <StatusPill label={`正設定：${selectedWinnerName}`} />
        ) : limitHand ? (
          <StatusPill label={`例牌 · ${session.rules.maxFan} 番`} />
        ) : undefined
      }
    >
      {limitHand ? (
        <View style={s.infoRow}>
          <ThemedText type="small" style={{ color: palette.primary, fontWeight: "600" }}>
            {`按滿糊 ${session.rules.maxFan} 番計算`}
          </ThemedText>
        </View>
      ) : (
        <FanChipGrid
          accessibilityLabel="選擇番數"
          rows={session.rules.rows}
          minFan={session.rules.minFan}
          maxFan={session.rules.maxFan}
          selectedFan={previewFan}
          onSelect={(fan) => {
            if (multi && selectedWinnerId) {
              setFans((current) => ({ ...current, [selectedWinnerId]: String(fan) }));
            } else {
              setFanText(String(fan));
            }
          }}
        />
      )}
    </SectionCard>
  );

  const payerCard = !falseWin ? (
    <SectionCard title="3 · 自摸 / 出銃">
      <View style={s.row}>
        {multi || discarderPaysSelfDraw || discarderPaysLoss ? null : (
          <GlassChip
            selected={payer === "self-draw"}
            accessibilityLabel="自摸"
            onPress={() => setPayer("self-draw")}
            style={s.chipHalf}
          >
            <ThemedText
              numberOfLines={1}
              style={[s.chipText, payer === "self-draw" && s.chipTextSelected]}
            >
              自摸
            </ThemedText>
          </GlassChip>
        )}
        {session.seats.map((seat) => {
          const player = session.players.find((item) => item.id === seat.playerId);
          const blocked = multi
            ? winnerIds.includes(player?.id ?? "")
            : player?.id === winnerId;
          if (!player || blocked) return null;
          const active = payer === player.id;
          return (
            <GlassChip
              key={`discard-${player.id}`}
              selected={active}
              accessibilityLabel={`出銃者 ${player.name}`}
              onPress={() => setPayer(player.id)}
              style={s.chipHalf}
            >
              <PlayerAvatar avatar={player.avatar} size={22} />
              <ThemedText
                numberOfLines={1}
                style={[s.chipText, active && s.chipTextSelected]}
              >
                {`出銃 · ${player.name}`}
              </ThemedText>
            </GlassChip>
          );
        })}
      </View>
      {session.rules.jackpotEnabled && !multi ? (
        <>
          <View style={s.divider} />
          <Choice
            label={`領取彩池 ${takeJackpot ? "開" : "關"}`}
            onPress={() => setTakeJackpot((value) => !value)}
            selected={takeJackpot}
          />
        </>
      ) : null}
    </SectionCard>
  ) : null;

  const previewCard = (
    <View style={s.card} accessibilityLiveRegion="polite">
      <View style={s.previewHeader}>
        <ThemedText style={s.sectionTitle}>本手預覽</ThemedText>
        <View style={s.totalWrap}>
          <ThemedText type="small" themeColor="textSecondary">
            {falseWin ? "罰則總額" : "本手淨變動"}
          </ThemedText>
          <ThemedText style={s.totalValue}>
            {winPreview ? formatBalance(winPreview.total) : "—"}
          </ThemedText>
        </View>
      </View>
      {winPreview ? (
        <>
          <View style={s.previewLines}>
            {formatWinPreview(winPreview).map((line) => (
              <ThemedText
                key={line}
                type="small"
                themeColor="textSecondary"
                accessibilityLanguage={APP_LOCALE}
              >
                {line.replaceAll("Jackpot", "彩池")}
              </ThemedText>
            ))}
          </View>
          <View style={s.divider} />
          <View style={s.deltaList}>
            {winPreview.deltas.map((delta) => (
              <View key={delta.playerId} style={s.deltaRow}>
                <ThemedText style={{ fontWeight: "600" }}>
                  {session.players.find((p) => p.id === delta.playerId)?.name}
                </ThemedText>
                <ThemedText
                  style={[s.deltaAmount, { color: balanceColor(scoreSign(delta.delta), palette.muted, palette) }]}
                >
                  {formatBalance(delta.delta)}
                </ThemedText>
              </View>
            ))}
          </View>
        </>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          請先揀贏家、番數同派彩方式。
        </ThemedText>
      )}
    </View>
  );

  const warningBanner =
    winWarnings.length > 0 ? (
      <View style={s.warningBox}>
        {winWarnings.map((msg) => (
          <ThemedText
            key={msg}
            type="small"
            accessibilityLanguage={APP_LOCALE}
            style={{ color: palette.orangeText, fontWeight: "600" }}
          >
            {msg}
          </ThemedText>
        ))}
      </View>
    ) : null;

  const specialCard = (
    <View style={s.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="特殊規則"
        accessibilityState={{ expanded: special }}
        onPress={() => setSpecial((v) => !v)}
        style={({ pressed }) => [s.specialHeader, pressed && { opacity: 0.72 }]}
      >
        <View style={s.specialTitleRow}>
          <ThemedText style={s.sectionTitle}>特殊規則</ThemedText>
          {activeSpecialTags.map((tag) => (
            <StatusPill key={tag} label={tag} />
          ))}
        </View>
        {special ? (
          <ChevronUp size={18} color={palette.muted} aria-hidden />
        ) : (
          <ChevronDown size={18} color={palette.muted} aria-hidden />
        )}
      </Pressable>
      {special ? (
        <View style={s.specialBody}>
          <View style={s.divider} />
          <Choice label={`詐糊 ${falseWin ? "開" : "關"}`} onPress={toggleFalseWin} selected={falseWin} />
          <View style={s.divider} />
          <Choice label={`例牌 ${limitHand ? "開" : "關"}`} onPress={toggleLimitHand} selected={limitHand} />
          {falseWin ? (
            <>
              <View style={s.divider} />
              <Choice
                label={`詐糊賠位自摸 ${falseWinAsSelfDraw ? "開" : "關"}`}
                onPress={() => setFalseWinAsSelfDraw((v) => !v)}
                selected={falseWinAsSelfDraw}
              />
            </>
          ) : (
            <>
              <View style={s.divider} />
              <Choice label={`一炮多響 ${multi ? "開" : "關"}`} onPress={toggleMulti} selected={multi} />
              <View style={s.divider} />
              <Choice
                label={`出銃者包自摸 ${discarderPaysSelfDraw ? "開" : "關"}`}
                onPress={() => toggleCover("self-draw")}
                selected={discarderPaysSelfDraw}
                disabled={multi}
              />
              <View style={s.divider} />
              <Choice
                label={`出銃者包輸 ${discarderPaysLoss ? "開" : "關"}`}
                onPress={() => toggleCover("loss")}
                selected={discarderPaysLoss}
                disabled={multi}
              />
            </>
          )}
        </View>
      ) : null}
    </View>
  );

  return (
    <PopupShell
      title={falseWin ? "詐糊記分" : "食糊記分"}
      subtitle={falseWin ? "揀詐糊玩家及番數" : "揀贏家、番數同派彩方式"}
      badge={session.rules.name}
      isWideLandscape={isWideLandscape}
      left={<>{winnerCard}{fanCard}{payerCard}</>}
      right={<>{previewCard}{warningBanner}{specialCard}</>}
      stack={<>{winnerCard}{fanCard}{payerCard}{specialCard}{warningBanner}{previewCard}</>}
      footer={
        <PopupFooter
          onCancel={onClose}
          primaryLabel="確認記分"
          primaryDisabled={!winPreview || (multi && winnerIds.length < 2)}
          onPrimary={() => {
            void confirm();
          }}
        />
      }
    />
  );
}

export function RulesPopup({
  session,
  isWideLandscape,
  onChangeNextRules,
  onClose,
}: {
  session: Session;
  isWideLandscape: boolean;
  onChangeNextRules: () => void;
  onClose: () => void;
}) {
  const palette = usePalette();
  const s = useThemedStyles(createStyles);
  const paymentLabel = session.rules.paymentMode === "full-discard" ? "全銃" : "半銃";
  const overviewItems = [
    { label: "人數", value: `${session.seats.length} 人麻雀` },
    { label: "派彩方式", value: paymentLabel },
    { label: "起糊 / 滿糊", value: `${session.rules.minFan}番 – ${session.rules.maxFan}番` },
    { label: "自摸倍數", value: `×${formatMultiplier(session.rules.multiplier)}` },
  ];

  const overviewCard = (
    <SectionCard title="基本玩法">
      <View style={s.row}>
        {overviewItems.map((item) => (
          <View key={item.label} style={s.metricBox}>
            <ThemedText style={s.metricLabel}>{item.label}</ThemedText>
            <ThemedText numberOfLines={1} style={s.metricValue}>
              {item.value}
            </ThemedText>
          </View>
        ))}
      </View>
    </SectionCard>
  );

  const optionsCard = (
    <SectionCard title="進階選項">
      <View style={s.optionList}>
        <View style={s.optionRow}>
          <ThemedText style={s.optionLabel}>彩池</ThemedText>
          <StatusPill
            label={session.rules.jackpotEnabled ? "開啟" : "關閉"}
            active={session.rules.jackpotEnabled}
          />
        </View>
        <View style={s.divider} />
        <View style={s.optionRow}>
          <ThemedText style={s.optionLabel}>流局供款</ThemedText>
          <ThemedText
            style={[s.optionValue, !session.rules.jackpotEnabled && { color: palette.muted }]}
          >
            {formatAmount(session.rules.jackpotContribution)}
          </ThemedText>
        </View>
        <View style={s.divider} />
        <View style={s.optionRow}>
          <ThemedText style={s.optionLabel}>紀錄莊家及圈風</ThemedText>
          <StatusPill
            label={session.rules.trackDealer ? "開啟" : "關閉"}
            active={session.rules.trackDealer}
          />
        </View>
        <View style={s.divider} />
        <View style={s.optionRow}>
          <ThemedText style={s.optionLabel}>流局時過莊</ThemedText>
          <StatusPill
            label={session.rules.passDealerOnDraw ? "開啟" : "關閉"}
            active={session.rules.passDealerOnDraw}
          />
        </View>
      </View>
    </SectionCard>
  );

  const fanTableCard = (
    <SectionCard
      title="番數分表"
      badge={<StatusPill label={`${session.rules.minFan}–${session.rules.maxFan} 番`} />}
    >
      {session.rules.rows.length > 0 ? (
        <View style={s.rulesTable}>
          <View style={s.rulesTableHeader}>
            <ThemedText style={[s.rulesTableHeaderText, { flex: 0.9 }]}>番數</ThemedText>
            <ThemedText style={[s.rulesTableHeaderText, { flex: 1.1, textAlign: "right" }]}>
              食糊分數
            </ThemedText>
            <ThemedText style={[s.rulesTableHeaderText, { flex: 1.1, textAlign: "right" }]}>
              自摸分數
            </ThemedText>
          </View>
          {session.rules.rows.map((row, index) => {
            const inRange = row.fan >= session.rules.minFan && row.fan <= session.rules.maxFan;
            const isMin = row.fan === session.rules.minFan;
            const isMax = row.fan === session.rules.maxFan;
            const boundLabel = isMin && isMax ? "起/滿" : isMin ? "起" : isMax ? "滿" : null;
            return (
              <View
                key={row.fan}
                style={[
                  s.rulesTableRow,
                  index > 0 && s.rulesTableRowDivider,
                  !inRange && s.rulesTableRowMuted,
                ]}
              >
                <View style={s.rulesFanCol}>
                  <ThemedText style={s.rulesFanCellText}>{`${row.fan}番`}</ThemedText>
                  {boundLabel ? (
                    <View style={s.rulesBoundTag}>
                      <ThemedText style={s.rulesBoundTagText}>{boundLabel}</ThemedText>
                    </View>
                  ) : null}
                </View>
                <ThemedText style={s.rulesScoreCell}>{formatAmount(row.ordinary)}</ThemedText>
                <ThemedText style={[s.rulesScoreCell, inRange && s.rulesSelfDrawCell]}>
                  {formatAmount(selfDrawAmount(session.rules, row.fan))}
                </ThemedText>
              </View>
            );
          })}
        </View>
      ) : (
        <ThemedText type="small" themeColor="textSecondary" style={s.emptyBox}>
          未有番數設定
        </ThemedText>
      )}
    </SectionCard>
  );

  return (
    <PopupShell
      title="牌局設定"
      subtitle={`${session.seats.length}人麻雀 · ${paymentLabel} · ${session.rules.minFan}–${session.rules.maxFan}番`}
      badge={session.rules.name}
      isWideLandscape={isWideLandscape}
      leftStyle={s.col}
      rightStyle={s.rulesRightCol}
      left={<>{overviewCard}{optionsCard}</>}
      right={fanTableCard}
      footer={
        <>
          <Action label="關閉" onPress={onClose} style={{ flex: 1 }} />
          <Action
            label="改下一手玩法"
            primary
            onPress={onChangeNextRules}
            style={{ flex: 1 }}
          />
        </>
      }
    />
  );
}

export function AdjustPopup({
  session,
  isWideLandscape,
  onPersist,
  onClose,
}: {
  session: Session;
  isWideLandscape: boolean;
  onPersist: (next: Session) => Promise<void>;
  onClose: () => void;
}) {
  const theme = useTheme();
  const palette = usePalette();
  const s = useThemedStyles(createStyles);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [note, setNote] = useState("");

  const selectedPlayer = playerId
    ? (session.players.find((p) => p.id === playerId) ?? null)
    : null;
  let parsedDelta: Score | null = null;
  if (text.trim() !== "") {
    try {
      const value = Score.fromString(text.trim());
      if (!value.equals(ZERO_SCORE)) parsedDelta = value;
    } catch {
      parsedDelta = null;
    }
  }
  const hasInvalidAmount = text.trim() !== "" && parsedDelta === null;
  const trimmedNote = note.trim();
  const afterBalance =
    selectedPlayer && parsedDelta
      ? Score.fromString(selectedPlayer.balance).add(parsedDelta).toExact()
      : null;
  const beforeSign = selectedPlayer ? scoreSign(selectedPlayer.balance) : 0;
  const afterSign = afterBalance !== null ? scoreSign(afterBalance) : 0;
  const adjustReady =
    selectedPlayer !== null && parsedDelta !== null && trimmedNote !== "";

  async function confirm() {
    if (!playerId || trimmedNote === "") return;
    let next;
    try {
      next = adjustScore(session, playerId, text, trimmedNote);
    } catch {
      return;
    }
    if (next !== session) await onPersist(next);
  }

  const playerCard = (
    <SectionCard
      title="1 · 選擇玩家"
      badge={
        <StatusPill
          label={selectedPlayer ? `已揀 ${selectedPlayer.name}` : `${session.players.length} 位`}
        />
      }
    >
      <View style={s.row}>
        {session.players.map((player) => {
          const seat = session.seats.find((item) => item.playerId === player.id) ?? null;
          const wind = seat ? compassWindForSeat(session, seat.index) : null;
          return (
            <PlayerChip
              key={player.id}
              avatar={player.avatar}
              meta={seat ? `${wind ? `${compassLabel(wind)} · ` : ""}座位 ${seat.index + 1}` : "未入座"}
              name={player.name}
              balance={player.balance}
              selected={playerId === player.id}
              accessibilityLabel={player.name}
              onPress={() => setPlayerId((current) => (current === player.id ? null : player.id))}
            />
          );
        })}
      </View>
    </SectionCard>
  );

  const formCard = (
    <SectionCard title="2 · 金額與原因">
      <View style={s.fieldGroup}>
        <View style={s.sectionHeader}>
          <ThemedText style={s.fieldLabel}>調整金額</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            正數加分 · 負數扣分
          </ThemedText>
        </View>
        <TextInput
          accessibilityLabel="調分金額"
          accessibilityLanguage={APP_LOCALE}
          onChangeText={setText}
          placeholder="金額，例如 -4 或 3/2"
          placeholderTextColor={theme.textSecondary}
          style={[s.input, { color: theme.text }]}
          value={text}
        />
        {hasInvalidAmount ? (
          <ThemedText type="small" style={{ color: palette.negative }}>
            請輸入非 0 嘅數字或分數（例如 -4、10、3/2）。
          </ThemedText>
        ) : null}
      </View>
      <View style={s.divider} />
      <View style={s.fieldGroup}>
        <ThemedText style={s.fieldLabel}>調分原因</ThemedText>
        <TextInput
          accessibilityLabel="調分原因"
          accessibilityLanguage={APP_LOCALE}
          onChangeText={setNote}
          placeholder="原因（例如：補記錯分、錯扣更正）"
          placeholderTextColor={theme.textSecondary}
          style={[s.input, { color: theme.text }]}
          value={note}
        />
      </View>
    </SectionCard>
  );

  const previewCard = (
    <SectionCard
      title="調整預覽"
      preview
      liveRegion="polite"
      badge={<StatusPill label={adjustReady ? "可以調分" : "未完成"} active={adjustReady} />}
    >
      <TransferPreview
        leftLabel={`調整前${selectedPlayer ? ` · ${selectedPlayer.name}` : ""}`}
        leftValue={selectedPlayer ? formatBalance(selectedPlayer.balance) : "未選擇"}
        leftFilled={selectedPlayer !== null}
        leftColor={selectedPlayer ? balanceColor(beforeSign, palette.ink, palette) : undefined}
        rightLabel={`調整後${parsedDelta ? ` (${formatBalance(parsedDelta.toExact())})` : ""}`}
        rightValue={afterBalance !== null ? formatBalance(afterBalance) : "—"}
        rightFilled={afterBalance !== null}
        rightColor={afterBalance !== null ? balanceColor(afterSign, palette.ink, palette) : undefined}
        ready={adjustReady}
      />
      <View style={s.divider} />
      <ThemedText type="small" themeColor="textSecondary" accessibilityLanguage={APP_LOCALE}>
        {adjustReady && selectedPlayer && parsedDelta
          ? `記錄會顯示「調分 ${trimmedNote}」，${selectedPlayer.name} 變動 ${formatBalance(parsedDelta.toExact())}。`
          : "這是獨立更正，不是相沖結算。請揀玩家、輸入非 0 金額同填寫原因。"}
      </ThemedText>
    </SectionCard>
  );

  return (
    <PopupShell
      title="調分"
      subtitle="只改單一玩家分數，不改食糊、莊家或彩池"
      badge="獨立更正"
      isWideLandscape={isWideLandscape}
      left={<>{playerCard}{formCard}</>}
      right={previewCard}
      footer={
        <PopupFooter
          onCancel={onClose}
          primaryLabel="確認調分"
          primaryDisabled={!adjustReady}
          onPrimary={() => {
            void confirm();
          }}
        />
      }
    />
  );
}

export function SwapPopup({
  session,
  reserves,
  isWideLandscape,
  onPersist,
  onClose,
}: {
  session: Session;
  reserves: Player[];
  isWideLandscape: boolean;
  onPersist: (next: Session, closeModal?: boolean) => Promise<void>;
  onClose: () => void;
}) {
  const theme = useTheme();
  const palette = usePalette();
  const s = useThemedStyles(createStyles);
  const [seatIndex, setSeatIndex] = useState<number | null>(null);
  const [incomingId, setIncomingId] = useState<string | null>(null);
  const [reserveName, setReserveName] = useState("");
  const usedAvatars = session.players.map((p) => p.avatar);
  const [reserveAvatar, setReserveAvatar] = useState<PlayerLogoId>(() =>
    nextUnusedPlayerLogo(usedAvatars),
  );
  const [reservePickerOpen, setReservePickerOpen] = useState(false);
  const [billToOriginal, setBillToOriginal] = useState(false);

  const activeReserveAvatar = usedAvatars.includes(reserveAvatar)
    ? nextUnusedPlayerLogo(usedAvatars)
    : reserveAvatar;

  const selectedSeat =
    seatIndex !== null ? (session.seats.find((item) => item.index === seatIndex) ?? null) : null;
  const outgoingPlayer = selectedSeat
    ? (session.players.find((p) => p.id === selectedSeat.playerId) ?? null)
    : null;
  const outgoingWind = selectedSeat ? compassWindForSeat(session, selectedSeat.index) : null;
  const incomingPlayer =
    incomingId !== null ? (reserves.find((p) => p.id === incomingId) ?? null) : null;
  const swapReady = outgoingPlayer !== null && incomingPlayer !== null;

  async function addNamedReserve() {
    const next = addReserve(session, reserveName, activeReserveAvatar);
    if (next === session) return;
    const added = next.players[next.players.length - 1];
    if (added) setIncomingId(added.id);
    setReserveName("");
    setReservePickerOpen(false);
    setReserveAvatar(nextUnusedPlayerLogo(next.players.map((p) => p.avatar)));
    await onPersist(next, false);
  }

  async function confirmSwap() {
    if (incomingId === null || seatIndex === null) return;
    const next = substitute(session, incomingId, seatIndex, billToOriginal);
    if (next !== session) await onPersist(next, true);
  }

  const seatCard = (
    <SectionCard
      title="1 · 換出在座玩家"
      badge={<StatusPill label={outgoingPlayer ? `已揀 ${outgoingPlayer.name}` : `${session.seats.length} 位`} />}
    >
      <View style={s.row}>
        {session.seats.map((seat) => {
          const player = session.players.find((item) => item.id === seat.playerId);
          const wind = compassWindForSeat(session, seat.index);
          const isDealer = session.rules.trackDealer && player?.id === session.dealerId;
          return (
            <PlayerChip
              key={seat.index}
              avatar={player?.avatar}
              meta={`${wind ? `${compassLabel(wind)} · ` : ""}座位 ${seat.index + 1}`}
              name={player?.name ?? ""}
              balance={player?.balance}
              tag={isDealer ? { label: "莊", tone: "dealer" } : undefined}
              selected={seatIndex === seat.index}
              accessibilityLabel={`座位 ${seat.index + 1} ${player?.name ?? ""}`}
              onPress={() => setSeatIndex((current) => (current === seat.index ? null : seat.index))}
            />
          );
        })}
      </View>
    </SectionCard>
  );

  const incomingCard = (
    <SectionCard title="2 · 換入玩家" badge={<StatusPill label={`${reserves.length} 位後備`} />}>
      {reserves.length > 0 ? (
        <View style={s.row}>
          {reserves.map((player) => {
            const active = incomingId === player.id;
            return (
              <GlassChip
                key={player.id}
                selected={active}
                accessibilityLabel={`後備玩家 ${player.name}`}
                onPress={() => setIncomingId((current) => (current === player.id ? null : player.id))}
                style={s.chipHalf}
                innerStyle={{ justifyContent: "space-between" }}
              >
                <View style={s.seatIdentity}>
                  <PlayerAvatar avatar={player.avatar} size={24} />
                  <ThemedText numberOfLines={1} style={[s.chipText, active && s.chipTextSelected]}>
                    {player.name}
                  </ThemedText>
                </View>
                <ThemedText style={[s.balanceText, { color: balanceColor(scoreSign(player.balance), palette.muted, palette) }]}>
                  {formatBalance(player.balance)}
                </ThemedText>
              </GlassChip>
            );
          })}
        </View>
      ) : (
        <ThemedText type="small" themeColor="textSecondary" style={s.emptyBox}>
          未有未入座玩家，可喺下方直接新增。
        </ThemedText>
      )}
      <View style={s.divider} />
      <View style={s.addWrap}>
        <View style={s.sectionHeader}>
          <ThemedText style={s.fieldLabel}>新增後備玩家</ThemedText>
          <Pressable
            accessibilityRole="button"
            hitSlop={6}
            onPress={() => setReservePickerOpen((value) => !value)}
          >
            <ThemedText type="small" style={{ color: palette.primary, fontWeight: "600" }}>
              {reservePickerOpen ? "收起頭像" : "揀選頭像"}
            </ThemedText>
          </Pressable>
        </View>
        <AvatarInputRow
          avatar={activeReserveAvatar}
          pickerOpen={reservePickerOpen}
          onTogglePicker={() => setReservePickerOpen((value) => !value)}
          avatarLabel="選擇新後備玩家頭像"
          inputLabel="新增未入座玩家名稱"
          placeholder="輸入玩家名稱"
          value={reserveName}
          onChangeText={setReserveName}
          onSubmitEditing={() => {
            void addNamedReserve();
          }}
          returnKeyType="done"
          textColor={theme.text}
          placeholderTextColor={theme.textSecondary}
          trailing={
            <Action
              label="加入"
              icon={Plus}
              onPress={() => {
                void addNamedReserve();
              }}
              disabled={reserveName.trim() === ""}
              style={s.addButton}
            />
          }
          pickerSelected={activeReserveAvatar}
          pickerDisabledIds={usedAvatars}
          onSelectLogo={(id) => {
            if (usedAvatars.includes(id)) return;
            setReserveAvatar(id);
            setReservePickerOpen(false);
          }}
        />
      </View>
    </SectionCard>
  );

  const previewCard = (
    <SectionCard
      title="換人預覽"
      preview
      liveRegion="polite"
      badge={<StatusPill label={swapReady ? "可以換人" : "未完成"} active={swapReady} />}
    >
      <TransferPreview
        leftLabel={`換出${selectedSeat ? ` · ${outgoingWind ? compassLabel(outgoingWind) : `座位 ${selectedSeat.index + 1}`}` : ""}`}
        leftValue={outgoingPlayer?.name ?? "未選擇"}
        leftFilled={outgoingPlayer !== null}
        rightLabel="換入 · 後備"
        rightValue={incomingPlayer?.name ?? "未選擇"}
        rightFilled={incomingPlayer !== null}
        ready={swapReady}
      />
      <View style={s.divider} />
      <ThemedText type="small" themeColor="textSecondary">
        {billToOriginal && outgoingPlayer && incomingPlayer
          ? `之後 ${incomingPlayer.name} 嘅贏輸會計入 ${outgoingPlayer.name} 帳目。`
          : billToOriginal
            ? "已開啟入原玩家帳：換入後嘅贏輸會計入原在座玩家。"
            : "原玩家保留現有分數，換入玩家獨立計分。"}
      </ThemedText>
    </SectionCard>
  );

  const billingCard = (
    <SectionCard title="計帳設定">
      <Choice
        label={`入原玩家帳 ${billToOriginal ? "開" : "關"}`}
        onPress={() => setBillToOriginal((value) => !value)}
        selected={billToOriginal}
      />
      <ThemedText type="small" themeColor="textSecondary">
        開啟後，換入玩家之後嘅贏輸會直接入落原玩家帳目。
      </ThemedText>
    </SectionCard>
  );

  return (
    <PopupShell
      title="換人"
      subtitle="揀要換出嘅在座玩家同換入嘅後備玩家"
      badge={`${session.seats.length} 在座 · ${reserves.length} 後備`}
      isWideLandscape={isWideLandscape}
      left={<>{seatCard}{incomingCard}</>}
      right={<>{previewCard}{billingCard}</>}
      stack={<>{seatCard}{incomingCard}{billingCard}{previewCard}</>}
      footer={
        <PopupFooter
          onCancel={onClose}
          primaryLabel="確認換人"
          primaryDisabled={!swapReady}
          onPrimary={() => {
            void confirmSwap();
          }}
        />
      }
    />
  );
}

export function RosterPopup({
  session,
  isWideLandscape,
  onPersist,
  onClose,
}: {
  session: Session;
  isWideLandscape: boolean;
  onPersist: (next: Session) => Promise<void>;
  onClose: () => void;
}) {
  const theme = useTheme();
  const palette = usePalette();
  const s = useThemedStyles(createStyles);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);
  const [swapA, setSwapA] = useState<number | null>(null);
  const [swapB, setSwapB] = useState<number | null>(null);

  const selectedPlayer = playerId
    ? (session.players.find((p) => p.id === playerId) ?? null)
    : null;
  const otherAvatars = selectedPlayer
    ? session.players.filter((p) => p.id !== selectedPlayer.id).map((p) => p.avatar)
    : [];
  const trimmedName = name.trim();
  const hasDuplicateName =
    selectedPlayer !== null &&
    trimmedName !== "" &&
    session.players.some((p) => p.id !== selectedPlayer.id && p.name === trimmedName);
  const canRename =
    selectedPlayer !== null &&
    trimmedName !== "" &&
    trimmedName !== selectedPlayer.name &&
    [...trimmedName].length <= 40 &&
    !hasDuplicateName;
  const selectedRemovable =
    selectedPlayer !== null && canRemovePlayer(session, selectedPlayer.id);

  const seatAObj = swapA !== null ? (session.seats.find((item) => item.index === swapA) ?? null) : null;
  const seatBObj = swapB !== null ? (session.seats.find((item) => item.index === swapB) ?? null) : null;
  const seatAPlayer = seatAObj ? (session.players.find((p) => p.id === seatAObj.playerId) ?? null) : null;
  const seatBPlayer = seatBObj ? (session.players.find((p) => p.id === seatBObj.playerId) ?? null) : null;
  const seatAWind = seatAObj ? compassWindForSeat(session, seatAObj.index) : null;
  const seatBWind = seatBObj ? compassWindForSeat(session, seatBObj.index) : null;
  const swapSeatsReady = swapA !== null && swapB !== null;
  const nextDealerName = swapSeatsReady
    ? (session.players.find((p) => p.id === nextDealerId(swapSeats(session, swapA, swapB)))?.name ?? "")
    : "";

  const playerManageCard = (
    <SectionCard
      title="1 · 玩家名單"
      badge={<StatusPill label={selectedPlayer ? `已揀 ${selectedPlayer.name}` : `${session.players.length} 位`} />}
    >
      <View style={s.row}>
        {session.players.map((player) => {
          const seat = session.seats.find((item) => item.playerId === player.id) ?? null;
          const wind = seat ? compassWindForSeat(session, seat.index) : null;
          const isDealer = session.rules.trackDealer && player.id === session.dealerId;
          const removable = canRemovePlayer(session, player.id);
          return (
            <PlayerChip
              key={player.id}
              avatar={player.avatar}
              meta={seat ? `${wind ? `${compassLabel(wind)} · ` : ""}座位 ${seat.index + 1}` : "未入座"}
              name={player.name}
              balance={player.balance}
              tag={
                removable
                  ? { label: "可移除", tone: "removable" }
                  : isDealer
                    ? { label: "莊", tone: "dealer" }
                    : undefined
              }
              selected={playerId === player.id}
              accessibilityLabel={`${player.name}${removable ? "，可移除" : ""}`}
              onPress={() => {
                const deselect = playerId === player.id;
                setPlayerId(deselect ? null : player.id);
                setName(deselect ? "" : player.name);
                setAvatarPickerOpen(false);
              }}
            />
          );
        })}
      </View>
      <View style={s.divider} />
      <View style={s.addWrap}>
        <View style={s.sectionHeader}>
          <ThemedText style={s.fieldLabel}>改名、頭像與移除</ThemedText>
          <ThemedText
            type="small"
            themeColor={hasDuplicateName ? undefined : "textSecondary"}
            style={hasDuplicateName ? { color: palette.negative } : undefined}
          >
            {hasDuplicateName
              ? "名稱重複"
              : selectedPlayer
                ? selectedRemovable
                  ? "未落場且 0 分，可移除"
                  : "已落場或有分數，不可移除"
                : "先揀一位玩家"}
          </ThemedText>
        </View>
        <AvatarInputRow
          avatar={selectedPlayer?.avatar ?? "cat"}
          pickerOpen={avatarPickerOpen}
          disabled={selectedPlayer === null}
          onTogglePicker={() => setAvatarPickerOpen((value) => !value)}
          avatarLabel="更改玩家頭像"
          inputLabel="玩家名稱"
          placeholder={selectedPlayer ? "輸入新玩家名稱" : "請先喺上方揀玩家"}
          value={name}
          onChangeText={setName}
          textColor={theme.text}
          placeholderTextColor={theme.textSecondary}
          pickerSelected={selectedPlayer?.avatar ?? "cat"}
          pickerDisabledIds={otherAvatars}
          onSelectLogo={(id) => {
            if (!selectedPlayer) return;
            setAvatarPickerOpen(false);
            const next = setPlayerAvatar(session, selectedPlayer.id, id);
            if (next !== session) void onPersist(next);
          }}
        />
        <View style={s.footer}>
          <Action
            label="改名"
            primary
            disabled={!canRename}
            style={{ flex: 1 }}
            onPress={() => {
              if (!playerId) return;
              const next = renamePlayer(session, playerId, name);
              if (next !== session) void onPersist(next);
            }}
          />
          <Action
            label="移除"
            destructive
            disabled={!selectedRemovable}
            style={{ flex: 1 }}
            onPress={() => {
              if (!playerId) return;
              const next = removePlayer(session, playerId);
              if (next === session) return;
              setPlayerId(null);
              setName("");
              void onPersist(next);
            }}
          />
        </View>
      </View>
    </SectionCard>
  );

  const seatSwapCard = (
    <SectionCard
      title="2 · 在座換位"
      badge={<StatusPill label={swapSeatsReady ? "可以換位" : "揀兩個座位"} active={swapSeatsReady} />}
    >
      <View style={s.row}>
        {session.seats.map((seat) => {
          const player = session.players.find((item) => item.id === seat.playerId);
          const wind = compassWindForSeat(session, seat.index);
          const isDealer = session.rules.trackDealer && player?.id === session.dealerId;
          const isA = swapA === seat.index;
          const isB = swapB === seat.index;
          const isSelected = isA || isB;
          return (
            <PlayerChip
              key={seat.index}
              avatar={player?.avatar}
              meta={`${wind ? `${compassLabel(wind)} · ` : ""}座位 ${seat.index + 1}`}
              name={player?.name ?? ""}
              balance={player?.balance}
              tag={
                isSelected
                  ? { label: isA ? "1" : "2", tone: "active" }
                  : isDealer
                    ? { label: "莊", tone: "dealer" }
                    : undefined
              }
              selected={isSelected}
              accessibilityLabel={`座位 ${seat.index + 1} ${player?.name ?? ""}`}
              onPress={() => {
                if (swapA === seat.index) {
                  setSwapA(swapB);
                  setSwapB(null);
                  return;
                }
                if (swapB === seat.index) {
                  setSwapB(null);
                  return;
                }
                if (swapA === null || (swapA !== null && swapB !== null)) {
                  setSwapA(seat.index);
                  setSwapB(null);
                  return;
                }
                setSwapB(seat.index);
              }}
            />
          );
        })}
      </View>
      <View style={s.divider} />
      <TransferPreview
        leftLabel={`座位 1${seatAObj ? ` · ${seatAWind ? compassLabel(seatAWind) : `座位 ${seatAObj.index + 1}`}` : ""}`}
        leftValue={seatAPlayer?.name ?? "未選擇"}
        leftFilled={seatAPlayer !== null}
        rightLabel={`座位 2${seatBObj ? ` · ${seatBWind ? compassLabel(seatBWind) : `座位 ${seatBObj.index + 1}`}` : ""}`}
        rightValue={seatBPlayer?.name ?? "未選擇"}
        rightFilled={seatBPlayer !== null}
        ready={swapSeatsReady}
        icon={ArrowLeftRight}
      />
      <ThemedText type="small" themeColor="textSecondary" accessibilityLanguage={APP_LOCALE}>
        {swapSeatsReady
          ? `換位唔會改動分數、莊家或圈風。${session.rules.trackDealer && nextDealerName ? `過莊會到 ${nextDealerName}。` : ""}`
          : "揀兩個在座座位即可對調位置，分數、莊家及圈風保持不變。"}
      </ThemedText>
      <Action
        label="確認換位"
        primary
        disabled={!swapSeatsReady}
        onPress={() => {
          if (swapA === null || swapB === null) return;
          const next = swapSeats(session, swapA, swapB);
          if (next === session) return;
          setSwapA(null);
          setSwapB(null);
          void onPersist(next);
        }}
      />
    </SectionCard>
  );

  return (
    <PopupShell
      title="玩家管理"
      subtitle="改名、移除未落場後備或對調在座位置"
      badge={`${session.players.length} 位玩家`}
      isWideLandscape={isWideLandscape}
      leftStyle={s.col}
      rightStyle={s.col}
      left={playerManageCard}
      right={seatSwapCard}
      footer={<Action label="完成" onPress={onClose} style={{ flex: 1 }} />}
    />
  );
}

export function RevisePopup({
  session,
  isWideLandscape,
  onPersist,
  onClose,
}: {
  session: Session;
  isWideLandscape: boolean;
  onPersist: (next: Session) => Promise<void>;
  onClose: () => void;
}) {
  const theme = useTheme();
  const palette = usePalette();
  const s = useThemedStyles(createStyles);
  const initialWin = [...session.ledger]
    .reverse()
    .find((entry) => entry.action?.type === "win");
  const [entryId, setEntryId] = useState<string | null>(initialWin?.id ?? null);
  const [fanText, setFanText] = useState(
    initialWin?.action?.type === "win" ? String(initialWin.action.input.fan) : "",
  );
  const [error, setError] = useState<string | null>(null);

  const winEntriesCount = useMemo(
    () => session.ledger.filter((entry) => entry.action?.type === "win").length,
    [session.ledger],
  );
  const selectedEntry = entryId
    ? (session.ledger.find((entry) => entry.id === entryId) ?? null)
    : null;
  const selectedWinAction =
    selectedEntry?.action?.type === "win" ? selectedEntry.action : null;
  const selectedEntryRules = selectedEntry?.rules ?? session.rules;
  const originalFan = selectedWinAction ? selectedWinAction.input.fan : null;
  const parsedFan = readFan(fanText);
  const fanChanged =
    originalFan !== null && parsedFan !== null && parsedFan !== originalFan;

  const reviseResult = useMemo(() => {
    if (!selectedEntry || !selectedWinAction || parsedFan === null || !fanChanged) {
      return null;
    }
    return reviseEntry(session, selectedEntry.id, {
      type: "win",
      input: { ...selectedWinAction.input, fan: parsedFan },
    });
  }, [fanChanged, parsedFan, selectedEntry, selectedWinAction, session]);

  const reviseError =
    error ?? (reviseResult && "error" in reviseResult ? reviseResult.error : null);
  const revisedSession =
    reviseResult && "session" in reviseResult ? reviseResult.session : null;

  const revisedDiffs = useMemo(
    () =>
      revisedSession
        ? revisedSession.players.flatMap((afterPlayer) => {
            const beforePlayer = session.players.find((p) => p.id === afterPlayer.id);
            const diffScore = Score.fromString(afterPlayer.balance).subtract(
              Score.fromString(beforePlayer?.balance ?? "0"),
            );
            if (diffScore.equals(ZERO_SCORE)) return [];
            return [
              {
                id: afterPlayer.id,
                name: afterPlayer.name,
                diff: diffScore.toExact(),
                after: afterPlayer.balance,
                sign: diffScore.compare(ZERO_SCORE),
              },
            ];
          })
        : [],
    [revisedSession, session.players],
  );
  const reviseReady = revisedSession !== null && !reviseError;

  async function confirm() {
    if (!entryId) return;
    if (!selectedEntry?.action || selectedEntry.action.type !== "win") {
      setError(selectedEntry ? `未能重算「${selectedEntry.label}」` : "找不到這筆記錄");
      return;
    }
    if (parsedFan === null) return;
    const result = reviseEntry(session, entryId, {
      type: "win",
      input: { ...selectedEntry.action.input, fan: parsedFan },
    });
    if ("error" in result) {
      setError(result.error);
      return;
    }
    await onPersist(result.session);
  }

  const recordListCard = (
    <SectionCard title="1 · 選擇食糊記錄" badge={<StatusPill label={`共 ${session.ledger.length} 筆`} />}>
      {session.ledger.length === 0 || winEntriesCount === 0 ? (
        <ThemedText type="small" themeColor="textSecondary" style={s.emptyBox}>
          暫時未有可修改嘅食糊記錄。
        </ThemedText>
      ) : (
        <ScrollView
          nestedScrollEnabled
          style={[s.reviseListScroll, isWideLandscape && s.reviseListScrollLandscape]}
          contentContainerStyle={s.reviseListContent}
        >
          {[...session.ledger].reverse().map((entry, reverseIndex) => {
            const entryNumber = session.ledger.length - reverseIndex;
            const winAction = entry.action?.type === "win" ? entry.action : null;
            const isWin = winAction !== null;
            const active = entryId === entry.id;
            return (
              <GlassSurface
                key={entry.id}
                isInteractive={isWin}
                elevated={false}
                tintColor={active ? palette.selected : undefined}
                fallbackStyle={active ? undefined : s.glassChipFallback}
                style={[
                  s.reviseRowGlass,
                  active && s.chipSelected,
                  !isWin && s.reviseRowDisabled,
                ]}
              >
                <Pressable
                  disabled={!isWin}
                  accessibilityRole="button"
                  accessibilityLabel={entry.label}
                  accessibilityState={{ selected: active, disabled: !isWin }}
                  onPress={() => {
                    setEntryId(entry.id);
                    setFanText(winAction ? String(winAction.input.fan) : "");
                    setError(null);
                  }}
                  style={({ pressed }) => [
                    s.reviseRowInner,
                    pressed && isWin && { opacity: 0.72 },
                  ]}
                >
                  <ThemedText style={s.reviseIndexText}>{`#${entryNumber}`}</ThemedText>
                  <ThemedText
                    numberOfLines={1}
                    style={[s.chipText, active && s.chipTextSelected, { flex: 1 }]}
                  >
                    {entry.label}
                  </ThemedText>
                  <StatusPill
                    label={winAction ? `${winAction.input.fan}番` : "不可改"}
                    active={winAction !== null}
                  />
                </Pressable>
              </GlassSurface>
            );
          })}
        </ScrollView>
      )}
    </SectionCard>
  );

  const fanEditCard = (
    <SectionCard
      title="2 · 新番數"
      badge={originalFan !== null ? <StatusPill label={`原為 ${originalFan}番`} /> : undefined}
    >
      <FanChipGrid
        rows={selectedEntryRules.rows}
        minFan={selectedEntryRules.minFan}
        maxFan={selectedEntryRules.maxFan}
        selectedFan={parsedFan}
        disabled={selectedWinAction === null}
        onSelect={(fan) => {
          setFanText(String(fan));
          setError(null);
        }}
      />
      <View style={s.divider} />
      <View style={s.fieldGroup}>
        <ThemedText style={s.fieldLabel}>手動輸入番數</ThemedText>
        <TextInput
          accessibilityLabel="番數"
          accessibilityLanguage={APP_LOCALE}
          editable={selectedWinAction !== null}
          keyboardType="number-pad"
          onChangeText={(text) => {
            setFanText(text);
            setError(null);
          }}
          placeholder={selectedWinAction ? "輸入新番數" : "請先揀一筆食糊記錄"}
          placeholderTextColor={theme.textSecondary}
          style={[s.input, selectedWinAction === null && { opacity: 0.55 }, { color: theme.text }]}
          value={fanText}
        />
      </View>
    </SectionCard>
  );

  const previewCard = (
    <SectionCard
      title="重算預覽"
      preview
      liveRegion="polite"
      badge={<StatusPill label={reviseReady ? "可以重算" : "未變更"} active={reviseReady} />}
    >
      <TransferPreview
        leftLabel="原番數"
        leftValue={originalFan !== null ? `${originalFan}番` : "未選擇"}
        leftFilled={originalFan !== null}
        rightLabel="新番數"
        rightValue={parsedFan !== null ? `${parsedFan}番` : "—"}
        rightFilled={fanChanged}
        ready={reviseReady}
      />
      {reviseError ? (
        <View style={s.reviseErrorBox}>
          <ThemedText
            type="small"
            style={{ color: palette.negative, fontWeight: "600" }}
            accessibilityLanguage={APP_LOCALE}
          >
            {reviseError}
          </ThemedText>
        </View>
      ) : revisedSession ? (
        <>
          <View style={s.divider} />
          {revisedDiffs.length > 0 ? (
            <View style={s.deltaList}>
              {revisedDiffs.map((item) => (
                <View key={item.id} style={s.deltaRow}>
                  <ThemedText style={{ fontWeight: "600" }}>{item.name}</ThemedText>
                  <View style={s.reviseDiffRight}>
                    <ThemedText
                      style={[
                        s.deltaAmount,
                        { color: item.sign > 0 ? palette.positive : palette.negative },
                      ]}
                    >
                      {formatBalance(item.diff)}
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary" style={s.tabular}>
                      {`→ ${formatBalance(item.after)}`}
                    </ThemedText>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <ThemedText type="small" themeColor="textSecondary">
              所有玩家總分維持不變。
            </ThemedText>
          )}
        </>
      ) : (
        <>
          <View style={s.divider} />
          <ThemedText type="small" themeColor="textSecondary" accessibilityLanguage={APP_LOCALE}>
            揀一筆食糊記錄並選擇新番數，系統會自動重算該手及之後嘅記錄。
          </ThemedText>
        </>
      )}
    </SectionCard>
  );

  return (
    <PopupShell
      title="修改記錄"
      subtitle="修改過往食糊番數，自動重算之後所有分數"
      badge={`${winEntriesCount} 筆可改`}
      isWideLandscape={isWideLandscape}
      left={recordListCard}
      right={<>{fanEditCard}{previewCard}</>}
      footer={
        <PopupFooter
          onCancel={onClose}
          primaryLabel="確認修改"
          primaryDisabled={!reviseReady}
          onPrimary={() => {
            void confirm();
          }}
        />
      }
    />
  );
}

export function SplitPoolPopup({
  session,
  onPersist,
  onClose,
}: {
  session: Session;
  onPersist: (next: Session) => Promise<void>;
  onClose: () => void;
}) {
  const s = useThemedStyles(createStyles);
  const [splitIds, setSplitIds] = useState<string[]>([]);
  const eligible = eligibleJackpotIds(session);

  return (
    <View style={s.panel}>
      <ThemedText accessibilityLanguage={APP_LOCALE}>平分給哪些玩家？</ThemedText>
      {session.players
        .filter((player) => eligible.includes(player.id))
        .map((player) => (
          <Choice
            key={player.id}
            label={player.name}
            onPress={() =>
              setSplitIds((current) =>
                current.includes(player.id)
                  ? current.filter((id) => id !== player.id)
                  : [...current, player.id],
              )
            }
            selected={splitIds.includes(player.id)}
          />
        ))}
      <View style={s.decision}>
        <Choice label="取消" onPress={onClose} selected={false} style={s.half} />
        <Choice
          label="確定"
          onPress={() => {
            if (splitIds.length === 0) return;
            const next = splitJackpot(session, splitIds);
            if (next !== session) void onPersist(next);
          }}
          selected={false}
          style={s.half}
        />
      </View>
    </View>
  );
}

export function DealerPopup({
  session,
  isWideLandscape,
  onPersist,
  onClose,
}: {
  session: Session;
  isWideLandscape: boolean;
  onPersist: (next: Session) => Promise<void>;
  onClose: () => void;
}) {
  const s = useThemedStyles(createStyles);
  const [dealerId, setDealerId] = useState<string | null>(
    session.dealerId ?? session.seats.find((seat) => seat.playerId)?.playerId ?? null,
  );
  const [resetConsecutive, setResetConsecutive] = useState(true);
  const [restartWind, setRestartWind] = useState(false);

  const currentDealer = session.dealerId
    ? (session.players.find((player) => player.id === session.dealerId) ?? null)
    : null;
  const selectedDealer = dealerId
    ? (session.players.find((player) => player.id === dealerId) ?? null)
    : null;
  const selectedSeat = dealerId
    ? (session.seats.find((seat) => seat.playerId === dealerId) ?? null)
    : null;
  const selectedWind = selectedSeat ? compassWindForSeat(session, selectedSeat.index) : null;
  const dealerChanged = dealerId !== null && dealerId !== session.dealerId;
  const hasChanges = dealerChanged || resetConsecutive || restartWind;
  const currentWindLabel = formatWind(session.roundWind, session.seatWind);

  const playerCard = (
    <SectionCard
      title="1 · 選擇莊家"
      badge={
        <StatusPill
          label={selectedDealer ? `已揀 ${selectedDealer.name}` : "請揀玩家"}
          active={selectedDealer !== null}
        />
      }
    >
      <View style={s.row}>
        {session.seats.map((seat) => {
          const player = session.players.find((item) => item.id === seat.playerId);
          if (!player) return null;
          const wind = compassWindForSeat(session, seat.index);
          const isCurrent = player.id === session.dealerId;
          return (
            <PlayerChip
              key={player.id}
              avatar={player.avatar}
              meta={`${wind ? `${compassLabel(wind)} · ` : ""}座位 ${seat.index + 1}`}
              name={player.name}
              balance={player.balance}
              tag={isCurrent ? { label: "現莊", tone: "dealer" } : undefined}
              selected={dealerId === player.id}
              accessibilityLabel={`${wind ? `${compassLabel(wind)} ` : ""}${player.name}${isCurrent ? "，現莊" : ""}`}
              onPress={() => setDealerId(player.id)}
            />
          );
        })}
      </View>
    </SectionCard>
  );

  const optionsCard = (
    <SectionCard title="2 · 連莊與圈風">
      <Choice
        label={`重置連莊數 ${resetConsecutive ? "開" : "關"}`}
        onPress={() => setResetConsecutive((value) => !value)}
        selected={resetConsecutive}
      />
      <Choice
        label={`重新開始計算圈風 ${restartWind ? "開" : "關"}`}
        onPress={() => setRestartWind((value) => !value)}
        selected={restartWind}
      />
      <ThemedText type="small" themeColor="textSecondary">
        {resetConsecutive
          ? "重置後將由新莊家重新計算連莊。"
          : "保留現時連莊累計標記。"}
      </ThemedText>
    </SectionCard>
  );

  const previewCard = (
    <SectionCard
      title="設定預覽"
      preview
      liveRegion="polite"
      badge={<StatusPill label={hasChanges ? "套用變更" : "維持現狀"} active={hasChanges} />}
    >
      <TransferPreview
        leftLabel="現時莊家"
        leftValue={currentDealer?.name ?? "未設定"}
        leftFilled={currentDealer !== null}
        rightLabel={selectedWind ? `新莊家 · ${compassLabel(selectedWind)}` : "新莊家"}
        rightValue={selectedDealer?.name ?? "未選擇"}
        rightFilled={selectedDealer !== null}
        ready={selectedDealer !== null}
      />
      <View style={s.row}>
        <View style={s.metricBox}>
          <ThemedText style={s.metricLabel}>連莊狀態</ThemedText>
          <ThemedText style={s.metricValue}>
            {resetConsecutive ? "重置（莊）" : formatDealerBadge(session.dealerMark)}
          </ThemedText>
        </View>
        <View style={s.metricBox}>
          <ThemedText style={s.metricLabel}>圈風進度</ThemedText>
          <ThemedText style={s.metricValue}>
            {restartWind ? "重置為東圈東風" : currentWindLabel}
          </ThemedText>
        </View>
      </View>
    </SectionCard>
  );

  return (
    <PopupShell
      title="莊家設定"
      subtitle="揀選新莊家並決定連莊同圈風設定"
      badge={currentDealer ? `現莊 · ${currentDealer.name}` : "未設莊家"}
      isWideLandscape={isWideLandscape}
      leftStyle={s.col}
      rightStyle={s.col}
      left={playerCard}
      right={<>{optionsCard}{previewCard}</>}
      stack={<>{playerCard}{optionsCard}{previewCard}</>}
      footer={
        <PopupFooter
          onCancel={onClose}
          primaryLabel="確認設定"
          primaryDisabled={!dealerId}
          onPrimary={() => {
            if (!dealerId) return;
            void onPersist(selectDealer(session, dealerId, resetConsecutive, restartWind));
          }}
        />
      }
    />
  );
}

type ToolPanelTarget = "rules" | "adjust" | "roster" | "undo" | "revise" | "life" | "dice";

export function ToolsPopup({
  session,
  isWideLandscape,
  onSelectPanel,
  onRedo,
  onShare,
  onTvShare,
  onClose,
}: {
  session: Session;
  isWideLandscape: boolean;
  onSelectPanel: (panel: ToolPanelTarget) => void;
  onRedo: () => void;
  onShare: () => void;
  onTvShare?: () => void;
  onClose: () => void;
}) {
  const palette = usePalette();
  const s = useThemedStyles(createStyles);
  const manageCard = (
    <SectionCard title="牌局與玩家">
      <View style={s.row}>
        <ToolTile
          title="牌局設定"
          subtitle="規則與番數"
          icon={Settings2}
          color={palette.primary}
          onPress={() => onSelectPanel("rules")}
        />
        <ToolTile
          title="玩家管理"
          subtitle="改名、頭像與換位"
          icon={Users}
          color={palette.indigo}
          onPress={() => onSelectPanel("roster")}
        />
        <ToolTile
          title="調分"
          subtitle="手動加減分數"
          icon={SlidersHorizontal}
          color={palette.teal}
          onPress={() => onSelectPanel("adjust")}
        />
        <ToolTile
          title="牌局管理"
          subtitle="暫停、完成或作廢"
          icon={Flag}
          color={palette.orange}
          onPress={() => onSelectPanel("life")}
        />
      </View>
    </SectionCard>
  );

  const utilityCard = (
    <SectionCard title="記錄與工具">
      <View style={s.row}>
        <ToolTile
          title="修改記錄"
          subtitle="修正已記番數"
          icon={PencilLine}
          color={palette.purple}
          onPress={() => onSelectPanel("revise")}
        />
        <ToolTile
          title="還原分數"
          subtitle={session.ledger.length > 0 ? "撤銷上一筆記錄" : "未有可還原記錄"}
          icon={Undo2}
          color={palette.negative}
          disabled={session.ledger.length === 0}
          onPress={() => onSelectPanel("undo")}
        />
        {session.redo.length > 0 ? (
          <ToolTile
            title="重做"
            subtitle="恢復已還原記錄"
            icon={Redo2}
            color={palette.primary}
            onPress={onRedo}
          />
        ) : null}
        <ToolTile
          title="擲骰"
          subtitle="隨機擲 1–9 粒骰"
          icon={Dices}
          color={palette.positive}
          onPress={() => onSelectPanel("dice")}
        />
        <ToolTile
          title="分享賽果"
          subtitle="匯出賽果圖卡"
          icon={Share2}
          color={palette.primary}
          onPress={onShare}
        />
        {onTvShare ? (
          <ToolTile
            title="電視投放"
            subtitle="無線投屏與 Spotify"
            icon={Tv}
            color={palette.positive}
            onPress={onTvShare}
          />
        ) : null}
      </View>
    </SectionCard>
  );

  const appearanceCard = (
    <SectionCard title="外觀主題">
      <AppearancePicker compact />
    </SectionCard>
  );

  return (
    <PopupShell
      title="牌桌工具"
      subtitle="管理牌局設定、記錄修改與輔助功能"
      badge={`第 ${session.handCount} 手`}
      isWideLandscape={isWideLandscape}
      leftStyle={s.col}
      rightStyle={s.col}
      left={manageCard}
      right={<>{utilityCard}{appearanceCard}</>}
      footer={<Action label="關閉" onPress={onClose} style={{ flex: 1 }} />}
    />
  );
}

function ToolTile({
  title,
  subtitle,
  icon: Icon,
  color,
  disabled = false,
  onPress,
}: {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  color: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  const s = useThemedStyles(createStyles);
  return (
    <GlassSurface
      isInteractive={!disabled}
      elevated={false}
      fallbackStyle={s.glassChipFallback}
      style={[s.toolTileGlass, disabled && s.toolTileDisabled]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          s.toolTileInner,
          pressed && !disabled && { opacity: 0.72 },
        ]}
      >
        <View style={[s.toolIcon, { backgroundColor: color }]}>
          <Icon size={18} color="#FFFFFF" aria-hidden />
        </View>
        <View style={s.toolBody}>
          <ThemedText numberOfLines={1} style={s.toolLabel}>
            {title}
          </ThemedText>
          <ThemedText numberOfLines={1} style={s.toolSub}>
            {subtitle}
          </ThemedText>
        </View>
      </Pressable>
    </GlassSurface>
  );
}

export function LifePopup({
  session,
  isWideLandscape,
  onPersist,
  onArchive,
  onClose,
}: {
  session: Session;
  isWideLandscape: boolean;
  onPersist: (next: Session, closeModal?: boolean) => Promise<void>;
  onArchive: (finalized: Session) => Promise<void>;
  onClose: () => void;
}) {
  const theme = useTheme();
  const palette = usePalette();
  const s = useThemedStyles(createStyles);
  const [title, setTitle] = useState(session.title ?? "");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmedTitle = title.trim();
  const currentTitle = (session.title ?? "").trim();
  const titleChanged = trimmedTitle !== currentTitle;
  const poolLeft = !Score.fromString(session.pool).equals(ZERO_SCORE);

  function saveTitle() {
    if (!titleChanged) return;
    void onPersist(setSessionTitle(session, title), false);
    setSaved(true);
    setError(null);
  }

  const nameCard = (
    <SectionCard
      title="1 · 牌局名稱"
      badge={
        <StatusPill
          label={saved ? "已儲存" : titleChanged ? "未儲存" : "現有名稱"}
          active={saved || titleChanged}
        />
      }
    >
      <View style={s.addRow}>
        <TextInput
          accessibilityLabel="牌局名稱"
          accessibilityLanguage={APP_LOCALE}
          onChangeText={(value) => {
            setTitle(value);
            setSaved(false);
            setError(null);
          }}
          onSubmitEditing={saveTitle}
          returnKeyType="done"
          placeholder="例如：週末四圈、老友局"
          placeholderTextColor={theme.textSecondary}
          style={[s.input, s.addInput, { color: theme.text }]}
          value={title}
        />
        <Action
          label="儲存名稱"
          primary
          disabled={!titleChanged}
          onPress={saveTitle}
          style={s.addButton}
        />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        留空即使用開局日期作為名稱，並同步顯示於牌局紀錄。
      </ThemedText>
    </SectionCard>
  );

  const summaryCard = (
    <SectionCard title="牌局概覽">
      <View style={s.row}>
        <View style={s.metricBox}>
          <ThemedText style={s.metricLabel}>狀態</ThemedText>
          <ThemedText numberOfLines={1} style={s.metricValue}>
            {sessionStatusLabel(session.status)}
          </ThemedText>
        </View>
        <View style={s.metricBox}>
          <ThemedText style={s.metricLabel}>已打手數</ThemedText>
          <ThemedText numberOfLines={1} style={s.metricValue}>
            {`第 ${session.handCount} 手`}
          </ThemedText>
        </View>
        <View style={s.metricBox}>
          <ThemedText style={s.metricLabel}>玩家人數</ThemedText>
          <ThemedText numberOfLines={1} style={s.metricValue}>
            {`${session.players.length} 位`}
          </ThemedText>
        </View>
        <View style={s.metricBox}>
          <ThemedText style={s.metricLabel}>彩池餘額</ThemedText>
          <ThemedText numberOfLines={1} style={s.metricValue}>
            {session.rules.jackpotEnabled
              ? formatBalance(session.pool)
              : "未啟用"}
          </ThemedText>
        </View>
      </View>
    </SectionCard>
  );

  const actionsCard = (
    <SectionCard
      title="2 · 牌局狀態"
      badge={
        <StatusPill
          label={poolLeft ? "彩池未清" : "可結束"}
          active={!poolLeft}
        />
      }
    >
      {error ? (
        <View style={s.reviseErrorBox}>
          <ThemedText
            type="small"
            style={{ color: palette.negative, fontWeight: "600" }}
            accessibilityLanguage={APP_LOCALE}
          >
            {error}
          </ThemedText>
        </View>
      ) : poolLeft ? (
        <View style={s.warningBox}>
          <ThemedText
            type="small"
            style={{ color: palette.orangeText, fontWeight: "600" }}
            accessibilityLanguage={APP_LOCALE}
          >
            {`尚有彩池 ${formatBalance(session.pool)} 未分配，完成牌局前請先處理彩池。`}
          </ThemedText>
        </View>
      ) : null}
      <View style={s.lifeActionGroup}>
        <Action
          label="暫停"
          icon={Pause}
          onPress={() => {
            void onPersist(pauseSession(session), true);
          }}
        />
        <ThemedText type="small" themeColor="textSecondary">
          暫時休戰，保留現時分數同進度，隨時可以繼續。
        </ThemedText>
      </View>
      <View style={s.divider} />
      <View style={s.lifeActionGroup}>
        <Action
          label="完成"
          icon={CheckCircle2}
          primary
          onPress={() => {
            const next = completeSession(session);
            if (next === session) {
              setError("彩池尚未分配");
              return;
            }
            void onArchive(next);
          }}
        />
        <ThemedText type="small" themeColor="textSecondary">
          正式結束此牌局並歸檔到牌局紀錄。
        </ThemedText>
      </View>
      <View style={s.divider} />
      <View style={s.lifeActionGroup}>
        <Action
          label="作廢"
          icon={Ban}
          destructive
          onPress={() => {
            void onArchive(voidSession(session));
          }}
        />
        <ThemedText type="small" themeColor="textSecondary">
          標記為作廢並歸檔，之後不能再繼續此牌局。
        </ThemedText>
      </View>
    </SectionCard>
  );

  return (
    <PopupShell
      title="牌局管理"
      subtitle={`${formatStartDate(session.startedAt)} · 第 ${session.handCount} 手 · ${session.rules.name}`}
      badge={sessionStatusLabel(session.status)}
      isWideLandscape={isWideLandscape}
      leftStyle={s.col}
      rightStyle={s.col}
      left={<>{nameCard}{summaryCard}</>}
      right={actionsCard}
      footer={<Action label="關閉" onPress={onClose} style={{ flex: 1 }} />}
    />
  );
}

export function FreshPopup({
  session,
  onConfirmFresh,
  onOpenSplit,
  onClose,
}: {
  session: Session;
  onConfirmFresh: (reusePlayers: boolean, reuseRules: boolean, carry: boolean) => Promise<void>;
  onOpenSplit: () => void;
  onClose: () => void;
}) {
  const s = useThemedStyles(createStyles);
  const [reusePlayers, setReusePlayers] = useState(false);
  const [reuseRules, setReuseRules] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  function submit(carry: boolean) {
    const poolLeft = !Score.fromString(session.pool).equals(ZERO_SCORE);
    if (poolLeft && !carry) {
      setNotice("彩池尚未分配。請先分配、明確轉入新局，或取消以繼續舊局。");
      return;
    }
    setNotice(null);
    void onConfirmFresh(reusePlayers, reuseRules, carry);
  }

  return (
    <View style={s.panel}>
      <ThemedText type="subtitle" accessibilityLanguage={APP_LOCALE}>
        新牌局
      </ThemedText>
      {notice ? (
        <>
          <ThemedText accessibilityLanguage={APP_LOCALE}>{notice}</ThemedText>
          <View style={s.row}>
            <Choice label="分配" onPress={onOpenSplit} selected={false} />
            <Choice label="轉入新局" onPress={() => submit(true)} selected={false} />
            <Choice label="繼續舊局" onPress={onClose} selected={false} />
          </View>
        </>
      ) : null}
      <Choice
        label={`沿用現有玩家 ${reusePlayers ? "開" : "關"}`}
        onPress={() => setReusePlayers((value) => !value)}
        selected={reusePlayers}
      />
      <Choice
        label={`沿用現時玩法 ${reuseRules ? "開" : "關"}`}
        onPress={() => setReuseRules((value) => !value)}
        selected={reuseRules}
      />
      <View style={s.decision}>
        <Choice label="取消" onPress={onClose} selected={false} style={s.half} />
        <Choice
          label="確定"
          onPress={() => submit(false)}
          selected={false}
          style={s.half}
        />
      </View>
    </View>
  );
}

const createStyles = (palette: AppPalette, isDark: boolean) =>
  StyleSheet.create({
    popupOverlay: {
      flex: 1,
      justifyContent: "center",
      backgroundColor: palette.scrim,
    },
    popupCard: {
      alignSelf: "center",
      flexGrow: 0,
      backgroundColor: palette.modalBg,
      borderRadius: 30,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: palette.modalBorder,
      borderTopColor: palette.modalSpecular,
      boxShadow: isDark
        ? "0 24px 60px rgba(0, 0, 0, 0.65)"
        : "0 20px 50px rgba(0, 0, 0, 0.25)",
      overflow: "hidden",
    },
    popupScrollFill: {
      flex: 1,
      width: "100%",
    },
    popupScrollAuto: {
      flexGrow: 0,
      width: "100%",
    },
    popupBody: { paddingHorizontal: 20, paddingBottom: 24, paddingTop: 12, gap: 16 },
    popupGrabberZone: {
      alignItems: "center",
      paddingVertical: 6,
      marginBottom: -8,
    },
    popupGrabber: {
      width: 36,
      height: 5,
      borderRadius: 999,
      backgroundColor: palette.grabber,
    },
    root: { gap: 14 },
    header: { flexDirection: "row", alignItems: "center", gap: 12 },
    columns: { flexDirection: "row", alignItems: "flex-start", gap: 14 },
    leftCol: { flex: 1.2, gap: 12 },
    col: { flex: 1, gap: 12 },
    rulesRightCol: { flex: 1.15, gap: 12 },
    stack: { gap: 12 },
    card: {
      backgroundColor: palette.modalCard,
      borderRadius: 20,
      borderCurve: "continuous",
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.modalCardBorder,
      borderTopColor: palette.cardSpecular,
      padding: 14,
      gap: 10,
      boxShadow: `0 2px 10px ${palette.shadow}`,
    },
    panel: {
      gap: 14,
      padding: 18,
      borderRadius: 22,
      borderCurve: "continuous",
      backgroundColor: palette.modalCard,
      borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
      borderColor: palette.modalCardBorder,
      borderTopColor: palette.cardSpecular,
      boxShadow: `0 2px 10px ${palette.shadow}`,
    },
    sectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    sectionTitle: {
      fontSize: 13,
      lineHeight: 18,
      fontWeight: "700",
      color: palette.muted,
      letterSpacing: 0.3,
    },
    badge: {
      backgroundColor: palette.selected,
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: 999,
    },
    badgeMuted: {
      backgroundColor: palette.modalGrouped,
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: 999,
    },
    badgeText: { fontSize: 12, lineHeight: 16, fontWeight: "700" },
    infoRow: {
      backgroundColor: palette.selected,
      borderRadius: 12,
      borderCurve: "continuous",
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    emptyBox: {
      padding: 12,
      borderRadius: 14,
      borderCurve: "continuous",
      backgroundColor: palette.modalGrouped,
    },
    row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    decision: { flexDirection: "row", alignItems: "stretch", gap: 12 },
    half: { flex: 1 },
    chipGlass: {
      minHeight: 46,
      borderRadius: 14,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: isDark ? palette.controlBorder : "transparent",
    },
    chipInner: {
      flex: 1,
      paddingHorizontal: 12,
      paddingVertical: 8,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
    },
    glassChipFallback: {
      backgroundColor: palette.modalGrouped,
    },
    chipHalf: { flexBasis: "47%", flexGrow: 1 },
    chipQuarter: { flexBasis: "22%", flexGrow: 1 },
    chipSelected: { borderColor: palette.primary },
    chipEditing: { borderWidth: 2 },
    chipText: {
      fontSize: 15,
      lineHeight: 20,
      fontWeight: "600",
      color: palette.ink,
      flexShrink: 1,
    },
    chipTextSelected: { color: palette.primary, fontWeight: "700" },
    miniBadge: {
      backgroundColor: palette.selected,
      borderRadius: 999,
      paddingHorizontal: 7,
      paddingVertical: 2,
    },
    miniBadgeActive: { backgroundColor: palette.primary },
    miniBadgeText: {
      fontSize: 11,
      lineHeight: 14,
      fontWeight: "700",
      color: palette.primary,
    },
    fanChipGlass: {
      minWidth: 64,
      minHeight: 42,
      flexBasis: "17%",
      flexGrow: 1,
      borderRadius: 12,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: isDark ? palette.controlBorder : "transparent",
    },
    fanChipInner: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 8,
    },
    fanText: {
      fontSize: 15,
      lineHeight: 20,
      fontWeight: "600",
      fontVariant: ["tabular-nums"],
      color: palette.ink,
    },
    divider: { height: StyleSheet.hairlineWidth, backgroundColor: palette.line },
    previewHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    totalWrap: { flexDirection: "row", alignItems: "baseline", gap: 6 },
    totalValue: {
      fontSize: 22,
      lineHeight: 26,
      fontWeight: "700",
      fontVariant: ["tabular-nums"],
      color: palette.ink,
    },
    previewLines: { gap: 4 },
    deltaList: { gap: 6 },
    deltaRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    deltaAmount: {
      fontSize: 16,
      lineHeight: 20,
      fontWeight: "700",
      fontVariant: ["tabular-nums"],
    },
    warningBox: {
      backgroundColor: palette.orangeTint,
      borderRadius: 14,
      borderCurve: "continuous",
      padding: 12,
      gap: 4,
    },
    specialHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
      minHeight: 28,
    },
    specialTitleRow: {
      flex: 1,
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      gap: 6,
    },
    specialBody: { gap: 6 },
    footer: { flexDirection: "row", alignItems: "stretch", gap: 10 },
    seatChipGlass: {
      flexBasis: "47%",
      flexGrow: 1,
      minHeight: 62,
      borderRadius: 14,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: isDark ? palette.controlBorder : "transparent",
    },
    seatChipInner: {
      flex: 1,
      paddingHorizontal: 12,
      paddingVertical: 10,
      gap: 4,
      justifyContent: "center",
    },
    seatMeta: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 6,
    },
    seatMetaText: { fontSize: 12, lineHeight: 16, fontWeight: "600", color: palette.muted },
    seatMain: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 6,
    },
    seatIdentity: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      flex: 1,
      minWidth: 0,
    },
    dealerTag: {
      backgroundColor: palette.orangeTint,
      paddingHorizontal: 6,
      paddingVertical: 1,
      borderRadius: 999,
    },
    dealerTagText: {
      fontSize: 11,
      lineHeight: 14,
      fontWeight: "700",
      color: palette.orangeText,
    },
    removableTag: {
      backgroundColor: palette.negativeTint,
      paddingHorizontal: 6,
      paddingVertical: 1,
      borderRadius: 999,
    },
    removableTagText: {
      fontSize: 11,
      lineHeight: 14,
      fontWeight: "700",
      color: palette.negative,
    },
    balanceText: {
      fontSize: 13,
      lineHeight: 18,
      fontWeight: "700",
      fontVariant: ["tabular-nums"],
    },
    fieldGroup: { gap: 6 },
    fieldLabel: { fontSize: 13, lineHeight: 18, fontWeight: "600", color: palette.muted },
    input: {
      minHeight: 48,
      borderRadius: 12,
      borderCurve: "continuous",
      backgroundColor: palette.modalGrouped,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: palette.inputBorder,
      color: palette.ink,
      paddingHorizontal: 14,
      fontSize: 17,
    },
    addWrap: { gap: 8 },
    addRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    avatarButton: {
      width: 46,
      height: 46,
      borderRadius: 12,
      borderCurve: "continuous",
      borderWidth: 1.5,
      borderColor: isDark ? palette.controlBorder : "transparent",
    },
    avatarButtonActive: {
      borderColor: palette.primary,
    },
    avatarInner: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
    },
    addInput: { flex: 1, minHeight: 46, fontSize: 16 },
    addButton: { minHeight: 46, paddingHorizontal: 14 },
    transferRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    slotBox: {
      flex: 1,
      minWidth: 0,
      backgroundColor: palette.modalGrouped,
      borderRadius: 14,
      borderCurve: "continuous",
      paddingHorizontal: 12,
      paddingVertical: 10,
      gap: 4,
      borderWidth: 1,
      borderColor: isDark ? palette.controlBorder : "transparent",
    },
    slotFilled: {
      backgroundColor: palette.selected,
      borderColor: palette.primary,
    },
    slotLabel: { fontSize: 12, lineHeight: 16, fontWeight: "600", color: palette.muted },
    slotName: { fontSize: 16, lineHeight: 22, fontWeight: "700", color: palette.ink },
    slotPlaceholder: { color: palette.muted, fontWeight: "500" },
    tabular: { fontVariant: ["tabular-nums"] },
    arrowCircle: {
      width: 30,
      height: 30,
      borderRadius: 999,
      backgroundColor: palette.modalGrouped,
      alignItems: "center",
      justifyContent: "center",
    },
    arrowCircleReady: { backgroundColor: palette.primary },
    metricBox: {
      flexBasis: "47%",
      flexGrow: 1,
      backgroundColor: palette.modalGrouped,
      borderRadius: 14,
      borderCurve: "continuous",
      paddingHorizontal: 12,
      paddingVertical: 10,
      gap: 3,
    },
    metricLabel: { fontSize: 12, lineHeight: 16, fontWeight: "600", color: palette.muted },
    metricValue: {
      fontSize: 16,
      lineHeight: 22,
      fontWeight: "700",
      color: palette.ink,
      fontVariant: ["tabular-nums"],
    },
    optionList: { gap: 8 },
    optionRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      minHeight: 28,
    },
    optionLabel: {
      fontSize: 15,
      lineHeight: 20,
      fontWeight: "500",
      color: palette.ink,
      flex: 1,
    },
    optionValue: {
      fontSize: 15,
      lineHeight: 20,
      fontWeight: "700",
      fontVariant: ["tabular-nums"],
      color: palette.ink,
    },
    rulesTable: {
      borderRadius: 14,
      borderCurve: "continuous",
      overflow: "hidden",
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: palette.line,
      backgroundColor: palette.modalCard,
    },
    rulesTableHeader: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: palette.modalGrouped,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: palette.line,
    },
    rulesTableHeaderText: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: "700",
      color: palette.muted,
    },
    rulesTableRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 12,
      paddingVertical: 8,
      minHeight: 36,
    },
    rulesTableRowDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: palette.line,
    },
    rulesTableRowMuted: { opacity: 0.45 },
    rulesFanCol: { flex: 0.9, flexDirection: "row", alignItems: "center", gap: 6 },
    rulesFanCellText: {
      fontSize: 15,
      lineHeight: 20,
      fontWeight: "600",
      fontVariant: ["tabular-nums"],
      color: palette.ink,
    },
    rulesBoundTag: {
      backgroundColor: palette.selected,
      paddingHorizontal: 6,
      paddingVertical: 1,
      borderRadius: 999,
    },
    rulesBoundTagText: {
      fontSize: 11,
      lineHeight: 14,
      fontWeight: "700",
      color: palette.primary,
    },
    rulesScoreCell: {
      flex: 1.1,
      textAlign: "right",
      fontSize: 15,
      lineHeight: 20,
      fontWeight: "600",
      fontVariant: ["tabular-nums"],
      color: palette.ink,
    },
    rulesSelfDrawCell: { color: palette.primary, fontWeight: "700" },
    reviseListScroll: { maxHeight: 240 },
    reviseListScrollLandscape: { maxHeight: 400 },
    reviseListContent: { gap: 8 },
    reviseRowGlass: {
      minHeight: 48,
      borderRadius: 14,
      borderCurve: "continuous",
      borderWidth: 1,
      borderColor: isDark ? palette.controlBorder : "transparent",
    },
    reviseRowInner: {
      flex: 1,
      paddingHorizontal: 12,
      paddingVertical: 10,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    reviseRowDisabled: { opacity: 0.48 },
    reviseIndexText: {
      fontSize: 12,
      lineHeight: 16,
      fontWeight: "700",
      fontVariant: ["tabular-nums"],
      color: palette.muted,
      minWidth: 26,
    },
    reviseErrorBox: {
      backgroundColor: palette.negativeTint,
      borderRadius: 12,
      borderCurve: "continuous",
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    reviseDiffRight: { flexDirection: "row", alignItems: "baseline", gap: 6 },
    lifeActionGroup: { gap: 6 },
    toolTileGlass: {
      flexBasis: "47%",
      flexGrow: 1,
      minHeight: 72,
      borderRadius: 16,
      borderCurve: "continuous",
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: palette.controlBorder,
    },
    toolTileInner: {
      flex: 1,
      paddingHorizontal: 12,
      paddingVertical: 10,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    toolTileDisabled: { opacity: 0.45 },
    toolIcon: {
      width: 34,
      height: 34,
      borderRadius: 10,
      borderCurve: "continuous",
      alignItems: "center",
      justifyContent: "center",
    },
    toolBody: { flex: 1, minWidth: 0, gap: 2 },
    toolLabel: { fontSize: 15, lineHeight: 20, fontWeight: "700", color: palette.ink },
    toolSub: { fontSize: 12, lineHeight: 16, color: palette.muted },
  });

