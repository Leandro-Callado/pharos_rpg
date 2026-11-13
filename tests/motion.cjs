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
  motionDuration,
  clampPercent,
  classifyRollOutcome,
  classifyStatDelta,
  shouldDismissSwipe,
  clampDismissTranslateY,
  shouldTriggerDamageFlash,
} = loadTs("utils/motionMath.ts");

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

test("classifyRollOutcome detects critical and fumble only for d4 or larger", () => {
  assert.equal(classifyRollOutcome(20, 20), "critical");
  assert.equal(classifyRollOutcome(20, 1), "fumble");
  assert.equal(classifyRollOutcome(20, 14), "normal");
  assert.equal(classifyRollOutcome(4, 4), "critical");
  assert.equal(classifyRollOutcome(4, 1), "fumble");
  assert.equal(classifyRollOutcome(2, 2), "normal");
  assert.equal(classifyRollOutcome(2, 1), "normal");
  assert.equal(classifyRollOutcome(0, 0), "normal");
  assert.equal(classifyRollOutcome(NaN, 20), "normal");
  assert.equal(classifyRollOutcome(20, NaN), "normal");
});

test("classifyStatDelta compares previous and next values safely", () => {
  assert.equal(classifyStatDelta(20, 12), "loss");
  assert.equal(classifyStatDelta(12, 20), "gain");
  assert.equal(classifyStatDelta(12, 12), "none");
  assert.equal(classifyStatDelta(NaN, 12), "none");
  assert.equal(classifyStatDelta(12, Infinity), "none");
});

test("shouldDismissSwipe triggers when dragging or flicking upward past threshold", () => {
  assert.equal(shouldDismissSwipe(-45, 0), true);
  assert.equal(shouldDismissSwipe(-36, 0), true);
  assert.equal(shouldDismissSwipe(-10, -500), true);
  assert.equal(shouldDismissSwipe(-10, -100), false);
  assert.equal(shouldDismissSwipe(25, 0), false);
  assert.equal(shouldDismissSwipe(12, -800), false);
  assert.equal(shouldDismissSwipe(NaN, -600), false);
});

test("clampDismissTranslateY resists downward pull and keeps upward drag free", () => {
  assert.equal(clampDismissTranslateY(-50), -50);
  assert.equal(clampDismissTranslateY(0), 0);
  assert.ok(clampDismissTranslateY(40) > 0 && clampDismissTranslateY(40) <= 12);
  assert.equal(clampDismissTranslateY(1000, 12), 12);
  assert.equal(clampDismissTranslateY(NaN), 0);
});

test("shouldTriggerDamageFlash triggers only on damage events targeting the player or their pet", () => {
  assert.equal(
    shouldTriggerDamageFlash({ type: "damage", target_id: "player-1" }, "player-1", "pet-1"),
    true,
  );
  assert.equal(
    shouldTriggerDamageFlash({ type: "damage", target_id: "pet-1" }, "player-1", "pet-1"),
    true,
  );
  assert.equal(
    shouldTriggerDamageFlash({ type: "heal", target_id: "player-1" }, "player-1", "pet-1"),
    false,
  );
  assert.equal(
    shouldTriggerDamageFlash({ type: "damage", target_id: "other-player" }, "player-1", "pet-1"),
    false,
  );
  assert.equal(
    shouldTriggerDamageFlash({ type: "damage", target_id: "" }, "player-1", ""),
    false,
  );
  assert.equal(
    shouldTriggerDamageFlash({ type: "damage", target_id: null }, "player-1", "pet-1"),
    false,
  );
  assert.equal(shouldTriggerDamageFlash(null, "player-1", "pet-1"), false);
});

test("tab layouts bind scene/navigation backgrounds to theme and avoid screen-overlap ghosting", () => {
  const rootLayout = fs.readFileSync("app/_layout.tsx", "utf8");
  assert.match(rootLayout, /NavigationThemeProvider/);
  assert.match(rootLayout, /contentStyle:\s*\{\s*backgroundColor:\s*colors\.background\s*\}/);

  for (const layoutPath of ["app/(player)/_layout.tsx", "app/(gm)/_layout.tsx"]) {
    const source = fs.readFileSync(layoutPath, "utf8");
    assert.match(source, /sceneStyle:\s*\{\s*backgroundColor:\s*colors\.background\s*\}/);
    assert.match(source, /animation:\s*"none"/);
    assert.match(source, /<AnimatedTabIcon\s+focused=\{focused\}\s+color=\{color\}>/);
  }
});
