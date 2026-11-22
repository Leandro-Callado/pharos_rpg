const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");

test("DiceRoller mantém 2 linhas em celulares e não esmaga D12/D20/D100", () => {
  const src = fs.readFileSync("components/rpg/DiceRoller.tsx", "utf8");

  // Breakpoint de linha única deve ser tablet/desktop (>= 600), nunca 420 (celulares)
  assert.doesNotMatch(src, /containerWidth\s*>=\s*420/);
  assert.match(src, /containerWidth\s*>=\s*600/);

  // Evita conflito de width: "22%" / minWidth: 72 com flex: 1 que esmagava os últimos dados no Android
  assert.doesNotMatch(src, /width:\s*singleRow\s*\?\s*undefined\s*:\s*"22%"/);
  assert.doesNotMatch(src, /minWidth:\s*singleRow\s*\?\s*0\s*:\s*72/);
  assert.match(src, /maxWidth:\s*singleRow\s*\?\s*undefined\s*:\s*"24%"/);
});
