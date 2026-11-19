import { getClassHitDie, type ClassHitDie } from "../data/classData";
import type { Character } from "../types/rpg";

export interface ShortRestSummary {
  hitDie: ClassHitDie;
  level: number;
  conMod: number;
  hpRolled: number;
  focusRolled: number;
  hpHealed: number;
  focusHealed: number;
  newHp: number;
  newFocus: number;
}

const defaultRollDie = (sides: number): number =>
  Math.floor(Math.random() * sides) + 1;

/**
 * Calcula a recuperação de Descanso Curto segundo Pharos - Livro de Regras:
 * - PV: rola `nível` Dados de Vida da classe com Vantagem (melhor de 2 por dado) + Mod. Constituição.
 * - Foco: rola `2d4 + Mod. Constituição`.
 */
export function rollShortRestRecovery(
  character: Pick<Character, "class" | "level" | "stats" | "attributes">,
  rollDie: (sides: number) => number = defaultRollDie,
): ShortRestSummary {
  const hitDie = getClassHitDie(character.class);
  const level = Math.max(1, character.level || 1);
  const conMod = character.attributes?.["Constituição"]?.modifier ?? 0;

  let hpTotal = 0;
  for (let i = 0; i < level; i++) {
    const first = rollDie(hitDie);
    const second = rollDie(hitDie);
    hpTotal += Math.max(0, Math.max(first, second) + conMod);
  }

  const focusRolled = Math.max(0, rollDie(4) + rollDie(4) + conMod);
  const hpMax = character.stats.hp.max;
  const focusMax = character.stats.focus.max;
  const newHp = Math.min(hpMax, character.stats.hp.current + hpTotal);
  const newFocus = Math.min(focusMax, character.stats.focus.current + focusRolled);

  return {
    hitDie,
    level,
    conMod,
    hpRolled: hpTotal,
    focusRolled,
    hpHealed: Math.max(0, newHp - character.stats.hp.current),
    focusHealed: Math.max(0, newFocus - character.stats.focus.current),
    newHp,
    newFocus,
  };
}
