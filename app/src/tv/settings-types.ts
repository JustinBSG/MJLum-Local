export type TvTimeFormat = '24h' | '12h';

export type TvTheme = 'dark' | 'light';

export type TvSettings = {
  timeFormat: TvTimeFormat;
  tvTheme: TvTheme;
  spotifyClientId: string;
};

export const DEFAULT_TV_SETTINGS: TvSettings = {
  timeFormat: '24h',
  tvTheme: 'dark',
  spotifyClientId: '',
};

export const TV_SETTINGS_STORAGE_KEY = 'tv_settings';

export function normalizeTvSettings(raw: Partial<TvSettings> | null | undefined): TvSettings {
  const timeFormat: TvTimeFormat = raw?.timeFormat === '12h' ? '12h' : '24h';
  const tvTheme: TvTheme = raw?.tvTheme === 'light' ? 'light' : 'dark';
  const spotifyClientId = typeof raw?.spotifyClientId === 'string' ? raw.spotifyClientId.trim() : '';
  return { timeFormat, tvTheme, spotifyClientId };
}

export interface TvSettingsRepository {
  get(): Promise<TvSettings>;
  save(next: TvSettings): Promise<void>;
}
