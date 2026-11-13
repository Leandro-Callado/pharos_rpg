/**
 * Utilitários puros de movimento e progresso (sem dependências nativas,
 * testáveis diretamente em Node).
 */

export function motionDuration(baseMs: number, reducedMotion: boolean): number {
  return reducedMotion ? 0 : Math.max(0, baseMs);
}

export function clampPercent(current: number, max: number): number {
  if (!Number.isFinite(current) || !Number.isFinite(max) || max <= 0) {
    return 0;
  }
  return Math.min(100, Math.max(0, (current / max) * 100));
}

export type RollOutcome = "critical" | "fumble" | "normal";

/**
 * Classifica o resultado natural de um dado (d4+ para evitar ruído em d2).
 */
export function classifyRollOutcome(sides: number, result: number): RollOutcome {
  if (!Number.isFinite(sides) || !Number.isFinite(result) || sides < 4) {
    return "normal";
  }
  if (result === sides) return "critical";
  if (result === 1) return "fumble";
  return "normal";
}

export type StatDelta = "loss" | "gain" | "none";

/**
 * Identifica se um recurso diminuiu, aumentou ou permaneceu igual.
 */
export function classifyStatDelta(prev: number, next: number): StatDelta {
  if (!Number.isFinite(prev) || !Number.isFinite(next) || prev === next) {
    return "none";
  }
  return next < prev ? "loss" : "gain";
}

/**
 * Decide se o arrasto vertical para cima deve descartar um banner/toast.
 */
export function shouldDismissSwipe(
  translationY: number,
  velocityY: number,
  distanceThreshold = 36,
  velocityThreshold = 420,
): boolean {
  "worklet";
  if (!Number.isFinite(translationY) || !Number.isFinite(velocityY)) {
    return false;
  }
  if (translationY <= -distanceThreshold) {
    return true;
  }
  return translationY < 0 && velocityY <= -velocityThreshold;
}

/**
 * Aplica resistência ao puxar para baixo mantendo livre o arrasto para cima.
 */
export function clampDismissTranslateY(
  translationY: number,
  maxDownDrag = 12,
): number {
  "worklet";
  if (!Number.isFinite(translationY)) {
    return 0;
  }
  if (translationY <= 0) {
    return translationY;
  }
  return Math.min(maxDownDrag, translationY * 0.25);
}

/**
 * Returns true when an incoming combat event represents damage to the player or their pet.
 */
export function shouldTriggerDamageFlash(
  event: { type?: string; target_id?: string | null } | null | undefined,
  mySafeId: string,
  myPetSafeId?: string | null,
): boolean {
  if (!event || event.type !== "damage" || !event.target_id) {
    return false;
  }
  if (mySafeId && event.target_id === mySafeId) {
    return true;
  }
  return Boolean(myPetSafeId && event.target_id === myPetSafeId);
}
