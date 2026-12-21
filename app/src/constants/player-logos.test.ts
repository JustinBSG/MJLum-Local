import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  PLAYER_LOGOS,
  defaultPlayerLogo,
  isPlayerLogoId,
  nextUnusedPlayerLogo,
  playerLogoSvg,
} from './player-logos.ts';

const EXPECTED_IDS = [
  'cat',
  'dog',
  'rabbit',
  'mouse',
  'bear',
  'panda',
  'koala',
  'fox',
  'wolf',
  'lion',
  'tiger',
  'cow',
  'gold-ox',
  'pig',
  'monkey',
  'gorilla',
  'frog',
  'snail',
] as const;

describe('player-logos', () => {
  it('includes all 18 unique animal logos with valid face-forward SVG markup', () => {
    const ids = PLAYER_LOGOS.map((logo) => logo.id);
    assert.equal(PLAYER_LOGOS.length, 18);
    assert.equal(new Set(ids).size, 18);
    for (const expectedId of EXPECTED_IDS) {
      assert.ok(isPlayerLogoId(expectedId), `missing logo ${expectedId}`);
    }
    for (const logo of PLAYER_LOGOS) {
      assert.ok(logo.label.trim().length > 0);
      assert.ok(logo.svg.includes('viewBox="0 0 256 256"'), `${logo.id} missing viewBox`);
      assert.ok(logo.svg.endsWith('</svg>'), `${logo.id} incomplete svg`);
      assert.equal(playerLogoSvg(logo.id), logo.svg);
    }
    assert.equal(playerLogoSvg('甲'), null);
    assert.equal(isPlayerLogoId('甲'), false);
  });

  it('cycles defaults and picks unused animal logos before repeating', () => {
    assert.equal(defaultPlayerLogo(0), 'cat');
    assert.equal(defaultPlayerLogo(18), 'cat');
    assert.equal(nextUnusedPlayerLogo([]), 'cat');
    assert.equal(nextUnusedPlayerLogo(['cat', 'dog']), 'rabbit');
    assert.equal(nextUnusedPlayerLogo(EXPECTED_IDS), 'cat');
  });
});
