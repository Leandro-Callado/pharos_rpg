const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const ts = require('typescript');

function formatter() {
  const source = fs.readFileSync('utils/bestiarySheetFormat.ts', 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const module = { exports: {} };
  new Function('module', 'exports', code)(module, module.exports);
  return module.exports.formatBestiaryField;
}

test('atributos, posturas e magias viram linhas legíveis, não JSON', () => {
  const format = formatter();
  assert.equal(
    format('attributes', { Força: { name: 'Força', value: 18, modifier: 4 }, Destreza: { value: 10, modifier: -1 } }),
    'Força 18 (+4)\nDestreza 10 (-1)'
  );
  assert.equal(format('attributes', { Vigor: { name: 'Vigor', value: 12, modifier: 1 } }), 'Vigor 12 (+1)');
  assert.equal(format('stances', [{ id: 'feroz', name: 'Feroz', acBonus: 2, benefit: '+2 CA enquanto sangra' }]), 'Feroz — +2 CA enquanto sangra');
  assert.equal(format('skills', [{ name: 'Percepção', description: 'Rastrea pelo olfato' }]), 'Percepção — Rastrea pelo olfato');
  assert.equal(format('spells', [{ name: 'Uivo Terrível', description: 'Assusta aliados próximos' }]), 'Uivo Terrível — Assusta aliados próximos');
  assert.equal(format('feats', [{ id: 'vigor', name: 'Vigoroso', benefit: '+1 PV por nível' }]), 'Vigoroso — +1 PV por nível');
  assert.equal(format('weapons', [{ name: 'Mordida', damage: '2d6' }]), 'Mordida — 2d6');
});

test('fases mostram PV e CA, campos simples continuam texto', () => {
  const format = formatter();
  assert.equal(format('phases', [{ name: 'Fase 2', maxHp: 40, armorClass: 14 }]), 'Fase 2, 40 PV, CA 14');
  assert.equal(format('phases', [{ maxHp: 40 }]), '40 PV');
  assert.equal(format('actions', 'Corre 18m e morde duas vezes.'), 'Corre 18m e morde duas vezes.');
  assert.equal(format('maxHp', 33), '33');
  assert.equal(format('armorClass', 12), '12');
});
test('datas ISO viram "dd/mm/yyyy hh:mm"', () => {
  const format = formatter();
  assert.equal(format('updatedAt', '2026-11-09T21:39:11.481452+00:00'), '09/11/2026 21:39');
  assert.equal(format('createdAt', '2026-11-09T21:39:11.000000+00:00'), '09/11/2026 21:39');
  assert.equal(format('updatedAt', 'data fora do formato'), 'data fora do formato');
});

test('campos vazios ou sem forma conhecida não poluem a ficha', () => {
  const format = formatter();
  assert.equal(format('equipment', []), '');
  assert.equal(format('equipment', null), '');
  assert.equal(format('equipment', undefined), '');
  assert.equal(format('specialization', { count: 3 }), JSON.stringify({ count: 3 }));
});

test('painel usa o formatador, esconde o id e declara alvos de toque de 44px', () => {
  const panel = fs.readFileSync('components/campaign/NpcBestiaryLink.tsx', 'utf8');
  assert.match(panel, /formatBestiaryField\(key, value\)/);
  assert.doesNotMatch(panel, /JSON\.stringify\(value/);
  assert.match(panel, /minHeight: 44/);
  assert.match(panel, /key !== "image" && key !== "id"/);
  assert.match(panel, /updatedAt: "Atualizado em"/);

  for (const file of ['components/campaign/CampaignWorkspace.tsx', 'components/campaign/PlayerCampaignWorkspace.tsx']) {
    const workspace = fs.readFileSync(file, 'utf8');
    assert.match(workspace, /^  iconButton: \{[^}]*minHeight: 44/m);
    assert.match(workspace, /^  button: \{[^}]*minHeight: 44/m);
  }
});
