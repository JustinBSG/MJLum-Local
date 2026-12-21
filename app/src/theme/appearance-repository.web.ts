import { useMemo } from 'react';

import {
  APP_THEME_STORAGE_KEY,
  DEFAULT_APP_THEME,
  normalizeAppThemePreference,
  type AppThemePreference,
  type AppThemeRepository,
} from './appearance-types.ts';

let memoryPreference: AppThemePreference = DEFAULT_APP_THEME;

const webRepository: AppThemeRepository = {
  async get(): Promise<AppThemePreference> {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(APP_THEME_STORAGE_KEY);
        if (raw) {
          try {
            return normalizeAppThemePreference(JSON.parse(raw) as unknown);
          } catch {
            return normalizeAppThemePreference(raw);
          }
        }
      }
    } catch {
      // Fallback to in-memory preference when storage is unavailable.
    }
    return memoryPreference;
  },
  async save(next: AppThemePreference): Promise<void> {
    const normalized = normalizeAppThemePreference(next);
    memoryPreference = normalized;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(APP_THEME_STORAGE_KEY, JSON.stringify(normalized));
      }
    } catch {
      // Ignore storage write errors on web preview.
    }
  },
};

export function useAppThemeRepository(): AppThemeRepository {
  return useMemo(() => webRepository, []);
}
