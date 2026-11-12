// context/ThemeContext.tsx
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import {
  ACTIVE_PALETTE,
  paletteFor,
  type PaletteId,
} from '../constants/design-tokens';
import { lightTheme, ThemeColors } from '../constants/theme';
import {
  parseStoredDarkMode,
  parseStoredPalette,
  resolveEffectiveDarkMode,
  THEME_MODE_STORAGE_KEY,
  THEME_PALETTE_STORAGE_KEY,
} from '../utils/themePreference';

interface ThemeContextType {
  isDark: boolean;
  palette: PaletteId;
  colors: ThemeColors;
  toggleTheme: () => void;
  setPalette: (palette: PaletteId) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  isDark: false,
  palette: ACTIVE_PALETTE,
  colors: lightTheme.colors,
  toggleTheme: () => {},
  setPalette: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemScheme = useColorScheme();
  const [explicitDark, setExplicitDark] = useState<boolean | null>(null);
  const [palette, setPaletteState] = useState<PaletteId>(ACTIVE_PALETTE);

  useEffect(() => {
    let active = true;
    Promise.all([
      AsyncStorage.getItem(THEME_PALETTE_STORAGE_KEY).catch(() => null),
      AsyncStorage.getItem(THEME_MODE_STORAGE_KEY).catch(() => null),
    ]).then(([savedPalette, savedMode]) => {
      if (!active) return;
      if (savedPalette !== null) {
        setPaletteState(parseStoredPalette(savedPalette, ACTIVE_PALETTE));
      }
      const parsedMode = parseStoredDarkMode(savedMode);
      if (parsedMode !== null) {
        setExplicitDark(parsedMode);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const isDark = resolveEffectiveDarkMode(explicitDark, systemScheme);

  const toggleTheme = useCallback(() => {
    setExplicitDark((prev) => {
      const current = resolveEffectiveDarkMode(prev, systemScheme);
      const next = !current;
      AsyncStorage.setItem(THEME_MODE_STORAGE_KEY, next ? 'dark' : 'light').catch(() => {});
      return next;
    });
  }, [systemScheme]);

  const setPalette = useCallback((nextPalette: PaletteId) => {
    setPaletteState(nextPalette);
    AsyncStorage.setItem(THEME_PALETTE_STORAGE_KEY, nextPalette).catch(() => {});
  }, []);

  const pair = paletteFor(palette);
  const colors = isDark ? pair.dark : pair.light;

  return (
    <ThemeContext.Provider value={{ isDark, palette, colors, toggleTheme, setPalette }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
