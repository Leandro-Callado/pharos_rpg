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
