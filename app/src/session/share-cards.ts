import { ui } from '../locale.ts';
import { Score } from '../score/score.ts';
import { compassWindForSeat, formatBalance } from './session.ts';
import { rosterStatistics } from './statistics.ts';
import type { StatTitle } from './statistics.ts';
import type { Session, Wind } from './types.ts';

export type ShareTone = 'positive' | 'negative';

const COMPASS_TITLE_ORDER: StatTitle[] = ['自摸王', '食糊王', '出銃王', '大牌王', '細牌王', '冧莊王', '陪跑員'];

export type ShareSeat = {
  wind: Wind;
  name: string;
  avatar: string;
  score: string;
  tone: ShareTone;
  title?: string;
};

export type ShareRank = {
  place: string;
  crown: boolean;
  name: string;
  avatar: string;
  titles: string[];
  score: string;
  tone: ShareTone;
};

export type ShareStat = {
  name: string;
  avatar: string;
  titles: string[];
  counts: { label: string; value: number; crowned: boolean }[];
};

export type ShareTransfer = {
  fromName: string;
  fromAvatar: string;
  toName: string;
  toAvatar: string;
  amount: string;
};

export type ShareCard =
  | { key: 'scores'; title: '現時賽果'; seats: ShareSeat[] }
  | { key: 'rank'; title: '排名'; rows: ShareRank[] }
  | { key: 'stats'; title: '統計數據'; players: ShareStat[] }
  | { key: 'settlement'; title: '找數'; transfers: ShareTransfer[]; empty?: string };

/** Four share images: compass, ranking, stat cards, and who pays whom. */
export function shareCards(session: Session): ShareCard[] {
  const stats = rosterStatistics(session);
  const titles = new Map(stats.map((row) => [row.playerId, row.titles]));
  return [
    { key: 'scores', title: '現時賽果', seats: scoreSeats(session, titles) },
    { key: 'rank', title: '排名', rows: rankRows(session, titles) },
    { key: 'stats', title: '統計數據', players: statCards(session) },
    {
      key: 'settlement',
      title: '找數',
      transfers: settlementTransfers(session.players),
      empty: settlementTransfers(session.players).length === 0 ? '暫時毋須找數' : undefined,
    },
  ];
}

export function shareFileName(card: ShareCard): string {
  return `${ui.appName}-${card.title}.png`;
}

/**
 * Pair each debtor with a creditor until the overlapping nets are paid.
 * Largest amounts go first. A non-zero 彩池 is left out of these transfers.
 */
export function settlementTransfers(
  players: { name: string; avatar: string; balance: string }[],
): ShareTransfer[] {
  const zero = Score.fromString('0');
  const creditors = players
    .filter((player) => Score.fromString(player.balance).compare(zero) > 0)
    .map((player) => ({ ...player, left: Score.fromString(player.balance) }))
    .sort((a, b) => b.left.compare(a.left) || a.name.localeCompare(b.name, 'zh-Hant-HK'));
  const debtors = players
    .filter((player) => Score.fromString(player.balance).compare(zero) < 0)
    .map((player) => ({
      ...player,
      left: Score.fromString(player.balance).multiply(Score.fromString('-1')),
    }))
    .sort((a, b) => b.left.compare(a.left) || a.name.localeCompare(b.name, 'zh-Hant-HK'));
  const transfers: ShareTransfer[] = [];
  let creditorIndex = 0;
  let debtorIndex = 0;
  while (creditorIndex < creditors.length && debtorIndex < debtors.length) {
    const creditor = creditors[creditorIndex];
    const debtor = debtors[debtorIndex];
    if (!creditor || !debtor) break;
    const pay = creditor.left.compare(debtor.left) <= 0 ? creditor.left : debtor.left;
    if (pay.compare(zero) > 0) {
      transfers.push({
        fromName: debtor.name,
        fromAvatar: debtor.avatar,
        toName: creditor.name,
        toAvatar: creditor.avatar,
        amount: formatBalance(pay.toExact()),
      });
    }
    creditor.left = creditor.left.subtract(pay);
    debtor.left = debtor.left.subtract(pay);
    if (creditor.left.compare(zero) === 0) creditorIndex += 1;
    if (debtor.left.compare(zero) === 0) debtorIndex += 1;
  }
  return transfers;
}

function scoreSeats(session: Session, titles: Map<string, StatTitle[]>): ShareSeat[] {
  const winds: Wind[] = ['north', 'west', 'east', 'south'];
  const seats: ShareSeat[] = [];
  for (const wind of winds) {
    const seat = session.seats.find((item) => compassWindForSeat(session, item.index) === wind);
    const player = session.players.find((item) => item.id === seat?.playerId);
    if (!seat || !player) continue;
    seats.push({
      wind,
      name: player.name,
      avatar: player.avatar,
      score: formatBalance(player.balance),
      tone: moneyTone(player.balance),
      title: compassTitle(titles.get(player.id) ?? []),
    });
  }
  return seats;
}

function rankRows(session: Session, titles: Map<string, StatTitle[]>): ShareRank[] {
  const zero = Score.fromString('0');
  const ordered = [...session.players].sort(
    (a, b) => Score.fromString(b.balance).compare(Score.fromString(a.balance)) || a.name.localeCompare(b.name, 'zh-Hant-HK'),
  );
  const rows: ShareRank[] = [];
  let index = 0;
  let place = 1;
  while (index < ordered.length) {
    let end = index;
    const balance = ordered[index]?.balance ?? '0';
    while (
      end + 1 < ordered.length &&
      Score.fromString(ordered[end + 1]?.balance ?? '0').compare(Score.fromString(balance)) === 0
    ) {
      end += 1;
    }
    for (let cursor = index; cursor <= end; cursor += 1) {
      const player = ordered[cursor];
      if (!player) continue;
      const crown = place === 1;
      rows.push({
        place: crown ? '' : `${place}位`,
        crown,
        name: player.name,
        avatar: player.avatar,
        titles: titles.get(player.id) ?? [],
        score: formatBalance(player.balance),
        tone: Score.fromString(player.balance).compare(zero) < 0 ? 'negative' : 'positive',
      });
    }
    place = end + 2;
    index = end + 1;
  }
  return rows;
}

function statCards(session: Session): ShareStat[] {
  return rosterStatistics(session).map((row) => {
    const player = session.players.find((item) => item.id === row.playerId);
    const held = new Set(row.titles);
    return {
      name: row.name,
      avatar: player?.avatar ?? '',
      titles: row.titles,
      counts: [
        { label: '食糊', value: row.wins, crowned: held.has('食糊王') },
        { label: '自摸', value: row.selfDraws, crowned: held.has('自摸王') },
        { label: '出銃', value: row.discards, crowned: held.has('出銃王') },
      ],
    };
  });
}

function compassTitle(titles: StatTitle[]): string | undefined {
  return COMPASS_TITLE_ORDER.find((title) => titles.includes(title));
}

function moneyTone(exact: string): ShareTone {
  return Score.fromString(exact).compare(Score.fromString('0')) < 0 ? 'negative' : 'positive';
}
