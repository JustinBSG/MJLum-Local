import { Score } from '../score/score.ts';
import { formatBalance, formatDealerBadge } from './session.ts';
import type { Session, Wind } from './types.ts';

export type LedgerTone = 'positive' | 'negative' | 'neutral';
export type LedgerPillTone = 'win' | 'loss' | 'draw' | 'dealer' | 'info';

export type LedgerPill = {
  label: string;
  tone: LedgerPillTone;
};

export type LedgerColumn = {
  id: string;
  name: string;
  avatar: string;
  balance: string;
  tone: LedgerTone;
  dealerBadge?: string;
  seated: boolean;
};

export type LedgerCell = {
  playerId: string;
  delta: string;
  deltaTone: LedgerTone;
  pills: LedgerPill[];
  dealerBadge?: string;
};

export type TimelineMarker =
  | { kind: 'wind'; label: string }
  | { kind: 'dot' }
  | { kind: 'number'; label: string };

export type LedgerItem =
  | { kind: 'round'; id: string; label: string }
  | { kind: 'hand'; id: string; marker: TimelineMarker; cells: LedgerCell[] }
  | { kind: 'event'; id: string; marker: TimelineMarker; label: string; cells: LedgerCell[] };

export type LedgerViewModel = {
  columns: LedgerColumn[];
  items: LedgerItem[];
};

const WIND_CHAR: Record<Wind, string> = {
  east: '東',
  south: '南',
  west: '西',
  north: '北',
};

function scoreTone(score: Score): LedgerTone {
  const zero = Score.fromString('0');
  const cmp = score.compare(zero);
  if (cmp > 0) return 'positive';
  if (cmp < 0) return 'negative';
  return 'neutral';
}

function orderedColumns(session: Session): LedgerColumn[] {
  const seatedIds = new Set<string>();
  const orderedPlayers = [];

  for (const seat of session.seats) {
    if (!seat.playerId || seatedIds.has(seat.playerId)) continue;
    const player = session.players.find((item) => item.id === seat.playerId);
    if (player) {
      seatedIds.add(player.id);
      orderedPlayers.push(player);
    }
  }

  for (const player of session.players) {
    if (!seatedIds.has(player.id)) {
      orderedPlayers.push(player);
    }
  }

  return orderedPlayers.map((player) => {
    const score = Score.fromString(player.balance);
    const dealerBadge =
      session.rules.trackDealer && session.dealerId === player.id
        ? formatDealerBadge(session.dealerMark)
        : undefined;
    return {
      id: player.id,
      name: player.name,
      avatar: player.avatar,
      balance: formatBalance(player.balance),
      tone: scoreTone(score),
      dealerBadge,
      seated: seatedIds.has(player.id),
    };
  });
}

/**
 * Builds the timeline-and-column ledger model from `session.ledger`.
 * Items are constructed chronologically first so round dividers (`東圈1`, `南圈1`)
 * and repeated-wind markers (`dot`) align accurately in both forward and reverse order.
 */
export function buildLedgerView(session: Session, reverse: boolean): LedgerViewModel {
  const columns = orderedColumns(session);
  const columnIds = new Set(columns.map((col) => col.id));
  const items: LedgerItem[] = [];

  const roundCounts: Record<Wind, number> = { east: 0, south: 0, west: 0, north: 0 };
  let currentRound: Wind | null = null;
  let prevWindKey: string | null = null;
  let handNo = 0;

  for (let i = 0; i < session.ledger.length; i += 1) {
    const entry = session.ledger[i];
    if (!entry) continue;
    const after = session.ledger[i + 1]?.before ?? session;

    if (session.rules.trackDealer && entry.before.roundWind !== currentRound) {
      currentRound = entry.before.roundWind;
      roundCounts[currentRound] += 1;
      items.push({
        kind: 'round',
        id: `round-${i}-${currentRound}-${roundCounts[currentRound]}`,
        label: `${WIND_CHAR[currentRound]}圈${roundCounts[currentRound]}`,
      });
      prevWindKey = null;
    }

    const action = entry.action;
    const isHandAction = action?.type === 'win' || action?.type === 'draw';

    const winnerFans = new Map<string, number>();
    if (action?.type === 'win' && !action.input.falseWin) {
      winnerFans.set(action.input.winnerId, action.input.fan);
      for (const extra of action.input.also ?? []) {
        winnerFans.set(extra.playerId, extra.fan);
      }
    }

    const jackpotSet = new Set(action?.type === 'jackpot' ? action.playerIds : []);

    const cells: LedgerCell[] = columns.map((col) => {
      const beforeBalance =
        entry.before.players.find((player) => player.id === col.id)?.balance ?? '0';
      const afterBalance =
        after.players.find((player) => player.id === col.id)?.balance ?? '0';
      const deltaScore = Score.fromString(afterBalance).subtract(Score.fromString(beforeBalance));
      const dealerBadge =
        isHandAction && session.rules.trackDealer && entry.before.dealerId === col.id
          ? formatDealerBadge(entry.before.dealerMark)
          : undefined;

      const pills: LedgerPill[] = [];
      if (action?.type === 'win') {
        if (action.input.falseWin) {
          if (action.input.winnerId === col.id) {
            pills.push({ label: '詐糊', tone: 'loss' });
          }
        } else if (action.input.discarderId === null) {
          if (action.input.winnerId === col.id) {
            pills.push({ label: `自摸${action.input.fan}番`, tone: 'win' });
            if (action.input.takeJackpot) {
              pills.push({ label: '彩池', tone: 'info' });
            }
          }
        } else {
          const fan = winnerFans.get(col.id);
          if (fan !== undefined) {
            pills.push({ label: `糊${fan}番`, tone: 'win' });
            if (action.input.takeJackpot && action.input.winnerId === col.id) {
              pills.push({ label: '彩池', tone: 'info' });
            }
          }
          if (action.input.discarderId === col.id) {
            const label = action.input.discarderPaysSelfDraw
              ? '包自摸'
              : action.input.discarderPaysLoss
                ? '包輸'
                : '出銃';
            pills.push({ label, tone: 'loss' });
          }
        }
      } else if (action?.type === 'draw') {
        if (session.rules.trackDealer && entry.before.dealerId === col.id) {
          pills.push({ label: '流局', tone: 'draw' });
        }
      } else if (action?.type === 'adjust') {
        if (action.playerId === col.id) {
          pills.push({ label: '調分', tone: 'info' });
        }
      } else if (action?.type === 'jackpot') {
        if (jackpotSet.has(col.id)) {
          pills.push({ label: '平分彩池', tone: 'info' });
        }
      }

      return {
        playerId: col.id,
        delta: formatBalance(deltaScore.toExact()),
        deltaTone: scoreTone(deltaScore),
        pills,
        dealerBadge,
      };
    });

    let marker: TimelineMarker = { kind: 'dot' };
    if (isHandAction) {
      handNo += 1;
      if (session.rules.trackDealer && session.progressDisplay === 'wind') {
        const windKey = `${entry.before.roundWind}-${entry.before.seatWind}`;
        marker =
          prevWindKey === windKey
            ? { kind: 'dot' }
            : { kind: 'wind', label: WIND_CHAR[entry.before.seatWind] };
        prevWindKey = windKey;
      } else {
        marker = { kind: 'number', label: `#${handNo}` };
      }
    }

    const drawHasDealerColumn =
      action?.type === 'draw' &&
      session.rules.trackDealer &&
      entry.before.dealerId !== null &&
      columnIds.has(entry.before.dealerId);

    if (
      action?.type === 'win' ||
      drawHasDealerColumn ||
      action?.type === 'adjust' ||
      action?.type === 'jackpot'
    ) {
      items.push({
        kind: 'hand',
        id: entry.id,
        marker,
        cells,
      });
    } else {
      items.push({
        kind: 'event',
        id: entry.id,
        marker,
        label: action?.type === 'draw' ? '流局' : entry.label.replaceAll('Jackpot', '彩池'),
        cells,
      });
    }
  }

  if (session.ledger.length > 0 && session.rules.trackDealer && session.roundWind !== currentRound) {
    roundCounts[session.roundWind] += 1;
    items.push({
      kind: 'round',
      id: `round-current-${session.roundWind}-${roundCounts[session.roundWind]}`,
      label: `${WIND_CHAR[session.roundWind]}圈${roundCounts[session.roundWind]}`,
    });
  }

  if (reverse) {
    items.reverse();
  }

  return { columns, items };
}
