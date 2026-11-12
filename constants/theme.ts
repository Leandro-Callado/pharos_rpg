// constants/theme.ts
//
// Adaptador entre o contexto de tema e a camada de tokens.
// Nenhuma cor literal aqui: os valores vêm de constants/design-tokens.ts, e
// tests/design-tokens.cjs falha se algum componente voltar a hardcode hex.
import { ACTIVE_PALETTE, paletteFor, type Palette } from "./design-tokens";

const active = paletteFor(ACTIVE_PALETTE);

export const lightTheme = { dark: false, colors: active.light };
export const darkTheme = { dark: true, colors: active.dark };

export type ThemeColors = Palette;

export const Colors = {
  light: lightTheme.colors,
  dark: darkTheme.colors,
};
