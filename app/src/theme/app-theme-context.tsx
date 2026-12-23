import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';

import { Colors, Palettes, type AppPalette } from '@/constants/theme';
import { useAppThemeRepository } from './appearance-repository';
import {
  DEFAULT_APP_THEME,
  normalizeAppThemePreference,
  resolveColorScheme,
  type AppThemePreference,
  type ResolvedColorScheme,
} from './appearance-types';

type AppThemeColors = (typeof Colors)['light'] | (typeof Colors)['dark'];

export type AppThemeContextValue = {
  preference: AppThemePreference;
  colorScheme: ResolvedColorScheme;
  isDark: boolean;
  colors: AppThemeColors;
  palette: AppPalette;
  setPreference: (next: AppThemePreference) => Promise<void>;
};

const AppThemeContext = createContext<AppThemeContextValue | null>(null);

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const repo = useAppThemeRepository();
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<AppThemePreference>(DEFAULT_APP_THEME);

  useEffect(() => {
    let live = true;
    void repo
      .get()
      .then((loaded) => {
        if (live) setPreferenceState(loaded);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [repo]);

  const colorScheme = resolveColorScheme(preference, systemScheme);
  const isDark = colorScheme === 'dark';

  useEffect(() => {
    if (Platform.OS === 'web') {
      try {
        if (typeof document !== 'undefined') {
          document.documentElement.dataset.theme = colorScheme;
          document.documentElement.style.colorScheme = colorScheme;
        }
      } catch {
        // Ignore DOM errors outside browser contexts.
      }
      return;
    }
    try {
      Appearance.setColorScheme(preference === 'system' ? 'auto' : preference);
    } catch {
      // Ignore on runtimes where Appearance.setColorScheme is unsupported.
    }
  }, [colorScheme, preference]);

  const setPreference = useCallback(
    async (next: AppThemePreference) => {
      const normalized = normalizeAppThemePreference(next);
      setPreferenceState(normalized);
      try {
        await repo.save(normalized);
      } catch {
        // Keep in-memory state responsive if persistence fails.
      }
    },
    [repo],
  );

  const value = useMemo<AppThemeContextValue>(
    () => ({
      preference,
      colorScheme,
      isDark,
      colors: Colors[colorScheme],
      palette: Palettes[colorScheme],
      setPreference,
    }),
    [colorScheme, isDark, preference, setPreference],
  );

  return <AppThemeContext.Provider value={value}>{children}</AppThemeContext.Provider>;
}

export function useAppTheme(): AppThemeContextValue {
  const ctx = useContext(AppThemeContext);
  const systemScheme = useColorScheme();
  return useMemo(() => {
    if (ctx) return ctx;
    const colorScheme = resolveColorScheme(DEFAULT_APP_THEME, systemScheme);
    return {
      preference: DEFAULT_APP_THEME,
      colorScheme,
      isDark: colorScheme === 'dark',
      colors: Colors[colorScheme],
      palette: Palettes[colorScheme],
      setPreference: async () => {},
    };
  }, [ctx, systemScheme]);
}

export function usePalette(): AppPalette {
  return useAppTheme().palette;
}

const styleCache = new WeakMap<object, { light?: unknown; dark?: unknown }>();

export function useThemedStyles<T>(factory: (palette: AppPalette, isDark: boolean) => T): T {
  const { palette, isDark } = useAppTheme();
  return useMemo(() => {
    const slot = isDark ? 'dark' : 'light';
    let entry = styleCache.get(factory);
    if (!entry) {
      entry = {};
      styleCache.set(factory, entry);
    }
    if (!(slot in entry)) {
      entry[slot] = factory(palette, isDark);
    }
    return entry[slot] as T;
  }, [factory, palette, isDark]);
}
