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

const compendiumTypes = loadTs("data/compendiumTypes.ts");
const faunaData = loadTs("data/compendiumFaunaData.ts", (id) => {
  if (id === "./compendiumTypes") return compendiumTypes;
  if (id.startsWith("@/assets/compendium/")) return id;
  return {};
});
const floraData = loadTs("data/compendiumFloraData.ts", (id) => {
  if (id.startsWith("@/assets/compendium/")) return id;
  return {};
});
const migration = loadTs("utils/npcCompendiumMigration.ts", (id) => {
  if (id === "@/data/compendiumFaunaData") return faunaData;
  if (id === "@/data/compendiumTypes") return compendiumTypes;
  return {};
});
const combatRules = loadTs("utils/combatRules.ts");

test("compêndio carrega exatamente 29 criaturas de Fauna e 15 plantas de Herbário", () => {
  assert.equal(faunaData.FAUNA_ENTRIES.length, 29);
  assert.equal(floraData.FLORA_ENTRIES.length, 15);
  for (const creature of faunaData.FAUNA_ENTRIES) {
    assert.ok(creature.combatPreset, `${creature.name} deve ter preset de combate`);
    assert.ok(creature.combatPreset.maxHp > 0);
    assert.ok(creature.combatPreset.maxFocus > 0);
    assert.ok(creature.combatPreset.skills.length >= 1);
  }
});

test("chefes possuem Ações Lendárias e advanceCombatTurn restaura reserva no turno do chefe", () => {
  const puraavanu = faunaData.FAUNA_ENTRIES.find((c) => c.slug === "puraavanu");
  assert.ok(puraavanu);
  assert.equal(puraavanu.combatPreset.legendaryActionsMax, 3);
  assert.ok(puraavanu.combatPreset.skills.some((s) => s.actionType === "Ação Lendária"));

  const boss = {
    id: "boss-1",
    name: "Puraavanu",
    type: "npc",
    initiative: 18,
    hp: { current: 145, max: 145 },
    focus: { current: 10, max: 10 },
    armorClass: 17,
    attributes: {},
    stances: [],
    skills: puraavanu.combatPreset.skills,
    spells: [],
    weapons: {},
    conditions: [],
    turnActions: { standard: false, bonus: false, reaction: false },
    deathSaves: { successes: 0, failures: 0 },
    legendaryActionsMax: 3,
    legendaryActionsRemaining: 0,
  };
  const hero = {
    ...boss,
    id: "hero-1",
    name: "Valen",
    type: "player",
    initiative: 12,
    legendaryActionsMax: 0,
    legendaryActionsRemaining: 0,
  };

  const turn1 = combatRules.advanceCombatTurn([boss, hero], "boss-1");
  assert.equal(turn1.activeTurnId, "hero-1");
  const turn2 = combatRules.advanceCombatTurn(turn1.combatants, "hero-1");
  assert.equal(turn2.activeTurnId, "boss-1");
  const updatedBoss = turn2.combatants.find((c) => c.id === "boss-1");
  assert.equal(updatedBoss.legendaryActionsRemaining, 3);
});

test("migração de NPC para Fauna e separação no seletor de encontros", () => {
  const oldNpc = {
    id: "npc-1",
    name: "Lobo Sombrio",
    level: 3,
    class: "Guerreiro",
    ancestry: "Fera",
    maxHp: 30,
    armorClass: 14,
    maxFocus: 4,
    attributes: {},
    stances: [],
    skills: [],
    spells: [],
    initiativeBonus: 2,
    speed: "12m",
  };
  const humanNpc = { ...oldNpc, id: "npc-2", name: "Mercador", ancestry: "Humano" };
  const migrated = { ...oldNpc, ...migration.buildMigratedCreaturePatch(oldNpc, { region: "Kadol" }) };
  assert.equal(migration.isCreatureTemplate(migrated), true);
  assert.equal(migration.isCreatureTemplate(humanNpc), false);

  const candidates = migration.listAllEncounterCandidates([humanNpc, migrated]);
  assert.equal(candidates.npcs.length, 1);
  assert.equal(candidates.npcs[0].name, "Mercador");
  assert.ok(candidates.creatures.some((c) => c.name === "Lobo Sombrio"));
  assert.ok(candidates.creatures.some((c) => c.name === "Puraavanu"));
});
