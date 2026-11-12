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
// Base medida antes da camada de tokens: 441 literais de cor em app/, components/,
// constants/, context/, utils/. A fatia 1 eliminou os hex de theme.ts; cada fatia
// seguinte baixa o teto. 371 medido em 2026-11-12, depois de trocar 28 blancos por
// colors.onPrimary e de tokenizar o action tracker do mestre.
const HEX_BUDGET = 371;
// Dívida travada, medida em 2026-11-12. Nenhum desses números pode subir.
const WHITE_ON_PRIMARY_BASELINE = 0;
const ALPHA_TINT_BASELINE = 41;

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

test('todas as paletas têm exatamente as mesmas chaves', () => {
  const { PALETTES } = tokenModule();
  const ids = Object.keys(PALETTES);
  assert.deepEqual(ids, ['mesa', 'grimorio', 'vinho']);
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
      const readable = ['text', 'textSecondary', 'error', 'success', 'warning', 'info', 'secondary'];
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

test('bordas, foco e campos atendem o mínimo para não-texto e texto', () => {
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
      assert.ok(
        contrastRatio(colors.focus, colors.surface) >= 3,
        `${id}/${variant} foco sobre surface (${contrastRatio(colors.focus, colors.surface).toFixed(2)})`
      );
      assert.ok(
        contrastRatio(colors.text, colors.inputBg) >= 4.5,
        `${id}/${variant} texto dentro do campo (${contrastRatio(colors.text, colors.inputBg).toFixed(2)})`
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

// Dívida liquidada em 2026-11-12: eram 28 componentes que usavam `colors.primary`
// como fundo e texto branco literal. Funciona com o roxo atual (7,22:1), mas E usa
// periwinkle #9A9AF5 no modo escuro, onde branco é 2,53:1. A regra agora é absoluta:
// texto sobre primary usa `colors.onPrimary`, nunca um hex.
function whiteOnPrimaryCount() {
  let total = 0;
  for (const dir of UI_SOURCES) {
    for (const entry of fs.readdirSync(dir, { recursive: true })) {
      const path = `${dir}/${entry}`;
      if (!/\.(ts|tsx)$/.test(path)) continue;
      const source = fs.readFileSync(path, 'utf8');
      for (const match of source.matchAll(/backgroundColor:\s*colors\.primary/g)) {
        const window = source.slice(Math.max(0, match.index - 400), match.index + 400);
        if (/color:\s*["']#[fF]{3,6}["']/.test(window)) total += 1;
      }
    }
  }
  return total;
}

test('nenhum texto sobre primary usa branco literal', () => {
  const count = whiteOnPrimaryCount();
  assert.equal(
    count,
    WHITE_ON_PRIMARY_BASELINE,
    `${count} blocos usam texto branco literal sobre primary; use colors.onPrimary (${WHITE_ON_PRIMARY_BASELINE} permitidos)`
  );
});

// O design declara "Opacidade de fill, texto, borda e camada: 100 %". Tints do tipo
// `colors.primary + "15"` são herança do tema antigo: 40 sites em 2026-11-12. A
// fatia dos chips (docs/IDENTIDADE_VISUAL.md §13) substitui cada um por um token
// opaco, e este número só pode descer.
function alphaTintCount() {
  let total = 0;
  for (const dir of UI_SOURCES) {
    for (const entry of fs.readdirSync(dir, { recursive: true })) {
      if (!/\.(ts|tsx)$/.test(`${dir}/${entry}`)) continue;
      const source = fs.readFileSync(`${dir}/${entry}`, 'utf8');
      total += (source.match(/colors\.[a-zA-Z]+ \+ "[0-9]{2}"/g) || []).length;
    }
  }
  return total;
}

test('tints com alpha não aumentam', () => {
  const count = alphaTintCount();
  assert.ok(
    count <= ALPHA_TINT_BASELINE,
    `${count} sites usam tint com alpha (baseline ${ALPHA_TINT_BASELINE}); o design exige 100 % de opacidade`
  );
});

// `border` é o filete do card, não um preenchimento. Um botão ou banner inativo
// que usa a borda como fill recebe texto calculado para primary — em E escuro,
// #231A1A sobre #C98C84 dá 1,75:1. Estado inativo: inputBg + texto em `text`.
test('nenhum botão ou estado desabilitado usa a cor da borda como fill', () => {
  const offenders = [];
  for (const dir of UI_SOURCES) {
    for (const entry of fs.readdirSync(dir, { recursive: true })) {
      const path = `${dir}/${entry}`;
      if (!/\.(ts|tsx)$/.test(path)) continue;
      const source = fs.readFileSync(path, 'utf8');
      for (const match of source.matchAll(/([A-Za-z]*(?:Btn|Button)[A-Za-z]*)\s*:\s*\{([^}]*)\}/g)) {
        if (/backgroundColor:\s*colors\.border/.test(match[2])) {
          offenders.push(`${path} → ${match[1]}`);
        }
      }
    }
  }
  assert.deepEqual(
    offenders,
    [],
    `botões usam colors.border como preenchimento: ${offenders.join(', ')}`
  );
});

// Literais de texto branco que ainda existem na UI: 57 em 2026-11-12, espalhados
// em modals, fichas e telas de campanha. Cada um está sobre um fill que ainda não
// é token (#c62828, #2e7d32, rgba, etc.). O design declara "opacidade 100 %" e ink
// por fill, então cada fatia baixa este número — ele nunca pode subir.
const WHITE_TEXT_BASELINE = 57;

test('a dívida de texto branco literal não aumenta', () => {
  let count = 0;
  for (const dir of UI_SOURCES) {
    for (const entry of fs.readdirSync(dir, { recursive: true })) {
      const path = `${dir}/${entry}`;
      if (!/\.(ts|tsx)$/.test(path)) continue;
      const source = fs.readFileSync(path, 'utf8');
      count += (source.match(/color:\s*["']#[fF]{3,6}["']/g) || []).length;
    }
  }
  assert.ok(
    count <= WHITE_TEXT_BASELINE,
    `${count} textos usam branco literal (baseline ${WHITE_TEXT_BASELINE}); todo fill precisa do ink da paleta`
  );
});

test('o contexto expõe o seletor de paleta sem duplicar valores', () => {
  const context = fs.readFileSync('context/ThemeContext.tsx', 'utf8');
  assert.match(context, /paletteFor\(palette\)/, 'ThemeContext não deriva do seletor de paleta');
  assert.match(context, /setPalette/, 'ThemeContext não expõe setPalette');
  assert.doesNotMatch(context, /#[0-9A-Fa-f]{3,6}/, 'ThemeContext declara cores literais');
});

// Âncoras confirmadas pixel a pixel dos 7 artboards exportados do Figma Make
// (docs/IDENTIDADE_VISUAL.md §11). Se um token divergir de um valor medido no
// design, este teste falha — é a trava entre "o design" e "o código".
const FIGMA_ANCHORS = [
  ['light', 'background', '#FAF9F5'],
  ['light', 'surface', '#F5F1EB'],
  ['light', 'primary', '#5A2A6E'],
  ['light', 'warning', '#8B3F3D'],
  ['light', 'hp', '#A0344A'],
  ['light', 'accentFill', '#5B2829'],
  ['light', 'border', '#6E5D59'],
  ['light', 'success', '#566766'],
  ['light', 'info', '#3A5A86'],
  ['light', 'gold', '#7A5A24'],
  ['light', 'error', '#A0344A'],
  ['dark', 'background', '#292522'],
  ['dark', 'surface', '#342F2B'],
  ['dark', 'primary', '#9A9AF5'],
  ['dark', 'warning', '#C98C84'],
  ['dark', 'accentFill', '#5B2829'],
  ['dark', 'accentStroke', '#C98C84'],
  ['dark', 'cardBorder', '#C98C84'],
  ['dark', 'success', '#7FB6A8'],
  ['dark', 'info', '#9A9AF5'],
  ['dark', 'gold', '#E8B45C'],
  ['dark', 'error', '#F0786C'],
];

test('E — Vinho de Mesa usa exatamente as âncoras medidas do design', () => {
  const { PALETTES } = tokenModule();
  for (const [variant, token, value] of FIGMA_ANCHORS) {
    assert.equal(
      PALETTES.vinho[variant][token],
      value,
      `${variant}.${token} deveria ser ${value} (medido no design), veio ${PALETTES.vinho[variant][token]}`
    );
  }
});

test('os contrastes rotulados nos palette boards são reais', () => {
  const { contrastRatio } = tokenModule();
  const close = (actual, expected) => Math.abs(actual - expected) < 0.02;
  const labeled = [
    ['#5B2829', '#FAF9F5', 11.20, 'banda bordô / papel'],
    ['#532654', '#FAF9F5', 11.24, 'plum / papel'],
    ['#5A2A6E', '#FAF9F5', 10.01, 'roxo de ação / papel'],
    ['#9A9AF5', '#342F2B', 5.24, 'periwinkle / surface escura'],
    ['#8B3F3D', '#FAF9F5', 6.93, 'terracota / papel'],
    ['#C98C84', '#342F2B', 4.77, 'terracota clara / surface escura'],
    ['#A0344A', '#F5F1EB', 6.05, 'HP / creme'],
    ['#E4675B', '#292522', 4.62, 'HP escuro / charcoal'],
    ['#231A1A', '#FAF9F5', 16.15, 'tinta / papel'],
    ['#312624', '#F5F1EB', 13.02, 'corpo / creme'],
    ['#6E5D59', '#EFE6DD', 5.05, 'muted / caixa elevada'],
    ['#EFE6DD', '#231A1A', 13.80, 'caixa elevada / tinta'],
    ['#292522', '#FAF9F5', 14.42, 'charcoal / papel'],
    ['#342F2B', '#FAF9F5', 12.56, 'surface / papel'],
    ['#3B342F', '#FAF9F5', 11.60, 'elevada / papel'],
    ['#566766', '#F5F1EB', 5.29, 'success claro / surface'],
    ['#3A5A86', '#F5F1EB', 6.25, 'info claro / surface'],
    ['#7A5A24', '#F5F1EB', 5.63, 'gold claro / surface'],
    ['#A0344A', '#F5F1EB', 6.05, 'error claro / surface'],
    ['#7FB6A8', '#342F2B', 5.77, 'success escuro / surface'],
    ['#9A9AF5', '#342F2B', 5.24, 'info escuro / surface'],
    ['#E8B45C', '#342F2B', 7.00, 'gold escuro / surface'],
    ['#F0786C', '#342F2B', 4.79, 'error escuro / surface'],
    ['#5A2A6E', '#E2DAE1', 7.71, 'chip claro: texto / fill'],
    ['#FAF9F5', '#433F49', 9.74, 'chip escuro: texto / fill'],
    ['#C98C84', '#5B2829', 4.25, 'filete da banda / banda'],
    ['#231A1A', '#9A9AF5', 6.74, 'onPrimary escuro / primary'],
  ];
  for (const [fg, bg, expected, label] of labeled) {
    assert.ok(
      close(contrastRatio(fg, bg), expected),
      `${label}: design rotula ${expected}:1, fórmula dá ${contrastRatio(fg, bg).toFixed(2)}:1`
    );
  }
});

test('pares invisíveis continuam proibidos e documentados', () => {
  const { INVISIBLE_PAIRS, contrastRatio } = tokenModule();
  assert.ok(INVISIBLE_PAIRS.length >= 5, 'a lista de pares proibidos encolheu');
  for (const [first, second, label] of INVISIBLE_PAIRS) {
    const ratio = contrastRatio(first, second);
    assert.ok(
      ratio < 1.6,
      `${label} (${first}/${second}) calcula ${ratio.toFixed(2)}:1 — se não é mais invisível, a regra deve ser revisada`
    );
  }
});

test('banda estrutural sem contraste contra o fundo sempre ganha filete', () => {
  // #5B2829 sobre #292522 é 1,29:1: o preenchimento da banda é invisível contra
  // o fundo. O design só funciona porque há uma borda entre eles — e essa
  // exigência vale para qualquer paleta, não só para E.
  const { PALETTES, contrastRatio } = tokenModule();
  for (const [id, pair] of Object.entries(PALETTES)) {
    for (const variant of ['light', 'dark']) {
      const colors = pair[variant];
      if (contrastRatio(colors.accentFill, colors.background) >= 3) continue;
      assert.ok(
        contrastRatio(colors.accentStroke, colors.accentFill) >= 3,
        `${id}/${variant}: banda ${colors.accentFill} é ${contrastRatio(colors.accentFill, colors.background).toFixed(2)}:1 contra o fundo e o filete ${colors.accentStroke} dá ${contrastRatio(colors.accentStroke, colors.accentFill).toFixed(2)}:1`
      );
    }
  }
});

// `colors.primary + "15"` aparece 13 vezes como fundo de chips e badges. Quando o
// texto do chip também usa `primary`, o contraste cai — em E escuro dá 4,06:1.
// Regra: tint de primary recebe `text`, nunca `primary`.
function tintOf(hex, background, alpha) {
  const channel = (value, index) => parseInt(value.slice(index, index + 2), 16);
  const mix = (index) =>
    Math.round(channel(hex, index) * alpha + channel(background, index) * (1 - alpha));
  return '#' + [1, 3, 5].map((i) => mix(i).toString(16).padStart(2, '0')).join('');
}

test('tints de primary são legíveis quando usam text (e não primary)', () => {
  const { PALETTES, contrastRatio } = tokenModule();
  for (const [id, pair] of Object.entries(PALETTES)) {
    for (const variant of ['light', 'dark']) {
      const colors = pair[variant];
      const tint = tintOf(colors.primary, colors.surface, 0.2);
      assert.ok(
        contrastRatio(colors.text, tint) >= 4.5,
        `${id}/${variant}: text sobre tint de primary (${tint}) = ${contrastRatio(colors.text, tint).toFixed(2)}:1`
      );
    }
  }
});
