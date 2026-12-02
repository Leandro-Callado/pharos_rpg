const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

function loadTs(relPath, customRequire) {
  const source = fs.readFileSync(path.resolve(relPath), "utf8");
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const mod = { exports: {} };
  const req = customRequire || require;
  new Function("module", "exports", "require", code)(mod, mod.exports, req);
  return mod.exports;
}

const classData = loadTs("data/classData.ts", (id) => {
  if (id === "./skillsData") return loadTs("data/skillsData.ts");
  return {};
});

const exhaustionRules = loadTs("utils/exhaustionRules.ts");
const restRules = loadTs("utils/restRules.ts", (id) => {
  if (id === "../data/classData") return classData;
  if (id === "./exhaustionRules") return exhaustionRules;
  return {};
});

const specializations = loadTs("data/specializationsData.ts");

test("getClassHitDie retorna d10, d8 e d6 conforme o Livro de Regras", () => {
  assert.equal(classData.getClassHitDie("Guerreiro"), 10);
  assert.equal(classData.getClassHitDie("Vanguarda"), 10);
  assert.equal(classData.getClassHitDie("Corsário"), 8);
  assert.equal(classData.getClassHitDie("Orador"), 8);
  assert.equal(classData.getClassHitDie("Atirador"), 8);
  assert.equal(classData.getClassHitDie("Mago"), 6);
  assert.equal(classData.getClassHitDie("Apóstata"), 6);
  assert.equal(classData.getClassHitDie(undefined), 8);
});

test("rollShortRestRecovery rola nivel dados de vida com Vantagem + CON e 2d4 + CON de Foco", () => {
  const sequence = [3, 8, 2, 7, 1, 9, 4, 2]; // 3x d10 com vantagem -> max(3,8)=8, max(2,7)=7, max(1,9)=9; foco 2d4 -> 4+2
  let idx = 0;
  const rollDie = (sides) => {
    const val = sequence[idx++];
    assert.ok(val <= sides, `rolagem ${val} excede d${sides}`);
    return val;
  };

  const summary = restRules.rollShortRestRecovery(
    {
      class: "Guerreiro",
      level: 3,
      stats: { hp: { current: 5, max: 50 }, focus: { current: 1, max: 15 } },
      attributes: { Constituição: { name: "Constituição", value: 14, modifier: 2 } },
    },
    rollDie,
  );

  // PV: (8+2) + (7+2) + (9+2) = 10 + 9 + 11 = 30
  assert.equal(summary.hitDie, 10);
  assert.equal(summary.hpRolled, 30);
  assert.equal(summary.hpHealed, 30);
  assert.equal(summary.newHp, 35);
  assert.deepEqual(summary.hpRolls, [
    { roll1: 3, roll2: 8, chosen: 8, total: 10 },
    { roll1: 2, roll2: 7, chosen: 7, total: 9 },
    { roll1: 1, roll2: 9, chosen: 9, total: 11 },
  ]);

  // Foco: 4 + 2 + 2 = 8
  assert.equal(summary.focusRolled, 8);
  assert.equal(summary.focusHealed, 8);
  assert.equal(summary.newFocus, 9);
  assert.deepEqual(summary.focusDice, [4, 2]);
});

test("rollShortRestRecovery limita ao maximo e nao causa dano com CON negativo", () => {
  const sequence = [1, 1, 1, 1]; // d6 com vantagem = 1, 2d4 = 1+1
  let idx = 0;
  const summary = restRules.rollShortRestRecovery(
    {
      class: "Mago",
      level: 1,
      stats: { hp: { current: 18, max: 20 }, focus: { current: 10, max: 10 } },
      attributes: { Constituição: { name: "Constituição", value: 6, modifier: -2 } },
    },
    () => sequence[idx++],
  );

  assert.equal(summary.hitDie, 6);
  assert.equal(summary.hpRolled, 0);
  assert.equal(summary.newHp, 18);
  assert.equal(summary.focusRolled, 0);
  assert.equal(summary.newFocus, 10);
});

test("especializacoes corrigidas refletem Ocultismo, 2 turnos em Mente Aberta e empurrao em Chuva de Chumbo", () => {
  const gen = specializations.SPECIALIZATIONS.apo_generalista;
  assert.match(gen.newStances[0].benefit, /2 turnos anteriores/i);
  assert.match(gen.newStances[1].maneuver, /Ocultismo/i);
  assert.doesNotMatch(gen.newStances[1].maneuver, /Arcanismo/i);

  const bac = specializations.SPECIALIZATIONS.cor_bacamarte;
  assert.match(bac.newStances[1].maneuver, /empurra 1,5m/i);
});

test("ShortRestResultModal exibe valores rolados e integra na tela Home do jogador", () => {
  const modalSource = fs.readFileSync(path.resolve("components/modals/ShortRestResultModal.tsx"), "utf8");
  const homeSource = fs.readFileSync(path.resolve("app/(player)/home.tsx"), "utf8");
  assert.match(modalSource, /ThemedModal/);
  assert.match(modalSource, /summary\.hpRolls/);
  assert.match(modalSource, /summary\.focusDice/);
  assert.match(homeSource, /ShortRestResultModal/);
});

test("rollShortRestRecovery respeita os máximos reduzidos pela Exaustão", () => {
  const summary = restRules.rollShortRestRecovery(
    {
      class: "Guerreiro",
      level: 1,
      exhaustionLevel: 4,
      attributes: { "Constituição": { modifier: 0 } },
      stats: { hp: { current: 5, max: 20 }, focus: { current: 1, max: 8 } },
    },
    () => 10,
  );
  assert.equal(summary.newHp, 10, "nível 4: PV máximos pela metade");
  assert.equal(summary.newFocus, 4, "nível 4: Foco máximo pela metade");
});
