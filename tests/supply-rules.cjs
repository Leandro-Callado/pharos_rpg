const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

function loadTs(relPath) {
  const source = fs.readFileSync(path.resolve(relPath), "utf8");
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const mod = { exports: {} };
  new Function("module", "exports", "require", code)(mod, mod.exports, () => ({}));
  return mod.exports;
}

const rules = loadTs("utils/supplyRules.ts");

const item = (id, name, quantity, extra = {}) => ({
  id, name, quantity, type: "consumable", weight: 0, ...extra,
});

const character = (backpack, extra = {}) => ({
  stats: { hp: { current: 3, max: 20 }, focus: { current: 1, max: 8 } },
  backpack,
  pet: null,
  ...extra,
});

const pet = (rationsPerRest, waterPerRest) => ({
  id: "p", name: "Fenrir", rationsPerRest, waterPerRest,
});

const quantities = (backpack) =>
  Object.fromEntries(backpack.map((i) => [i.id, i.quantity]));

test("getItemSupply reconhece nomes padrão, inclusive sem acento e no plural", () => {
  for (const [name, kind] of [
    ["Ração", "ration"], ["racoes", "ration"], ["Água", "water"],
    ["Flechas", "arrow"], ["Virote", "bolt"], ["Pólvora", "powder"], [" Balas ", "bullet"],
  ]) {
    assert.equal(rules.getItemSupply(item("1", name, 1)), kind, name);
  }
});

test("getItemSupply não confunde nomes parecidos", () => {
  for (const name of ["Água Benta", "Balaclava", "Poção de Cura", "Arco Longo"]) {
    assert.equal(rules.getItemSupply(item("1", name, 1)), null, name);
  }
});

test("marcação do item prevalece sobre o nome", () => {
  assert.equal(rules.getItemSupply(item("1", "Seta élfica", 1, { supply: "arrow" })), "arrow");
  assert.equal(rules.getItemSupply(item("1", "Flecha", 1, { supply: "none" })), null);
});

test("getWeaponAmmo deduz a munição pelo nome da arma", () => {
  for (const [name, ammo] of [
    ["Arco Longo", "arrow"], ["Besta de Mão", "bolt"], ["Pistola", "firearm"],
    ["Mosquete", "firearm"], ["Bacamarte", "firearm"], ["Duas Pistolas", "firearm"],
    ["Adaga de Arremesso", null], ["Nenhuma", null], ["Barco", null],
  ]) {
    assert.equal(rules.getWeaponAmmo({ name }), ammo, name);
  }
});

test("getWeaponAmmo respeita a escolha manual", () => {
  assert.equal(rules.getWeaponAmmo({ name: "Trovão", ammoType: "firearm" }), "firearm");
  assert.equal(rules.getWeaponAmmo({ name: "Arco Cerimonial", ammoType: "none" }), null);
});

test("spendAmmo gasta flechas somando pilhas e remove a pilha zerada", () => {
  const backpack = [item("a", "Flecha", 1), item("b", "Flechas", 5), item("c", "Corda", 1)];
  const result = rules.spendAmmo(backpack, "arrow", 3);
  assert.equal(result.ok, true);
  assert.deepEqual(quantities(result.backpack), { b: 3, c: 1 });
  assert.equal(backpack[0].quantity, 1, "não altera a mochila original");
});

test("arma de fogo gasta pólvora e bala juntas", () => {
  const result = rules.spendAmmo([item("p", "Pólvora", 2), item("b", "Bala", 2)], "firearm");
  assert.equal(result.ok, true);
  assert.deepEqual(quantities(result.backpack), { p: 1, b: 1 });
});

test("sem um dos componentes nada é gasto e o que falta é informado", () => {
  const backpack = [item("p", "Pólvora", 4)];
  const result = rules.spendAmmo(backpack, "firearm");
  assert.equal(result.ok, false);
  assert.deepEqual(result.missing, { bullet: 1 });
  assert.equal(result.backpack, backpack);
  assert.equal(rules.describeSupplies(result.missing), "1 bala");
});

test("ataque com mais disparos que a munição é recusado por inteiro", () => {
  const result = rules.spendAmmo([item("v", "Virotes", 2)], "bolt", 3);
  assert.equal(result.ok, false);
  assert.deepEqual(result.missing, { bolt: 1 });
});

test("countShots limita pela munição mais escassa", () => {
  const backpack = [item("p", "Pólvora", 5), item("b", "Balas", 2)];
  assert.equal(rules.countShots(backpack, "firearm"), 2);
  assert.equal(rules.countShots(backpack, "arrow"), 0);
});

test("descanso longo com mantimentos consome 1 ração e 1 água e recupera tudo", () => {
  const before = character([item("r", "Ração", 3), item("w", "Água", 2)], { exhausted: true });
  const { character: after, summary } = rules.applyLongRest(before);
  assert.deepEqual(quantities(after.backpack), { r: 2, w: 1 });
  assert.equal(after.stats.hp.current, 20);
  assert.equal(after.stats.focus.current, 8);
  assert.equal(after.exhausted, false);
  assert.equal(summary.rested, true);
});

test("faltando água o personagem fica exausto, não recupera e consome o que há", () => {
  const before = character([item("r", "Ração", 1)]);
  const { character: after, summary } = rules.applyLongRest(before);
  assert.equal(after.exhausted, true);
  assert.deepEqual(after.stats, before.stats);
  assert.deepEqual(after.backpack, []);
  assert.equal(summary.rested, false);
  assert.deepEqual(summary.missing, { water: 1 });
});

test("pet consome a quantidade definida pelo jogador", () => {
  const before = character([item("r", "Ração", 5), item("w", "Água", 5)], { pet: pet(2, 3) });
  const { character: after, summary } = rules.applyLongRest(before);
  assert.deepEqual(quantities(after.backpack), { r: 2, w: 1 });
  assert.equal(after.pet.exhausted, false);
  assert.deepEqual(summary.pet.consumed, { ration: 2, water: 3 });
});

test("pet sem configuração não consome nada", () => {
  const before = character([item("r", "Ração", 1), item("w", "Água", 1)], {
    pet: { id: "p", name: "Golem" },
  });
  const { character: after, summary } = rules.applyLongRest(before);
  assert.deepEqual(after.backpack, []);
  assert.equal(after.pet.exhausted, false);
  assert.equal(summary.pet, null);
});

test("personagem come primeiro; se faltar para o pet, só o pet fica exausto", () => {
  const before = character([item("r", "Ração", 2), item("w", "Água", 2)], { pet: pet(2, 1) });
  const { character: after, summary } = rules.applyLongRest(before);
  assert.equal(after.exhausted, false);
  assert.equal(after.stats.hp.current, 20);
  assert.equal(after.pet.exhausted, true);
  assert.deepEqual(summary.pet.missing, { ration: 1 });
});

test("sanitizeRestAmount aceita apenas inteiros não negativos", () => {
  assert.equal(rules.sanitizeRestAmount("3"), 3);
  assert.equal(rules.sanitizeRestAmount("-2"), 0);
  assert.equal(rules.sanitizeRestAmount(""), 0);
  assert.equal(rules.sanitizeRestAmount("abc"), 0);
  assert.equal(rules.sanitizeRestAmount(undefined), 0);
});

test("manobras à distância gastam munição, salvo exceções do texto", () => {
  const ranged = { opensAttackModal: true, weaponType: "ranged" };
  const uses = (maneuver, config = ranged) =>
    rules.maneuverUsesAmmo({ maneuver }, config);

  assert.equal(uses("Tiro de Supressão. Disparo com pistola."), true);
  assert.equal(uses("O Troco. Dispara (sem gastar munição)."), false);
  assert.equal(uses("Cercar a Presa. Elas não podem Disparar."), false);
  assert.equal(uses("Contra-ataque.", { opensAttackModal: true, weaponType: "melee" }), false);
  assert.equal(uses("Recue.", { opensAttackModal: false, weaponType: "ranged" }), false);
});

test("describeLongRest explica o consumo e a exaustão", () => {
  const ok = rules.applyLongRest(character([item("r", "Ração", 1), item("w", "Água", 1)]));
  assert.equal(
    rules.describeLongRest(ok.summary),
    "PV e Foco recuperados.\nVocê consumiu: 1 ração, 1 água.",
  );
  const bad = rules.applyLongRest(character([], { pet: pet(1, 0) }));
  assert.equal(
    rules.describeLongRest(bad.summary),
    "Faltou 1 ração, 1 água. Você ficou exausto e não recuperou nada.\nFaltou 1 ração para Fenrir, que ficou exausto.",
  );
});

test("mantimentos e munições têm ícone e peso padrão", () => {
  for (const kind of rules.SUPPLY_KINDS) {
    const info = rules.SUPPLY_INFO[kind];
    assert.ok(info.icon, kind);
    assert.ok(info.weight > 0, kind);
  }
  assert.equal(rules.defaultSupplyWeight({ name: "Rações" }), rules.SUPPLY_INFO.ration.weight);
  assert.equal(rules.defaultSupplyWeight({ name: "Seta", supply: "arrow" }), rules.SUPPLY_INFO.arrow.weight);
  assert.equal(rules.defaultSupplyWeight({ name: "Corda" }), null);
  assert.equal(rules.defaultSupplyWeight({ name: "Flecha", supply: "none" }), null);
});

test("formatWeight arredonda e usa vírgula", () => {
  assert.equal(rules.formatWeight(0.05 * 3), "0,15kg");
  assert.equal(rules.formatWeight(2), "2kg");
});

test("munições de fogo e besta usam ícones de época, não modernos", () => {
  const modern = ["pistol", "ammunition", "bullet", "barrel", "crosshairs-gps", "target"];
  const icons = [
    ...Object.values(rules.SUPPLY_INFO).map((info) => info.icon),
    ...Object.values(rules.AMMO_ICON),
    ...Object.values(rules.SHOT_ICON),
  ];
  for (const icon of icons) assert.ok(!modern.includes(icon), icon);
  assert.equal(rules.AMMO_ICON.firearm, "flintlock");
  assert.equal(rules.SUPPLY_INFO.powder.icon, "powder-horn");
  assert.equal(rules.SUPPLY_INFO.bullet.icon, "lead-shot");
});
