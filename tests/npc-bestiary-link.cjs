const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const ts = require('typescript');

function apiModule() {
  const source = fs.readFileSync('services/campaignApi.ts', 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const module = { exports: {} };
  new Function('module', 'exports', code)(module, module.exports);
  return module.exports;
}

test('vínculo usa sessão e identificadores codificados, com remoção explícita', async () => {
  const calls = [];
  const fetcher = async (url, options) => {
    calls.push({ url, ...options });
    return { ok: true, status: 200, json: async () => ({ templateId: null }) };
  };
  const api = apiModule().createCampaignApi({ baseUrl: 'https://example.org', getAccessToken: () => 'token', fetcher });
  await api.getNpcBestiaryLink('mesa/1', 'npc/1');
  await api.setNpcBestiaryLink('mesa/1', 'npc/1', 'ficha-1');
  await api.setNpcBestiaryLink('mesa/1', 'npc/1', null);
  assert.equal(calls[0].url, 'https://example.org/campaigns/mesa%2F1/npcs/npc%2F1/bestiary-link');
  assert.equal(calls[1].method, 'PUT');
  assert.deepEqual(JSON.parse(calls[1].body), { templateId: 'ficha-1' });
  assert.deepEqual(JSON.parse(calls[2].body), { templateId: null });
  assert.ok(calls.every(call => call.headers.Authorization === 'Bearer token'));
});

test('vínculo é montado apenas na visão do mestre e não inicia combate', () => {
  const list = fs.readFileSync('components/campaign/CampaignNpcList.tsx', 'utf8');
  const panel = fs.readFileSync('components/campaign/NpcBestiaryLink.tsx', 'utf8');
  assert.match(list, /isGm && renderBestiaryLink/);
  assert.match(list, /combatData: npc\.combatData/);
  assert.match(list, /setCombatData\(npc\.combatData\)/);
  assert.match(panel, /Ficha vinculada indisponível/);
  assert.match(panel, /Cancelar/);
  assert.doesNotMatch(panel, /launchEncounter|onCombat|addCombatant/);
});
