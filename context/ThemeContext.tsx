// src/context/ThemeContext.tsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import {
  ACTIVE_PALETTE,
  paletteFor,
  type PaletteId,
} from '../constants/design-tokens';
import { lightTheme, ThemeColors } from '../constants/theme';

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
  const systemScheme = useColorScheme(); // Pega o tema do celular (Android/iOS)
  const [isDark, setIsDark] = useState(systemScheme === 'dark');
  // Seletor de paleta (A/B) para comparar as candidatas durante a decisão do
  // operador. Não persiste: volta ao padrão (ACTIVE_PALETTE) a cada sessão.
  const [palette, setPalette] = useState<PaletteId>(ACTIVE_PALETTE);

  // Atualiza se o usuário mudar o tema nas configurações do celular
  useEffect(() => {
    setIsDark(systemScheme === 'dark');
  }, [systemScheme]);

  const toggleTheme = () => {
    setIsDark((prev) => !prev);
  };

  const pair = paletteFor(palette);
  const colors = isDark ? pair.dark : pair.light;

  return (
    <ThemeContext.Provider value={{ isDark, palette, colors, toggleTheme, setPalette }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
