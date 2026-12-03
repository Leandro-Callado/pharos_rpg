const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const loaded = {};
function loadTs(relPath) {
  const file = path.resolve(relPath);
  if (loaded[file]) return loaded[file].exports;
  const source = fs.readFileSync(file, "utf8");
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const mod = { exports: {} };
  loaded[file] = mod;
  // Imports relativos de .ts são carregados de verdade; o resto vira objeto vazio.
  const req = (name) =>
    name.startsWith(".") && fs.existsSync(path.join(path.dirname(file), `${name}.ts`))
      ? loadTs(path.join(path.dirname(file), `${name}.ts`))
      : {};
  new Function("module", "exports", "require", code)(mod, mod.exports, req);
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

const NOW = new Date("2026-12-01T12:00:00Z");

test("descanso longo com mantimentos recupera tudo e reduz 1 nível de Exaustão", () => {
  const before = character([item("r", "Ração", 3), item("w", "Água", 2)], { exhaustionLevel: 2 });
  const { character: after, summary } = rules.applyLongRest(before, { now: NOW });
  assert.deepEqual(quantities(after.backpack), { r: 2, w: 1 });
  assert.equal(after.stats.hp.current, 20);
  assert.equal(after.stats.focus.current, 8);
  assert.equal(after.exhaustionLevel, 1, "reduz só 1 nível por descanso");
  assert.deepEqual(summary.exhaustion, { before: 2, after: 1 });
  assert.equal(after.lastLongRestAt, NOW.toISOString());
  assert.equal(summary.rested, true);
});

test("Exaustão nunca fica negativa", () => {
  const before = character([item("r", "Ração", 1), item("w", "Água", 1)]);
  assert.equal(rules.applyLongRest(before, { now: NOW }).character.exhaustionLevel, 0);
});

test("faltando água o descanso não traz benefício, consome o que há e soma 1 nível", () => {
  const before = character([item("r", "Ração", 1)], { exhaustionLevel: 1, lastLongRestAt: "antes" });
  const { character: after, summary } = rules.applyLongRest(before, { now: NOW });
  assert.equal(after.exhaustionLevel, 2, "só comida: +1 nível");
  assert.equal(after.lastLongRestAt, "antes", "descanso sem benefício não conta para as 24h");
  assert.deepEqual(after.stats, before.stats);
  assert.deepEqual(after.backpack, []);
  assert.equal(summary.rested, false);
  assert.deepEqual(summary.missing, { water: 1 });
});

test("pet consome a quantidade definida pelo jogador", () => {
  const before = character([item("r", "Ração", 5), item("w", "Água", 5)], { pet: pet(2, 3) });
  const { character: after, summary } = rules.applyLongRest(before);
  assert.deepEqual(quantities(after.backpack), { r: 2, w: 1 });
  assert.equal(after.pet.exhaustionLevel, 0);
  assert.deepEqual(summary.pet.consumed, { ration: 2, water: 3 });
});

test("pet sem configuração não consome nada", () => {
  const before = character([item("r", "Ração", 1), item("w", "Água", 1)], {
    pet: { id: "p", name: "Golem" },
  });
  const { character: after, summary } = rules.applyLongRest(before);
  assert.deepEqual(after.backpack, []);
  assert.equal(after.pet.exhaustionLevel, undefined);
  assert.equal(summary.pet, null);
});

test("personagem come primeiro; se faltar para o pet, só ele fica sem se recuperar", () => {
  const before = character([item("r", "Ração", 2), item("w", "Água", 2)], {
    exhaustionLevel: 1,
    pet: { ...pet(2, 1), exhaustionLevel: 2 },
  });
  const { character: after, summary } = rules.applyLongRest(before, { now: NOW });
  assert.equal(after.exhaustionLevel, 0);
  assert.equal(after.stats.hp.current, 20);
  assert.equal(after.pet.exhaustionLevel, 3, "pet só bebeu: +1 nível");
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

test("describeLongRest explica o consumo e a Exaustão", () => {
  const ok = rules.applyLongRest(
    character([item("r", "Ração", 1), item("w", "Água", 1)], { exhaustionLevel: 2 }),
    { now: NOW },
  );
  assert.equal(
    rules.describeLongRest(ok.summary),
    "PV e Foco recuperados. Exaustão: nível 2 → 1.\nVocê consumiu: 1 ração, 1 carga de água.",
  );
  const bad = rules.applyLongRest(character([], { pet: pet(1, 0) }), { now: NOW });
  assert.equal(
    rules.describeLongRest(bad.summary),
    "Faltou 1 ração, 1 carga de água. Sem comer e beber, o descanso não traz benefícios. Exaustão: nível 0 → 2.\nFaltou 1 ração para Fenrir.\nExaustão de Fenrir: nível 0 → 1.",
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

const archer = (arrows) =>
  character([item("a", "Flecha", arrows)], {
    equipment: { rangedWeapon: { name: "Arco Curto", weight: 1 } },
  });

test("dois disparos no mesmo tick enxergam o gasto um do outro", () => {
  const latest = { current: archer(1) };
  const first = rules.spendRangedShots(latest, 1);
  const second = rules.spendRangedShots(latest, 1);
  assert.equal(first.ok, true);
  assert.deepEqual(first.patch.backpack, []);
  assert.equal(second.ok, false, "a segunda chamada não pode confirmar sem munição");
  assert.equal(second.missing, "1 flecha");
  assert.deepEqual(latest.current.backpack, []);
});

test("disparo sem arma que use munição não altera a ficha", () => {
  const before = character([item("a", "Flecha", 3)], {
    equipment: { rangedWeapon: { name: "Adaga de Arremesso", weight: 1 } },
  });
  const latest = { current: before };
  assert.deepEqual(rules.spendRangedShots(latest, 2), { ok: true });
  assert.equal(latest.current, before);
});

test("dois descansos longos no mesmo tick não comem a mesma ração", () => {
  const latest = { current: character([item("r", "Ração", 1), item("w", "Água", 1)]) };
  const first = rules.takeLongRest(latest);
  const second = rules.takeLongRest(latest);
  assert.equal(first.summary.rested, true);
  assert.equal(second.summary.rested, false);
  assert.deepEqual(second.patch.backpack, []);
  assert.equal(latest.current.exhaustionLevel, 2, "o segundo descanso fica sem comida nem água: +2");
});

test("descanso em local confortável com comida e água tira 2 níveis", () => {
  const before = character([item("r", "Ração", 1), item("w", "Água", 1)], { exhaustionLevel: 3 });
  const { character: after, summary } = rules.applyLongRest(before, { comfortable: true, now: NOW });
  assert.equal(after.exhaustionLevel, 1);
  assert.equal(summary.comfortable, true);
});

test("descanso recupera PV e Foco só até os máximos da Exaustão", () => {
  // Nível 5 → 4 (comida e água): PV máximos pela metade; Foco à metade.
  const before = character([item("r", "Ração", 1), item("w", "Água", 1)], { exhaustionLevel: 5 });
  const { character: after } = rules.applyLongRest(before, { now: NOW });
  assert.equal(after.exhaustionLevel, 4);
  assert.deepEqual(after.stats.hp, { current: 10, max: 20 }, "a ficha guarda o máximo base");
  assert.deepEqual(after.stats.focus, { current: 4, max: 8 });
});

test("sem descansar direito, o atual é cortado ao novo máximo", () => {
  const full = character([], { exhaustionLevel: 2 });
  full.stats.focus.current = 6; // máximo do nível 2 para base 8
  const { character: after } = rules.applyLongRest(full, { now: NOW });
  assert.equal(after.exhaustionLevel, 4);
  assert.equal(after.stats.focus.current, 4, "nível 4: Foco à metade");
  assert.equal(after.stats.hp.current, 3, "PV atual 3 já cabe na metade");
});

test("item padrão repetido soma na pilha e mantém o peso dela", () => {
  const backpack = [item("r", "Ração", 2, { weight: 0.5 }), item("c", "Corda", 1)];
  const { backpack: after, mergedInto } = rules.addToBackpack(backpack, item("n", "ração", 3, { weight: 9 }));
  assert.deepEqual(quantities(after), { r: 5, c: 1 });
  assert.equal(after.find((i) => i.id === "r").weight, 0.5);
  assert.equal(mergedInto.id, "r");
  assert.equal(backpack[0].quantity, 2, "não altera a mochila original");
});

test("itens personalizados ou com outro nome entram como item novo", () => {
  const backpack = [item("r", "Ração", 2), item("p", "Poção", 1)];
  assert.equal(rules.addToBackpack(backpack, item("n", "Poção", 1)).backpack.length, 3, "personalizado");
  assert.equal(
    rules.addToBackpack(backpack, item("n", "Ração Élfica", 1, { supply: "ration" })).backpack.length,
    3,
    "mesmo tipo, outro nome",
  );
  assert.equal(rules.addToBackpack(backpack, item("n", "Ração", 1, { supply: "none" })).backpack.length, 3, "não contar");
});

test("a grade de itens padrão cobre todos os tipos, uma vez cada", () => {
  const listed = rules.SUPPLY_GROUPS.flatMap((group) => group.kinds);
  assert.deepEqual([...listed].sort(), [...rules.SUPPLY_KINDS].sort());
});
