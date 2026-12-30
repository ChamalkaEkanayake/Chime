import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';

import {
  darkColors,
  lightColors,
  type ChatWallpaperId,
  type ChimeColors,
  type CustomWallpaper,
  type CustomWallpaperId,
  type PresetWallpaperId,
  type ThemeMode,
  type WallpaperDimLevel,
} from '@/constants/theme';

const THEME_STORAGE_KEY = 'chime.theme.mode.v1';
const WALLPAPER_STORAGE_KEY = 'chime.theme.wallpaper.v1';
const CUSTOM_WALLPAPERS_STORAGE_KEY = 'chime.theme.custom_wallpapers.v1';
const WALLPAPER_DIM_STORAGE_KEY = 'chime.theme.wallpaper_dim.v1';
const MAX_CUSTOM_WALLPAPERS = 6;

const VALID_PRESET_WALLPAPERS: PresetWallpaperId[] = [
  'default',
  'peach_glow',
  'warm_sunset',
  'peach_dots',
  'soft_grid',
  'diagonal_waves',
];

const VALID_DIM_LEVELS: WallpaperDimLevel[] = ['clear', 'balanced', 'deep'];

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: ChimeColors;
  wallpaper: ChatWallpaperId;
  customWallpapers: CustomWallpaper[];
  wallpaperDim: WallpaperDimLevel;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  setWallpaper: (wallpaper: ChatWallpaperId) => void;
  addCustomWallpaper: (uri: string, label?: string) => CustomWallpaper;
  removeCustomWallpaper: (id: CustomWallpaperId) => void;
  setWallpaperDim: (dim: WallpaperDimLevel) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [mode, setMode] = useState<ThemeMode>(
    systemScheme === 'dark' ? 'dark' : 'light'
  );
  const [wallpaper, setWallpaperState] = useState<ChatWallpaperId>('default');
  const [customWallpapers, setCustomWallpapers] = useState<CustomWallpaper[]>(
    []
  );
  const [wallpaperDim, setWallpaperDimState] =
    useState<WallpaperDimLevel>('balanced');

  useEffect(() => {
    let active = true;
    Promise.all([
      AsyncStorage.getItem(THEME_STORAGE_KEY),
      AsyncStorage.getItem(WALLPAPER_STORAGE_KEY),
      AsyncStorage.getItem(CUSTOM_WALLPAPERS_STORAGE_KEY),
      AsyncStorage.getItem(WALLPAPER_DIM_STORAGE_KEY),
    ])
      .then(([savedMode, savedWallpaper, savedCustomRaw, savedDim]) => {
        if (!active) return;
        if (savedMode === 'light' || savedMode === 'dark') {
          setMode(savedMode);
        }

        let parsedCustom: CustomWallpaper[] = [];
        if (savedCustomRaw) {
          try {
            const candidate = JSON.parse(savedCustomRaw) as unknown;
            if (Array.isArray(candidate)) {
              parsedCustom = candidate.filter(
                (item): item is CustomWallpaper =>
                  Boolean(item) &&
                  typeof item.id === 'string' &&
                  item.id.startsWith('custom_') &&
                  typeof item.uri === 'string' &&
                  typeof item.label === 'string'
              );
              setCustomWallpapers(parsedCustom);
            }
          } catch {
            // Ignore malformed custom wallpaper cache
          }
        }

        if (
          savedDim &&
          VALID_DIM_LEVELS.includes(savedDim as WallpaperDimLevel)
        ) {
          setWallpaperDimState(savedDim as WallpaperDimLevel);
        }

        if (savedWallpaper) {
          const isPreset = VALID_PRESET_WALLPAPERS.includes(
            savedWallpaper as PresetWallpaperId
          );
          const isSavedCustom = parsedCustom.some(
            (item) => item.id === savedWallpaper
          );
          if (isPreset || isSavedCustom) {
            setWallpaperState(savedWallpaper as ChatWallpaperId);
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const setTheme = useCallback((nextMode: ThemeMode) => {
    setMode(nextMode);
    AsyncStorage.setItem(THEME_STORAGE_KEY, nextMode).catch(() => {});
  }, []);

  const toggleTheme = useCallback(() => {
    setMode((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch(() => {});
      return next;
    });
  }, []);

  const setWallpaper = useCallback((nextWallpaper: ChatWallpaperId) => {
    setWallpaperState(nextWallpaper);
    AsyncStorage.setItem(WALLPAPER_STORAGE_KEY, nextWallpaper).catch(() => {});
  }, []);

  const addCustomWallpaper = useCallback(
    (uri: string, label?: string): CustomWallpaper => {
      const now = Date.now();
      const id: CustomWallpaperId = `custom_${now}`;
      const cleanLabel = label?.trim() || 'Gallery Photo';
      const entry: CustomWallpaper = {
        id,
        uri,
        label: cleanLabel,
        createdAt: new Date(now).toISOString(),
      };

      setCustomWallpapers((prev) => {
        const next = [entry, ...prev].slice(0, MAX_CUSTOM_WALLPAPERS);
        AsyncStorage.setItem(
          CUSTOM_WALLPAPERS_STORAGE_KEY,
          JSON.stringify(next)
        ).catch(() => {});
        return next;
      });
      setWallpaperState(id);
      AsyncStorage.setItem(WALLPAPER_STORAGE_KEY, id).catch(() => {});
      return entry;
    },
    []
  );

  const removeCustomWallpaper = useCallback((id: CustomWallpaperId) => {
    setCustomWallpapers((prev) => {
      const next = prev.filter((item) => item.id !== id);
      AsyncStorage.setItem(
        CUSTOM_WALLPAPERS_STORAGE_KEY,
        JSON.stringify(next)
      ).catch(() => {});
      return next;
    });
    setWallpaperState((prev) => {
      if (prev === id) {
        AsyncStorage.setItem(WALLPAPER_STORAGE_KEY, 'default').catch(() => {});
        return 'default';
      }
      return prev;
    });
  }, []);

  const setWallpaperDim = useCallback((dim: WallpaperDimLevel) => {
    setWallpaperDimState(dim);
    AsyncStorage.setItem(WALLPAPER_DIM_STORAGE_KEY, dim).catch(() => {});
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      isDark: mode === 'dark',
      colors: mode === 'dark' ? darkColors : lightColors,
      wallpaper,
      customWallpapers,
      wallpaperDim,
      toggleTheme,
      setTheme,
      setWallpaper,
      addCustomWallpaper,
      removeCustomWallpaper,
      setWallpaperDim,
    }),
    [
      mode,
      wallpaper,
      customWallpapers,
      wallpaperDim,
      toggleTheme,
      setTheme,
      setWallpaper,
      addCustomWallpaper,
      removeCustomWallpaper,
      setWallpaperDim,
    ]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
