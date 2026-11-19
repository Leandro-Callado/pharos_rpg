import { FAUNA_ENTRIES } from "./compendiumFaunaData";
import { FLORA_ENTRIES } from "./compendiumFloraData";
import {
  catalogEntryToNpcTemplate,
  type CompendiumCatalogEntry,
  type CompendiumKind,
} from "./compendiumTypes";

export {
  catalogEntryToNpcTemplate,
  creatureSkill,
  makeCreatureAttributes,
  type CompendiumCatalogEntry,
  type CompendiumCombatPreset,
  type CompendiumKind,
} from "./compendiumTypes";
export { FAUNA_ENTRIES } from "./compendiumFaunaData";
export { FLORA_ENTRIES } from "./compendiumFloraData";

export const COMPENDIUM_CATALOG: CompendiumCatalogEntry[] = [
  ...FAUNA_ENTRIES,
  ...FLORA_ENTRIES,
];

export const COMPENDIUM_REGIONS: string[] = [
  "Todas",
  ...Array.from(new Set(COMPENDIUM_CATALOG.map((entry) => entry.region))),
];

export function findCompendiumEntryBySlug(
  slug: string | null | undefined,
): CompendiumCatalogEntry | undefined {
  if (!slug) return undefined;
  return COMPENDIUM_CATALOG.find((entry) => entry.slug === slug);
}

export function getCatalogByKind(kind: CompendiumKind): CompendiumCatalogEntry[] {
  return kind === "fauna" ? FAUNA_ENTRIES : FLORA_ENTRIES;
}
