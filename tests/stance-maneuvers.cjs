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
  const customRequire = (id) => {
    if (id.startsWith("@/")) {
      const resolved = id.slice(2);
      return loadTs(`${resolved}.ts`);
    }
    return require(id);
  };
  new Function("module", "exports", "require", code)(
    module,
    module.exports,
    customRequire,
  );
  return module.exports;
}

test("resolveStanceManeuver identifica custo, tipo de ação e se abre AttackModal", () => {
  const { resolveStanceManeuver } = loadTs("utils/stanceManeuver.ts");

  assert.deepEqual(
    resolveStanceManeuver({
      id: "gue_bastiao",
      name: "Postura: Bastião",
      benefit: "",
      restriction: "",
      maneuver: "(2 Focos - Reação): Quando sofrer dano, reduza-o em 2d8 + Constituição.",
    }),
    {
      activatable: true,
      focusCost: 2,
      actionType: "Reação",
      opensAttackModal: false,
      weaponType: "any",
    },
  );

  assert.deepEqual(
    resolveStanceManeuver({
      id: "gue_guarda_experiente",
      name: "Postura: Guarda Experiente",
      benefit: "",
      restriction: "",
      maneuver: "(2 Focos - Reação): Quando uma criatura errar um ataque contra você, realize imediatamente um ataque corpo a corpo contra ela.",
    }),
    {
      activatable: true,
      focusCost: 2,
      actionType: "Reação",
      opensAttackModal: true,
      weaponType: "melee",
    },
  );

  assert.deepEqual(
    resolveStanceManeuver({
      id: "ati_supressao",
      name: "Postura: Fogo de Supressão",
      benefit: "",
      restriction: "",
      maneuver: "(3 Focos - Reação): Rajada. Se alvo Sob Pressão tentar sair da zona ou atacar, atire.",
    }),
    {
      activatable: true,
      focusCost: 3,
      actionType: "Reação",
      opensAttackModal: true,
      weaponType: "ranged",
    },
  );

  assert.deepEqual(
    resolveStanceManeuver({
      id: "gue_ofensiva_calculada",
      name: "Postura: Ofensiva Calculada",
      benefit: "",
      restriction: "",
      maneuver: "(4 Focos - Ação): Sequência Implacável. Realize dois ataques consecutivos contra a mesma criatura.",
    }),
    {
      activatable: true,
      focusCost: 4,
      actionType: "Padrão",
      opensAttackModal: true,
      weaponType: "melee",
    },
  );

  assert.deepEqual(
    resolveStanceManeuver({
      id: "ora_ritmo_marcial",
      name: "Postura: Ritmo Marcial",
      benefit: "",
      restriction: "",
      maneuver: "(3 Focos - Ação Bônus): Quebrar o Ritmo. Gasta TODOS Compassos.",
    }),
    {
      activatable: true,
      focusCost: 3,
      actionType: "Ação Bônus",
      opensAttackModal: false,
      weaponType: "any",
    },
  );

  assert.deepEqual(
    resolveStanceManeuver({
      id: "gue_ofensiva",
      name: "Postura: Ofensiva",
      benefit: "",
      restriction: "",
      maneuver: "Gaste 2 Focos para ganhar Vantagem em um ataque.",
    }),
    {
      activatable: true,
      focusCost: 2,
      actionType: "Livre",
      opensAttackModal: false,
      weaponType: "any",
    },
  );

  assert.deepEqual(
    resolveStanceManeuver({
      id: "gue_defensor",
      name: "Postura: Defensor",
      benefit: "",
      restriction: "",
      maneuver: "Enquanto estiver nesta postura, você ganha +2 de CA contra ataques corpo a corpo.",
    }),
    {
      activatable: false,
      focusCost: 0,
      actionType: "Livre",
      opensAttackModal: false,
      weaponType: "any",
    },
  );
});

test("canUseStanceManeuver e maneuverActionKey validam foco, ação do turno e incapacitação", () => {
  const { canUseStanceManeuver, maneuverActionKey, buildStanceAttackPreset } = loadTs("utils/stanceManeuver.ts");

  assert.equal(maneuverActionKey("Padrão"), "standard");
  assert.equal(maneuverActionKey("Ação Bônus"), "bonus");
  assert.equal(maneuverActionKey("Reação"), "reaction");
  assert.equal(maneuverActionKey("Livre"), null);

  const bonusConfig = { activatable: true, focusCost: 3, actionType: "Ação Bônus" };
  assert.equal(canUseStanceManeuver(bonusConfig, 4, { standard: true, bonus: true, reaction: true }, false).ok, true);
  assert.equal(canUseStanceManeuver(bonusConfig, 2, { standard: true, bonus: true, reaction: true }, false).ok, false);
  assert.equal(canUseStanceManeuver(bonusConfig, 4, { standard: true, bonus: false, reaction: true }, false).ok, false);
  assert.equal(canUseStanceManeuver(bonusConfig, 4, { standard: true, bonus: true, reaction: true }, true).ok, false);

  const freeConfig = { activatable: true, focusCost: 2, actionType: "Livre" };
  assert.equal(canUseStanceManeuver(freeConfig, 2, { standard: false, bonus: false, reaction: false }, false).ok, true);

  const preset = buildStanceAttackPreset(
    {
      attributes: {
        Força: { name: "Força", value: 16, modifier: 3 },
        Destreza: { name: "Destreza", value: 14, modifier: 2 },
      },
      weapons: {
        melee: { name: "Espada", damage: "1d8", attribute: "Força" },
        ranged: { name: "Pistola", damage: "1d10", attribute: "Destreza" },
      },
    },
    { activatable: true, focusCost: 3, actionType: "Reação", opensAttackModal: true, weaponType: "ranged" },
  );
  assert.deepEqual(preset, { bonus: "+2", damage: "1d10+2" });
});

test("StanceSelector, ActiveTurnInterface, ReactionOverlay e sheet-combat integram manobras ativáveis", () => {
  const selector = fs.readFileSync("components/rpg/StanceSelector.tsx", "utf8");
  const activeTurn = fs.readFileSync("components/session/ActiveTurnInterface.tsx", "utf8");
  const reactionOverlay = fs.readFileSync("components/session/ReactionOverlay.tsx", "utf8");
  const sheetCombat = fs.readFileSync("app/(player)/sheet-combat.tsx", "utf8");

  assert.match(selector, /onUseManeuver/);
  assert.match(selector, /Usar Manobra/);
  assert.match(activeTurn, /onUseManeuver/);
  assert.match(activeTurn, /resolveStanceManeuver|buildStanceAttackPreset/);
  assert.match(reactionOverlay, /resolveStanceManeuver/);
  assert.match(reactionOverlay, /AttackModal/);
  assert.match(sheetCombat, /onUseManeuver/);
});

test("sheet-combat desconta o custo da manobra como variação de Foco", () => {
  const sheetCombat = fs.readFileSync("app/(player)/sheet-combat.tsx", "utf8");
  assert.match(sheetCombat, /updateStat\("focus", -config\.focusCost\)/);
  assert.doesNotMatch(sheetCombat, /updateStat\("focus", character\.stats\.focus\.current/);
});

test("editar equipamento no inventário preserva dano, alcance e demais campos", () => {
  const inventory = fs.readFileSync("app/(player)/inventory.tsx", "utf8");
  assert.match(inventory, /\.\.\.character\.equipment\[selectedSlot\],\s*name: editName/);
});
