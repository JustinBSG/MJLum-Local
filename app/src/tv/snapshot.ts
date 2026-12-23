import { playerLogoSvg } from '../constants/player-logos.ts';
import { formatAmount } from '../rules/setup.ts';
import { Score } from '../score/score.ts';
import {
  compassLabel,
  compassWindForSeat,
  formatBalance,
  formatDealerBadge,
  formatWind,
  seatedPlayerIds,
} from '../session/session.ts';
import type { Session, Wind } from '../session/types.ts';
import { LATEST_HAND_DURATION_MS } from './constants.ts';
import type { TvTheme } from './settings-types.ts';
import type {
  TvBalanceSign,
  TvConnectionNotice,
  TvDiceOverlay,
  TvDisplayPayload,
  TvErrorOverlay,
  TvLatestHand,
  TvPhoneStatus,
  TvSeatCard,
  TvSessionSnapshot,
  TvSpotifyState,
  TvUnseatedPlayer,
} from './types.ts';

const ZERO = Score.fromString('0');

export function balanceSignOf(exact: string): TvBalanceSign {
  const score = Score.fromString(exact);
  const cmp = score.compare(ZERO);
  if (cmp > 0) return 'pos';
  if (cmp < 0) return 'neg';
  return 'zero';
}

export function formatSignedBalance(exact: string): string {
  const sign = balanceSignOf(exact);
  const display = formatBalance(exact);
  if (sign === 'pos' && !display.startsWith('+')) return `+${display}`;
  return display;
}

export function formatSignedDelta(exact: string): { text: string; sign: TvBalanceSign } {
  const sign = balanceSignOf(exact);
  const raw = formatAmount(exact);
  if (sign === 'pos' && !raw.startsWith('+')) return { text: `+${raw}`, sign };
  return { text: raw, sign };
}

export function computeLatestHand(
  session: Session,
  nowMs: number,
  durationMs: number = LATEST_HAND_DURATION_MS,
): TvLatestHand | null {
  const entry = session.ledger[session.ledger.length - 1];
  if (!entry) return null;
  const beforeBalances = new Map(
    entry.before.players.map((player) => [player.id, player.balance]),
  );
  const deltasByPlayerId: Record<string, { text: string; sign: TvBalanceSign }> = {};
  for (const player of session.players) {
    const prev = beforeBalances.get(player.id) ?? '0';
    const diff = Score.fromString(player.balance).subtract(Score.fromString(prev));
    if (!diff.equals(ZERO)) {
      deltasByPlayerId[player.id] = formatSignedDelta(diff.toExact());
    }
  }
  return {
    id: entry.id,
    summary: entry.label,
    deltasByPlayerId,
    shownAtMs: nowMs,
    expiresAtMs: nowMs + durationMs,
  };
}

const COMPASS_ORDER: readonly Wind[] = ['east', 'south', 'west', 'north'];

function formatBalanceWithSign(exact: string): { text: string; sign: TvBalanceSign } {
  const sign = balanceSignOf(exact);
  const display = formatBalance(exact);
  const text = sign === 'pos' && !display.startsWith('+') ? `+${display}` : display;
  return { text, sign };
}

function buildSessionSnapshot(
  session: Session,
  latestHand: TvLatestHand | null,
): TvSessionSnapshot {
  const seatedIds = new Set(seatedPlayerIds(session));
  const playerById = new Map(session.players.map((player) => [player.id, player]));
  const seatByWind = new Map<Wind, (typeof session.seats)[number]>();
  for (const seat of session.seats) {
    const wind = compassWindForSeat(session, seat.index);
    if (wind) seatByWind.set(wind, seat);
  }
  const seats: TvSeatCard[] = [];

  for (const wind of COMPASS_ORDER) {
    const seat = seatByWind.get(wind);
    const player = seat?.playerId ? playerById.get(seat.playerId) : undefined;
    if (!seat || !player) continue;
    const isDealer = session.rules.trackDealer && player.id === session.dealerId;
    const delta = latestHand?.deltasByPlayerId[player.id] ?? null;
    const balance = formatBalanceWithSign(player.balance);
    seats.push({
      wind,
      windLabel: compassLabel(wind),
      playerId: player.id,
      name: player.name,
      avatar: player.avatar,
      avatarSvg: playerLogoSvg(player.avatar),
      balanceText: balance.text,
      balanceSign: balance.sign,
      isDealer,
      dealerBadge: isDealer ? formatDealerBadge(session.dealerMark) : null,
      deltaText: delta?.text ?? null,
      deltaSign: delta?.sign ?? null,
    });
  }

  const unseated: TvUnseatedPlayer[] = session.players
    .filter((player) => !seatedIds.has(player.id))
    .map((player) => {
      const balance = formatBalanceWithSign(player.balance);
      return {
        playerId: player.id,
        name: player.name,
        avatar: player.avatar,
        avatarSvg: playerLogoSvg(player.avatar),
        balanceText: balance.text,
        balanceSign: balance.sign,
      };
    });

  return {
    rulesName: session.rules.name,
    paymentLabel: session.rules.paymentMode === 'half-discard' ? '半銃' : '全銃',
    handCount: session.handCount,
    progressDisplay: session.progressDisplay,
    roundWind: session.roundWind,
    seatWind: session.seatWind,
    windText: formatWind(session.roundWind, session.seatWind),
    trackDealer: session.rules.trackDealer,
    jackpotEnabled: session.rules.jackpotEnabled,
    poolText: formatBalance(session.pool),
    playerFormat: session.rules.playerFormat,
    seats,
    unseated,
  };
}

export type BuildTvPayloadInput = {
  session: Session | null;
  isOnActiveTable: boolean;
  latestHand: TvLatestHand | null;
  dice: TvDiceOverlay | null;
  spotify: TvSpotifyState;
  phoneStatus: TvPhoneStatus;
  theme: TvTheme;
  error: TvErrorOverlay | null;
  connectionNotice?: TvConnectionNotice | null;
  nowMs: number;
};

export function buildTvDisplayPayload(input: BuildTvPayloadInput): TvDisplayPayload {
  const activeHand =
    input.latestHand && input.nowMs < input.latestHand.expiresAtMs
      ? input.latestHand
      : null;

  if (input.error) {
    return {
      version: 1,
      updatedAtMs: input.nowMs,
      scene: 'error',
      theme: input.theme,
      error: input.error,
      connectionNotice: null,
      session: null,
      latestHand: null,
      dice: null,
      spotify: input.spotify,
      phoneStatus: input.phoneStatus,
    };
  }

  if (!input.session || !input.isOnActiveTable) {
    return {
      version: 1,
      updatedAtMs: input.nowMs,
      scene: 'idle',
      theme: input.theme,
      error: null,
      connectionNotice: input.connectionNotice ?? null,
      session: null,
      latestHand: null,
      dice: null,
      spotify: input.spotify,
      phoneStatus: input.phoneStatus,
    };
  }

  return {
    version: 1,
    updatedAtMs: input.nowMs,
    scene: 'active',
    theme: input.theme,
    error: null,
    connectionNotice: input.connectionNotice ?? null,
    session: buildSessionSnapshot(input.session, activeHand),
    latestHand: activeHand,
    dice: input.dice,
    spotify: input.spotify,
    phoneStatus: input.phoneStatus,
  };
}
