import { Score } from '../score/score.ts';

export type RadarAxisKey = 'attack' | 'strength' | 'defense';

export type RadarAxisGeometry = {
  key: RadarAxisKey;
  label: string;
  outerX: number;
  outerY: number;
  labelX: number;
  labelY: number;
  pointX: number;
  pointY: number;
  percent: number | null;
};

export type RadarGeometry = {
  cx: number;
  cy: number;
  radius: number;
  rings: string[];
  axes: RadarAxisGeometry[];
  polygonPoints: string;
  hasAnyData: boolean;
};

const RADAR_AXES: readonly { key: RadarAxisKey; label: string; angleDeg: number }[] = [
  { key: 'attack', label: '進攻', angleDeg: -90 },
  { key: 'strength', label: '牌力', angleDeg: 30 },
  { key: 'defense', label: '防守', angleDeg: 150 },
];

const NULL_AXIS_RATIO = 0.08;

/** Safely converts an exact reduced rational string (e.g. "100/3") into a finite JS number. */
export function exactScoreToNumber(exact: string | null): number | null {
  if (exact === null || exact.trim() === '') return null;
  try {
    const score = Score.fromString(exact);
    const value = Number(score.numerator) / Number(score.denominator);
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

/** Converts an exact score percentage string into a finite number clamped to [0, 100]. */
export function exactPercent(exact: string | null): number | null {
  const value = exactScoreToNumber(exact);
  if (value === null) return null;
  return Math.max(0, Math.min(100, value));
}

function pointAt(cx: number, cy: number, radius: number, angleDeg: number): [number, number] {
  const rad = (angleDeg * Math.PI) / 180;
  return [
    Number((cx + Math.cos(rad) * radius).toFixed(2)),
    Number((cy + Math.sin(rad) * radius).toFixed(2)),
  ];
}

function formatPoints(points: readonly (readonly [number, number])[]): string {
  return points.map(([x, y]) => `${x},${y}`).join(' ');
}

/** Computes equilateral 3-axis radar chart geometry for 進攻, 牌力, and 防守. */
export function buildRadarGeometry(
  metrics: {
    attack: string | null;
    strength: string | null;
    defense: string | null;
  },
  size = 164,
): RadarGeometry {
  const cx = Number((size / 2).toFixed(2));
  const cy = Number((size * 0.54).toFixed(2));
  const radius = Number((size * 0.34).toFixed(2));
  const labelRadius = Number((size * 0.45).toFixed(2));

  const rings = [0.33, 0.66, 1].map((scale) =>
    formatPoints(RADAR_AXES.map((axis) => pointAt(cx, cy, radius * scale, axis.angleDeg))),
  );

  const axes: RadarAxisGeometry[] = RADAR_AXES.map((axis) => {
    const percent = exactPercent(metrics[axis.key]);
    const ratio = percent === null ? NULL_AXIS_RATIO : Math.max(NULL_AXIS_RATIO, percent / 100);
    const [outerX, outerY] = pointAt(cx, cy, radius, axis.angleDeg);
    const [labelX, labelY] = pointAt(cx, cy, labelRadius, axis.angleDeg);
    const [pointX, pointY] = pointAt(cx, cy, radius * ratio, axis.angleDeg);
    return {
      key: axis.key,
      label: axis.label,
      outerX,
      outerY,
      labelX,
      labelY,
      pointX,
      pointY,
      percent,
    };
  });

  const hasAnyData = axes.some((axis) => axis.percent !== null);
  const polygonPoints = formatPoints(axes.map((axis) => [axis.pointX, axis.pointY]));

  return { cx, cy, radius, rings, axes, polygonPoints, hasAnyData };
}

/** Computes normalized [0, 1] magnitude ratios for settlement balance bars. */
export function computeBalanceRatios(
  rows: readonly { playerId: string; balance: string }[],
): Record<string, number> {
  const absById: { playerId: string; abs: number }[] = [];
  let maxAbs = 0;
  for (const row of rows) {
    const num = exactScoreToNumber(row.balance);
    const abs = num === null ? 0 : Math.abs(num);
    if (abs > maxAbs) maxAbs = abs;
    absById.push({ playerId: row.playerId, abs });
  }
  const result: Record<string, number> = {};
  for (const item of absById) {
    result[item.playerId] = maxAbs > 0 ? item.abs / maxAbs : 0;
  }
  return result;
}
