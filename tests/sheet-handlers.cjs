// Executa handlers das telas com dependências falsas, para testar comportamento
// em vez de procurar trechos de texto no código.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const cache = new Map();
function load(file) {
  const full = path.resolve(file.endsWith(".ts") ? file : `${file}.ts`);
  if (cache.has(full)) return cache.get(full).exports;
  const mod = { exports: {} };
  cache.set(full, mod);
  const code = ts.transpileModule(fs.readFileSync(full, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const req = (name) => (name.startsWith("@/") ? load(name.slice(2)) : {});
  new Function("require", "module", "exports", code)(req, mod, mod.exports);
  return mod.exports;
}

/** Avalia a declaração `const <name> = ...` de um .tsx com as dependências dadas. */
function handler(file, name, deps) {
  const source = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let node;
  const visit = (current) => {
    if (ts.isVariableDeclaration(current) && current.name.getText(source) === name) node = current.initializer;
    ts.forEachChild(current, visit);
  };
  visit(source);
  assert.ok(node, name);
  const code = ts.transpileModule(`const value = ${node.getText(source)};`, {
    compilerOptions: { target: ts.ScriptTarget.ES2020 },
  }).outputText;
  return new Function(...Object.keys(deps), `${code}; return value;`)(...Object.values(deps));
}

const maneuvers = load("utils/stanceManeuver");
const supply = load("utils/supplyRules");

function useManeuver({ focus, cost, spendOk = true, stance = { name: "Postura", maneuver: "Golpe." }, config = {} }) {
  const calls = { updateStat: [], toggled: [], alerts: [], shots: 0 };
  const fullConfig = { activatable: true, focusCost: cost, actionType: "Ação Bônus", opensAttackModal: false, weaponType: "any", ...config };
  const run = handler("app/(player)/sheet-combat.tsx", "handleUseManeuver", {
    character: {
      stats: { focus: { current: focus, max: 10 } },
      attributes: {},
      equipment: { meleeWeapon: { name: "Espada", damage: "1d8" }, rangedWeapon: { name: "Arco", damage: "1d6" } },
    },
    turnActions: { standard: true, bonus: true, reaction: true },
    canUseStanceManeuver: maneuvers.canUseStanceManeuver,
    maneuverActionKey: maneuvers.maneuverActionKey,
    buildStanceAttackPreset: maneuvers.buildStanceAttackPreset,
    maneuverUsesAmmo: supply.maneuverUsesAmmo,
    trySpendShot: () => { calls.shots += 1; return spendOk; },
    updateStat: (stat, change) => calls.updateStat.push([stat, change]),
    toggleAction: (key) => calls.toggled.push(key),
    showAlert: (...args) => calls.alerts.push(args),
  });
  run(stance, fullConfig);
  return calls;
}

test("manobra da ficha desconta o custo de Foco como variação", () => {
  const calls = useManeuver({ focus: 5, cost: 2 });
  assert.deepEqual(calls.updateStat, [["focus", -2]], "com Foco 5 e custo 2, tira 2 (não soma 3)");
  assert.deepEqual(calls.toggled, ["bonus"]);
});

test("manobra sem Foco suficiente não desconta nada", () => {
  const calls = useManeuver({ focus: 1, cost: 3 });
  assert.deepEqual(calls.updateStat, []);
  assert.equal(calls.alerts[0][0], "Manobra Indisponível");
});

test("manobra de disparo sem munição não gasta Foco nem ação", () => {
  const calls = useManeuver({
    focus: 5,
    cost: 2,
    spendOk: false,
    config: { opensAttackModal: true, weaponType: "ranged", spendsAmmo: true },
  });
  assert.equal(calls.shots, 1);
  assert.deepEqual(calls.updateStat, []);
  assert.deepEqual(calls.toggled, []);
});

function saveEquipment(slot, existing, form) {
  const saved = [];
  const run = handler("app/(player)/inventory.tsx", "saveEquipment", {
    selectedSlot: slot,
    character: { equipment: { [slot]: existing } },
    editName: form.name,
    editStats: form.stats ?? "",
    editDefense: form.defense ?? "0",
    editDesc: form.description ?? "",
    editWeight: form.weight ?? "0",
    editImage: form.image ?? "",
    editAmmo: form.ammoType,
    updateEquipment: (s, item) => saved.push([s, item]),
    setEquipModalVisible() {},
  });
  run();
  return saved;
}

test("editar arma à distância preserva dano, tipo de dano e alcance", () => {
  const bow = { name: "Arco Curto", damage: "1d6", damageType: "Perfurante", range: "24m", weight: 1, stats: "" };
  const [[slot, item]] = saveEquipment("rangedWeapon", bow, { name: "Arco Élfico", weight: "1.5", ammoType: "arrow" });
  assert.equal(slot, "rangedWeapon");
  assert.equal(item.name, "Arco Élfico");
  assert.equal(item.weight, 1.5);
  assert.equal(item.ammoType, "arrow");
  assert.equal(item.damage, "1d6");
  assert.equal(item.damageType, "Perfurante");
  assert.equal(item.range, "24m", "sem alcance a arma vira corpo a corpo e usa Força");
});

test("tipo de munição só fica na arma à distância", () => {
  const [[, item]] = saveEquipment("meleeWeapon", { name: "Espada", damage: "1d8", weight: 1 }, { name: "Espada", ammoType: "arrow" });
  assert.equal(item.ammoType, undefined);
  assert.equal(item.damage, "1d8");
});
