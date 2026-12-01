const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

// Carrega .ts resolvendo imports "@/..." e relativos entre si.
const cache = {};
function load(rel) {
  const file = path.resolve(rel);
  if (cache[file]) return cache[file].exports;
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const mod = { exports: {} };
  cache[file] = mod;
  const req = (name) => {
    if (name.startsWith("@/")) return load(`${name.slice(2)}.ts`);
    if (name.startsWith(".")) return load(`${path.join(path.dirname(rel), name)}.ts`);
    return {};
  };
  new Function("module", "exports", "require", code)(mod, mod.exports, req);
  return mod.exports;
}

const rules = load("utils/supplyRules.ts");
const { resolveStanceManeuver } = load("utils/stanceManeuver.ts");
const data = [
  load("data/specializationsData.ts"),
  load("data/classData.ts"),
  load("data/skillsData.ts"),
];

function collect(predicate) {
  const found = [];
  const seen = new Set();
  const walk = (node) => {
    if (!node || typeof node !== "object" || seen.has(node)) return;
    seen.add(node);
    if (predicate(node)) found.push(node);
    for (const key of Object.keys(node)) walk(node[key]);
  };
  data.forEach(walk);
  return found;
}

const stances = collect((n) => typeof n.maneuver === "string" && typeof n.name === "string");
const rangedSkills = collect(
  (n) => n.weaponType === "ranged" && typeof n.description === "string" && "cost" in n,
);

test("toda manobra de postura que dispara declara spendsAmmo", () => {
  const undeclared = stances
    .filter((stance) => resolveStanceManeuver(stance).weaponType === "ranged")
    .filter((stance) => stance.maneuverConfig?.spendsAmmo === undefined)
    .map((stance) => stance.name);
  assert.deepEqual(undeclared, []);
});

test("toda habilidade à distância declara spendsAmmo", () => {
  assert.ok(rangedSkills.length > 0);
  for (const skill of rangedSkills) assert.equal(typeof skill.spendsAmmo, "boolean", skill.name);
});

test("manobras gratuitas pelo livro estão marcadas como gratuitas", () => {
  const byId = Object.fromEntries(stances.map((stance) => [stance.id, stance]));
  assert.equal(rules.maneuverUsesAmmo(byId.cor_queima_roupa, resolveStanceManeuver(byId.cor_queima_roupa)), false);
  assert.equal(rules.maneuverUsesAmmo(byId.ati_cacada, resolveStanceManeuver(byId.ati_cacada)), false);
  assert.equal(resolveStanceManeuver(byId.ati_cacada).opensAttackModal, false, "Cercar a Presa não é ataque");
  assert.equal(rules.maneuverUsesAmmo(byId.ati_armadilha_viva, resolveStanceManeuver(byId.ati_armadilha_viva)), true);
});

test("o campo explícito vence o texto", () => {
  const ranged = { opensAttackModal: true, weaponType: "ranged" };
  const text = { maneuver: "Dispara (sem gastar munição)." };
  assert.equal(rules.maneuverUsesAmmo(text, { ...ranged, spendsAmmo: true }), true);
  assert.equal(rules.maneuverUsesAmmo({ maneuver: "Disparo." }, { ...ranged, spendsAmmo: false }), false);
  assert.equal(rules.skillUsesAmmo({ weaponType: "ranged", description: "sem gastar munição", spendsAmmo: true }), true);
  assert.equal(rules.skillUsesAmmo({ weaponType: "melee", description: "Golpe.", spendsAmmo: true }), true);
});

test("sem o campo, fichas antigas continuam deduzindo pelo texto", () => {
  assert.equal(rules.skillUsesAmmo({ weaponType: "ranged", description: "Faça um ataque à distância." }), true);
  assert.equal(rules.skillUsesAmmo({ weaponType: "ranged", description: "Dispara (sem gastar munição)." }), false);
  assert.equal(rules.skillUsesAmmo({ weaponType: "melee", description: "Golpe." }), false);
});
