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

const { motionDuration, clampPercent } = loadTs("utils/motionMath.ts");

test("motionDuration returns 0 when reduced motion is requested", () => {
  assert.equal(motionDuration(120, true), 0);
  assert.equal(motionDuration(240, true), 0);
  assert.equal(motionDuration(0, true), 0);
});

test("motionDuration returns base duration clamped to >= 0 when reduced motion is disabled", () => {
  assert.equal(motionDuration(120, false), 120);
  assert.equal(motionDuration(240, false), 240);
  assert.equal(motionDuration(-50, false), 0);
});

test("clampPercent handles normal range correctly", () => {
  assert.equal(clampPercent(50, 100), 50);
  assert.equal(clampPercent(0, 100), 0);
  assert.equal(clampPercent(100, 100), 100);
  assert.equal(clampPercent(25, 50), 50);
});

test("clampPercent clamps out-of-bound values", () => {
  assert.equal(clampPercent(-10, 100), 0);
  assert.equal(clampPercent(150, 100), 100);
});

test("clampPercent handles edge cases gracefully", () => {
  assert.equal(clampPercent(0, 0), 0);
  assert.equal(clampPercent(10, -5), 0);
  assert.equal(clampPercent(NaN, 100), 0);
  assert.equal(clampPercent(50, NaN), 0);
  assert.equal(clampPercent(Infinity, 100), 0);
  assert.equal(clampPercent(50, Infinity), 0);
});
