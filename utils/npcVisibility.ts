import type { CampaignMember, NpcVisibility } from "@/services/campaignApi";

function uniqueNonEmptyIds(ids: string[] | undefined): string[] {
  if (!Array.isArray(ids)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of ids) {
    if (typeof raw !== "string") continue;
    const trimmed = raw.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
  }
  return result;
}

/**
 * Filtra os membros com papel de jogador aptos a receber NPCs restritos.
 */
export function playerMembersFromCampaign(
  members?: CampaignMember[] | null,
): CampaignMember[] {
  if (!Array.isArray(members)) return [];
  return members.filter((member) => member && member.role === "player");
}

/**
 * Normaliza os destinatários enviados à API de acordo com o modo de visibilidade.
 */
export function normalizeNpcVisibilityPayload(
  visibility: NpcVisibility,
  selectedIds?: string[],
): string[] {
  if (visibility !== "selected") return [];
  return uniqueNonEmptyIds(selectedIds);
}

/**
 * Alterna a seleção de um jogador na lista de destinatários do NPC.
 */
export function toggleMemberSelection(
  selectedIds: string[],
  memberId: string,
): string[] {
  const cleanId = memberId.trim();
  if (!cleanId) return uniqueNonEmptyIds(selectedIds);
  const current = uniqueNonEmptyIds(selectedIds);
  return current.includes(cleanId)
    ? current.filter((id) => id !== cleanId)
    : [...current, cleanId];
}

/**
 * Exige ao menos um jogador marcado quando o NPC for restrito a jogadores específicos.
 */
export function canSaveNpcVisibility(
  visibility: NpcVisibility,
  selectedIds?: string[],
): boolean {
  if (visibility !== "selected") return true;
  return uniqueNonEmptyIds(selectedIds).length > 0;
}

/**
 * Resume os nomes dos jogadores que visualizam o NPC no card do Mestre.
 */
export function formatSelectedPlayersLabel(
  selectedIds: string[] | undefined,
  members?: CampaignMember[] | null,
): string {
  const ids = uniqueNonEmptyIds(selectedIds);
  if (ids.length === 0) return "Jogadores específicos";

  const playersById = new Map(
    playerMembersFromCampaign(members).map((member) => [member.id, member.name]),
  );
  const names = ids
    .map((id) => playersById.get(id))
    .filter((name): name is string => Boolean(name));

  if (names.length === 0) {
    return ids.length === 1 ? "Para: 1 jogador" : `Para: ${ids.length} jogadores`;
  }
  if (names.length <= 2) {
    const extra = ids.length - names.length;
    return extra > 0
      ? `Para: ${names.join(", ")} +${extra}`
      : `Para: ${names.join(", ")}`;
  }
  const hiddenCount = ids.length - 2;
  return `Para: ${names[0]}, ${names[1]} +${hiddenCount}`;
}
