/**
 * Capacidade de carga (Livro de Regras, "Regras de Capacidade em Pharos").
 */
import type { Character, Item } from "../types/rpg";
import { clampExhaustion, effectiveStats } from "./exhaustionRules";
import { getItemSupply } from "./supplyRules";

export type LoadCategory = "light" | "heavy" | "overloaded";

/** Deslocamento padrão de um personagem, em metros. */
export const BASE_SPEED_M = 9;

export const LOAD_CATEGORY_INFO: Record<LoadCategory, { label: string; effects: string }> = {
  light: { label: "Carga Leve", effects: "Nenhuma penalidade." },
  heavy: {
    label: "Carga Pesada",
    effects: "Lento: deslocamento −3m. Desajeitado: Desvantagem em Acrobacia e Furtividade.",
  },
  overloaded: {
    label: "Sobrecarga",
    effects:
      "Imóvel: deslocamento 1,5m. Sem Ações Bônus e Reações. Falha automática em testes físicos de Destreza.",
  },
};

const normalize = (text: string) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();

/**
 * "Mochila de Couro": sem ela, a Carga Máxima cai pela metade. Vale o item
 * marcado como mochila no inventário; o nome só conta em itens sem marcação.
 */
export function hasLeatherBackpack(items: Pick<Item, "name" | "supply">[]): boolean {
  return items.some((item) => getItemSupply(item) === "backpack");
}

/** Criaturas Grandes (Maras, Filegant) carregam o dobro. */
export function sizeFactor(ancestryName: string | undefined): number {
  const name = normalize(ancestryName ?? "");
  return /\b(maras?|filegants?)\b/.test(name) ? 2 : 1;
}

/** Peso total: mochila (peso × quantidade) e itens equipados. */
export function totalLoad(character: Pick<Character, "backpack" | "equipment">): number {
  // Fichas antigas podem não ter mochila ou equipamento.
  const backpack = (character.backpack ?? []).reduce(
    (total, item) => total + (item.weight || 0) * item.quantity,
    0,
  );
  const equipped = Object.values(character.equipment ?? {}).reduce(
    (total, item) => total + (item?.weight || 0),
    0,
  );
  return Number((backpack + equipped).toFixed(2));
}

/** Carga Máxima = Força × 5 kg, dobrada para criaturas Grandes, metade sem mochila. */
export function carryingCapacity(
  character: Pick<Character, "attributes" | "ancestry" | "backpack">,
): { maxLoad: number; hasBackpack: boolean; sizeFactor: number } {
  const strength = character.attributes?.["Força"]?.value || 0;
  const hasBackpack = hasLeatherBackpack(character.backpack ?? []);
  const factor = sizeFactor(character.ancestry?.name);
  const maxLoad = strength * 5 * factor * (hasBackpack ? 1 : 0.5);
  return { maxLoad, hasBackpack, sizeFactor: factor };
}

/** Leve até 50% da Carga Máxima; Pesada de 51% a 100%; Sobrecarga acima. */
export function loadCategory(load: number, maxLoad: number): LoadCategory {
  if (load > maxLoad) return "overloaded";
  if (load > maxLoad / 2) return "heavy";
  return "light";
}

export interface LoadMetrics {
  currentLoad: number;
  maxLoad: number;
  category: LoadCategory;
  isOverloaded: boolean;
  hasBackpack: boolean;
}

export function loadMetrics(
  character: Pick<Character, "attributes" | "ancestry" | "backpack" | "equipment">,
): LoadMetrics {
  const currentLoad = totalLoad(character);
  const { maxLoad, hasBackpack } = carryingCapacity(character);
  const category = loadCategory(currentLoad, maxLoad);
  return {
    currentLoad,
    maxLoad,
    category,
    isOverloaded: category === "overloaded",
    hasBackpack,
  };
}

/**
 * Deslocamento em metros: Carga Pesada −3m; Sobrecarga 1,5m; Exaustão 2
 * reduz à metade; Exaustão 5 reduz a 0.
 */
export function effectiveSpeed(category: LoadCategory, exhaustion: unknown): number {
  const level = clampExhaustion(exhaustion);
  if (level >= 5) return 0;
  let speed =
    category === "overloaded" ? 1.5 : category === "heavy" ? BASE_SPEED_M - 3 : BASE_SPEED_M;
  if (level >= 2) speed /= 2;
  return speed;
}

/** "4.5" → "4,5m" */
export function formatSpeed(meters: number): string {
  return `${meters.toLocaleString("pt-BR")}m`;
}

export type CheckPenalty = "auto-fail" | "disadvantage" | null;

/**
 * Penalidade num teste de perícia: Sobrecarga falha os testes físicos de
 * Destreza; Carga Pesada dá Desvantagem em Acrobacia e Furtividade; Exaustão
 * 1+ dá Desvantagem em testes de habilidade.
 */
export function skillCheckPenalty(
  skill: string,
  attribute: string,
  category: LoadCategory,
  exhaustion: unknown,
): CheckPenalty {
  if (category === "overloaded" && attribute === "Destreza") return "auto-fail";
  if (category === "heavy" && (skill === "Acrobacia" || skill === "Furtividade")) {
    return "disadvantage";
  }
  if (clampExhaustion(exhaustion) >= 1) return "disadvantage";
  return null;
}

export interface TurnActionsState {
  standard: boolean;
  bonus: boolean;
  reaction: boolean;
}

/**
 * Ações que o personagem ainda pode usar no turno: Sobrecarga tira Ação Bônus e
 * Reação; Exaustão 6 (desmaio) tira todas.
 */
export function availableTurnActions<T extends TurnActionsState>(
  turnActions: T,
  category: LoadCategory,
  exhaustion: unknown,
): T {
  if (clampExhaustion(exhaustion) >= 6) {
    return { ...turnActions, standard: false, bonus: false, reaction: false };
  }
  if (category === "overloaded") return { ...turnActions, bonus: false, reaction: false };
  return turnActions;
}

/** Por que uma ação está bloqueada pela carga ou pela Exaustão, ou `null`. */
export function actionBlockReason(
  action: keyof TurnActionsState,
  category: LoadCategory,
  exhaustion: unknown,
): string | null {
  if (clampExhaustion(exhaustion) >= 6) return "Desmaiado pela Exaustão: não pode agir.";
  if (category === "overloaded" && action !== "standard") {
    return "Sobrecarga: sem Ações Bônus e Reações.";
  }
  return null;
}

/** O que a sessão ao vivo precisa saber da carga e da Exaustão do personagem. */
export interface CombatBurden {
  exhaustionLevel: number;
  encumbrance: LoadCategory;
  hp: { current: number; max: number };
  focus: { current: number; max: number };
  speed: string;
}

export function combatBurden(
  character: Pick<Character, "attributes" | "ancestry" | "backpack" | "equipment" | "stats" | "exhaustionLevel">,
): CombatBurden {
  const exhaustionLevel = clampExhaustion(character.exhaustionLevel);
  const encumbrance = loadMetrics(character).category;
  const { hp, focus } = effectiveStats(character.stats, exhaustionLevel);
  return {
    exhaustionLevel,
    encumbrance,
    hp,
    focus,
    speed: formatSpeed(effectiveSpeed(encumbrance, exhaustionLevel)),
  };
}
