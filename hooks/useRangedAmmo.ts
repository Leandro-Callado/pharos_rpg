import { useCampaign } from "@/context/CampaignContext";
import { useCharacter } from "@/context/CharacterContext";
import type { Combatant } from "@/types/rpg";
import { pendingShotsFor, reservePendingShots } from "@/utils/pendingShots";
import { generateSafeId } from "@/utils/stringUtils";
import {
  AMMO_LABEL,
  countShots,
  describeSupplies,
  getWeaponAmmo,
  spendAmmo,
} from "@/utils/supplyRules";

export type ShotCheck = { ok: true } | { ok: false; missing: string };

/**
 * Munição só é controlada no aparelho do dono da ficha, quando ele age com o
 * próprio personagem. NPCs, pets e ações do mestre não gastam a mochila.
 *
 * Online, a munição é conferida antes do envio e só sai da mochila quando o
 * servidor confirma o ataque (ACTION_RESOLVED); offline, sai na hora.
 */
export function useRangedAmmo(combatant: Combatant, isGm = false) {
  const { character, spendRangedAmmo } = useCharacter();
  const { isOfflineMode } = useCampaign();
  const tracksAmmo =
    !isGm &&
    combatant.type === "player" &&
    combatant.id === generateSafeId(character.name);
  const ammo = tracksAmmo ? getWeaponAmmo(character.equipment.rangedWeapon) : null;
  const waiting = ammo ? pendingShotsFor(combatant.id) : 0;
  const shotsLeft = ammo ? Math.max(0, countShots(character.backpack, ammo) - waiting) : 0;

  /** Confere a munição (descontando disparos à espera) e agenda ou faz o gasto. */
  const spendShots = (shots: number, actionName: string): ShotCheck => {
    if (!ammo) return { ok: true };
    if (shots > shotsLeft) {
      // Mostra o que falta considerando o que já está reservado.
      const check = spendAmmo(character.backpack, ammo, shots + waiting);
      return {
        ok: false,
        missing: check.ok ? `${shots - shotsLeft} disparo(s)` : describeSupplies(check.missing),
      };
    }
    if (isOfflineMode) {
      const result = spendRangedAmmo(shots);
      return result.ok ? { ok: true } : { ok: false, missing: result.missing ?? "" };
    }
    reservePendingShots({
      attackerId: combatant.id,
      actionName,
      shots,
      commit: () => spendRangedAmmo(shots),
    });
    return { ok: true };
  };

  const ammoInfo = ammo
    ? `Munição (${AMMO_LABEL[ammo]}): ${shotsLeft} disparo(s)${
        waiting ? `, mais ${waiting} aguardando o servidor` : ""
      }. Gasta 1 por alvo.`
    : undefined;

  const weapon = character.equipment.rangedWeapon;

  return { ammo, weapon, backpack: character.backpack, shotsLeft, waiting, ammoInfo, spendShots };
}
