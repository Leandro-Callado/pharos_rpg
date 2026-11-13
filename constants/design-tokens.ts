// constants/design-tokens.ts
//
// Camada única de tokens visuais do Pharos RPG.
//
// Por que existem quatro paletas aqui: "classico" preserva o visual original do
// app em produção (commit 16e1d0b, ajustado apenas onde o contraste não atingia
// WCAG AA) para que os jogadores não estranhem; "mesa" (A), "grimorio" (D) e
// "vinho" (E, saída do Figma Make) podem ser ligadas pelo seletor de tema, por
// EXPO_PUBLIC_PHAROS_PALETTE, ou comparadas lado a lado em /theme-preview.
//
// Regra: componente nenhum declara hex. Cores vêm destes tokens — o teste
// tests/design-tokens.cjs conta literais de cor fora deste arquivo e falha se
// o número aumentar.
//
// Contrastes verificados com a fórmula WCAG de luminância relativa (a mesma que
// Dembrandt usa); tabelas em docs/IDENTIDADE_VISUAL.md §8 e §10.

export type PaletteId = "classico" | "mesa" | "grimorio" | "vinho";

export interface Palette {
  background: string; // tela
  surface: string; // cards e modais
  primary: string; // ação principal
  onPrimary: string; // texto sobre primary
  secondary: string;
  onSecondary: string; // ink sobre secondary
  text: string;
  textSecondary: string;
  border: string; // divisores e contornos (mínimo 3:1)
  inputBg: string; // fundo de campos
  error: string;
  onError: string; // ink sobre error (>= 4,5:1)
  success: string;
  onSuccess: string; // ink sobre success
  warning: string;
  onWarning: string; // ink sobre warning
  info: string;
  onInfo: string; // ink sobre info
  hp: string; // barra e ícone de vida; o valor/rótulo do HP usa `text`, não esta cor
  focus: string; // contorno de foco (2px)
  gold: string; // loot/ouro: ícone e filete, nunca fill que carregue texto
  accentFill: string; // preenchimento de destaque
  onAccentFill: string; // texto sobre accentFill
  accentStroke: string; // filete da banda: obrigatório quando o fill não se separa do fundo
  chipFill: string; // preenchimento opaco de chips e badges (design: zero alpha)
  chipText: string; // ink sobre chipFill
  chipBorder: string; // filete do chip (mínimo 3:1 sobre surface)
  iconDefault: string;
  cardBorder: string;
  // Tiles das três ações do turno. Cada paleta declara fill e ink próprios:
  // "primary/secondary/warning" colidem entre si (em E escuro secondary e
  // warning são o mesmo hex #C98C84) e deixariam Bônus e Reação indistinguíveis.
  actionStandard: string;
  onActionStandard: string;
  actionBonus: string;
  onActionBonus: string;
  actionReaction: string;
  onActionReaction: string;
  // Fill da parte do mestre (banda, FAB, botões de ação do GM). O operador pediu
  // vinho na área do mestre: `primary` é a cor de ação do jogador, e em E escuro
  // é o periwinkle #9A9AF5, que lê como roxo. O GM tem tinta própria.
  gmFill: string;
  onGmFill: string; // ink sobre gmFill (>= 4,5:1)
  gmAccent: string; // vinho claro: acento legível sobre surface e filete do botão do mestre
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
    onSecondary: "#FFFFFF", // 5,22:1 sobre o fill
    text: "#333333",
    textSecondary: "#5A6172", // 6,20:1
    border: "#7F8896", // 3,58:1 (mínimo 3:1 para não-texto)
    inputBg: "#F7F7FB",
    error: "#C22B45", // 5,64:1
    onError: "#FFFFFF", // 5,64:1 sobre o fill
    success: "#14655A", // 6,91:1
    onSuccess: "#FFFFFF", // 6,91:1
    warning: "#8A6414", // 5,37:1
    onWarning: "#FFFFFF", // 5,37:1
    info: "#1565C0", // 5,75:1
    onInfo: "#FFFFFF", // 5,75:1
    hp: "#C62828", // 5,62:1
    focus: "#1565C0",
    gold: "#B7861F", // 3,26:1 — ícones e filetes, não texto corrido
    accentFill: "#C22B45",
    onAccentFill: "#FFFFFF", // 5,64:1
    accentStroke: "#7F8896", // banda já se separa do fundo (5,15:1): filete dispensável
    chipFill: "#E9E1F4", // primary 15 % sobre surface, travado como hex opaco
    chipText: "#6A3AB8", // 5,68:1 sobre o chip
    chipBorder: "#6A3AB8", // 7,22:1 sobre surface
    iconDefault: "#5A6172",
    cardBorder: "#7F8896",
    gmFill: "#8E2A44", // vinho do mestre; branco 8,19:1, e o fill já se separa do fundo
    onGmFill: "#FFFFFF",
    gmAccent: "#8E2A44",
    actionStandard: "#6A3AB8", // 7,22:1
    onActionStandard: "#FFFFFF",
    actionBonus: "#8A6414", // 5,37:1
    onActionBonus: "#FFFFFF",
    actionReaction: "#14655A", // 6,91:1
    onActionReaction: "#FFFFFF",
  },
  dark: {
    background: "#0F0F23",
    surface: "#1E1C35",
    primary: "#7C3AED", // branco 5,70:1
    onPrimary: "#FFFFFF",
    secondary: "#03DAC6", // 9,31:1
    onSecondary: "#0F0F23", // 10,65:1 — no escuro o ink do fill saturado é a tinta escura
    text: "#E2E8F0",
    textSecondary: "#94A3B8", // 6,44:1
    border: "#6B7280", // 3,41:1
    inputBg: "#171528",
    error: "#F2475E", // 4,59:1 sobre surface (AA)
    onError: "#0F0F23", // 5,25:1; branco sobre este fill é 3,60:1
    success: "#4ADE80", // 10,83:1
    onSuccess: "#0F0F23", // 10,83:1; branco dá 1,74:1
    warning: "#FFCA28", // 12,34:1
    onWarning: "#0F0F23", // 12,34:1
    info: "#42A5F5", // 6,23:1
    onInfo: "#0F0F23", // 7,13:1
    hp: "#EF5350", // 4,73:1
    focus: "#42A5F5",
    gold: "#FFCA28", // 10,79:1
    accentFill: "#7C3AED",
    onAccentFill: "#FFFFFF",
    accentStroke: "#6B7280", // 3,31:1 contra o fundo: filete dispensável
    chipFill: "#2C2151", // primary 15 % sobre surface
    chipText: "#E2E8F0", // primary sobre o tint é 2,55:1 → usa a tinta do texto (11,80:1)
    chipBorder: "#6B7280", // primary só dá 2,90:1 sobre surface; a borda passa 3,41:1
    iconDefault: "#94A3B8",
    cardBorder: "#6B7280",
    gmFill: "#A0344A", // vinho do mestre; branco 6,81:1. Fill só 2,42:1 sobre surface:
    onGmFill: "#FFFFFF", // o filete de vinho claro é o que define o botão
    gmAccent: "#EF7B8D", // 6,20:1 sobre surface, 2,56:1 sobre o fill
    actionStandard: "#7C3AED", // branco 5,70:1
    onActionStandard: "#FFFFFF",
    actionBonus: "#FFCA28", // ink escuro 12,34:1; branco dá 1,74:1
    onActionBonus: "#0F0F23",
    actionReaction: "#4ADE80", // 10,83:1
    onActionReaction: "#0F0F23",
  },
};

// Clássico — visual original de produção (commit 16e1d0b), preservando as
// superfícies e o roxo/teal originais com ajustes mínimos para WCAG AA.
const classico: { light: Palette; dark: Palette } = {
  light: {
    background: "#F0F2F5",
    surface: "#FFFFFF",
    primary: "#6200EA",
    onPrimary: "#FFFFFF",
    secondary: "#00796B",
    onSecondary: "#FFFFFF",
    text: "#333333",
    textSecondary: "#666666",
    border: "#767676",
    inputBg: "#F9F9F9",
    error: "#C62828",
    onError: "#FFFFFF",
    success: "#2E7D32",
    onSuccess: "#FFFFFF",
    warning: "#8C5A00",
    onWarning: "#FFFFFF",
    info: "#1565C0",
    onInfo: "#FFFFFF",
    hp: "#E53935",
    focus: "#1E88E5",
    gold: "#8C5A00",
    accentFill: "#6200EA",
    onAccentFill: "#FFFFFF",
    accentStroke: "#6200EA",
    chipFill: "#E7D9FC", // primary 15 % sobre surface
    chipText: "#6200EA",
    chipBorder: "#6200EA",
    iconDefault: "#666666",
    cardBorder: "#767676",
    gmFill: "#880E4F",
    onGmFill: "#FFFFFF",
    gmAccent: "#880E4F",
    actionStandard: "#6200EA",
    onActionStandard: "#FFFFFF",
    actionBonus: "#00796B",
    onActionBonus: "#FFFFFF",
    actionReaction: "#1565C0",
    onActionReaction: "#FFFFFF",
  },
  dark: {
    background: "#121212",
    surface: "#1E1E1E",
    primary: "#BB86FC",
    onPrimary: "#121212",
    secondary: "#03DAC6",
    onSecondary: "#121212",
    text: "#E0E0E0",
    textSecondary: "#A0A0A0",
    border: "#6E6E6E",
    inputBg: "#2C2C2C",
    error: "#CF6679",
    onError: "#121212",
    success: "#81C784",
    onSuccess: "#121212",
    warning: "#FFD54F",
    onWarning: "#121212",
    info: "#42A5F5",
    onInfo: "#121212",
    hp: "#EF5350",
    focus: "#42A5F5",
    gold: "#FFCA28",
    accentFill: "#BB86FC",
    onAccentFill: "#121212",
    accentStroke: "#6E6E6E",
    chipFill: "#362E3F", // primary 15 % sobre surface
    chipText: "#BB86FC",
    chipBorder: "#BB86FC",
    iconDefault: "#A0A0A0",
    cardBorder: "#6E6E6E",
    gmFill: "#880E4F",
    onGmFill: "#E0E0E0",
    gmAccent: "#F48FB1",
    actionStandard: "#BB86FC",
    onActionStandard: "#121212",
    actionBonus: "#03DAC6",
    onActionBonus: "#121212",
    actionReaction: "#42A5F5",
    onActionReaction: "#121212",
  },
};

// D — "Grimório de Mesa": pergaminho envelhecido + verde esmeralda + bronze,
// mantida em identidade botânica/alquímica para se distinguir de Vinho.
const grimorio: { light: Palette; dark: Palette } = {
  light: {
    background: "#EFE0B9",
    surface: "#F7ECD0",
    primary: "#1B4D3E",
    onPrimary: "#F7ECD0",
    secondary: "#8C4A1F",
    onSecondary: "#F7ECD0",
    text: "#1F241D",
    textSecondary: "#4F5342",
    border: "#736950",
    inputBg: "#E5D3A3",
    error: "#A8382B",
    onError: "#F7ECD0",
    success: "#255C36",
    onSuccess: "#F7ECD0",
    warning: "#7D560A",
    onWarning: "#F7ECD0",
    info: "#2A597D",
    onInfo: "#F7ECD0",
    hp: "#A8382B",
    focus: "#2A597D",
    gold: "#7D560A",
    accentFill: "#E8B45C",
    onAccentFill: "#1F241D",
    accentStroke: "#1B4D3E",
    chipFill: "#D6D4BA", // primary 15 % sobre surface
    chipText: "#1B4D3E",
    chipBorder: "#1B4D3E",
    iconDefault: "#4F5342",
    cardBorder: "#736950",
    gmFill: "#6B3E1B", // couro bronzeado do mestre (distinto do bordô de Vinho)
    onGmFill: "#F7ECD0",
    gmAccent: "#6B3E1B",
    actionStandard: "#1B4D3E",
    onActionStandard: "#F7ECD0",
    actionBonus: "#7D560A",
    onActionBonus: "#F7ECD0",
    actionReaction: "#2A597D",
    onActionReaction: "#F7ECD0",
  },
  dark: {
    background: "#0D1712",
    surface: "#15241C",
    primary: "#E5B45B",
    onPrimary: "#0D1712",
    secondary: "#5EC49E",
    onSecondary: "#0D1712",
    text: "#EDF2E4",
    textSecondary: "#9CB3A4",
    border: "#688273",
    inputBg: "#1D3127",
    error: "#E86D61",
    onError: "#0D1712",
    success: "#6CD09B",
    onSuccess: "#0D1712",
    warning: "#E5B45B",
    onWarning: "#0D1712",
    info: "#76BCE3",
    onInfo: "#0D1712",
    hp: "#D9564A",
    focus: "#76BCE3",
    gold: "#E5B45B",
    accentFill: "#E5B45B",
    onAccentFill: "#0D1712",
    accentStroke: "#688273",
    chipFill: "#343A25", // primary 15 % sobre surface
    chipText: "#E5B45B",
    chipBorder: "#E5B45B",
    iconDefault: "#9CB3A4",
    cardBorder: "#688273",
    gmFill: "#734218", // bronze antigo do mestre (distinto do bordô de Vinho)
    onGmFill: "#EDF2E4",
    gmAccent: "#E2AF7E",
    actionStandard: "#E5B45B",
    onActionStandard: "#0D1712",
    actionBonus: "#5EC49E",
    onActionBonus: "#0D1712",
    actionReaction: "#76BCE3",
    onActionReaction: "#0D1712",
  },
};

// E — "Vinho de Mesa": identidade gerada pelo Figma Make a partir das âncoras
// declaradas nos decks e exportada como PNG (docs/IDENTIDADE_VISUAL.md §11 e §12).
// Background, surface, primary, accentFill, borders e hp foram medidos pixel a
// pixel dos 7 artboards exportados. success, info, gold e error escuro foram
// derivados por nós na primeira rodada e confirmados, valor por valor, pela
// segunda rodada do design (§12).
const vinho: { light: Palette; dark: Palette } = {
  light: {
    background: "#FAF9F5", // papel (55,7 % da ficha clara)
    surface: "#F5F1EB", // creme dos cards (20,4 %)
    primary: "#5A2A6E", // ação; papel 10,01:1
    onPrimary: "#FAF9F5",
    secondary: "#532654", // plum; nunca ao lado do bordô (1,00:1)
    onSecondary: "#FAF9F5", // 11,24:1 sobre o fill
    text: "#231A1A", // 16,15:1 sobre papel
    textSecondary: "#6E5D59", // 5,91 papel / 5,53 surface
    border: "#6E5D59", // 5,53:1 — a borda é o que separa os cards
    inputBg: "#EFE6DD", // caixa elevada declarada no design; tinta 13,80:1
    error: "#A0344A", // 6,05:1
    onError: "#FAF9F5", // 6,46:1
    success: "#566766", // verdigris dos gráficos do deck; 5,29:1 sobre surface
    onSuccess: "#FAF9F5", // 5,65:1
    warning: "#8B3F3D", // terracota; 6,49:1
    onWarning: "#FAF9F5", // 6,93:1
    info: "#3A5A86", // derivado; 6,25:1
    onInfo: "#FAF9F5", // 6,67:1
    hp: "#A0344A", // 6,05:1
    focus: "#5A2A6E",
    gold: "#7A5A24", // derivado (latão); 5,63:1
    accentFill: "#5B2829", // banda estrutural, igual nos dois modos
    onAccentFill: "#FAF9F5", // 11,20:1
    accentStroke: "#6E5D59", // banda já se separa do papel (10,01:1)
    chipFill: "#E2DAE1", // declarado pelo kit de componentes, opaco
    chipText: "#5A2A6E", // 7,71:1 — o "chip selecionado" do design
    chipBorder: "#5A2A6E", // 9,37:1 sobre surface
    iconDefault: "#6E5D59",
    cardBorder: "#6E5D59",
    gmFill: "#5B2829", // bordô da banda; papel 11,20:1 e 10,48:1 sobre surface
    onGmFill: "#FAF9F5",
    gmAccent: "#5B2829",
    actionStandard: "#5A2A6E", // roxo de ação do design; 10,01:1
    onActionStandard: "#FAF9F5",
    actionBonus: "#8B3F3D", // terracota; 6,93:1
    onActionBonus: "#FAF9F5",
    actionReaction: "#566766", // verdigris; 5,65:1
    onActionReaction: "#FAF9F5",
  },
  dark: {
    background: "#292522", // charcoal (55,6 % da ficha escura)
    surface: "#342F2B",
    primary: "#9A9AF5", // periwinkle; tinta #231A1A = 6,74:1
    onPrimary: "#231A1A",
    secondary: "#C98C84", // terracota clara; 4,77:1 (no design é "aviso e borda")
    onSecondary: "#231A1A", // 6,13:1 sobre o fill
    text: "#FAF9F5", // 12,56:1 sobre surface
    textSecondary: "#C4B5AD", // 6,65:1 sobre surface, 6,15:1 sobre inputBg (neutro quente, separado de warning)
    border: "#8E8079", // 3,47:1 sobre surface — borda neutra para não competir com warning/gmAccent
    inputBg: "#3B342F", // surface elevada
    error: "#F0786C", // derivado; #E4675B é 4,03:1 sobre surface e não passa AA
    onError: "#231A1A", // 6,16:1
    success: "#7FB6A8", // derivado; 5,77:1
    onSuccess: "#231A1A", // 7,42:1
    warning: "#C98C84",
    onWarning: "#231A1A", // 6,13:1
    info: "#7FB2E5", // azul frio distinto do periwinkle (primary); 5,92:1 sobre surface
    onInfo: "#231A1A", // 7,62:1
    hp: "#E4675B", // 4,62 sobre background, 4,03 sobre surface → barra/ícone
    focus: "#9A9AF5",
    gold: "#E8B45C", // derivado (latão sobre charcoal); 7,00:1
    accentFill: "#5B2829", // banda bordô; texto papel 11,20:1
    onAccentFill: "#FAF9F5",
    accentStroke: "#C98C84", // 1,29:1 contra o fundo: filete declarado pelo design (§12)
    chipFill: "#433F49", // declarado pelo kit de componentes, opaco
    chipText: "#FAF9F5", // primary dá só 4,06:1; o design usa papel (9,74:1)
    chipBorder: "#9A9AF5", // 5,24:1 sobre surface
    iconDefault: "#C4B5AD",
    cardBorder: "#C98C84", // âncora medida dos cards no Figma Make
    gmFill: "#8C3642", // vinho elevado do mestre; papel 7,32:1, 1,71:1 sobre surface
    onGmFill: "#FAF9F5", // filete gmAccent reforça o limite do botão
    gmAccent: "#E8929D", // vinho claro rosado, separado do terracota de warning
    actionStandard: "#9A9AF5", // periwinkle; 6,74:1
    onActionStandard: "#231A1A",
    actionBonus: "#C98C84", // terracota; 6,13:1
    onActionBonus: "#231A1A",
    actionReaction: "#7FB6A8", // verdigris; 7,42:1
    onActionReaction: "#231A1A",
  },
};

export const PALETTES: Record<PaletteId, { light: Palette; dark: Palette }> = {
  classico,
  mesa,
  grimorio,
  vinho,
};

export const PALETTE_LABELS: Record<PaletteId, string> = {
  classico: "Clássico — App Original",
  mesa: "A — Roxo de Mesa",
  grimorio: "D — Grimório de Mesa",
  vinho: "E — Vinho de Mesa",
};

export type ChipSemantic =
  | "primary"
  | "secondary"
  | "error"
  | "success"
  | "warning"
  | "info"
  | "gold"
  | "focus"
  | "hp"
  | "textSecondary";

export interface Chip {
  backgroundColor: string;
  color: string;
  borderColor: string;
  // RN só desenha o filete se borderWidth existir; incluir aqui evita que cada
  // componente precise de uma style base com borderWidth: 1.
  borderWidth: number;
  borderStyle: "solid";
}

/**
 * Chip/badge do design: preenchimento neutro opaco, ink e filete semânticos.
 * Nunca `colors.x + "NN"` — o kit de componentes declara "opacidade de fill,
 * texto, borda e camada: 100 %".
 *
 * chipFor(PALETTES.vinho.light, "error")
 *   → { backgroundColor: "#E2DAE1", color: "#A0344A", borderColor: "#A0344A" }
 *
 * Quando o colorido não chega a 4,5:1 sobre o fill, o texto volta à tinta do
 * corpo; quando a cor semântica não chega a 3:1 sobre a surface, o filete volta
 * ao chipBorder da paleta. O ink é sempre resolvido, nunca `#fff`.
 */
export function chipFor(palette: Palette, semantic?: ChipSemantic): Chip {
  return chipWith(palette, semantic ? palette[semantic] : palette.primary);
}

/** Mesmo contrato de chip para um acento qualquer (condição, marca de classe). */
export function chipWith(palette: Palette, accent: string): Chip {
  return {
    backgroundColor: palette.chipFill,
    color: contrastRatio(accent, palette.chipFill) >= 4.5 ? accent : palette.text,
    borderColor: contrastRatio(accent, palette.surface) >= 3 ? accent : palette.chipBorder,
    borderWidth: 1,
    borderStyle: "solid",
  };
}

// Semânticas que têm ink declarado nas paletas. gold, hp, focus e textSecondary
// não têm: nenhum texto pode sentar sobre esses fills, então voltam ao chip.
const DECLARED_INK: Partial<Record<ChipSemantic, keyof Palette>> = {
  primary: "onPrimary",
  secondary: "onSecondary",
  error: "onError",
  success: "onSuccess",
  warning: "onWarning",
  info: "onInfo",
};

/** Ink declarado de um fill semântico; `null` quando o fill não admite texto. */
export function inkFor(palette: Palette, semantic: ChipSemantic): string | null {
  const key = DECLARED_INK[semantic];
  return key ? palette[key] : null;
}

export type ButtonVariant = "solid" | "ghost" | "disabled";

/**
 * Botão do kit de componentes:
 *   solid    → fill semântico + ink declarado da paleta
 *   ghost    → chip neutro opaco, acento como ink e filete
 *   disabled → fill e filete neutros, tinta do corpo (`text`)
 * Nenhum estado usa opacity: o design declara "opacidade de fill, texto, borda e
 * camada: 100 %". `textSecondary` não serve como ink de botão desabilitado — em
 * E escuro dá 4,40:1 sobre `inputBg`, abaixo de AA.
 *
 * buttonStyle(PALETTES.vinho.light, "error", "solid")
 *   → { backgroundColor: "#A0344A", color: "#FAF9F5", ... }
 */
export function buttonStyle(
  palette: Palette,
  semantic: ChipSemantic,
  variant: ButtonVariant = "solid",
): Chip {
  if (variant === "disabled") {
    return {
      backgroundColor: palette.inputBg,
      color: palette.text,
      borderColor: palette.border,
      borderWidth: 1,
      borderStyle: "solid",
    };
  }
  const ink = variant === "solid" ? inkFor(palette, semantic) : null;
  if (!ink) return chipFor(palette, semantic);
  return {
    backgroundColor: palette[semantic],
    color: ink,
    borderColor: palette[semantic],
    borderWidth: 1,
    borderStyle: "solid",
  };
}

/**
 * Botão da parte do mestre: vinho, não `primary`. O operador pediu o vinho na
 * área do GM; `primary` é a cor de ação do jogador (em E escuro, periwinkle).
 *
 * gmButton(PALETTES.vinho.dark)
 *   → { backgroundColor: "#5B2829", color: "#FAF9F5", borderColor: "#C98C84" }
 *
 * `ghost` e `disabled` usam o neutro do kit, com o vinho como acento: o fill
 * bordô não se separa da surface escura (1,12:1), então o filete é obrigatório.
 */
export function gmButton(palette: Palette, variant: ButtonVariant = "solid"): Chip {
  if (variant === "disabled") {
    return {
      backgroundColor: palette.inputBg,
      color: palette.text,
      borderColor: palette.border,
      borderWidth: 1,
      borderStyle: "solid",
    };
  }
  if (variant === "ghost") {
    return {
      backgroundColor: palette.chipFill,
      color: contrastRatio(palette.gmFill, palette.chipFill) >= 4.5 ? palette.gmFill : palette.text,
      borderColor: contrastRatio(palette.gmFill, palette.surface) >= 3 ? palette.gmFill : palette.gmAccent,
      borderWidth: 1,
      borderStyle: "solid",
    };
  }
  return {
    backgroundColor: palette.gmFill,
    color: palette.onGmFill,
    borderColor: palette.gmAccent,
    borderWidth: 1,
    borderStyle: "solid",
  };
}

export type ActionKind = "standard" | "bonus" | "reaction";

const ACTION_TOKENS: Record<ActionKind, { fill: keyof Palette; ink: keyof Palette }> = {
  standard: { fill: "actionStandard", ink: "onActionStandard" },
  bonus: { fill: "actionBonus", ink: "onActionBonus" },
  reaction: { fill: "actionReaction", ink: "onActionReaction" },
};

/**
 * Tile de ação do turno (Padrão / Bônus / Reação):
 *   disponível → fill e ink declarados por paleta
 *   gasto      → estado neutro do kit (inputBg + filete + tinta do corpo)
 * Os tokens são próprios porque as semânticas genéricas colidem: em E escuro
 * `secondary` e `warning` são o mesmo `#C98C84`, e Bônus e Reação ficariam
 * indistinguíveis. O ink sempre senta sobre o próprio fill, nunca sobre a surface.
 *
 * actionStyle(PALETTES.vinho.dark, "reaction", true)
 *   → { backgroundColor: "#7FB6A8", color: "#231A1A", ... }
 */
export function actionStyle(
  palette: Palette,
  kind: ActionKind,
  available: boolean,
): Chip {
  if (!available) return buttonStyle(palette, "primary", "disabled");
  const { fill, ink } = ACTION_TOKENS[kind];
  return {
    backgroundColor: palette[fill],
    color: palette[ink],
    borderColor: palette[fill],
    borderWidth: 1,
    borderStyle: "solid",
  };
}

// Pares estruturalmente invisíveis (≤ 1,6:1), medidos nos artboards exportados.
// Componente nenhum deve colocar essas cores lado a lado sem um neutro entre elas
// — docs/IDENTIDADE_VISUAL.md §11. O teste abaixo falha se alguém "corrigir" uma
// cor e o par deixar de ser invisível, forçando a regra a ser revisada.
export const INVISIBLE_PAIRS: ReadonlyArray<[string, string, string]> = [
  ["#5B2829", "#532654", "bordô ↔ plum"],
  ["#5B2829", "#5A2A6E", "bordô ↔ roxo de ação"],
  ["#5B2829", "#292522", "banda bordô ↔ fundo escuro"],
  ["#4A443E", "#292522", "filete do deck escuro ↔ fundo"],
  ["#D9CFC9", "#FAF9F5", "filete do deck ↔ papel"],
  ["#FAF9F5", "#F5F1EB", "papel ↔ creme"],
  ["#292522", "#342F2B", "fundo escuro ↔ surface"],
  ["#342F2B", "#3B342F", "surface ↔ elevada"],
  ["#EFE6DD", "#F5F1EB", "caixa elevada ↔ creme"],
];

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

// "classico" preserva o visual de produção (16e1d0b) como padrão para novos acessos.
const requested = process.env.EXPO_PUBLIC_PHAROS_PALETTE;
export const ACTIVE_PALETTE: PaletteId =
  requested === "classico" ||
  requested === "mesa" ||
  requested === "grimorio" ||
  requested === "vinho"
    ? requested
    : "classico";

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
