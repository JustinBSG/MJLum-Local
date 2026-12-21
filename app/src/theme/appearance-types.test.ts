import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  DEFAULT_APP_THEME,
  formatAppThemeLabel,
  normalizeAppThemePreference,
  resolveColorScheme,
} from './appearance-types.ts';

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
});
