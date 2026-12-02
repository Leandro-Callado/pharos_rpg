import { getClassHitDie, type ClassHitDie } from "../data/classData";
import type { Character } from "../types/rpg";
import { effectiveStats } from "./exhaustionRules";

export interface ShortRestHpRollDetail {
  roll1: number;
  roll2: number;
  chosen: number;
  total: number;
}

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
  hpRolls: ShortRestHpRollDetail[];
  focusDice: [number, number];
}

const defaultRollDie = (sides: number): number =>
  Math.floor(Math.random() * sides) + 1;

/**
 * Calcula a recuperação de Descanso Curto segundo Pharos - Livro de Regras:
 * - PV: rola `nível` Dados de Vida da classe com Vantagem (melhor de 2 por dado) + Mod. Constituição.
 * - Foco: rola `2d4 + Mod. Constituição`.
 */
export function rollShortRestRecovery(
  character: Pick<Character, "class" | "level" | "stats" | "attributes" | "exhaustionLevel">,
  rollDie: (sides: number) => number = defaultRollDie,
): ShortRestSummary {
  const hitDie = getClassHitDie(character.class);
  const level = Math.max(1, character.level || 1);
  const conMod = character.attributes?.["Constituição"]?.modifier ?? 0;

  let hpTotal = 0;
  const hpRolls: ShortRestHpRollDetail[] = [];
  for (let i = 0; i < level; i++) {
    const roll1 = rollDie(hitDie);
    const roll2 = rollDie(hitDie);
    const chosen = Math.max(roll1, roll2);
    const total = Math.max(0, chosen + conMod);
    hpRolls.push({ roll1, roll2, chosen, total });
    hpTotal += total;
  }

  const focusDie1 = rollDie(4);
  const focusDie2 = rollDie(4);
  const focusRolled = Math.max(0, focusDie1 + focusDie2 + conMod);
  // Exaustão reduz os máximos que valem na mesa.
  const { hp: { max: hpMax }, focus: { max: focusMax } } = effectiveStats(
    character.stats,
    character.exhaustionLevel,
  );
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
    hpRolls,
    focusDice: [focusDie1, focusDie2],
  };
}
