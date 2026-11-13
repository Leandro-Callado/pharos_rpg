const test = require("node:test");
const assert = require("node:assert/strict");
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

const {
  parseStoredPalette,
  parseStoredDarkMode,
  resolveEffectiveDarkMode,
} = loadTs("utils/themePreference.ts");

test("parseStoredPalette accepts valid palette ids and falls back otherwise", () => {
  assert.equal(parseStoredPalette("classico", "mesa"), "classico");
  assert.equal(parseStoredPalette("mesa", "vinho"), "mesa");
  assert.equal(parseStoredPalette("grimorio", "mesa"), "grimorio");
  assert.equal(parseStoredPalette("vinho", "mesa"), "vinho");
  assert.equal(parseStoredPalette("desconhecido", "classico"), "classico");
  assert.equal(parseStoredPalette(null, "grimorio"), "grimorio");
  assert.equal(parseStoredPalette(undefined, "mesa"), "mesa");
});

test("parseStoredDarkMode parses explicit light/dark values and ignores invalid ones", () => {
  assert.equal(parseStoredDarkMode("dark"), true);
  assert.equal(parseStoredDarkMode("light"), false);
  assert.equal(parseStoredDarkMode("auto"), null);
  assert.equal(parseStoredDarkMode(null), null);
  assert.equal(parseStoredDarkMode(undefined), null);
});

test("resolveEffectiveDarkMode prioritizes explicit preference over OS scheme", () => {
  assert.equal(resolveEffectiveDarkMode(true, "light"), true);
  assert.equal(resolveEffectiveDarkMode(false, "dark"), false);
  assert.equal(resolveEffectiveDarkMode(null, "dark"), true);
  assert.equal(resolveEffectiveDarkMode(null, "light"), false);
  assert.equal(resolveEffectiveDarkMode(null, null), false);
});

test("resolveEffectiveDarkMode stays light before web hydration finishes to match SSR", () => {
  assert.equal(resolveEffectiveDarkMode(null, "dark", false), false);
  assert.equal(resolveEffectiveDarkMode(true, "dark", false), false);
  assert.equal(resolveEffectiveDarkMode(null, "dark", true), true);
});
