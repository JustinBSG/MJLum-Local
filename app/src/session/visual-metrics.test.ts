import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  buildRadarGeometry,
  computeBalanceRatios,
  exactPercent,
  exactScoreToNumber,
} from './visual-metrics.ts';

describe('visual-metrics', () => {
  it('converts integer, negative, and rational exact score strings safely', () => {
    assert.equal(exactScoreToNumber('0'), 0);
    assert.equal(exactScoreToNumber('42'), 42);
    assert.equal(exactScoreToNumber('-45/2'), -22.5);
    assert.ok(Math.abs((exactScoreToNumber('100/3') ?? 0) - 33.3333333333) < 1e-6);
    assert.equal(exactScoreToNumber(null), null);
    assert.equal(exactScoreToNumber(''), null);
    assert.equal(exactScoreToNumber('not-a-score'), null);
  });

  it('clamps exactPercent into [0, 100]', () => {
    assert.equal(exactPercent('-15/2'), 0);
    assert.equal(exactPercent('0'), 0);
    assert.equal(exactPercent('250/4'), 62.5);
    assert.equal(exactPercent('145'), 100);
    assert.equal(exactPercent(null), null);
  });

  it('builds valid radar geometry for empty, partial, and full datasets', () => {
    const empty = buildRadarGeometry({ attack: null, strength: null, defense: null }, 164);
    assert.equal(empty.hasAnyData, false);
    assert.equal(empty.rings.length, 3);
    assert.equal(empty.axes.length, 3);
    for (const axis of empty.axes) {
      assert.equal(axis.percent, null);
      assert.ok(Number.isFinite(axis.pointX) && Number.isFinite(axis.pointY));
      assert.ok(Number.isFinite(axis.outerX) && Number.isFinite(axis.outerY));
    }

    const partial = buildRadarGeometry({ attack: '100/3', strength: null, defense: '200/3' }, 164);
    assert.equal(partial.hasAnyData, true);
    assert.ok(Math.abs((partial.axes[0]!.percent ?? 0) - 33.3333333333) < 1e-6);
    assert.equal(partial.axes[1]!.percent, null);
    assert.ok(Math.abs((partial.axes[2]!.percent ?? 0) - 66.6666666667) < 1e-6);
    const pointPairs = partial.polygonPoints.split(' ');
    assert.equal(pointPairs.length, 3);
    for (const pair of pointPairs) {
      const [x, y] = pair.split(',').map(Number);
      assert.ok(Number.isFinite(x) && Number.isFinite(y));
    }

    const full = buildRadarGeometry({ attack: '80', strength: '50', defense: '100' }, 164);
    assert.equal(full.hasAnyData, true);
    assert.equal(full.axes[0]!.percent, 80);
    assert.equal(full.axes[1]!.percent, 50);
    assert.equal(full.axes[2]!.percent, 100);
  });

  it('normalizes fractional and all-zero settlement balance ratios', () => {
    const ratios = computeBalanceRatios([
      { playerId: 'a', balance: '90/2' },
      { playerId: 'b', balance: '-45/2' },
      { playerId: 'c', balance: '0' },
    ]);
    assert.equal(ratios.a, 1);
    assert.equal(ratios.b, 0.5);
    assert.equal(ratios.c, 0);

    const zeroRatios = computeBalanceRatios([
      { playerId: 'x', balance: '0' },
      { playerId: 'y', balance: '0' },
    ]);
    assert.equal(zeroRatios.x, 0);
    assert.equal(zeroRatios.y, 0);
  });
});
