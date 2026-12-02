const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const loaded = {};
function loadTs(relPath) {
  const file = path.resolve(relPath);
  if (loaded[file]) return loaded[file].exports;
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const mod = { exports: {} };
  loaded[file] = mod;
  const req = (name) =>
    name.startsWith(".") && fs.existsSync(path.join(path.dirname(file), `${name}.ts`))
      ? loadTs(path.join(path.dirname(file), `${name}.ts`))
      : {};
  new Function("module", "exports", "require", code)(mod, mod.exports, req);
  return mod.exports;
}

const ex = loadTs("utils/exhaustionRules.ts");
const enc = loadTs("utils/encumbranceRules.ts");

// --- Exaustão ---

test("níveis ficam entre 0 e 6", () => {
  assert.equal(ex.clampExhaustion(-1), 0);
  assert.equal(ex.clampExhaustion("3"), 3);
  assert.equal(ex.clampExhaustion(9), 6);
  assert.equal(ex.clampExhaustion(undefined), 0);
});

test("efeitos são cumulativos", () => {
  const level3 = ex.exhaustionEffects(3);
  assert.equal(level3.abilityCheckDisadvantage, true);
  assert.equal(level3.speedHalved, true);
  assert.equal(level3.attackAndSaveDisadvantage, true);
  assert.equal(level3.hpMaxHalved, false);
  assert.equal(ex.exhaustionEffects(6).unconscious, true);
  assert.equal(ex.exhaustionEffects(0).abilityCheckDisadvantage, false);
});

test("Foco Máximo: exemplo do livro, 9 → 6 (nível 2) → 4 (nível 3)", () => {
  assert.equal(ex.effectiveFocusMax(9, 1), 9);
  assert.equal(ex.effectiveFocusMax(9, 2), 6);
  assert.equal(ex.effectiveFocusMax(9, 3), 4);
  assert.equal(ex.effectiveFocusMax(9, 6), 4);
  assert.equal(ex.effectiveFocusMax(1, 3), 1, "mínimo 1");
});

test("PV Máximos caem à metade a partir do nível 4", () => {
  assert.equal(ex.effectiveHpMax(21, 3), 21);
  assert.equal(ex.effectiveHpMax(21, 4), 10);
  assert.equal(ex.effectiveHpMax(1, 4), 1);
});

test("subir de nível corta o atual; descer não o restaura", () => {
  const stats = { hp: { current: 20, max: 20 }, focus: { current: 9, max: 9 } };
  const tired = ex.clampStatsToExhaustion(stats, 3);
  assert.equal(tired.focus.current, 4);
  assert.equal(tired.focus.max, 9, "a ficha guarda o máximo base");
  const rested = ex.effectiveStats(tired, 1);
  assert.equal(rested.focus.max, 9);
  assert.equal(rested.focus.current, 4);
});

test("tabela de recuperação do Descanso Longo", () => {
  const change = (ate, drank, comfortable = false) => ex.restExhaustionChange({ ate, drank, comfortable });
  assert.equal(change(true, true, true), -2);
  assert.equal(change(true, true), -1);
  assert.equal(change(true, false), 1);
  assert.equal(change(false, true), 1);
  assert.equal(change(false, false), 2);
});

test("desmaio: só volta ao 5 (ou 4 confortável) com comida e água", () => {
  const after = (ate, drank, comfortable = false) => ex.exhaustionAfterRest(6, { ate, drank, comfortable });
  assert.equal(after(true, true), 5);
  assert.equal(after(true, true, true), 4);
  assert.equal(after(false, false), 6, "não passa de 6");
  assert.equal(ex.exhaustionAfterRest(1, { ate: true, drank: true, comfortable: true }), 0, "não fica negativo");
});

// --- Carga ---

const sheet = ({ strength = 10, items = [], equipment = {}, ancestry } = {}) => ({
  attributes: { "Força": { value: strength } },
  ancestry: ancestry ? { name: ancestry } : undefined,
  backpack: items,
  equipment,
});
const backpack = { name: "Mochila de Couro", quantity: 1, weight: 1 };

test("Carga Máxima = Força × 5; sem Mochila de Couro, metade", () => {
  assert.equal(enc.carryingCapacity(sheet({ strength: 14, items: [backpack] })).maxLoad, 70);
  const noBag = enc.carryingCapacity(sheet({ strength: 14 }));
  assert.equal(noBag.maxLoad, 35);
  assert.equal(noBag.hasBackpack, false);
});

test("criaturas Grandes (Maras, Filegant) carregam o dobro", () => {
  assert.equal(enc.carryingCapacity(sheet({ strength: 10, items: [backpack], ancestry: "Mara" })).maxLoad, 100);
  assert.equal(enc.sizeFactor("Iliriano"), 1);
});

test("categorias do exemplo do livro: Andreas, Força 14", () => {
  assert.equal(enc.loadCategory(35, 70), "light");
  assert.equal(enc.loadCategory(36, 70), "heavy");
  assert.equal(enc.loadCategory(70, 70), "heavy");
  assert.equal(enc.loadCategory(71, 70), "overloaded");
});

test("peso conta a mochila e o equipamento", () => {
  const load = enc.loadMetrics(sheet({
    strength: 2,
    items: [backpack, { name: "Corda", quantity: 2, weight: 2 }],
    equipment: { armor: { name: "Cota", weight: 6 } },
  }));
  assert.equal(load.currentLoad, 11);
  assert.equal(load.maxLoad, 10);
  assert.equal(load.category, "overloaded");
});

test("deslocamento com carga e Exaustão", () => {
  assert.equal(enc.effectiveSpeed("light", 0), 9);
  assert.equal(enc.effectiveSpeed("heavy", 0), 6);
  assert.equal(enc.effectiveSpeed("overloaded", 0), 1.5);
  assert.equal(enc.effectiveSpeed("light", 2), 4.5);
  assert.equal(enc.effectiveSpeed("heavy", 2), 3);
  assert.equal(enc.effectiveSpeed("light", 5), 0);
  assert.equal(enc.formatSpeed(4.5), "4,5m");
});

test("penalidades nos testes de perícia", () => {
  assert.equal(enc.skillCheckPenalty("Acrobacia", "Destreza", "overloaded", 0), "auto-fail");
  assert.equal(enc.skillCheckPenalty("Ladinagem", "Destreza", "overloaded", 0), "auto-fail");
  assert.equal(enc.skillCheckPenalty("Furtividade", "Destreza", "heavy", 0), "disadvantage");
  assert.equal(enc.skillCheckPenalty("Ladinagem", "Destreza", "heavy", 0), null);
  assert.equal(enc.skillCheckPenalty("Percepção", "Sabedoria", "light", 1), "disadvantage");
  assert.equal(enc.skillCheckPenalty("Percepção", "Sabedoria", "light", 0), null);
});

test("Sobrecarga tira Ação Bônus e Reação; desmaio tira todas", () => {
  const all = { standard: true, bonus: true, reaction: true };
  assert.deepEqual(enc.availableTurnActions(all, "light", 5), all);
  assert.deepEqual(enc.availableTurnActions(all, "heavy", 0), all);
  assert.deepEqual(enc.availableTurnActions(all, "overloaded", 0), { standard: true, bonus: false, reaction: false });
  assert.deepEqual(enc.availableTurnActions(all, "light", 6), { standard: false, bonus: false, reaction: false });
  assert.equal(enc.actionBlockReason("standard", "overloaded", 0), null);
  assert.match(enc.actionBlockReason("bonus", "overloaded", 0), /Sobrecarga/);
  assert.match(enc.actionBlockReason("standard", "light", 6), /Desmaiado/);
});

test("combatente da sessão leva Exaustão, carga, máximos efetivos e deslocamento", () => {
  const burden = enc.combatBurden({
    ...sheet({ strength: 2, items: [{ name: "Corda", quantity: 4, weight: 2 }] }),
    exhaustionLevel: 4,
    stats: { hp: { current: 18, max: 20 }, focus: { current: 9, max: 9 } },
  });
  assert.equal(burden.exhaustionLevel, 4);
  assert.equal(burden.encumbrance, "overloaded", "8kg com Carga Máxima 5kg (sem mochila)");
  assert.deepEqual(burden.hp, { current: 10, max: 10 });
  assert.deepEqual(burden.focus, { current: 4, max: 4 });
  assert.equal(burden.speed, "0,75m", "Sobrecarga 1,5m pela metade (Exaustão 2+)");
});

test("ficha antiga sem mochila nem equipamento não quebra", () => {
  const load = enc.loadMetrics({ attributes: {} });
  assert.equal(load.currentLoad, 0);
  assert.equal(load.category, "light");
});

test("Mochila de Couro é um item padrão; a marcação vale mais que o nome", () => {
  assert.equal(enc.hasLeatherBackpack([{ name: "Alforje", supply: "backpack" }]), true, "marcada, com outro nome");
  assert.equal(enc.hasLeatherBackpack([{ name: "Mochila de Couro", supply: "none" }]), false, "desmarcada");
  assert.equal(enc.hasLeatherBackpack([{ name: "Mochila de Couro" }]), true, "fichas antigas: pelo nome");
  assert.equal(enc.hasLeatherBackpack([{ name: "Corda" }]), false);
  const supply = loadTs("utils/supplyRules.ts");
  assert.equal(supply.SUPPLY_INFO.backpack.weight, 1, "1 kg, como no livro");
  assert.equal(supply.SUPPLY_INFO.backpack.itemType, "equipment");
  assert.equal(supply.SUPPLY_INFO.backpack.icon, "bag-personal");
});
