// constants/design-tokens.ts
//
// Camada única de tokens visuais do Pharos RPG.
//
// Por que existem duas paletas aqui: a direção visual ainda não foi aprovada
// pelo operador (docs/IDENTIDADE_VISUAL.md §9). A paleta "mesa" (A, evolução do
// roxo atual) continua sendo o padrão; "grimorio" (D, "Grimório de Mesa") pode
// ser ligada por EXPO_PUBLIC_PHAROS_PALETTE=grimorio para comparar o app inteiro
// lado a lado, ou pelo seletor da tela /theme-preview.
//
// Regra: componente nenhum declara hex. Cores vêm destes tokens — o teste
// tests/design-tokens.cjs conta literais de cor fora deste arquivo e falha se
// o número aumentar.
//
// Contrastes verificados com a fórmula WCAG de luminância relativa (a mesma que
// Dembrandt usa); tabelas em docs/IDENTIDADE_VISUAL.md §8 e §10.

export type PaletteId = "mesa" | "grimorio";

export interface Palette {
  background: string; // tela
  surface: string; // cards e modais
  primary: string; // ação principal
  onPrimary: string; // texto sobre primary
  secondary: string;
  text: string;
  textSecondary: string;
  border: string; // divisores e contornos (mínimo 3:1)
  inputBg: string; // fundo de campos
  error: string;
  success: string;
  warning: string;
  info: string;
  hp: string;
  focus: string; // contorno de foco (2px)
  gold: string; // loot/ouro
  accentFill: string; // preenchimento de destaque
  onAccentFill: string; // texto sobre accentFill
  iconDefault: string;
  cardBorder: string;
}

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

function assertHex(value: string, token: string): string {
  if (!HEX_COLOR.test(value)) {
    throw new Error(
      `cor inválida para o token "${token}": ${value} (esperado #RRGGBB)`
    );
  }
  return value;
}

/**
 * Razão de contraste WCAG 2.1 entre duas cores #RRGGBB.
 * Simétrica: contrastRatio('#2A1F18', '#FFEDDC') === 14.07.
 */
export function contrastRatio(first: string, second: string): number {
  const luminance = (hex: string): number => {
    const value = assertHex(hex, "contraste").slice(1);
    const channel = (index: number): number => {
      const raw = parseInt(value.slice(index * 2, index * 2 + 2), 16) / 255;
      return raw <= 0.03928 ? raw / 12.92 : Math.pow((raw + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
  };

  const lighter = Math.max(luminance(first), luminance(second));
  const darker = Math.min(luminance(first), luminance(second));
  return (lighter + 0.05) / (darker + 0.05);
}

// A — "Roxo de Mesa": mantém o roxo como âncora (zero re-aprendizado) e corrige
// os divisores, que eram o problema real do tema atual (1,32:1).
const mesa: { light: Palette; dark: Palette } = {
  light: {
    background: "#F4F4FB",
    surface: "#FFFFFF",
    primary: "#6A3AB8", // branco 7,22:1
    onPrimary: "#FFFFFF",
    secondary: "#0B7A6E", // 5,22:1
    text: "#333333",
    textSecondary: "#5A6172", // 6,20:1
    border: "#7F8896", // 3,58:1 (mínimo 3:1 para não-texto)
    inputBg: "#F7F7FB",
    error: "#C22B45", // 5,64:1
    success: "#14655A", // 6,91:1
    warning: "#8A6414", // 5,37:1
    info: "#1565C0", // 5,75:1
    hp: "#C62828", // 5,62:1
    focus: "#1565C0",
    gold: "#B7861F", // 3,26:1 — ícones e filetes, não texto corrido
    accentFill: "#C22B45",
    onAccentFill: "#FFFFFF", // 5,64:1
    iconDefault: "#5A6172",
    cardBorder: "#7F8896",
  },
  dark: {
    background: "#0F0F23",
    surface: "#1E1C35",
    primary: "#7C3AED", // branco 5,70:1
    onPrimary: "#FFFFFF",
    secondary: "#03DAC6", // 9,31:1
    text: "#E2E8F0",
    textSecondary: "#94A3B8", // 6,44:1
    border: "#6B7280", // 3,41:1
    inputBg: "#171528",
    error: "#F2475E", // 4,59:1 sobre surface (AA)
    success: "#4ADE80", // 10,83:1
    warning: "#FFCA28", // 12,34:1
    info: "#42A5F5", // 6,23:1
    hp: "#EF5350", // 4,73:1
    focus: "#42A5F5",
    gold: "#FFCA28", // 10,79:1
    accentFill: "#7C3AED",
    onAccentFill: "#FFFFFF",
    iconDefault: "#94A3B8",
    cardBorder: "#6B7280",
  },
};

// D — "Grimório de Mesa": parchment/couro, derivada do Pocket Bard (tokens
// medidos) e da metáfora de caderno de mesa. O ouro é fill, nunca texto.
const grimorio: { light: Palette; dark: Palette } = {
  light: {
    background: "#FFF3E6",
    surface: "#FFEDDC",
    primary: "#4E3116", // branco 11,83:1
    onPrimary: "#FFF3E6", // 10,83:1
    secondary: "#A05A2B", // terracota 4,61:1
    text: "#2A1F18", // 14,07:1
    textSecondary: "#684E3F", // 6,69:1
    border: "#8A7365", // 3,90:1
    inputBg: "#F7EBDD",
    error: "#B14A3A", // 4,71:1
    success: "#34695C", // verdigris 5,54:1
    warning: "#8A6414", // 4,70:1
    info: "#3A6A93", // 5,02:1
    hp: "#B14A3A", // 4,71:1
    focus: "#3A6A93",
    gold: "#8A6414", // 4,70:1 como texto
    accentFill: "#E8B45C", // 1,66:1 como texto → usar sempre com onAccentFill
    onAccentFill: "#2A1F18", // 8,50:1
    iconDefault: "#684E3F",
    cardBorder: "#8A7365",
  },
  dark: {
    background: "#1C1410",
    surface: "#2A1F18",
    primary: "#E8B45C", // gold; ink #1C1410 = 9,61:1 — nunca branco (1,89:1)
    onPrimary: "#1C1410",
    secondary: "#7FB6A8", // 7,00:1
    text: "#F5E7DC", // 13,27:1
    textSecondary: "#B9A79A", // 6,93:1
    border: "#8C7B6B", // 3,95:1
    inputBg: "#342619", // texto 12,07:1
    error: "#E4675B", // 4,89:1
    success: "#7FB6A8",
    warning: "#E8B45C", // 8,50:1
    info: "#8FB8D6", // 7,64:1
    hp: "#C0493A", // 3,25:1 — barra e ícone; texto usa error
    focus: "#8FB8D6",
    gold: "#E8B45C",
    accentFill: "#E8B45C",
    onAccentFill: "#1C1410", // 9,61:1
    iconDefault: "#B9A79A",
    cardBorder: "#8C7B6B",
  },
};

export const PALETTES: Record<PaletteId, { light: Palette; dark: Palette }> = {
  mesa,
  grimorio,
};

export const PALETTE_LABELS: Record<PaletteId, string> = {
  mesa: "A — Roxo de Mesa",
  grimorio: "D — Grimório de Mesa",
};

// Ritmo de 4/8 dp (observado no Pocket Bard e nas guidelines do catálogo UX).
export const SPACE = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const RADIUS = { sm: 4, md: 8, lg: 12, pill: 9999 } as const;
export const TYPE = {
  display: 28,
  h1: 22,
  h2: 18,
  body: 15,
  label: 12,
  mono: 14,
} as const;
// Alvo de toque; aplicar com Platform.select no componente.
export const TOUCH = { ios: 44, android: 48 } as const;
export const MOTION = { press: 120, modal: 240, exit: 180 } as const;

// "mesa" é o padrão até o operador aprovar uma direção.
const requested = process.env.EXPO_PUBLIC_PHAROS_PALETTE;
export const ACTIVE_PALETTE: PaletteId = requested === "grimorio" ? "grimorio" : "mesa";

export function paletteFor(id: PaletteId): { light: Palette; dark: Palette } {
  const pair = PALETTES[id];
  if (!pair) {
    throw new Error(`paleta inexistente: ${id} (esperado ${Object.keys(PALETTES).join(" ou ")})`);
  }
  return pair;
}

// Valida todas as cores declaradas; falha cedo se alguém editar um token.
for (const [id, pair] of Object.entries(PALETTES)) {
  for (const variant of ["light", "dark"] as const) {
    for (const [token, value] of Object.entries(pair[variant])) {
      assertHex(value, `${id}.${variant}.${token}`);
    }
  }
}
