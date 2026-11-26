import { useCharacter } from "@/context/CharacterContext";
import type { Combatant } from "@/types/rpg";
import { generateSafeId } from "@/utils/stringUtils";
import { AMMO_LABEL, countShots, getWeaponAmmo } from "@/utils/supplyRules";

/**
 * Munição só é controlada no aparelho do dono da ficha, quando ele age com o
 * próprio personagem. NPCs, pets e ações do mestre não gastam a mochila.
 */
export function useRangedAmmo(combatant: Combatant, isGm = false) {
  const { character, spendRangedAmmo } = useCharacter();
  const tracksAmmo =
    !isGm &&
    combatant.type === "player" &&
    combatant.id === generateSafeId(character.name);
  const ammo = tracksAmmo
    ? getWeaponAmmo(character.equipment.rangedWeapon)
    : null;

  return {
    ammoInfo: ammo
      ? `Munição (${AMMO_LABEL[ammo]}): ${countShots(character.backpack, ammo)} disparo(s). Gasta 1 por alvo.`
      : undefined,
    spendShots: (shots: number) =>
      tracksAmmo ? spendRangedAmmo(shots) : { ok: true, missing: undefined },
  };
}
