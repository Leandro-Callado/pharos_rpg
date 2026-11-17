/**
 * Utilitários puros para geometria SVG dos dados poliédricos, sequência de
 * rolagem e regras de decisão de animação (sem dependências nativas).
 */

export type DiceAnimationMode = "all" | "critical_only" | "off";
export type DiceRollOutcome = "critical" | "fumble" | "normal";

export interface FacetLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface DieGeometry {
  sides: number;
  outerPoints: string;
  facetLines: FacetLine[];
  isPercentile: boolean;
}

export interface RollAnimationDecision {
  rollSpin: boolean;
  impactBurst: boolean;
  outcome: DiceRollOutcome;
}

const D4_GEOMETRY: DieGeometry = {
  sides: 4,
  outerPoints: "50,10 90,82 10,82",
  facetLines: [
    { x1: 50, y1: 10, x2: 50, y2: 58 },
    { x1: 10, y1: 82, x2: 50, y2: 58 },
    { x1: 90, y1: 82, x2: 50, y2: 58 },
  ],
  isPercentile: false,
};

const D6_GEOMETRY: DieGeometry = {
  sides: 6,
  outerPoints: "20,16 80,16 84,20 84,80 80,84 20,84 16,80 16,20",
  facetLines: [
    { x1: 28, y1: 28, x2: 72, y2: 28 },
    { x1: 72, y1: 28, x2: 72, y2: 72 },
    { x1: 72, y1: 72, x2: 28, y2: 72 },
    { x1: 28, y1: 72, x2: 28, y2: 28 },
    { x1: 20, y1: 16, x2: 28, y2: 28 },
    { x1: 80, y1: 16, x2: 72, y2: 28 },
    { x1: 80, y1: 84, x2: 72, y2: 72 },
    { x1: 20, y1: 84, x2: 28, y2: 72 },
  ],
  isPercentile: false,
};

const D8_GEOMETRY: DieGeometry = {
  sides: 8,
  outerPoints: "50,6 88,50 50,94 12,50",
  facetLines: [
    { x1: 50, y1: 24, x2: 76, y2: 60 },
    { x1: 76, y1: 60, x2: 24, y2: 60 },
    { x1: 24, y1: 60, x2: 50, y2: 24 },
    { x1: 50, y1: 6, x2: 50, y2: 24 },
    { x1: 12, y1: 50, x2: 24, y2: 60 },
    { x1: 88, y1: 50, x2: 76, y2: 60 },
    { x1: 50, y1: 94, x2: 24, y2: 60 },
    { x1: 50, y1: 94, x2: 76, y2: 60 },
  ],
  isPercentile: false,
};

const D10_OUTER = "50,6 86,44 72,80 50,94 28,80 14,44";
const D10_FACETS: FacetLine[] = [
  { x1: 50, y1: 6, x2: 33, y2: 56 },
  { x1: 50, y1: 6, x2: 67, y2: 56 },
  { x1: 33, y1: 56, x2: 50, y2: 72 },
  { x1: 67, y1: 56, x2: 50, y2: 72 },
  { x1: 14, y1: 44, x2: 33, y2: 56 },
  { x1: 86, y1: 44, x2: 67, y2: 56 },
  { x1: 28, y1: 80, x2: 33, y2: 56 },
  { x1: 72, y1: 80, x2: 67, y2: 56 },
  { x1: 50, y1: 72, x2: 50, y2: 94 },
];

const D10_GEOMETRY: DieGeometry = {
  sides: 10,
  outerPoints: D10_OUTER,
  facetLines: D10_FACETS,
  isPercentile: false,
};

const D100_GEOMETRY: DieGeometry = {
  sides: 100,
  outerPoints: D10_OUTER,
  facetLines: D10_FACETS,
  isPercentile: true,
};

const D12_GEOMETRY: DieGeometry = {
  sides: 12,
  outerPoints: "50,7 75,15 91,37 91,63 75,85 50,93 25,85 9,63 9,37 25,15",
  facetLines: [
    { x1: 50, y1: 26, x2: 73, y2: 43 },
    { x1: 73, y1: 43, x2: 64, y2: 69 },
    { x1: 64, y1: 69, x2: 36, y2: 69 },
    { x1: 36, y1: 69, x2: 27, y2: 43 },
    { x1: 27, y1: 43, x2: 50, y2: 26 },
    { x1: 50, y1: 7, x2: 50, y2: 26 },
    { x1: 91, y1: 37, x2: 73, y2: 43 },
    { x1: 75, y1: 85, x2: 64, y2: 69 },
    { x1: 25, y1: 85, x2: 36, y2: 69 },
    { x1: 9, y1: 37, x2: 27, y2: 43 },
  ],
  isPercentile: false,
};

const D20_GEOMETRY: DieGeometry = {
  sides: 20,
  outerPoints: "50,6 88,28 88,72 50,94 12,72 12,28",
  facetLines: [
    { x1: 50, y1: 23, x2: 74, y2: 64 },
    { x1: 74, y1: 64, x2: 26, y2: 64 },
    { x1: 26, y1: 64, x2: 50, y2: 23 },
    { x1: 50, y1: 6, x2: 50, y2: 23 },
    { x1: 88, y1: 28, x2: 50, y2: 23 },
    { x1: 88, y1: 28, x2: 74, y2: 64 },
    { x1: 88, y1: 72, x2: 74, y2: 64 },
    { x1: 50, y1: 94, x2: 74, y2: 64 },
    { x1: 50, y1: 94, x2: 26, y2: 64 },
    { x1: 12, y1: 72, x2: 26, y2: 64 },
    { x1: 12, y1: 28, x2: 26, y2: 64 },
    { x1: 12, y1: 28, x2: 50, y2: 23 },
  ],
  isPercentile: false,
};

const GEOMETRY_MAP: Record<number, DieGeometry> = {
  4: D4_GEOMETRY,
  6: D6_GEOMETRY,
  8: D8_GEOMETRY,
  10: D10_GEOMETRY,
  12: D12_GEOMETRY,
  20: D20_GEOMETRY,
  100: D100_GEOMETRY,
};

/**
 * Retorna a geometria SVG normalizada (viewBox 0..100) correspondente ao dado.
 */
export function getDieGeometry(sides: number): DieGeometry {
  if (Number.isFinite(sides) && GEOMETRY_MAP[sides]) {
    return GEOMETRY_MAP[sides];
  }
  const safeSides = Number.isFinite(sides) && sides >= 2 ? Math.round(sides) : 20;
  return { ...D20_GEOMETRY, sides: safeSides, isPercentile: false };
}

function classifyOutcome(sides: number, result: number): DiceRollOutcome {
  if (!Number.isFinite(sides) || !Number.isFinite(result) || sides < 4) {
    return "normal";
  }
  if (result === sides) return "critical";
  if (result === 1) return "fumble";
  return "normal";
}

/**
 * Gera uma lista de valores intermediários válidos em `1..sides` para simular
 * o dado girando antes de parar em `finalValue`.
 */
export function buildScrambleSequence(
  sides: number,
  finalValue: number,
  steps = 6,
): number[] {
  if (!Number.isFinite(sides) || sides < 2 || !Number.isFinite(steps) || steps <= 0) {
    return [];
  }

  const max = Math.floor(sides);
  const count = Math.floor(steps);
  const sequence: number[] = [];

  for (let i = 0; i < count; i++) {
    let candidate = Math.floor(Math.random() * max) + 1;
    const prev = i > 0 ? sequence[i - 1] : null;
    const avoidFinal = i === count - 1 ? finalValue : null;

    let attempts = 0;
    while (
      attempts < 8 &&
      (candidate === prev || (avoidFinal !== null && candidate === avoidFinal))
    ) {
      candidate = (candidate % max) + 1;
      attempts += 1;
    }

    if (candidate === prev && max > 2) {
      candidate = (candidate % max) + 1;
    }
    if (avoidFinal !== null && candidate === avoidFinal && max >= 2) {
      candidate = (candidate % max) + 1;
    }

    sequence.push(candidate);
  }

  return sequence;
}

/**
 * Decide se uma rolagem deve girar o dado e/ou disparar impacto crítico.
 * Em `critical_only`, destaca 1 natural e o valor máximo daquele dado (ex.: 1 e 20 no d20).
 * Valores digitados manualmente (`isManual: true`) sempre pulam a animação.
 */
export function shouldAnimateDiceRoll({
  mode,
  isReducedMotion,
  sides,
  result,
  isManual = false,
}: {
  mode: DiceAnimationMode;
  isReducedMotion: boolean;
  sides: number;
  result: number;
  isManual?: boolean;
}): RollAnimationDecision {
  const outcome = classifyOutcome(sides, result);

  if (isManual || isReducedMotion || mode === "off") {
    return { rollSpin: false, impactBurst: false, outcome };
  }

  if (mode === "critical_only") {
    return {
      rollSpin: false,
      impactBurst: outcome !== "normal",
      outcome,
    };
  }

  return {
    rollSpin: true,
    impactBurst: outcome !== "normal",
    outcome,
  };
}
