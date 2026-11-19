import {
  buttonStyle,
  chipFor,
  type ChipSemantic,
  type Palette,
} from "@/constants/design-tokens";
import { Character, Spell } from "@/types/rpg";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import type { ComponentType } from "react";

type SchoolIconComponent = ComponentType<{ name: string; size?: number; color?: string }>;
const IonIcon = Ionicons as unknown as SchoolIconComponent;
const MciIcon = MaterialCommunityIcons as unknown as SchoolIconComponent;

const CIRCLE_SEMANTICS: Record<number, ChipSemantic> = {
  1: "success",
  2: "info",
  3: "primary",
  4: "error",
  5: "warning",
};

export const getCircleTheme = (circle: number, palette: Palette) => {
  const semantic = CIRCLE_SEMANTICS[circle] ?? "textSecondary";
  const chip = chipFor(palette, semantic);
  const solid = buttonStyle(palette, semantic, "solid");
  return {
    primary: palette[semantic],
    text: chip.color,
    light: chip.backgroundColor,
    border: chip.borderColor,
    buttonBg: solid.backgroundColor,
    buttonInk: solid.color,
    buttonBorder: solid.borderColor,
  };
};

/**
 * Little filtro pra ver se pode aprender a maiga
 */
export const canLearnSpell = (character: Character, spell: Spell): boolean => {
  if (!spell.requiredRace) return true;
  const characterRace = character.ancestry?.name?.toLowerCase() || "";
  return characterRace === spell.requiredRace.toLowerCase();
};

/**
 * Filtrozinho pra mostrar as magias disponiveis
 */
export const filterAvailableSpells = (character: Character, spells: Spell[]): Spell[] => {
  return spells.filter((spell) => canLearnSpell(character, spell));
};

// Definição de ícone e semântica para cada escola de magia
const SCHOOL_THEMES: Record<
  string,
  { semantic: ChipSemantic; icon: string; iconLib: SchoolIconComponent }
> = {
  Fogo: {
    semantic: "error",
    icon: "fire",
    iconLib: MciIcon,
  },
  Agua: {
    semantic: "info",
    icon: "water-outline",
    iconLib: IonIcon,
  },
  Terra: {
    semantic: "warning",
    icon: "leaf",
    iconLib: MciIcon,
  },
  Céu: {
    semantic: "secondary",
    icon: "weather-windy",
    iconLib: MciIcon,
  },
  Luz: {
    semantic: "gold",
    icon: "sunny",
    iconLib: IonIcon,
  },
  Energia: {
    semantic: "primary",
    icon: "flash",
    iconLib: IonIcon,
  },
  Som: {
    semantic: "textSecondary",
    icon: "music-note",
    iconLib: MciIcon,
  },
  Natureza: {
    semantic: "success",
    icon: "flower",
    iconLib: MciIcon,
  },
};

const DEFAULT_THEME = {
  semantic: "textSecondary" as ChipSemantic,
  icon: "auto-fix",
  iconLib: MciIcon,
};

/**
 * Retorna a cor acessível da paleta ativa e o ícone baseados no nome da escola.
 * @param schoolName Nome da escola (ex: "Fogo", "Agua")
 * @param palette Paleta ativa do tema
 */
export const getSchoolTheme = (schoolName: string | undefined, palette: Palette) => {
  const entry = (schoolName ? SCHOOL_THEMES[schoolName] : undefined) ?? DEFAULT_THEME;
  const chip = chipFor(palette, entry.semantic);
  return {
    color: chip.color,
    borderColor: chip.borderColor,
    backgroundColor: chip.backgroundColor,
    icon: entry.icon,
    iconLib: entry.iconLib,
  };
};

export const getSchoolColor = (schoolName: string | undefined, palette: Palette): string => {
  return getSchoolTheme(schoolName, palette).color;
};
