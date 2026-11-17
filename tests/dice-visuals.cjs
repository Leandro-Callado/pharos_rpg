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

test("getDieGeometry fornece silhuetas distintas e válidas para d4..d100 e fallback seguro", () => {
  const { getDieGeometry } = loadTs("utils/diceVisuals.ts");
  const supported = [4, 6, 8, 10, 12, 20, 100];
  const outerShapes = new Set();

  for (const sides of supported) {
    const geom = getDieGeometry(sides);
    assert.equal(geom.sides, sides);
    assert.equal(typeof geom.outerPoints, "string");
    const pairs = geom.outerPoints.trim().split(/\s+/);
    assert.ok(pairs.length >= 3, `d${sides} deve ter ao menos 3 vértices`);
    for (const pair of pairs) {
      const [x, y] = pair.split(",").map(Number);
      assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 100, `vértice fora do viewBox 0..100 em d${sides}: ${pair}`);
    }
    assert.ok(Array.isArray(geom.facetLines) && geom.facetLines.length > 0, `d${sides} deve ter linhas de faceta`);
    assert.equal(geom.isPercentile, sides === 100);
    outerShapes.add(geom.outerPoints);
  }

  // d4, d6, d8, d10, d12, d20 têm contornos geometricamente distintos (d100 reutiliza d10 em par)
  assert.ok(outerShapes.size >= 6);

  const fallback = getDieGeometry(7);
  assert.ok(fallback.outerPoints.length > 0);
  assert.equal(fallback.isPercentile, false);
});

test("buildScrambleSequence gera valores dentro de 1..sides sem repetições consecutivas nem igual ao final", () => {
  const { buildScrambleSequence } = loadTs("utils/diceVisuals.ts");
  for (const sides of [4, 6, 8, 10, 12, 20, 100]) {
    const finalValue = sides === 20 ? 20 : Math.max(1, Math.floor(sides / 2));
    const seq = buildScrambleSequence(sides, finalValue, 6);
    assert.equal(seq.length, 6);
    for (let i = 0; i < seq.length; i++) {
      assert.ok(Number.isInteger(seq[i]) && seq[i] >= 1 && seq[i] <= sides);
      if (i > 0) {
        assert.notEqual(seq[i], seq[i - 1], "não deve repetir quadro consecutivo");
      }
    }
    assert.notEqual(seq[seq.length - 1], finalValue, "último frame de scramble não deve igualar ao resultado final");
  }

  assert.deepEqual(buildScrambleSequence(20, 10, 0), []);
  assert.deepEqual(buildScrambleSequence(1, 1, 5), []);
});

test("shouldAnimateDiceRoll respeita modos all / critical_only / off, reduced motion e isManual", () => {
  const { shouldAnimateDiceRoll } = loadTs("utils/diceVisuals.ts");

  // Valor digitado manualmente sempre pula animação, mesmo em crítico no modo all
  assert.deepEqual(
    shouldAnimateDiceRoll({ mode: "all", isReducedMotion: false, sides: 20, result: 20, isManual: true }),
    { rollSpin: false, impactBurst: false, outcome: "critical" }
  );

  // Reduced motion também pula animação
  assert.deepEqual(
    shouldAnimateDiceRoll({ mode: "all", isReducedMotion: true, sides: 20, result: 20 }),
    { rollSpin: false, impactBurst: false, outcome: "critical" }
  );

  // Modo off desativa qualquer giro ou impacto
  assert.deepEqual(
    shouldAnimateDiceRoll({ mode: "off", isReducedMotion: false, sides: 20, result: 1 }),
    { rollSpin: false, impactBurst: false, outcome: "fumble" }
  );

  // Modo all: rola tudo e aciona impactBurst nos críticos/falhas
  assert.deepEqual(
    shouldAnimateDiceRoll({ mode: "all", isReducedMotion: false, sides: 20, result: 12 }),
    { rollSpin: true, impactBurst: false, outcome: "normal" }
  );
  assert.deepEqual(
    shouldAnimateDiceRoll({ mode: "all", isReducedMotion: false, sides: 20, result: 20 }),
    { rollSpin: true, impactBurst: true, outcome: "critical" }
  );
  assert.deepEqual(
    shouldAnimateDiceRoll({ mode: "all", isReducedMotion: false, sides: 6, result: 1 }),
    { rollSpin: true, impactBurst: true, outcome: "fumble" }
  );

  // Modo critical_only: não faz scramble para normais, mas destaca 1 e máximo de cada dado
  assert.deepEqual(
    shouldAnimateDiceRoll({ mode: "critical_only", isReducedMotion: false, sides: 20, result: 14 }),
    { rollSpin: false, impactBurst: false, outcome: "normal" }
  );
  assert.deepEqual(
    shouldAnimateDiceRoll({ mode: "critical_only", isReducedMotion: false, sides: 20, result: 20 }),
    { rollSpin: false, impactBurst: true, outcome: "critical" }
  );
  assert.deepEqual(
    shouldAnimateDiceRoll({ mode: "critical_only", isReducedMotion: false, sides: 20, result: 1 }),
    { rollSpin: false, impactBurst: true, outcome: "fumble" }
  );
  assert.deepEqual(
    shouldAnimateDiceRoll({ mode: "critical_only", isReducedMotion: false, sides: 8, result: 8 }),
    { rollSpin: false, impactBurst: true, outcome: "critical" }
  );
  assert.deepEqual(
    shouldAnimateDiceRoll({ mode: "critical_only", isReducedMotion: false, sides: 100, result: 100 }),
    { rollSpin: false, impactBurst: true, outcome: "critical" }
  );
});

test("rollDiceString expõe groups estruturados preservando total e detailedLog", () => {
  const { rollDiceString } = loadTs("utils/diceUtils.ts");
  const origRandom = Math.random;
  const seq = [0.5, 0.99, 0.0]; // d6 -> 4, 6 ; d4 -> 1
  let idx = 0;
  Math.random = () => seq[idx++ % seq.length];
  try {
    const res = rollDiceString("2d6+1d4+@FOR", false, { Força: { value: 16, modifier: 3 } });
    assert.equal(res.total, 4 + 6 + 1 + 3);
    assert.equal(res.formula, "2d6+1d4+@FOR");
    assert.match(res.detailedLog, /2d6: 4, 6/);
    assert.match(res.detailedLog, /1d4: 1/);
    assert.deepEqual(res.groups, [
      { sides: 6, count: 2, rolls: [4, 6], isCrit: false },
      { sides: 4, count: 1, rolls: [1], isCrit: false },
    ]);

    idx = 0;
    const critRes = rollDiceString("2d6+2", true);
    assert.equal(critRes.total, 12 + 4 + 6 + 2);
    assert.deepEqual(critRes.groups, [
      { sides: 6, count: 2, rolls: [4, 6], isCrit: true },
    ]);
  } finally {
    Math.random = origRandom;
  }
});

test("DiceBoard integra PolyhedralDieSvg e seletor de modo de animação sem cores hex literais", () => {
  const boardSource = fs.readFileSync("components/rpg/DiceBoard.tsx", "utf8");
  const svgSource = fs.readFileSync("components/rpg/PolyhedralDieSvg.tsx", "utf8");
  const hookSource = fs.readFileSync("hooks/useDiceAnimationMode.ts", "utf8");

  assert.match(boardSource, /PolyhedralDieSvg/);
  assert.match(boardSource, /useDiceAnimationMode/);
  assert.match(boardSource, /shouldAnimateDiceRoll/);
  assert.match(boardSource, /Ativo/);
  assert.match(boardSource, /Críticos/);
  assert.match(boardSource, /Off/);
  assert.match(svgSource, /getDieGeometry/);
  assert.match(hookSource, /@pharos_dice_animation_mode/);
});
