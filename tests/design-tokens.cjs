const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const ts = require('typescript');

// Escopo do teste: qualquer arquivo de UI que declare cor literal.
const UI_SOURCES = ['app', 'components', 'constants', 'context', 'utils'];
const TOKEN_FILE = 'constants/design-tokens.ts';

// Base medida antes da camada de tokens: 441 literais de cor em app/,
// components/, constants/, context/, utils/, sendo 34 dentro de theme.ts.
// A fatia 1 elimina os hex de theme.ts; o teto serve para impedir que
// componentes novos vuelvan a hardcoded cores.
const HEX_BUDGET = 407;

function tokenModule() {
  const source = fs.readFileSync(TOKEN_FILE, 'utf8');
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const module = { exports: {} };
  new Function('module', 'exports', code)(module, module.exports);
  return module.exports;
}

function hexCount(except) {
  let total = 0;
  for (const dir of UI_SOURCES) {
    for (const entry of fs.readdirSync(dir, { recursive: true })) {
      const path = `${dir}/${entry}`;
      if (path === except) continue;
      if (!/\.(ts|tsx)$/.test(path)) continue;
      const matches = fs.readFileSync(path, 'utf8').match(/#[0-9A-Fa-f]{3,6}/g);
      total += matches ? matches.length : 0;
    }
  }
  return total;
}

test('contraste calculado coincide com a fórmula WCAG medida', () => {
  const { contrastRatio } = tokenModule();
  const close = (actual, expected) => Math.abs(actual - expected) < 0.02;
  assert.ok(close(contrastRatio('#2A1F18', '#FFEDDC'), 14.07), 'parchment ink/surface');
  assert.ok(close(contrastRatio('#FFFFFF', '#4E3116'), 11.83), 'white on leather primary');
  assert.ok(close(contrastRatio('#FFFFFF', '#E8B45C'), 1.89), 'white on gold — o caso que falha');
  assert.ok(close(contrastRatio('#e0e0e0', '#e0e0e0'), 1), 'cor consigo mesma');
});

test('cor inválida é rejeitada com o valor problemático na mensagem', () => {
  const { contrastRatio } = tokenModule();
  assert.throws(() => contrastRatio('#GGG', '#FFF'), /cor inválida/i);
  assert.throws(() => contrastRatio('rgb(1,2,3)', '#FFF'), /cor inválida/i);
});

test('as duas paletas têm exatamente as mesmas chaves', () => {
  const { PALETTES } = tokenModule();
  const ids = Object.keys(PALETTES);
  assert.deepEqual(ids, ['mesa', 'grimorio']);
  const keys = Object.keys(PALETTES.mesa.light);
  for (const id of ids) {
    for (const variant of ['light', 'dark']) {
      assert.deepEqual(
        Object.keys(PALETTES[id][variant]),
        keys,
        `${id}/${variant} diverge da estrutura de tokens`
      );
    }
  }
});

test('todo token de texto atinge AA sobre o fundo e a surface', () => {
  const { PALETTES, contrastRatio } = tokenModule();
  for (const [id, pair] of Object.entries(PALETTES)) {
    for (const variant of ['light', 'dark']) {
      const colors = pair[variant];
      const readable = ['text', 'textSecondary', 'error', 'success', 'warning', 'info'];
      for (const token of readable) {
        const surface = colors.surface;
        const ratio = contrastRatio(colors[token], surface);
        assert.ok(
          ratio >= 4.5,
          id + '/' + variant + ' ' + token + ' ' + colors[token] + ' sobre surface = ' + ratio.toFixed(2) + ':1 < 4.5'
        );
      }
      assert.ok(
        contrastRatio(colors.text, colors.background) >= 4.5,
        `${id}/${variant} text sobre background`
      );
      assert.ok(
        contrastRatio(colors.onPrimary, colors.primary) >= 4.5,
        `${id}/${variant} onPrimary sobre primary`
      );
    }
  }
});

test('bordas e fills de destaque atendem o mínimo de 3:1 para não-texto', () => {
  const { PALETTES, contrastRatio } = tokenModule();
  for (const [id, pair] of Object.entries(PALETTES)) {
    for (const variant of ['light', 'dark']) {
      const colors = pair[variant];
      assert.ok(
        contrastRatio(colors.border, colors.surface) >= 3,
        `${id}/${variant} border sobre surface (${contrastRatio(colors.border, colors.surface).toFixed(2)})`
      );
      assert.ok(
        contrastRatio(colors.onAccentFill, colors.accentFill) >= 4.5,
        `${id}/${variant} onAccentFill sobre accentFill`
      );
      assert.ok(
        contrastRatio(colors.hp, colors.surface) >= 3,
        `${id}/${variant} hp sobre surface`
      );
    }
  }
});

test('theme.ts não declara cores: apenas deriva da paleta ativa', () => {
  const source = fs.readFileSync('constants/theme.ts', 'utf8');
  assert.doesNotMatch(source, /#[0-9A-Fa-f]{3,6}/, 'theme.ts ainda tem hex literal');
  assert.match(source, /paletteFor|PALETTES/, 'theme.ts não deriva de design-tokens');
  const { PALETTES, ACTIVE_PALETTE } = tokenModule();
  assert.ok(PALETTES[ACTIVE_PALETTE], `paleta ativa desconhecida: ${ACTIVE_PALETTE}`);
});

test('nenhuma cor hardcoded nova entra na UI', () => {
  const count = hexCount(TOKEN_FILE);
  assert.ok(
    count <= HEX_BUDGET,
    `${count} literais de cor fora de ${TOKEN_FILE} (orçamento ${HEX_BUDGET})`
  );
});

test('o contexto expõe o seletor de paleta sem duplicar valores', () => {
  const context = fs.readFileSync('context/ThemeContext.tsx', 'utf8');
  assert.match(context, /paletteFor\(palette\)/, 'ThemeContext não deriva do seletor de paleta');
  assert.match(context, /setPalette/, 'ThemeContext não expõe setPalette');
  assert.doesNotMatch(context, /#[0-9A-Fa-f]{3,6}/, 'ThemeContext declara cores literais');
});
