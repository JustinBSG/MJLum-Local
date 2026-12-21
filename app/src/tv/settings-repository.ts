import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useMemo } from 'react';

import {
  DEFAULT_TV_SETTINGS,
  normalizeTvSettings,
  TV_SETTINGS_STORAGE_KEY,
  type TvSettings,
  type TvSettingsRepository,
} from './settings-types.ts';

export function createSqliteTvSettingsRepository(db: SQLiteDatabase): TvSettingsRepository {
  return {
    async get(): Promise<TvSettings> {
      const row = await db.getFirstAsync<{ value: string }>(
        'SELECT value FROM app_settings WHERE key = ?',
        TV_SETTINGS_STORAGE_KEY,
      );
      if (!row?.value) return { ...DEFAULT_TV_SETTINGS };
      try {
        const parsed = JSON.parse(row.value) as Partial<TvSettings>;
        return normalizeTvSettings(parsed);
      } catch {
        return { ...DEFAULT_TV_SETTINGS };
      }
    },
    async save(next: TvSettings): Promise<void> {
      const normalized = normalizeTvSettings(next);
      await db.runAsync(
        'INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        TV_SETTINGS_STORAGE_KEY,
        JSON.stringify(normalized),
      );
    },
  };
}

export function useTvSettingsRepository(): TvSettingsRepository {
  const db = useSQLiteContext();
  return useMemo(() => createSqliteTvSettingsRepository(db), [db]);
}
