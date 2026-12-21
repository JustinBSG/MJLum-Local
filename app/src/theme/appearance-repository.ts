import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useMemo } from 'react';

import {
  APP_THEME_STORAGE_KEY,
  DEFAULT_APP_THEME,
  normalizeAppThemePreference,
  type AppThemePreference,
  type AppThemeRepository,
} from './appearance-types.ts';

export function createSqliteAppThemeRepository(db: SQLiteDatabase): AppThemeRepository {
  return {
    async get(): Promise<AppThemePreference> {
      const row = await db.getFirstAsync<{ value: string }>(
        'SELECT value FROM app_settings WHERE key = ?',
        APP_THEME_STORAGE_KEY,
      );
      if (!row?.value) return DEFAULT_APP_THEME;
      try {
        const parsed = JSON.parse(row.value) as unknown;
        return normalizeAppThemePreference(parsed);
      } catch {
        return normalizeAppThemePreference(row.value);
      }
    },
    async save(next: AppThemePreference): Promise<void> {
      const normalized = normalizeAppThemePreference(next);
      await db.runAsync(
        'INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        APP_THEME_STORAGE_KEY,
        JSON.stringify(normalized),
      );
    },
  };
}

export function useAppThemeRepository(): AppThemeRepository {
  const db = useSQLiteContext();
  return useMemo(() => createSqliteAppThemeRepository(db), [db]);
}
