import { FAUNA_ENTRIES } from "@/data/compendiumFaunaData";
import { catalogEntryToNpcTemplate } from "@/data/compendiumTypes";
import type { NpcTemplate } from "@/types/rpg";

export function isCreatureTemplate(npc: NpcTemplate): boolean {
  return (
    npc.entryKind === "creature" ||
    npc.class === "Criatura" ||
    Boolean(npc.compendiumSlug)
  );
}

export function buildMigratedCreaturePatch(
  npc: NpcTemplate,
  metadata?: Partial<NpcTemplate>,
): Partial<NpcTemplate> {
  return {
    ...metadata,
    entryKind: "creature",
    region: metadata?.region ?? npc.region ?? "Masurig",
    subtype: metadata?.subtype ?? npc.subtype ?? npc.ancestry,
    dangerLabel: metadata?.dangerLabel ?? npc.dangerLabel ?? "Moderado",
    materialLabel: metadata?.materialLabel ?? npc.materialLabel ?? "",
    lore: metadata?.lore ?? npc.lore ?? npc.actions ?? "",
  };
}

export function resolveFaunaCombatTemplate(
  slugOrId: string,
  npcLibrary: NpcTemplate[],
): NpcTemplate | undefined {
  const fromLibrary = npcLibrary.find(
    (npc) => npc.id === slugOrId || npc.compendiumSlug === slugOrId,
  );
  if (fromLibrary) return fromLibrary;

  const catalogEntry = FAUNA_ENTRIES.find(
    (entry) => entry.slug === slugOrId || `fauna-${entry.slug}` === slugOrId,
  );
  return catalogEntry ? catalogEntryToNpcTemplate(catalogEntry) : undefined;
}

export function listAllEncounterCandidates(npcLibrary: NpcTemplate[]): {
  npcs: NpcTemplate[];
  creatures: NpcTemplate[];
} {
  const npcs = npcLibrary.filter((item) => !isCreatureTemplate(item));
  const customCreatures = npcLibrary.filter(isCreatureTemplate);
  const coveredSlugs = new Set(
    customCreatures
      .map((item) => item.compendiumSlug)
      .filter((slug): slug is string => Boolean(slug)),
  );
  const presetCreatures = FAUNA_ENTRIES.filter(
    (entry) => !coveredSlugs.has(entry.slug),
  ).map((entry) => catalogEntryToNpcTemplate(entry));

  return {
    npcs,
    creatures: [...customCreatures, ...presetCreatures],
  };
}
