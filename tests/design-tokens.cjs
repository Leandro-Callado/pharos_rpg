const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const ts = require('typescript');

// Escopo do teste: qualquer arquivo de UI que declare cor literal.
const UI_SOURCES = ['app', 'components', 'constants', 'context', 'utils'];
const TOKEN_FILE = 'constants/design-tokens.ts';

// Dívida medida antes da camada de tokens: 441 literais de cor em app/, components/,
// constants/, context/, utils. Cada fatia baixa o teto. 10 medidos em 2026-11-18
// (todos `shadowColor: "#000"` de sombra iOS): AreaAttackModal, spellUtils e os
// últimos `#fff` foram migrados para tokens da paleta.
const HEX_BUDGET = 10;
// Dívida travada, medida em 2026-11-12. Nenhum desses números pode subir.
const WHITE_ON_PRIMARY_BASELINE = 0;
const ALPHA_TINT_BASELINE = 0;
// Camadas translúcidas restantes. 20 são scrims de modal (rgba(0,0,0,0.x)), que o
// design não proíbe: sem eles o modal não deixa ver a mesa atrás. 4 são sombras web
// (rgba dentro de boxShadow) — exceção declarada em docs/IDENTIDADE_VISUAL.md §18.
// Tint de camada e opacity de conteúdo: zero. Estado desabilitado precisa de fill,
// filete e tinta declarados, nunca de alpha.
const SCRIM_BASELINE = 20;
const SHADOW_BASELINE = 4;
const RGBA_LAYER_BASELINE = 0;
const OPACITY_BASELINE = 0;

function tokenModule() {
  const source = fs.readFileSync(TOKEN_FILE, 'utf8');
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const module = { exports: {} };
  new Function('module', 'exports', code)(module, module.exports);
  return module.exports;
}

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
}

function hexCount(except) {
  let total = 0;
  for (const dir of UI_SOURCES) {
    for (const entry of fs.readdirSync(dir, { recursive: true })) {
      const path = `${dir}/${entry}`;
      if (path === except) continue;
      if (!/\.(ts|tsx)$/.test(path)) continue;
      const matches = stripComments(fs.readFileSync(path, 'utf8')).match(/#[0-9A-Fa-f]{3,6}/g);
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
  assert.deepEqual(ids, ['classico', 'mesa', 'grimorio', 'vinho']);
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
// `colors.primary + "15"` eram 41 sites em 2026-11-12; a fatia dos chips (docs/
// IDENTIDADE_VISUAL.md §14) substituiu todos por chipFill/chipText/chipBorder. O
// número está travado em zero: voltar a usar alpha é uma falha, não um ratchet.
// A regex é ampla porque a dívida também aparecia como `getStatusColor(st) + "22"`
// e `"#ff7043" + "60"` — formas que `colors.x + "NN"` não pegava.
function alphaTintCount() {
  let total = 0;
  for (const dir of UI_SOURCES) {
    for (const entry of fs.readdirSync(dir, { recursive: true })) {
      if (!/\.(ts|tsx)$/.test(`${dir}/${entry}`)) continue;
      const source = stripComments(fs.readFileSync(`${dir}/${entry}`, 'utf8'));
      total += (source.match(/[\w)]\s*\+\s"[\da-fA-F]{2}"(?![\da-fA-F])/g) || []).length;
    }
  }
  return total;
}

test('nenhum tint de cor usa alpha', () => {
  const count = alphaTintCount();
  assert.equal(
    count,
    ALPHA_TINT_BASELINE,
    `${count} sites concatenam um suffix alpha; o chip do design é opaco`
  );
});

// O kit declara "Rótulo/valor de HP sobre surface: #231A1A" e usa `hp` para barra
// e ícone. Em grimório escuro hp é 3,25:1 sobre a surface — suficiente para não
// texto (3:1), insuficiente para texto (4,5:1). Então hp nunca é tinta de texto.
// Heurística: toda menção a colors.hp precisa estar na mesma janela de linha de um
// ícone, de uma barra ou de um backgroundColor.
test('hp é cor de barra e ícone, nunca tinta de texto', () => {
  const offenders = [];
  const BAR_OR_ICON = /StatBar|Ionicons|MaterialCommunityIcons|backgroundColor|barFill|miniBarFill|ResourceControl/;
  for (const dir of UI_SOURCES) {
    for (const entry of fs.readdirSync(dir, { recursive: true })) {
      const path = `${dir}/${entry}`;
      if (!/\.(ts|tsx)$/.test(path)) continue;
      const lines = fs.readFileSync(path, 'utf8').split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (!lines[i].includes('colors.hp')) continue;
        const window = lines.slice(Math.max(0, i - 6), i + 1).join('\n');
        if (!BAR_OR_ICON.test(window)) {
          offenders.push(`${path}:${i + 1} → ${lines[i].trim()}`);
        }
      }
    }
  }
  assert.deepEqual(
    offenders,
    [],
    `hp usado como tinta de texto: ${offenders.join(', ')}`
  );
});

// Camadas translúcidas: scrims de modal são legítimos (sem eles não se vê a mesa
// atrás), sombras web são a segunda exceção declarada, e todo outro tint de camada
// é dívida. Travado em 2026-11-12: depois da fatia dos chips, nenhum tint resta.
function layerCounts() {
  let scrim = 0;
  let shadow = 0;
  let layer = 0;
  let opacity = 0;
  for (const dir of UI_SOURCES) {
    for (const entry of fs.readdirSync(dir, { recursive: true })) {
      const path = `${dir}/${entry}`;
      if (!/\.(ts|tsx)$/.test(path)) continue;
      const source = fs.readFileSync(path, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/[^\n]*/g, '');
      for (const line of source.split('\n')) {
        for (const match of line.match(/rgba\([^)]*\)/g) || []) {
          if (/boxShadow|shadowColor/.test(line)) shadow++;
          else if (/rgba\(\s*0,\s*0,\s*0,\s*0\.\d+\s*\)/.test(match)) scrim++;
          else layer++;
        }
        // shadowOpacity é alpha de sombra, não estado de conteúdo: a trava de
        // opacity só vale para opacity de elemento. A regex pega também o ternário
        // `opacity: ready ? 1 : 0.5`, que é como o tema antigo expressava "desabilitado".
        if (/shadowOpacity/.test(line)) continue;
        opacity += (line.match(/opacity:\s*[^,\n}]*?0\.\d+/g) || []).length;
      }
    }
  }
  return { scrim, shadow, layer, opacity };
}

test('as camadas translúcidas não aumentam', () => {
  const { scrim, shadow, layer, opacity } = layerCounts();
  assert.ok(
    scrim <= SCRIM_BASELINE,
    `${scrim} scrims de modal (baseline ${SCRIM_BASELINE})`
  );
  assert.ok(
    shadow <= SHADOW_BASELINE,
    `${shadow} sombras rgba() (baseline ${SHADOW_BASELINE})`
  );
  assert.ok(
    layer <= RGBA_LAYER_BASELINE,
    `${layer} tints de camada rgba() (baseline ${RGBA_LAYER_BASELINE})`
  );
  assert.ok(
    opacity <= OPACITY_BASELINE,
    `${opacity} elementos com opacity < 1 (baseline ${OPACITY_BASELINE})`
  );
});

// `${color}20` era o truque do tema antigo para fazer um tint a partir de um hex
// de 6 dígitos. Nenhuma style pode voltar a isso: o fill do chip é declarado.
test('nenhum fill é montado por sufixo alpha em template literal', () => {
  const offenders = [];
  for (const dir of UI_SOURCES) {
    for (const entry of fs.readdirSync(dir, { recursive: true })) {
      const path = `${dir}/${entry}`;
      if (!/\.(ts|tsx)$/.test(path)) continue;
      const lines = fs.readFileSync(path, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/[^\n]*/g, '')
        .split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (/`[^`]*\$\{[^}]+\}[0-9A-Fa-f]{2}`/.test(lines[i])) offenders.push(`${path}:${i + 1}`);
      }
    }
  }
  assert.deepEqual(offenders, [], `alpha por concatenación de hex: ${offenders.join(', ')}`);
});

// buttonStyle é o contrato dos botões: solid usa o ink declarado do fill, ghost
// usa o chip neutro, disabled usa inputBg + filete + tinta do corpo. Nenhum estado
// é comunicado por opacity.
test('buttonStyle declara ink AA e nunca usa opacity', () => {
  const { PALETTES, contrastRatio, buttonStyle, inkFor } = tokenModule();
  for (const [id, pair] of Object.entries(PALETTES)) {
    for (const variant of ['light', 'dark']) {
      const colors = pair[variant];
      for (const semantic of SEMANTIC_FILLS) {
        const solid = buttonStyle(colors, semantic, 'solid');
        assert.equal(solid.backgroundColor, colors[semantic], `${id}/${variant} ${semantic}: solid não usa o fill da paleta`);
        const ratio = contrastRatio(solid.color, solid.backgroundColor);
        assert.ok(ratio >= 4.5, `${id}/${variant} ${semantic}: ink ${solid.color} sobre ${solid.backgroundColor} = ${ratio.toFixed(2)}:1`);
        const ghost = buttonStyle(colors, semantic, 'ghost');
        assert.equal(ghost.backgroundColor, colors.chipFill, `${id}/${variant} ${semantic}: ghost não usa o chip neutro`);
        assert.ok(
          contrastRatio(ghost.color, ghost.backgroundColor) >= 4.5,
          `${id}/${variant} ${semantic}: ink do ghost ${ghost.color} = ${contrastRatio(ghost.color, ghost.backgroundColor).toFixed(2)}:1`
        );
      }
      const disabled = buttonStyle(colors, 'primary', 'disabled');
      assert.equal(disabled.backgroundColor, colors.inputBg, `${id}/${variant} disabled não usa inputBg`);
      const disabledRatio = contrastRatio(disabled.color, disabled.backgroundColor);
      assert.ok(
        disabledRatio >= 4.5,
        `${id}/${variant} disabled: ink ${disabled.color} sobre ${disabled.backgroundColor} = ${disabledRatio.toFixed(2)}:1`
      );
      assert.ok(disabled.borderWidth === 1, `${id}/${variant} disabled sem filete declarado`);
      // gold, hp e focus não têm ink: nenhum texto pode sentar sobre esses fills.
      for (const semantic of ['gold', 'hp', 'focus']) {
        assert.equal(inkFor(colors, semantic), null, `${id}/${variant} ${semantic} não deveria ter ink declarado`);
        assert.equal(
          buttonStyle(colors, semantic, 'solid').backgroundColor,
          colors.chipFill,
          `${id}/${variant} ${semantic} sem ink deve voltar ao chip, nunca ao fill saturado`
        );
      }
    }
  }
});

// Fill neutro (caixa, chip, estado desabilitado) só admite a tinta do corpo:
// em E escuro, textSecondary dá 4,40:1 sobre inputBg e 3,70:1 sobre chipFill,
// ambos abaixo de AA. `text` passa nas seis paletas.
test('a tinta do corpo é legível sobre todo fill neutro', () => {
  const { PALETTES, contrastRatio } = tokenModule();
  for (const [id, pair] of Object.entries(PALETTES)) {
    for (const variant of ['light', 'dark']) {
      const colors = pair[variant];
      for (const fill of ['inputBg', 'chipFill']) {
        const ratio = contrastRatio(colors.text, colors[fill]);
        assert.ok(
          ratio >= 4.5,
          `${id}/${variant}: ${colors.text} sobre ${fill} (${colors[fill]}) = ${ratio.toFixed(2)}:1`
        );
      }
    }
  }
});

// Nenhum texto pode sentar sobre um fill neutro usando um acento sem ink AA:
// o par fill+tinta tem de ser declarado no mesmo objeto de style.
test('nenhuma tinta semântica usa o fill neutro como fundo', () => {
  const offenders = [];
  const inkRe = /color:\s*colors\.(textSecondary|primary|secondary|error|success|warning|info|gold|hp|focus)\b/;
  for (const dir of UI_SOURCES) {
    for (const entry of fs.readdirSync(dir, { recursive: true })) {
      const path = `${dir}/${entry}`;
      if (!/\.(ts|tsx)$/.test(path)) continue;
      const source = fs.readFileSync(path, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/[^\n]*/g, '');
      for (const match of source.matchAll(/([A-Za-z][A-Za-z0-9]*)\s*:\s*\{([^{}]*)\}/g)) {
        const body = match[2];
        if (/backgroundColor:\s*colors\.(inputBg|chipFill)/.test(body) && inkRe.test(body)) {
          offenders.push(`${path} :: ${match[1]}`);
        }
      }
    }
  }
  assert.deepEqual(offenders, [], `fill neutro com tinta semântica: ${offenders.join(', ')}`);
});

// Style de estado desabilitado tem de declarar o filete — sem ele o fill neutro
// se confunde com a surface e o estado some na tela.
test('todo estado desabilitado declara fill e filete', () => {
  const offenders = [];
  for (const dir of UI_SOURCES) {
    for (const entry of fs.readdirSync(dir, { recursive: true })) {
      const path = `${dir}/${entry}`;
      if (!/\.(ts|tsx)$/.test(path)) continue;
      const source = fs.readFileSync(path, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/[^\n]*/g, '');
      for (const match of source.matchAll(/([A-Za-z][A-Za-z0-9]*(?:Disabled|Locked|Spent|Used))[A-Za-z]*\s*:\s*\{([^{}]*)\}/g)) {
        const body = match[2];
        if (/backgroundColor:\s*colors\.(inputBg|chipFill)/.test(body) && !/borderWidth/.test(body)) {
          offenders.push(`${path} :: ${match[1]}`);
        }
      }
    }
  }
  assert.deepEqual(offenders, [], `estado neutro sem filete declarado: ${offenders.join(', ')}`);
});

// O mestre tem tinta própria: o operador pediu vinho na área do GM. `gmFill` é
// o fill, `onGmFill` a tinta sobre ele e `gmAccent` o acento legível (ícones,
// filetes) sobre a surface. Travas: ink AA, acento AA sobre surface, e o vinho
// distinto de `primary`, `error`, `success` e `warning` — senão o botão do mestre
// se confunde com a ação do jogador ou com um botão de danger.
// Dois fills são "distinguíveis" quando o matiz está afastado ou quando a
// luminância difere o suficiente — mesma regra dos tiles de ação.
function distinct(first, second, contrast) {
  return hueDistance(first, second) >= 30 || contrast(first, second) >= 1.3;
}

test('a tinta do mestre é legível e distinta do jogador e do danger', () => {
  const { PALETTES, contrastRatio, gmButton } = tokenModule();
  for (const [id, pair] of Object.entries(PALETTES)) {
    for (const variant of ['light', 'dark']) {
      const colors = pair[variant];
      const solid = gmButton(colors, 'solid');
      assert.ok(
        contrastRatio(colors.onGmFill, colors.gmFill) >= 4.5,
        `${id}/${variant}: ink ${colors.onGmFill} sobre gmFill ${colors.gmFill} = ${contrastRatio(colors.onGmFill, colors.gmFill).toFixed(2)}:1`
      );
      assert.ok(
        contrastRatio(colors.gmAccent, colors.surface) >= 4.5,
        `${id}/${variant}: acento ${colors.gmAccent} sobre surface ${colors.surface} = ${contrastRatio(colors.gmAccent, colors.surface).toFixed(2)}:1`
      );
      assert.ok(solid.borderColor === colors.gmAccent, `${id}/${variant} botão do mestre sem filete declarado`);
      for (const other of ['primary', 'error', 'success', 'warning']) {
        assert.ok(
          distinct(colors.gmFill, colors[other], contrastRatio),
          `${id}/${variant}: gmFill ${colors.gmFill} confundível com ${other} ${colors[other]}`
        );
      }
      const ghost = gmButton(colors, 'ghost');
      assert.ok(
        contrastRatio(ghost.color, ghost.backgroundColor) >= 4.5,
        `${id}/${variant} botão ghost do mestre ilegível`
      );
    }
  }
});

// O mestre tem fill próprio. `primary` é a ação do jogador; nas telas do GM um
// botão preenchido em primary (periwinkle em E escuro) lê como roxo, e o operador
// pediu vinho na parte do mestre. Ratchet: nenhum arquivo em app/(gm) ou
// components/gm pode pintar um botão com `colors.primary`.
test("a parte do mestre não usa o primary do jogador como preenchimento", () => {
  const offenders = [];
  for (const dir of ['app/(gm)', 'components/gm']) {
    for (const entry of fs.readdirSync(dir, { recursive: true })) {
      const path = `${dir}/${entry}`;
      if (!/\.(ts|tsx)$/.test(path)) continue;
      const src = stripComments(fs.readFileSync(path, 'utf8'));
      if (/backgroundColor:\s*colors\.primary/.test(src) || /buttonStyle\([^)]*"primary"/.test(src)) {
        offenders.push(path);
      }
    }
  }
  assert.deepEqual(offenders, [], `GM usa primary como fill: ${offenders.join(', ')}`);
});

test("CampaignWorkspace (mestre) usa acentos e chips do mestre em vez de primary do jogador", () => {
  const src = stripComments(fs.readFileSync("components/campaign/CampaignWorkspace.tsx", "utf8"));
  assert.doesNotMatch(src, /colors\.primary\b/, "CampaignWorkspace não deve usar colors.primary");
  assert.doesNotMatch(src, /chipFor\(colors,\s*"primary"\)/, "gmChip deve usar chipWith(colors, colors.gmAccent)");
  assert.doesNotMatch(src, /semantic="primary"/, 'ActionButton do mestre deve usar semantic="gm"');
});

// Os três tiles de ação do turno precisam ser distinguíveis por matiz, não por
// luminância: em E escuro `secondary` e `warning` são o mesmo #C98C84, e Bônus e
// Reação saíram indistinguíveis. Por isso cada paleta declara actionStandard,
// actionBonus e actionReaction — e o ink só pode sentar sobre o próprio fill.
function hueOf(hex) {
  const value = hex.slice(1);
  const channel = (i) => parseInt(value.slice(i * 2, i * 2 + 2), 16) / 255;
  const [r, g, b] = [channel(0), channel(1), channel(2)];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return 0;
  const delta = max - min;
  const segment =
    max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  return (segment * 60 + 360) % 360;
}

function hueDistance(first, second) {
  const diff = Math.abs(hueOf(first) - hueOf(second));
  return Math.min(diff, 360 - diff);
}

test('os três tiles de ação têm matizes distintos e ink AA sobre o próprio fill', () => {
  const { PALETTES, contrastRatio, actionStyle } = tokenModule();
  const kinds = ['standard', 'bonus', 'reaction'];
  for (const [id, pair] of Object.entries(PALETTES)) {
    for (const variant of ['light', 'dark']) {
      const colors = pair[variant];
      const fills = kinds.map((kind) => actionStyle(colors, kind, true).backgroundColor);
      for (let i = 0; i < kinds.length; i++) {
        const tile = actionStyle(colors, kinds[i], true);
        const ratio = contrastRatio(tile.color, tile.backgroundColor);
        assert.ok(
          ratio >= 4.5,
          `${id}/${variant} ${kinds[i]}: ink ${tile.color} sobre ${tile.backgroundColor} = ${ratio.toFixed(2)}:1`
        );
        for (let j = i + 1; j < kinds.length; j++) {
          // "Distinguível" = matiz afastado OU diferença clara de luminância.
          // Dois browns da mesma familia (D claro) são legíveis mesmo com matiz
          // próximo; dois hex idênticos nunca são.
          const distinctHue = hueDistance(fills[i], fills[j]) >= 30;
          const distinctLightness = contrastRatio(fills[i], fills[j]) >= 1.3;
          assert.ok(
            distinctHue || distinctLightness,
            `${id}/${variant}: ${kinds[i]} (${fills[i]}) e ${kinds[j]} (${fills[j]}) são indistinguíveis`
          );
        }
      }
      // Gasto: volta ao neutro do kit, nunca ao fill saturado.
      const spent = actionStyle(colors, 'standard', false);
      assert.equal(spent.backgroundColor, colors.inputBg, `${id}/${variant} tile gasto não usa o fill neutro`);
      assert.ok(
        contrastRatio(spent.color, spent.backgroundColor) >= 4.5,
        `${id}/${variant} tile gasto: tinta ilegível`
      );
    }
  }
});

// Chip do kit de componentes: fill neutro opaco, ink e filete semânticos. A
// função resolve o ink por contraste, então nenhum componente precisa de "#fff".
const CHIP_SEMANTICS = [
  'primary',
  'secondary',
  'error',
  'success',
  'warning',
  'info',
  'gold',
  'focus',
  'hp',
  'textSecondary',
];

test('todo chip tem fill opaco, ink ≥ 4.5:1 e filete ≥ 3:1', () => {
  const { PALETTES, contrastRatio, chipFor } = tokenModule();
  for (const [id, pair] of Object.entries(PALETTES)) {
    for (const variant of ['light', 'dark']) {
      const colors = pair[variant];
      assert.match(
        colors.chipFill,
        /^#[0-9A-Fa-f]{6}$/,
        `${id}/${variant} chipFill não é um hex opaco de 6 dígitos`
      );
      for (const semantic of CHIP_SEMANTICS) {
        const chip = chipFor(colors, semantic);
        assert.equal(
          chip.backgroundColor,
          colors.chipFill,
          `${id}/${variant} ${semantic}: chip não usa o fill da paleta`
        );
        const ink = contrastRatio(chip.color, chip.backgroundColor);
        const stroke = contrastRatio(chip.borderColor, colors.surface);
        assert.ok(
          ink >= 4.5,
          `${id}/${variant} ${semantic}: ink ${chip.color} sobre ${chip.backgroundColor} = ${ink.toFixed(2)}:1`
        );
        assert.ok(
          stroke >= 3,
          `${id}/${variant} ${semantic}: filete ${chip.borderColor} sobre surface = ${stroke.toFixed(2)}:1`
        );
      }
    }
  }
});

test('chipFor cai para a tinta do corpo quando o acento não é legível', () => {
  const { PALETTES, contrastRatio, chipFor } = tokenModule();
  // Em E escuro, primary #9A9AF5 sobre chipFill #433F49 dá 4.06:1 — abaixo de AA.
  const dark = PALETTES.vinho.dark;
  const chip = chipFor(dark);
  assert.equal(chip.color, dark.text, 'ink deveria ter caído para text');
  assert.ok(
    contrastRatio(chip.color, dark.chipFill) >= 4.5,
    'fallback de ink precisa ser legível'
  );
});

// O kit não declara "onError/onSuccess", mas declares "opacidade de fill, texto,
// borda e camada: 100 %". Sem ink por fill, o componente volta ao "#fff" — branco
// sobre #F2475E é 3,60:1. Cada paleta declara o ink de cada fill saturado.
const SEMANTIC_FILLS = ['error', 'success', 'warning', 'info', 'secondary'];

function inkToken(fill) {
  return 'on' + fill[0].toUpperCase() + fill.slice(1);
}

test('todo fill semântico tem ink declarado e AA', () => {
  const { PALETTES, contrastRatio } = tokenModule();
  for (const [id, pair] of Object.entries(PALETTES)) {
    for (const variant of ['light', 'dark']) {
      const colors = pair[variant];
      for (const fill of SEMANTIC_FILLS) {
        const ink = colors[inkToken(fill)];
        assert.ok(ink, `${id}/${variant} não declara ${inkToken(fill)}`);
        const ratio = contrastRatio(ink, colors[fill]);
        assert.ok(
          ratio >= 4.5,
          `${id}/${variant} ${inkToken(fill)} ${ink} sobre ${colors[fill]} = ${ratio.toFixed(2)}:1`
        );
      }
    }
  }
});

// El ink do fill é escuro no modo escuro (mesa #0F0F23, grimório #1C1410, vinho
// #231A1A). Um chip neutro só é legível se a tinta do corpo também passa sobre ele;
// `textSecondary` não passa em E escuro (3,70:1), então o ink do chip vem sempre
// de chipWith, nunca de textSecondary.
test('text é legível sobre o fill do chip', () => {
  const { PALETTES, contrastRatio } = tokenModule();
  for (const [id, pair] of Object.entries(PALETTES)) {
    for (const variant of ['light', 'dark']) {
      const colors = pair[variant];
      const ratio = contrastRatio(colors.text, colors.chipFill);
      assert.ok(
        ratio >= 4.5,
        `${id}/${variant} text ${colors.text} sobre chipFill ${colors.chipFill} = ${ratio.toFixed(2)}:1`
      );
    }
  }
});

test('nenhuma style usa textSecondary como tinta de um chip', () => {
  const offenders = [];
  for (const dir of UI_SOURCES) {
    for (const entry of fs.readdirSync(dir, { recursive: true })) {
      const path = `${dir}/${entry}`;
      if (!/\.(ts|tsx)$/.test(path)) continue;
      const source = fs.readFileSync(path, 'utf8');
      for (const match of source.matchAll(/([A-Za-z][A-Za-z0-9]*)\s*:\s*\{([^}]*)\}/g)) {
        if (/backgroundColor:\s*colors\.chipFill/.test(match[2]) && /color:\s*colors\.textSecondary/.test(match[2])) {
          offenders.push(`${path} → ${match[1]}`);
        }
      }
    }
  }
  assert.deepEqual(
    offenders,
    [],
    `chip com tinta textSecondary (3,70:1 em E escuro): ${offenders.join(', ')}`
  );
});

test('nenhum texto branco fica sobre um fill semântico', () => {
  const offenders = [];
  for (const dir of UI_SOURCES) {
    for (const entry of fs.readdirSync(dir, { recursive: true })) {
      const path = `${dir}/${entry}`;
      if (!/\.(ts|tsx)$/.test(path)) continue;
      const lines = fs.readFileSync(path, 'utf8').split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (!/backgroundColor:\s*colors\.(error|success|warning|info|secondary)\b/.test(lines[i])) continue;
        const window = lines.slice(Math.max(0, i - 8), i + 12).join('\n');
        if (/color:\s*["']#[fF]{3,6}["']|color="#[fF]{3,6}"/.test(window)) {
          offenders.push(`${path}:${i + 1}`);
        }
      }
    }
  }
  assert.deepEqual(
    offenders,
    [],
    `texto branco sobre fill semântico (o ink é onX): ${offenders.join(', ')}`
  );
});

// Ouro é ícone e filete. Como texto, #B7861F sobre a surface de A claro dá 3,26:1.
test('ouro nunca é tinta de texto', () => {
  const offenders = [];
  for (const dir of UI_SOURCES) {
    for (const entry of fs.readdirSync(dir, { recursive: true })) {
      const path = `${dir}/${entry}`;
      if (!/\.(ts|tsx)$/.test(path)) continue;
      const lines = fs.readFileSync(path, 'utf8').split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (/^\s*color:\s*colors\.gold\b/.test(lines[i])) offenders.push(`${path}:${i + 1}`);
      }
    }
  }
  assert.deepEqual(offenders, [], `ouro usado como tinta: ${offenders.join(', ')}`);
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

// Literais de texto branco que ainda existem na UI: zerados em 2026-11-18.
const WHITE_TEXT_BASELINE = 0;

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
  ['dark', 'info', '#7FB2E5'],
  ['dark', 'gold', '#E8B45C'],
  ['dark', 'error', '#F0786C'],
  // Chip do kit de componentes: fill neutro opaco + ink e filete do primary.
  ['light', 'chipFill', '#E2DAE1'],
  ['light', 'chipText', '#5A2A6E'],
  ['light', 'chipBorder', '#5A2A6E'],
  ['dark', 'chipFill', '#433F49'],
  ['dark', 'chipText', '#FAF9F5'],
  ['dark', 'chipBorder', '#9A9AF5'],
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

// `colors.primary + "15"` aparecia 13 vezes como fundo de chip, com o texto na
// mesma cor — em E escuro isso dava 4,06:1. Os tints morreram: A e D declararam
// chipFill como o blend de 15 % do primary sobre a surface (hex opaco), e E usa o
// fill do kit. Este teste garante que o token de A/D ainda é a fórmula que o
// componente do design descreve, e que o ink do chip é legível.
function blend(fg, bg, alpha) {
  const channel = (value, index) => parseInt(value.slice(index, index + 2), 16);
  const mix = (index) =>
    Math.round(channel(fg, index) * alpha + channel(bg, index) * (1 - alpha));
  return '#' + [1, 3, 5].map((i) => mix(i).toString(16).padStart(2, '0')).join('');
}

test('chipFill de Clássico, A e D é o blend de 15 % do primary sobre a surface', () => {
  const { PALETTES } = tokenModule();
  for (const id of ['classico', 'mesa', 'grimorio']) {
    for (const variant of ['light', 'dark']) {
      const colors = PALETTES[id][variant];
      assert.equal(
        colors.chipFill.toLowerCase(),
        blend(colors.primary, colors.surface, 0.15),
        `${id}/${variant} chipFill diverge da fórmula do kit`
      );
    }
  }
});

test('ACTIVE_PALETTE padrão é vinho (Vinho de Mesa) quando não sobrescrita por env', () => {
  const tokens = tokenModule();
  if (!process.env.EXPO_PUBLIC_PHAROS_PALETTE) {
    assert.equal(tokens.ACTIVE_PALETTE, 'vinho');
  }
});

test('spellUtils resolve cores AA para círculos e escolas em todas as paletas', () => {
  const tokens = tokenModule();
  const spellSource = fs.readFileSync('utils/spellUtils.ts', 'utf8');
  const compiled = ts.transpileModule(spellSource, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const mod = { exports: {} };
  const fakeRequire = (id) => {
    if (id === '@/constants/design-tokens') return tokens;
    if (id === '@expo/vector-icons') return { Ionicons: 'Ionicons', MaterialCommunityIcons: 'MCI' };
    return {};
  };
  new Function('module', 'exports', 'require', compiled)(mod, mod.exports, fakeRequire);
  const { getCircleTheme, getSchoolTheme } = mod.exports;

  for (const [id, pair] of Object.entries(tokens.PALETTES)) {
    for (const variant of ['light', 'dark']) {
      const palette = pair[variant];
      for (const circle of [1, 2, 3, 4, 5, 99]) {
        const theme = getCircleTheme(circle, palette);
        assert.ok(
          tokens.contrastRatio(theme.text, theme.light) >= 4.5,
          `${id}/${variant} círculo ${circle}: text/light abaixo de 4.5:1`
        );
        assert.ok(
          tokens.contrastRatio(theme.buttonInk, theme.buttonBg) >= 4.5,
          `${id}/${variant} círculo ${circle}: buttonInk/buttonBg abaixo de 4.5:1`
        );
      }
      for (const school of ['Fogo', 'Agua', 'Terra', 'Céu', 'Luz', 'Energia', 'Som', 'Natureza', undefined]) {
        const theme = getSchoolTheme(school, palette);
        assert.ok(
          tokens.contrastRatio(theme.color, theme.backgroundColor) >= 4.5,
          `${id}/${variant} escola ${school}: color/backgroundColor abaixo de 4.5:1`
        );
      }
    }
  }
});

