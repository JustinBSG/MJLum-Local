import { memo, useId } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

import { formatRate } from "@/session/statistics";
import type { Wind } from "@/session/types";
import { buildRadarGeometry } from "@/session/visual-metrics";
import { useAppTheme } from "@/theme/app-theme-context";
import { BrandMark } from "./brand-mark";
import { useReduceTransparency } from "./glass-surface";
import type { LucideIcon } from "./icons";
import { ThemedText } from "./themed-text";

function useSanitizedId(): string {
  return useId().replace(/[^a-zA-Z0-9_-]/g, "");
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Number((cx + r * Math.cos(rad)).toFixed(2)),
    y: Number((cy + r * Math.sin(rad)).toFixed(2)),
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngleDeg: number,
  endAngleDeg: number,
): string {
  const start = polarToCartesian(cx, cy, r, endAngleDeg);
  const end = polarToCartesian(cx, cy, r, startAngleDeg);
  const largeArc = endAngleDeg - startAngleDeg <= 180 ? "0" : "1";
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

export const AmbientBackdrop = memo(function AmbientBackdrop({
  variant = "subtle",
}: {
  variant?: "home" | "table" | "subtle" | "launch";
}) {
  const { palette, isDark } = useAppTheme();
  const reduceTransparency = useReduceTransparency();
  const uid = useSanitizedId();

  if (reduceTransparency) return null;

  const opacityScale =
    variant === "launch"
      ? 1
      : variant === "home"
        ? isDark
          ? 0.96
          : 0.9
        : variant === "table"
          ? isDark
            ? 0.86
            : 0.78
          : isDark
            ? 0.68
            : 0.6;

  const blooms =
    variant === "home"
      ? [
          { id: `${uid}b1`, cx: "16%", cy: "14%", rx: "56%", ry: "50%", color: palette.meshBlue },
          { id: `${uid}b2`, cx: "88%", cy: "18%", rx: "48%", ry: "46%", color: palette.meshJade },
          { id: `${uid}b3`, cx: "66%", cy: "88%", rx: "54%", ry: "46%", color: palette.meshIndigo },
          { id: `${uid}b4`, cx: "14%", cy: "82%", rx: "42%", ry: "40%", color: palette.meshWarm },
        ]
      : variant === "table"
        ? [
            { id: `${uid}b1`, cx: "20%", cy: "16%", rx: "52%", ry: "46%", color: palette.meshJade },
            { id: `${uid}b2`, cx: "84%", cy: "14%", rx: "50%", ry: "44%", color: palette.meshBlue },
            { id: `${uid}b3`, cx: "50%", cy: "88%", rx: "58%", ry: "46%", color: palette.meshIndigo },
            { id: `${uid}b4`, cx: "86%", cy: "82%", rx: "40%", ry: "38%", color: palette.meshWarm },
          ]
        : variant === "launch"
          ? [
              { id: `${uid}b1`, cx: "50%", cy: "36%", rx: "58%", ry: "48%", color: palette.meshBlue },
              { id: `${uid}b2`, cx: "22%", cy: "76%", rx: "50%", ry: "42%", color: palette.meshJade },
              { id: `${uid}b3`, cx: "82%", cy: "72%", rx: "48%", ry: "42%", color: palette.meshIndigo },
            ]
          : [
              { id: `${uid}b1`, cx: "12%", cy: "10%", rx: "52%", ry: "42%", color: palette.meshBlue },
              { id: `${uid}b2`, cx: "90%", cy: "16%", rx: "48%", ry: "40%", color: palette.meshIndigo },
              { id: `${uid}b3`, cx: "54%", cy: "94%", rx: "54%", ry: "42%", color: palette.meshJade },
            ];

  return (
    <View style={[StyleSheet.absoluteFill, { opacity: opacityScale }]} pointerEvents="none">
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden
      >
        <Defs>
          {blooms.map((b) => (
            <RadialGradient key={b.id} id={b.id} cx={b.cx} cy={b.cy} rx={b.rx} ry={b.ry}>
              <Stop offset="0%" stopColor={b.color} stopOpacity="1" />
              <Stop offset="100%" stopColor={palette.background} stopOpacity="0" />
            </RadialGradient>
          ))}
        </Defs>
        {blooms.map((b) => (
          <Rect key={b.id} x={0} y={0} width={1000} height={1000} fill={`url(#${b.id})`} />
        ))}
      </Svg>
    </View>
  );
});

export const MahjongHeroGraphic = memo(function MahjongHeroGraphic({
  size = 112,
}: {
  size?: number;
}) {
  const { palette, isDark } = useAppTheme();
  const uid = useSanitizedId();
  const glowId = `${uid}heroGlow`;
  const jadeId = `${uid}heroJade`;
  const ivoryId = `${uid}heroIvory`;
  const markSize = Math.round(size * 0.62);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}
    >
      <Svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        style={StyleSheet.absoluteFill}
        aria-hidden
      >
        <Defs>
          <RadialGradient id={glowId} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor={palette.meshBlue} stopOpacity="1" />
            <Stop offset="55%" stopColor={palette.meshJade} stopOpacity="0.65" />
            <Stop offset="100%" stopColor={palette.background} stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id={jadeId} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={isDark ? "#2F7D63" : "#2D7A5E"} />
            <Stop offset="100%" stopColor={isDark ? "#1B4B3A" : "#1E5240"} />
          </LinearGradient>
          <LinearGradient id={ivoryId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={isDark ? "#F5F7FA" : "#FFFFFF"} />
            <Stop offset="100%" stopColor={isDark ? "#DDE3EC" : "#EDF1F7"} />
          </LinearGradient>
        </Defs>
        <Circle cx={60} cy={60} r={58} fill={`url(#${glowId})`} />
        <Circle
          cx={60}
          cy={60}
          r={52}
          fill="none"
          stroke={palette.stageRing}
          strokeWidth={1}
        />
        <Circle
          cx={60}
          cy={60}
          r={43}
          fill="none"
          stroke={isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.06)"}
          strokeWidth={1}
          strokeDasharray="3 4"
        />
        {/* Left tilted jade tile */}
        <G transform="translate(26, 62) rotate(-18)">
          <Rect
            x={-17}
            y={-22}
            width={34}
            height={44}
            rx={8}
            fill={`url(#${jadeId})`}
            stroke="rgba(255,255,255,0.28)"
            strokeWidth={1}
          />
          <Rect
            x={-11}
            y={-15}
            width={22}
            height={30}
            rx={4}
            fill="none"
            stroke="rgba(255,255,255,0.18)"
            strokeWidth={1}
          />
        </G>
        {/* Right tilted ivory tile */}
        <G transform="translate(94, 62) rotate(18)">
          <Rect
            x={-17}
            y={-22}
            width={34}
            height={44}
            rx={8}
            fill={`url(#${ivoryId})`}
            stroke={isDark ? "rgba(255,255,255,0.28)" : "rgba(15,23,42,0.12)"}
            strokeWidth={1}
          />
          <Circle cx={0} cy={-8} r={4} fill={isDark ? "#0A84FF" : "#007AFF"} opacity={0.85} />
          <Circle cx={0} cy={2} r={4} fill={isDark ? "#30D158" : "#248A3D"} opacity={0.85} />
          <Circle cx={0} cy={12} r={4} fill={isDark ? "#FF453A" : "#D70015"} opacity={0.85} />
        </G>
      </Svg>
      <BrandMark size={markSize} />
    </View>
  );
});

export const HomeCardTileWatermark = memo(function HomeCardTileWatermark() {
  const { palette, isDark } = useAppTheme();
  return (
    <View
      pointerEvents="none"
      style={{ position: "absolute", top: -18, right: -16, opacity: isDark ? 0.09 : 0.07 }}
    >
      <Svg width={132} height={132} viewBox="0 0 132 132" aria-hidden>
        <Circle cx={66} cy={66} r={58} fill="none" stroke={palette.ink} strokeWidth={1.5} />
        <Circle
          cx={66}
          cy={66}
          r={42}
          fill="none"
          stroke={palette.ink}
          strokeWidth={1.5}
          strokeDasharray="4 6"
        />
        <Circle cx={66} cy={66} r={24} fill="none" stroke={palette.primary} strokeWidth={1.5} />
        <Line x1={66} y1={4} x2={66} y2={20} stroke={palette.ink} strokeWidth={2} strokeLinecap="round" />
        <Line x1={66} y1={112} x2={66} y2={128} stroke={palette.ink} strokeWidth={2} strokeLinecap="round" />
        <Line x1={4} y1={66} x2={20} y2={66} stroke={palette.ink} strokeWidth={2} strokeLinecap="round" />
        <Line x1={112} y1={66} x2={128} y2={66} stroke={palette.ink} strokeWidth={2} strokeLinecap="round" />
      </Svg>
    </View>
  );
});

const WIND_ARCS: Record<Wind, readonly [number, number]> = {
  east: [-30, 30],
  south: [60, 120],
  west: [150, 210],
  north: [240, 300],
};

export const CompassTableGraphic = memo(function CompassTableGraphic({
  seatWind,
  trackDealer = false,
}: {
  seatWind?: Wind | null;
  trackDealer?: boolean;
}) {
  const { palette } = useAppTheme();
  const uid = useSanitizedId();
  const feltId = `${uid}felt`;
  const arcRange = trackDealer && seatWind ? WIND_ARCS[seatWind] : null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid meet" aria-hidden>
        <Defs>
          <RadialGradient id={feltId} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor={palette.stageFelt} stopOpacity="1" />
            <Stop offset="70%" stopColor={palette.stageFelt} stopOpacity="0.35" />
            <Stop offset="100%" stopColor={palette.stageFelt} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx={100} cy={100} r={88} fill={`url(#${feltId})`} />
        <Circle cx={100} cy={100} r={86} fill="none" stroke={palette.stageRing} strokeWidth={1.2} />
        <Circle
          cx={100}
          cy={100}
          r={68}
          fill="none"
          stroke={palette.stageRing}
          strokeWidth={1}
          strokeDasharray="3 5"
        />
        {/* Cardinal ticks */}
        <Line x1={100} y1={10} x2={100} y2={18} stroke={palette.stageRing} strokeWidth={1.6} strokeLinecap="round" />
        <Line x1={100} y1={182} x2={100} y2={190} stroke={palette.stageRing} strokeWidth={1.6} strokeLinecap="round" />
        <Line x1={10} y1={100} x2={18} y2={100} stroke={palette.stageRing} strokeWidth={1.6} strokeLinecap="round" />
        <Line x1={182} y1={100} x2={190} y2={100} stroke={palette.stageRing} strokeWidth={1.6} strokeLinecap="round" />
        {arcRange ? (
          <Path
            d={describeArc(100, 100, 86, arcRange[0], arcRange[1])}
            fill="none"
            stroke={palette.stageRingActive}
            strokeWidth={3}
            strokeLinecap="round"
          />
        ) : null}
      </Svg>
    </View>
  );
});

export const PlayerRadarGraphic = memo(function PlayerRadarGraphic({
  attack,
  strength,
  defense,
  size = 166,
}: {
  attack: string | null;
  strength: string | null;
  defense: string | null;
  size?: number;
}) {
  const { palette } = useAppTheme();
  const geometry = buildRadarGeometry({ attack, strength, defense }, size);
  const rawValues: Record<"attack" | "strength" | "defense", string | null> = {
    attack,
    strength,
    defense,
  };
  const attackAxis = geometry.axes[0]!;
  const strengthAxis = geometry.axes[1]!;
  const defenseAxis = geometry.axes[2]!;

  return (
    <View
      style={[
        styles.radarCard,
        {
          backgroundColor: palette.grouped,
          borderColor: palette.cardBorder,
        },
      ]}
    >
      <View style={{ width: size + 72, height: size + 24, alignItems: "center", justifyContent: "center" }}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
          {geometry.rings.map((points, idx) => (
            <Polygon
              key={idx}
              points={points}
              fill="none"
              stroke={palette.radarGrid}
              strokeWidth={1}
            />
          ))}
          {geometry.axes.map((axis) => (
            <Line
              key={axis.key}
              x1={geometry.cx}
              y1={geometry.cy}
              x2={axis.outerX}
              y2={axis.outerY}
              stroke={palette.radarGrid}
              strokeWidth={1}
            />
          ))}
          <Polygon
            points={geometry.polygonPoints}
            fill={geometry.hasAnyData ? palette.radarFill : "none"}
            stroke={geometry.hasAnyData ? palette.radarStroke : palette.radarGrid}
            strokeWidth={geometry.hasAnyData ? 2 : 1}
            strokeLinejoin="round"
            strokeDasharray={geometry.hasAnyData ? undefined : "3 3"}
          />
          {geometry.hasAnyData
            ? geometry.axes.map((axis) => (
                <G key={axis.key}>
                  <Circle cx={axis.pointX} cy={axis.pointY} r={4.2} fill={palette.radarStroke} />
                  <Circle cx={axis.pointX} cy={axis.pointY} r={1.8} fill="#FFFFFF" />
                </G>
              ))
            : null}
        </Svg>
        <View style={styles.radarLabelTop}>
          <ThemedText type="small" style={styles.radarLabelTitle}>
            {attackAxis.label}
          </ThemedText>
          <ThemedText
            type="smallBold"
            style={[styles.radarLabelValue, { color: palette.radarStroke }]}
          >
            {formatRate(rawValues.attack)}
          </ThemedText>
        </View>
        <View style={styles.radarLabelBottomLeft}>
          <ThemedText type="small" style={styles.radarLabelTitle}>
            {defenseAxis.label}
          </ThemedText>
          <ThemedText
            type="smallBold"
            style={[styles.radarLabelValue, { color: palette.radarStroke }]}
          >
            {formatRate(rawValues.defense)}
          </ThemedText>
        </View>
        <View style={styles.radarLabelBottomRight}>
          <ThemedText type="small" style={styles.radarLabelTitle}>
            {strengthAxis.label}
          </ThemedText>
          <ThemedText
            type="smallBold"
            style={[styles.radarLabelValue, { color: palette.radarStroke }]}
          >
            {formatRate(rawValues.strength)}
          </ThemedText>
        </View>
      </View>
    </View>
  );
});

export const RateMeterBar = memo(function RateMeterBar({
  label,
  valueText,
  ratio,
  color,
  subtitle,
  compact = false,
}: {
  label?: string;
  valueText?: string;
  ratio: number;
  color: string;
  subtitle?: string;
  compact?: boolean;
}) {
  const { palette } = useAppTheme();
  const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
  const widthPct = clamped > 0 ? Math.max(4, Math.round(clamped * 1000) / 10) : 0;

  return (
    <View style={[styles.meterWrap, compact && styles.meterWrapCompact]}>
      {!compact && (label || valueText) ? (
        <View style={styles.meterHeader}>
          <ThemedText type="small" themeColor="textSecondary">
            {label ?? ""}
          </ThemedText>
          <ThemedText type="smallBold" style={styles.meterValue}>
            {valueText ?? ""}
          </ThemedText>
        </View>
      ) : null}
      <View
        style={[
          styles.meterTrack,
          compact && styles.meterTrackCompact,
          { backgroundColor: palette.fill },
        ]}
      >
        {widthPct > 0 ? (
          <View
            style={[
              styles.meterFill,
              { width: `${widthPct}%`, backgroundColor: color },
            ]}
          />
        ) : null}
      </View>
      {subtitle ? (
        <ThemedText type="small" themeColor="textSecondary">
          {subtitle}
        </ThemedText>
      ) : null}
    </View>
  );
});

export const EmptyStateGraphic = memo(function EmptyStateGraphic({
  kind,
}: {
  kind: "history" | "ledger" | "settlement" | "rotate";
}) {
  const { palette, isDark } = useAppTheme();
  const uid = useSanitizedId();
  const washId = `${uid}emptyWash`;
  const accent =
    kind === "settlement"
      ? palette.positive
      : kind === "rotate"
        ? palette.primary
        : kind === "history"
          ? palette.indigo
          : palette.primary;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.emptyGraphicWrap}
    >
      <Svg width={84} height={84} viewBox="0 0 84 84" aria-hidden>
        <Defs>
          <RadialGradient id={washId} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor={accent} stopOpacity={isDark ? "0.26" : "0.18"} />
            <Stop offset="100%" stopColor={accent} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx={42} cy={42} r={40} fill={`url(#${washId})`} />
        <Circle cx={42} cy={42} r={34} fill="none" stroke={accent} strokeOpacity={0.2} strokeWidth={1} />
        <Rect
          x={18}
          y={18}
          width={48}
          height={48}
          rx={14}
          fill={palette.surface}
          stroke={isDark ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.08)"}
          strokeWidth={1}
        />
        {kind === "history" ? (
          <G stroke={accent} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <Rect x={29} y={28} width={16} height={22} rx={3} />
            <Circle cx={49} cy={48} r={9} fill={palette.surface} />
            <Path d="M49 43v5l3 2" />
          </G>
        ) : kind === "ledger" ? (
          <G stroke={accent} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <Line x1={31} y1={28} x2={31} y2={56} />
            <Circle cx={31} cy={34} r={3} fill={accent} stroke="none" />
            <Circle cx={31} cy={46} r={3} fill={accent} stroke="none" />
            <Line x1={39} y1={34} x2={54} y2={34} />
            <Line x1={39} y1={46} x2={52} y2={46} />
            <Line x1={39} y1={54} x2={48} y2={54} />
          </G>
        ) : kind === "settlement" ? (
          <G stroke={accent} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <Path d="M29 50h26" />
            <Path d="M42 29v21" />
            <Path d="M32 36h20" />
            <Path d="M32 36l-3.5 7a4 4 0 0 0 7 0z" />
            <Path d="M52 36l-3.5 7a4 4 0 0 0 7 0z" />
          </G>
        ) : (
          <G stroke={accent} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <Rect x={27} y={33} width={30} height={20} rx={4} />
            <Path d="M34 27a14 14 0 0 1 18 2" />
            <Path d="M52 24v5h-5" />
          </G>
        )}
      </Svg>
    </View>
  );
});

export const RuleCategoryBadge = memo(function RuleCategoryBadge({
  icon: Icon,
  color,
  size = 34,
  style,
}: {
  icon: LucideIcon;
  color: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const uid = useSanitizedId();
  const sheenId = `${uid}sheen`;
  const radius = Math.round(size * 0.27);
  const iconSize = Math.round(size * 0.54);

  return (
    <View
      style={[
        styles.categoryBadge,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: color,
        },
        style,
      ]}
    >
      <Svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={StyleSheet.absoluteFill}
        aria-hidden
      >
        <Defs>
          <LinearGradient id={sheenId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
            <Stop offset="55%" stopColor="#FFFFFF" stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={size} height={size} rx={radius} fill={`url(#${sheenId})`} />
      </Svg>
      <Icon size={iconSize} color="#FFFFFF" aria-hidden />
    </View>
  );
});

const styles = StyleSheet.create({
  radarCard: {
    borderRadius: 18,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  radarLabelTop: {
    position: "absolute",
    top: 0,
    alignSelf: "center",
    alignItems: "center",
  },
  radarLabelBottomLeft: {
    position: "absolute",
    left: 2,
    bottom: 6,
    alignItems: "center",
  },
  radarLabelBottomRight: {
    position: "absolute",
    right: 2,
    bottom: 6,
    alignItems: "center",
  },
  radarLabelTitle: {
    fontSize: 12,
    lineHeight: 15,
    fontWeight: "600",
  },
  radarLabelValue: {
    fontSize: 12,
    lineHeight: 15,
    fontVariant: ["tabular-nums"],
  },
  meterWrap: {
    gap: 5,
  },
  meterWrapCompact: {
    gap: 0,
  },
  meterHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 8,
  },
  meterValue: {
    fontVariant: ["tabular-nums"],
  },
  meterTrack: {
    width: "100%",
    height: 6,
    borderRadius: 999,
    overflow: "hidden",
  },
  meterTrackCompact: {
    height: 4,
  },
  meterFill: {
    height: "100%",
    borderRadius: 999,
  },
  emptyGraphicWrap: {
    width: 84,
    height: 84,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryBadge: {
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255, 255, 255, 0.28)",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    boxShadow: "0 2px 6px rgba(0, 0, 0, 0.14)",
  },
});
