/**
 * Exaustão (Livro de Regras, Exploração): seis níveis cumulativos, cada nível
 * inclui os efeitos dos anteriores.
 */

export const MAX_EXHAUSTION = 6;

export type ExhaustionLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Texto do livro para cada nível, mostrado na interface. */
export const EXHAUSTION_LEVEL_EFFECTS: Record<Exclude<ExhaustionLevel, 0>, string> = {
  1: "Desvantagem em testes de habilidade.",
  2: "Deslocamento reduzido à metade e Foco Máximo reduzido em ¼.",
  3: "Desvantagem em jogadas de ataque e Salvaguardas. Foco Máximo reduzido à metade.",
  4: "PV Máximos reduzidos à metade.",
  5: "Deslocamento reduzido a 0.",
  6: "O personagem desmaia.",
};

export function clampExhaustion(value: unknown): ExhaustionLevel {
  const level = Math.floor(Number(value));
  if (!Number.isFinite(level) || level <= 0) return 0;
  return Math.min(level, MAX_EXHAUSTION) as ExhaustionLevel;
}

export interface ExhaustionEffects {
  level: ExhaustionLevel;
  abilityCheckDisadvantage: boolean;
  speedHalved: boolean;
  attackAndSaveDisadvantage: boolean;
  hpMaxHalved: boolean;
  speedZero: boolean;
  unconscious: boolean;
}

export function exhaustionEffects(value: unknown): ExhaustionEffects {
  const level = clampExhaustion(value);
  return {
    level,
    abilityCheckDisadvantage: level >= 1,
    speedHalved: level >= 2,
    attackAndSaveDisadvantage: level >= 3,
    hpMaxHalved: level >= 4,
    speedZero: level >= 5,
    unconscious: level >= 6,
  };
}

/**
 * Foco Máximo com Exaustão: −¼ no nível 2 e metade dos níveis 3 a 6.
 * Arredonda para baixo, mínimo 1. Ex.: base 9 → 6 (nível 2) → 4 (nível 3).
 */
export function effectiveFocusMax(baseMax: number, exhaustion: unknown): number {
  const level = clampExhaustion(exhaustion);
  if (level < 2 || baseMax <= 0) return baseMax;
  const factor = level >= 3 ? 1 / 2 : 3 / 4;
  return Math.max(1, Math.floor(baseMax * factor));
}

/** PV Máximos com Exaustão: metade a partir do nível 4 (para baixo, mínimo 1). */
export function effectiveHpMax(baseMax: number, exhaustion: unknown): number {
  const level = clampExhaustion(exhaustion);
  if (level < 4 || baseMax <= 0) return baseMax;
  return Math.max(1, Math.floor(baseMax / 2));
}

interface StatPair {
  current: number;
  max: number;
}

/**
 * PV e Foco como valem na mesa: máximos reduzidos pela Exaustão e atuais
 * cortados ao novo máximo. A ficha guarda os máximos base.
 */
export function effectiveStats(
  stats: { hp: StatPair; focus: StatPair },
  exhaustion: unknown,
): { hp: StatPair; focus: StatPair } {
  const hpMax = effectiveHpMax(stats.hp.max, exhaustion);
  const focusMax = effectiveFocusMax(stats.focus.max, exhaustion);
  return {
    hp: { current: Math.min(stats.hp.current, hpMax), max: hpMax },
    focus: { current: Math.min(stats.focus.current, focusMax), max: focusMax },
  };
}

/**
 * Ao mudar o nível, o atual que passar do novo máximo é reduzido na hora.
 * Ao perder níveis, o máximo volta a subir, mas o atual não é restaurado.
 */
export function clampStatsToExhaustion<T extends { hp: StatPair; focus: StatPair }>(
  stats: T,
  exhaustion: unknown,
): T {
  const effective = effectiveStats(stats, exhaustion);
  return {
    ...stats,
    hp: { ...stats.hp, current: effective.hp.current },
    focus: { ...stats.focus, current: effective.focus.current },
  };
}

export interface RestConditions {
  ate: boolean;
  drank: boolean;
  /** Local seguro e abrigado (estalagem, casa). O Mestre decide. */
  comfortable: boolean;
}

/**
 * Ajuste da Exaustão ao fim do Descanso Longo:
 * comida e água em local confortável −2; comida e água −1;
 * apenas comida ou água +1; sem comida nem água +2.
 */
export function restExhaustionChange({ ate, drank, comfortable }: RestConditions): number {
  if (ate && drank) return comfortable ? -2 : -1;
  if (ate || drank) return 1;
  return 2;
}

/**
 * Nível após o descanso, entre 0 e 6. No nível 6 (desmaio) o personagem só
 * desperta com comida, água e o descanso: volta ao 5, ou ao 4 se confortável,
 * que é o mesmo resultado da tabela.
 */
export function exhaustionAfterRest(before: unknown, conditions: RestConditions): ExhaustionLevel {
  return clampExhaustion(clampExhaustion(before) + restExhaustionChange(conditions));
}
