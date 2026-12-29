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
  type ThemeMode,
} from '@/constants/theme';

const THEME_STORAGE_KEY = 'chime.theme.mode.v1';
const WALLPAPER_STORAGE_KEY = 'chime.theme.wallpaper.v1';

const VALID_WALLPAPERS: ChatWallpaperId[] = [
  'default',
  'peach_glow',
  'warm_sunset',
  'peach_dots',
  'soft_grid',
  'diagonal_waves',
];

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: ChimeColors;
  wallpaper: ChatWallpaperId;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  setWallpaper: (wallpaper: ChatWallpaperId) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [mode, setMode] = useState<ThemeMode>(
    systemScheme === 'dark' ? 'dark' : 'light'
  );
  const [wallpaper, setWallpaperState] = useState<ChatWallpaperId>('default');

  useEffect(() => {
    let active = true;
    Promise.all([
      AsyncStorage.getItem(THEME_STORAGE_KEY),
      AsyncStorage.getItem(WALLPAPER_STORAGE_KEY),
    ])
      .then(([savedMode, savedWallpaper]) => {
        if (!active) return;
        if (savedMode === 'light' || savedMode === 'dark') {
          setMode(savedMode);
        }
        if (
          savedWallpaper &&
          VALID_WALLPAPERS.includes(savedWallpaper as ChatWallpaperId)
        ) {
          setWallpaperState(savedWallpaper as ChatWallpaperId);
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

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      isDark: mode === 'dark',
      colors: mode === 'dark' ? darkColors : lightColors,
      wallpaper,
      toggleTheme,
      setTheme,
      setWallpaper,
    }),
    [mode, wallpaper, toggleTheme, setTheme, setWallpaper]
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
