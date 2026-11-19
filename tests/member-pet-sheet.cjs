const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
const ts = require("typescript");

function loadTs(file) {
  const source = fs.readFileSync(file, "utf8");
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const module = { exports: {} };
  new Function("module", "exports", code)(module, module.exports);
  return module.exports;
}

test("extractMemberPetSummary retorna null quando ficha ou pet não existe", () => {
  const { extractMemberPetSummary } = loadTs("utils/memberPetSummary.ts");
  assert.equal(extractMemberPetSummary(null), null);
  assert.equal(extractMemberPetSummary(undefined), null);
  assert.equal(extractMemberPetSummary({ name: "Aldric" }), null);
  assert.equal(extractMemberPetSummary({ name: "Aldric", pet: null }), null);
});

test("extractMemberPetSummary extrai atributos, ataques, habilidades e magias do pet", () => {
  const { extractMemberPetSummary } = loadTs("utils/memberPetSummary.ts");
  const summary = extractMemberPetSummary({
    name: "Aldric",
    pet: {
      id: "pet-1",
      name: "Fang",
      species: "Lobo Sombrio",
      level: 3,
      maxHp: 28,
      armorClass: 15,
      maxFocus: 4,
      speed: "12m",
      initiativeBonus: 3,
      attributes: {
        Força: { value: 14, modifier: 2 },
        Destreza: { value: 16, modifier: 3 },
      },
      weapons: {
        melee: { name: "Mordida", damage: "1d8+2" },
        ranged: { name: "Espinhos", damage: "1d6" },
      },
      skills: [{ name: "Investida" }, { name: "Uivo" }],
      spells: [{ name: "Passo Nebuloso" }],
      stances: [{ name: "Caçada" }],
    },
  });

  assert.ok(summary);
  assert.equal(summary.name, "Fang");
  assert.equal(summary.species, "Lobo Sombrio");
  assert.equal(summary.level, 3);
  assert.equal(summary.maxHp, 28);
  assert.equal(summary.armorClass, 15);
  assert.equal(summary.maxFocus, 4);
  assert.equal(summary.speed, "12m");
  assert.equal(summary.initiativeBonus, 3);
  assert.equal(summary.meleeLabel, "Mordida (1d8+2)");
  assert.equal(summary.rangedLabel, "Espinhos (1d6)");
  assert.deepEqual(summary.skillNames, ["Investida", "Uivo"]);
  assert.deepEqual(summary.spellNames, ["Passo Nebuloso"]);
  assert.deepEqual(summary.stanceNames, ["Caçada"]);
  assert.equal(summary.attributes[0].label, "FOR");
  assert.equal(summary.attributes[1].modText, "+3");
});

test("extractMemberPetSummary lida com campos opcionais ausentes sem quebrar", () => {
  const { extractMemberPetSummary } = loadTs("utils/memberPetSummary.ts");
  const summary = extractMemberPetSummary({
    pet: {
      name: "Bolinha",
    },
  });
  assert.ok(summary);
  assert.equal(summary.name, "Bolinha");
  assert.equal(summary.species, "Companheiro");
  assert.equal(summary.level, 1);
  assert.equal(summary.maxHp, 0);
  assert.equal(summary.armorClass, 10);
  assert.equal(summary.meleeLabel, null);
  assert.deepEqual(summary.skillNames, []);
});

test("MemberSheetModal integra extractMemberPetSummary e renderiza seção do pet", () => {
  const source = fs.readFileSync("components/campaign/MemberSheetModal.tsx", "utf8");
  assert.match(source, /extractMemberPetSummary/);
  assert.match(source, /Companheiro \/ Pet/);
});
