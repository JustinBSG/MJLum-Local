import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createCustomDraft } from '../rules/setup.ts';
import { recordWin } from './hand.ts';
import { startSession } from './session.ts';
import { shareCards, shareFileName, settlementTransfers } from './share-cards.ts';

const startedAt = '2026-11-15T02:00:00.000Z';

function openTable() {
  return startSession({
    rules: createCustomDraft(),
    names: ['甲家', '乙家', '丙家', '丁家'],
    dealerIndex: 0,
    startedAt,
  });
}

describe('分享賽果', () => {
  it('builds a compass, a ranking, stat cards, and transfers', () => {
    const cards = shareCards(openTable());
    assert.deepEqual(
      cards.map((card) => card.title),
      ['現時賽果', '排名', '統計數據', '找數'],
    );
    assert.deepEqual(
      cards.map((card) => shareFileName(card)),
      ['麻雀諗-現時賽果.png', '麻雀諗-排名.png', '麻雀諗-統計數據.png', '麻雀諗-找數.png'],
    );
    const scores = cards[0];
    assert.equal(scores?.key, 'scores');
    if (scores?.key === 'scores') {
      const east = scores.seats.find((seat) => seat.wind === 'east');
      assert.equal(east?.name, '甲家');
      assert.equal(east?.avatar, '甲');
      assert.equal(east?.score, '0');
      assert.equal(east?.title, '陪跑員');
    }
    const settlement = cards[3];
    assert.equal(settlement?.key, 'settlement');
    if (settlement?.key === 'settlement') assert.equal(settlement.empty, '暫時毋須找數');
  });

  it('shows the winner first and the discarder paying them', () => {
    const started = openTable();
    const winner = started.players[0]?.id ?? '';
    const discarder = started.players[1]?.id ?? '';
    const session = recordWin(started, { winnerId: winner, fan: 3, discarderId: discarder });
    const cards = shareCards(session);
    const scores = cards[0];
    assert.equal(scores?.key, 'scores');
    if (scores?.key === 'scores') {
      assert.equal(scores.seats.find((seat) => seat.name === '甲家')?.title, '食糊王');
      assert.equal(scores.seats.find((seat) => seat.name === '乙家')?.title, '出銃王');
    }
    const rank = cards[1];
    assert.equal(rank?.key, 'rank');
    if (rank?.key === 'rank') {
      assert.equal(rank.rows[0]?.name, '甲家');
      assert.equal(rank.rows[0]?.crown, true);
    }
    const stats = cards[2];
    assert.equal(stats?.key, 'stats');
    if (stats?.key === 'stats') {
      const winnerCard = stats.players.find((player) => player.name === '甲家');
      assert.equal(winnerCard?.counts.find((count) => count.label === '食糊')?.crowned, true);
      assert.equal(winnerCard?.counts.find((count) => count.label === '自摸')?.crowned, false);
    }
    const settlement = cards[3];
    assert.equal(settlement?.key, 'settlement');
    if (settlement?.key === 'settlement') {
      assert.deepEqual(
        settlement.transfers.map((transfer) => `${transfer.fromName}→${transfer.toName} ${transfer.amount}`),
        ['乙家→甲家 4'],
      );
    }
  });

  it('pays the largest debtor to the creditor first, as in the reference sheet', () => {
    const transfers = settlementTransfers([
      { name: 'a', avatar: '狐', balance: '-2' },
      { name: 'b', avatar: '猴', balance: '9' },
      { name: 'c', avatar: '牛', balance: '-6' },
      { name: 'd', avatar: '兔', balance: '-1' },
    ]);
    assert.deepEqual(
      transfers.map((transfer) => `${transfer.fromName}→${transfer.toName} ${transfer.amount}`),
      ['c→b 6', 'a→b 2', 'd→b 1'],
    );
  });

  it('splits one debtor across two creditors', () => {
    const transfers = settlementTransfers([
      { name: '甲', avatar: '甲', balance: '5' },
      { name: '乙', avatar: '乙', balance: '3' },
      { name: '丙', avatar: '丙', balance: '-6' },
      { name: '丁', avatar: '丁', balance: '-2' },
    ]);
    assert.deepEqual(
      transfers.map((transfer) => `${transfer.fromName}→${transfer.toName} ${transfer.amount}`),
      ['丙→甲 5', '丙→乙 1', '丁→乙 2'],
    );
  });
});
