/**
 * Disparos enviados ao servidor que ainda esperam confirmação.
 *
 * O servidor recusa ações sem avisar (sem ACTION_REJECTED) e só responde com
 * ACTION_RESOLVED quando aceita. Por isso a munição é conferida antes do envio,
 * mas só sai da mochila quando a confirmação chega. Um disparo sem confirmação
 * expira e nada é gasto.
 */

/** Tempo máximo de espera pela confirmação do servidor. */
export const PENDING_SHOT_TTL_MS = 30_000;

interface PendingShot {
  attackerId: string;
  actionName: string;
  shots: number;
  createdAt: number;
  /** Tira a munição da mochila. */
  commit: () => void;
}

let pending: PendingShot[] = [];

function dropExpired(now: number) {
  pending = pending.filter((shot) => now - shot.createdAt < PENDING_SHOT_TTL_MS);
}

/** Registra um disparo enviado; `commit` roda quando o servidor confirmar. */
export function reservePendingShots(
  shot: Omit<PendingShot, "createdAt">,
  now: number = Date.now(),
) {
  dropExpired(now);
  pending.push({ ...shot, createdAt: now });
}

/** Disparos de um atacante ainda à espera, para não contar a mesma munição duas vezes. */
export function pendingShotsFor(attackerId: string, now: number = Date.now()): number {
  dropExpired(now);
  return pending
    .filter((shot) => shot.attackerId === attackerId)
    .reduce((total, shot) => total + shot.shots, 0);
}

/**
 * Chamado ao receber ACTION_RESOLVED: gasta o disparo pendente mais antigo do
 * mesmo atacante com o mesmo nome de ação. Devolve quantos disparos foram gastos.
 */
export function confirmPendingShots(
  attackerId: string | undefined,
  actionName: string | undefined,
  now: number = Date.now(),
): number {
  dropExpired(now);
  const index = pending.findIndex(
    (shot) => shot.attackerId === attackerId && shot.actionName === actionName,
  );
  if (index === -1) return 0;
  const [shot] = pending.splice(index, 1);
  shot.commit();
  return shot.shots;
}

/** Só para testes. */
export function resetPendingShots() {
  pending = [];
}
