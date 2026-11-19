import type { ImageSourcePropType } from "react-native";
import type {
  Attribute,
  AttributeName,
  CombatWeaponData,
  NpcTemplate,
  Skill,
} from "@/types/rpg";

export type CompendiumKind = "fauna" | "flora";

export interface CompendiumCombatPreset {
  level: number;
  maxHp: number;
  armorClass: number;
  maxFocus: number;
  initiativeBonus: number;
  speed: string;
  attributes: Record<AttributeName, Attribute>;
  weapons: {
    melee?: CombatWeaponData;
    ranged?: CombatWeaponData;
  };
  skills: Skill[];
  legendaryActionsMax?: number;
  actions?: string;
}

export interface CompendiumCatalogEntry {
  slug: string;
  kind: CompendiumKind;
  name: string;
  subtitle: string;
  region: string;
  subtype: string;
  dangerLabel: string;
  materialLabel: string;
  lore: string;
  imageAsset?: ImageSourcePropType;
  combatPreset?: CompendiumCombatPreset;
}

function attr(name: AttributeName, value: number): Attribute {
  return { name, value, modifier: Math.floor((value - 10) / 2) };
}

export function makeCreatureAttributes(
  forca: number,
  destreza: number,
  constituicao: number,
  inteligencia: number,
  sabedoria: number,
  carisma: number,
): Record<AttributeName, Attribute> {
  return {
    "Força": attr("Força", forca),
    "Destreza": attr("Destreza", destreza),
    "Constituição": attr("Constituição", constituicao),
    "Inteligência": attr("Inteligência", inteligencia),
    "Sabedoria": attr("Sabedoria", sabedoria),
    "Carisma": attr("Carisma", carisma),
  };
}

export function creatureSkill(
  id: string,
  name: string,
  cost: number,
  actionType: Skill["actionType"],
  description: string,
  extra?: Partial<Omit<Skill, "id" | "name" | "cost" | "actionType" | "description" | "level">>,
): Skill {
  return {
    id,
    name,
    level: 1,
    cost,
    actionType,
    description,
    ...extra,
  };
}

export function catalogEntryToNpcTemplate(
  entry: CompendiumCatalogEntry,
  idOverride?: string,
): NpcTemplate {
  const preset = entry.combatPreset;
  return {
    id: idOverride ?? `fauna-${entry.slug}`,
    name: entry.name,
    level: preset?.level ?? 1,
    class: "Criatura",
    ancestry: entry.subtype || "Fauna de Pharos",
    maxHp: preset?.maxHp ?? 20,
    armorClass: preset?.armorClass ?? 12,
    maxFocus: preset?.maxFocus ?? 4,
    attributes: preset?.attributes ?? makeCreatureAttributes(12, 12, 12, 4, 10, 6),
    stances: [],
    skills: preset?.skills ?? [],
    spells: [],
    initiativeBonus: preset?.initiativeBonus ?? 1,
    speed: preset?.speed ?? "9m",
    weapons: preset?.weapons,
    actions: preset?.actions,
    legendaryActionsMax: preset?.legendaryActionsMax ?? 0,
    entryKind: "creature",
    region: entry.region,
    subtype: entry.subtype,
    dangerLabel: entry.dangerLabel,
    materialLabel: entry.materialLabel,
    lore: entry.lore,
    compendiumSlug: entry.slug,
  };
}
