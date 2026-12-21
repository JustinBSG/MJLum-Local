export type AppThemePreference = 'system' | 'light' | 'dark';

export type ResolvedColorScheme = 'light' | 'dark';

export const APP_THEME_STORAGE_KEY = 'app_theme';

export const DEFAULT_APP_THEME: AppThemePreference = 'system';

export function normalizeAppThemePreference(raw: unknown): AppThemePreference {
  if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  return DEFAULT_APP_THEME;
}

export function resolveColorScheme(
  preference: AppThemePreference,
  systemScheme: string | null | undefined,
): ResolvedColorScheme {
  if (preference === 'light' || preference === 'dark') return preference;
  return systemScheme === 'dark' ? 'dark' : 'light';
}

export function formatAppThemeLabel(
  preference: AppThemePreference,
  resolved: ResolvedColorScheme,
): string {
  if (preference === 'dark') return '深色模式';
  if (preference === 'light') return '淺色模式';
  return resolved === 'dark' ? '跟隨系統（深色）' : '跟隨系統（淺色）';
}

export interface AppThemeRepository {
  get(): Promise<AppThemePreference>;
  save(next: AppThemePreference): Promise<void>;
}
