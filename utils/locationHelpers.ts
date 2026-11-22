export interface LocationRefItem {
  id: string;
  name: string;
  kind: "region" | "location";
  parentId?: string | null;
}

export interface LocationLinkCollections {
  sessions?: Array<{ locationId?: string | null }>;
  encounters?: Array<{ locationId?: string | null }>;
  npcs?: Array<{ locationId?: string | null }>;
  quests?: Array<{ locationId?: string | null }>;
}

/** Resolve o nome legível de uma localidade, incluindo a região pai quando visível. */
export function resolveLocationLabel(
  locationId: string | null | undefined,
  locations: readonly LocationRefItem[],
): string | null {
  if (!locationId) return null;
  const loc = locations.find((item) => item.id === locationId);
  if (!loc) return null;
  if (loc.parentId) {
    const parent = locations.find((item) => item.id === loc.parentId);
    if (parent) return `${loc.name} (${parent.name})`;
  }
  return loc.name;
}

/** Retorna apenas regiões válidas como pai (exclui o próprio item e locais não-região). */
export function parentRegionOptions<T extends LocationRefItem>(
  locations: readonly T[],
  editingId?: string | null,
): T[] {
  return locations.filter(
    (item) => item.kind === "region" && item.id !== editingId,
  );
}

/** Conta quantos registros da campanha apontam diretamente para uma localidade. */
export function countLocationLinks(
  locationId: string,
  collections: LocationLinkCollections,
): { sessions: number; encounters: number; npcs: number; quests: number; total: number } {
  const countIn = (items?: Array<{ locationId?: string | null }>) =>
    (items ?? []).filter((item) => item.locationId === locationId).length;
  const sessions = countIn(collections.sessions);
  const encounters = countIn(collections.encounters);
  const npcs = countIn(collections.npcs);
  const quests = countIn(collections.quests);
  return {
    sessions,
    encounters,
    npcs,
    quests,
    total: sessions + encounters + npcs + quests,
  };
}
