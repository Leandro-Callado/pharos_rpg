const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const code = ts.transpileModule(fs.readFileSync(path.resolve("utils/pendingShots.ts"), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
const mod = { exports: {} };
new Function("module", "exports", "require", code)(mod, mod.exports, () => ({}));
const shots = mod.exports;

function reserve(actionName, count, now, attackerId = "ana") {
  const spent = [];
  shots.reservePendingShots(
    { attackerId, actionName, shots: count, commit: () => spent.push(count) },
    now,
  );
  return spent;
}

test.beforeEach(() => shots.resetPendingShots());

test("a munição só é gasta quando o servidor confirma a ação", () => {
  const spent = reserve("Disparo", 2, 0);
  assert.deepEqual(spent, [], "nada sai da mochila ao enviar");
  assert.equal(shots.pendingShotsFor("ana", 10), 2);
  assert.equal(shots.confirmPendingShots("ana", "Disparo", 10), 2);
  assert.deepEqual(spent, [2]);
  assert.equal(shots.pendingShotsFor("ana", 10), 0);
});

test("ação recusada pelo servidor (sem ACTION_RESOLVED) expira sem gastar", () => {
  const spent = reserve("Disparo", 1, 0);
  const later = shots.PENDING_SHOT_TTL_MS + 1;
  assert.equal(shots.pendingShotsFor("ana", later), 0);
  assert.equal(shots.confirmPendingShots("ana", "Disparo", later), 0);
  assert.deepEqual(spent, []);
});

test("confirmação de outra ação ou de outro atacante não gasta nada", () => {
  const spent = reserve("Disparo", 1, 0);
  assert.equal(shots.confirmPendingShots("ana", "Golpe", 5), 0);
  assert.equal(shots.confirmPendingShots("bruno", "Disparo", 5), 0);
  assert.equal(shots.confirmPendingShots(undefined, undefined, 5), 0);
  assert.deepEqual(spent, []);
  assert.equal(shots.pendingShotsFor("ana", 5), 1);
});

test("a mesma confirmação não gasta duas vezes e segue a ordem de envio", () => {
  const first = reserve("Disparo", 1, 0);
  const second = reserve("Disparo", 3, 1);
  assert.equal(shots.confirmPendingShots("ana", "Disparo", 2), 1);
  assert.deepEqual(first, [1]);
  assert.deepEqual(second, []);
  assert.equal(shots.confirmPendingShots("ana", "Disparo", 3), 3);
  assert.equal(shots.confirmPendingShots("ana", "Disparo", 4), 0);
});
