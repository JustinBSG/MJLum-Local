import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createCustomDraft } from '../rules/setup.ts';
import { recordDraw, recordWin } from './hand.ts';
import { buildLedgerView } from './ledger-view.ts';
import { adjustScore, setProgressDisplay, stageRules, startSession } from './session.ts';

const startedAt = '2026-12-06T00:00:00.000Z';

function openTable(trackDealer = true) {
  const base = createCustomDraft();
  return startSession({
    rules: trackDealer ? base : { ...base, trackDealer: false },
    names: ['a', 'b', 'c', 'd'],
    dealerIndex: 3, // d starts as 東/莊
    startedAt,
  });
}

describe('buildLedgerView', () => {
  it('builds round dividers, wind markers, pills, and balances across East into South', () => {
    let session = openTable(true);
    const [a, b, c, d] = session.players.map((p) => p.id);
    assert.ok(a && b && c && d);

    // 1. 東: a wins 4番 off d (d is dealer)
    session = recordWin(session, { winnerId: a, fan: 4, discarderId: d });
    // 2. 南: b wins 5番 off d (c is dealer)
    session = recordWin(session, { winnerId: b, fan: 5, discarderId: d });
    // 3. 西: c wins 3番 off a (a is dealer)
    session = recordWin(session, { winnerId: c, fan: 3, discarderId: a });
    // 4. 北: d self-draws 4番 (b is dealer) -> advances to 南圈東風
    session = recordWin(session, { winnerId: d, fan: 4, discarderId: null });

    const forward = buildLedgerView(session, false);
    assert.equal(forward.columns.length, 4);
    assert.equal(forward.columns[3]?.dealerBadge, '莊');

    assert.deepEqual(
      forward.items.map((item) =>
        item.kind === 'round'
          ? item.label
          : item.marker.kind === 'wind'
            ? item.marker.label
            : item.marker.kind,
      ),
      ['東圈1', '東', '南', '西', '北', '南圈1'],
    );

    const firstHand = forward.items[1];
    assert.equal(firstHand?.kind, 'hand');
    if (firstHand?.kind === 'hand') {
      assert.deepEqual(firstHand.cells[0]?.pills, [{ label: '糊4番', tone: 'win' }]);
      assert.deepEqual(firstHand.cells[3]?.pills, [{ label: '出銃', tone: 'loss' }]);
      assert.equal(firstHand.cells[3]?.dealerBadge, '莊');
    }

    const fourthHand = forward.items[4];
    assert.equal(fourthHand?.kind, 'hand');
    if (fourthHand?.kind === 'hand') {
      assert.deepEqual(fourthHand.cells[3]?.pills, [{ label: '自摸4番', tone: 'win' }]);
      assert.equal(fourthHand.cells[2]?.dealerBadge, '莊');
    }

    const reverse = buildLedgerView(session, true);
    assert.deepEqual(
      reverse.items.map((item) =>
        item.kind === 'round'
          ? item.label
          : item.marker.kind === 'wind'
            ? item.marker.label
            : item.marker.kind,
      ),
      ['南圈1', '北', '西', '南', '東', '東圈1'],
    );
  });

  it('uses dot markers for consecutive dealer retention and 流局', () => {
    let session = openTable(true);
    const [a, , , d] = session.players.map((p) => p.id);
    assert.ok(a && d);

    // Dealer d wins -> retains dealer (連1), wind stays 東
    session = recordWin(session, { winnerId: d, fan: 3, discarderId: a });
    // Drawn hand while dealer d stays on 東
    session = recordDraw(session);

    const view = buildLedgerView(session, false);
    assert.equal(view.items.length, 3); // 東圈1, hand 1 (東), hand 2 (dot)
    assert.equal(view.items[1]?.kind, 'hand');
    assert.equal(view.items[2]?.kind, 'hand');
    if (view.items[1]?.kind === 'hand' && view.items[2]?.kind === 'hand') {
      assert.deepEqual(view.items[1].marker, { kind: 'wind', label: '東' });
      assert.deepEqual(view.items[2].marker, { kind: 'dot' });
      assert.deepEqual(view.items[2].cells[3]?.pills, [{ label: '流局', tone: 'draw' }]);
      assert.equal(view.items[2].cells[3]?.dealerBadge, '連1');
    }
  });

  it('labels multi-winner, false-win, and cover cases accurately', () => {
    let session = openTable(true);
    const [a, b, c, d] = session.players.map((p) => p.id);
    assert.ok(a && b && c && d);

    session = recordWin(session, {
      winnerId: a,
      fan: 3,
      discarderId: d,
      also: [{ playerId: b, fan: 4 }],
    });
    session = recordWin(session, { winnerId: c, fan: 3, discarderId: null, falseWin: true });
    session = recordWin(session, {
      winnerId: a,
      fan: 4,
      discarderId: b,
      discarderPaysSelfDraw: true,
    });
    session = recordWin(session, {
      winnerId: a,
      fan: 4,
      discarderId: c,
      discarderPaysLoss: true,
    });

    const view = buildLedgerView(session, false);
    const hand1 = view.items[1];
    const hand2 = view.items[2];
    const hand3 = view.items[3];
    const hand4 = view.items[4];
    assert.equal(hand1?.kind, 'hand');
    assert.equal(hand2?.kind, 'hand');
    assert.equal(hand3?.kind, 'hand');
    assert.equal(hand4?.kind, 'hand');
    if (
      hand1?.kind === 'hand' &&
      hand2?.kind === 'hand' &&
      hand3?.kind === 'hand' &&
      hand4?.kind === 'hand'
    ) {
      assert.deepEqual(hand1.cells[0]?.pills, [{ label: '糊3番', tone: 'win' }]);
      assert.deepEqual(hand1.cells[1]?.pills, [{ label: '糊4番', tone: 'win' }]);
      assert.deepEqual(hand1.cells[3]?.pills, [{ label: '出銃', tone: 'loss' }]);

      assert.deepEqual(hand2.cells[2]?.pills, [{ label: '詐糊', tone: 'loss' }]);
      assert.deepEqual(hand3.cells[1]?.pills, [{ label: '包自摸', tone: 'loss' }]);
      assert.deepEqual(hand4.cells[2]?.pills, [{ label: '包輸', tone: 'loss' }]);
    }
  });

  it('uses numbered markers when trackDealer is off or hand-count display is active', () => {
    let session = openTable(false);
    const [a, b] = session.players.map((p) => p.id);
    assert.ok(a && b);

    session = recordWin(session, { winnerId: a, fan: 3, discarderId: b });
    session = recordDraw(session);

    const view = buildLedgerView(session, false);
    assert.equal(view.items.length, 2);
    assert.equal(view.items[0]?.kind, 'hand');
    assert.equal(view.items[1]?.kind, 'event');
    if (view.items[0]?.kind === 'hand' && view.items[1]?.kind === 'event') {
      assert.deepEqual(view.items[0].marker, { kind: 'number', label: '#1' });
      assert.deepEqual(view.items[1].marker, { kind: 'number', label: '#2' });
      assert.equal(view.items[1].label, '流局');
    }

    let handCountSession = setProgressDisplay(openTable(true), 'hand-count');
    const [hcA, hcB] = handCountSession.players.map((p) => p.id);
    assert.ok(hcA && hcB);
    handCountSession = recordWin(handCountSession, { winnerId: hcA, fan: 3, discarderId: hcB });
    const handCountView = buildLedgerView(handCountSession, false);
    assert.equal(handCountView.items[1]?.kind, 'hand');
    if (handCountView.items[1]?.kind === 'hand') {
      assert.deepEqual(handCountView.items[1].marker, { kind: 'number', label: '#1' });
    }
  });

  it('renders adjust as hand cell pill and rules change as spanning event', () => {
    let session = openTable(true);
    const [a, b] = session.players.map((p) => p.id);
    assert.ok(a && b);

    session = adjustScore(session, a, '10', '補分');
    session = stageRules(session, { ...session.rules, name: '新例' });
    session = recordWin(session, { winnerId: a, fan: 3, discarderId: b });

    const view = buildLedgerView(session, false);
    const adjustItem = view.items[1];
    const rulesItem = view.items[2];
    assert.equal(adjustItem?.kind, 'hand');
    assert.equal(rulesItem?.kind, 'event');
    if (adjustItem?.kind === 'hand' && rulesItem?.kind === 'event') {
      assert.deepEqual(adjustItem.cells[0]?.pills, [{ label: '調分', tone: 'info' }]);
      assert.equal(adjustItem.cells[0]?.delta, '10');
      assert.equal(rulesItem.label, '玩法 新例');
    }
  });
});
