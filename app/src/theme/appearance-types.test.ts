import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  DEFAULT_APP_THEME,
  formatAppThemeLabel,
  normalizeAppThemePreference,
  resolveColorScheme,
} from './appearance-types.ts';
import { Colors, darkPalette, lightPalette } from './palettes.ts';

describe('appearance-types', () => {
  it('normalizes valid preferences and falls back to system', () => {
    assert.equal(DEFAULT_APP_THEME, 'system');
    assert.equal(normalizeAppThemePreference('system'), 'system');
    assert.equal(normalizeAppThemePreference('light'), 'light');
    assert.equal(normalizeAppThemePreference('dark'), 'dark');
    assert.equal(normalizeAppThemePreference('sepia'), 'system');
    assert.equal(normalizeAppThemePreference(null), 'system');
    assert.equal(normalizeAppThemePreference(undefined), 'system');
  });

  it('resolves explicit preference over system scheme and defaults unknown to light', () => {
    assert.equal(resolveColorScheme('dark', 'light'), 'dark');
    assert.equal(resolveColorScheme('light', 'dark'), 'light');
    assert.equal(resolveColorScheme('system', 'dark'), 'dark');
    assert.equal(resolveColorScheme('system', 'light'), 'light');
    assert.equal(resolveColorScheme('system', null), 'light');
    assert.equal(resolveColorScheme('system', undefined), 'light');
  });

  it('formats Traditional Chinese HK appearance labels', () => {
    assert.equal(formatAppThemeLabel('dark', 'dark'), '深色模式');
    assert.equal(formatAppThemeLabel('light', 'light'), '淺色模式');
    assert.equal(formatAppThemeLabel('system', 'dark'), '跟隨系統（深色）');
    assert.equal(formatAppThemeLabel('system', 'light'), '跟隨系統（淺色）');
  });

  it('keeps dark palette parity and Apple HIG base/elevated separation', () => {
    const lightKeys = Object.keys(lightPalette) as (keyof typeof lightPalette)[];
    for (const key of lightKeys) {
      assert.equal(typeof darkPalette[key], 'string', `Expected darkPalette.${key}`);
      assert.ok(darkPalette[key].length > 0, `Expected non-empty darkPalette.${key}`);
    }
    assert.notEqual(darkPalette.background, darkPalette.surface);
    assert.notEqual(darkPalette.surface, darkPalette.grouped);
    assert.notEqual(darkPalette.modalBg, darkPalette.background);
    assert.notEqual(darkPalette.modalCard, darkPalette.modalBg);
    assert.notEqual(darkPalette.modalGrouped, darkPalette.modalCard);
    for (const borderKey of [
      'modalBorder',
      'cardBorder',
      'modalCardBorder',
      'controlBorder',
      'cardSpecular',
      'modalSpecular',
      'glassSpecular',
      'stageRing',
      'stageRingActive',
      'stageFelt',
      'dealerSurface',
      'dealerBorder',
      'sidebarBg',
      'meshBlue',
      'meshJade',
      'meshIndigo',
      'meshWarm',
      'radarGrid',
      'radarFill',
      'radarStroke',
    ] as const) {
      assert.notEqual(lightPalette[borderKey], 'transparent');
      assert.ok(lightPalette[borderKey].length > 0, `Expected lightPalette.${borderKey}`);
      assert.notEqual(darkPalette[borderKey], 'transparent');
      assert.ok(darkPalette[borderKey].length > 0, `Expected darkPalette.${borderKey}`);
    }
    assert.equal(Colors.dark.textSecondary, darkPalette.muted);
  });
});
