import { useMemo } from 'react';

import {
  DEFAULT_TV_SETTINGS,
  normalizeTvSettings,
  TV_SETTINGS_STORAGE_KEY,
  type TvSettings,
  type TvSettingsRepository,
} from './settings-types.ts';

let memorySettings: TvSettings = { ...DEFAULT_TV_SETTINGS };

const webRepository: TvSettingsRepository = {
  async get(): Promise<TvSettings> {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(TV_SETTINGS_STORAGE_KEY);
        if (raw) return normalizeTvSettings(JSON.parse(raw) as Partial<TvSettings>);
      }
    } catch {
      // Fallback to in-memory settings when storage is unavailable.
    }
    return { ...memorySettings };
  },
  async save(next: TvSettings): Promise<void> {
    const normalized = normalizeTvSettings(next);
    memorySettings = normalized;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(TV_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
      }
    } catch {
      // Ignore storage write errors on web preview.
    }
  },
};

export function useTvSettingsRepository(): TvSettingsRepository {
  return useMemo(() => webRepository, []);
}
