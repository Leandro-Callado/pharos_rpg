const assert = require("node:assert/strict");
const { test } = require("node:test");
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

test("playerMembersFromCampaign filtra apenas jogadores e ignora o mestre", () => {
  const { playerMembersFromCampaign } = loadTs("utils/npcVisibility.ts");
  const members = [
    { id: "gm-1", name: "Victor", role: "gm", characterId: null },
    { id: "p-1", name: "Gabriel", role: "player", characterId: null },
    { id: "p-2", name: "Leandro", role: "player", characterId: "char-2" },
  ];
  assert.deepEqual(
    playerMembersFromCampaign(members).map((m) => m.id),
    ["p-1", "p-2"],
  );
  assert.deepEqual(playerMembersFromCampaign(undefined), []);
});

test("normalizeNpcVisibilityPayload, toggleMemberSelection e canSaveNpcVisibility aplicam regras corretas", () => {
  const {
    normalizeNpcVisibilityPayload,
    toggleMemberSelection,
    canSaveNpcVisibility,
  } = loadTs("utils/npcVisibility.ts");

  assert.deepEqual(normalizeNpcVisibilityPayload("selected", ["p-1", "p-1", " ", "p-2"]), ["p-1", "p-2"]);
  assert.deepEqual(normalizeNpcVisibilityPayload("party", ["p-1", "p-2"]), []);
  assert.deepEqual(normalizeNpcVisibilityPayload("gm", ["p-1"]), []);

  assert.deepEqual(toggleMemberSelection(["p-1"], "p-2"), ["p-1", "p-2"]);
  assert.deepEqual(toggleMemberSelection(["p-1", "p-2"], "p-1"), ["p-2"]);

  assert.equal(canSaveNpcVisibility("selected", []), false);
  assert.equal(canSaveNpcVisibility("selected", ["  "]), false);
  assert.equal(canSaveNpcVisibility("selected", ["p-1"]), true);
  assert.equal(canSaveNpcVisibility("party", []), true);
  assert.equal(canSaveNpcVisibility("gm", []), true);
});

test("formatSelectedPlayersLabel resume destinatários para o mestre com fallback seguro", () => {
  const { formatSelectedPlayersLabel } = loadTs("utils/npcVisibility.ts");
  const members = [
    { id: "p-1", name: "Gabriel", role: "player", characterId: null },
    { id: "p-2", name: "Leandro", role: "player", characterId: null },
    { id: "p-3", name: "Luiz", role: "player", characterId: null },
    { id: "p-4", name: "Amom", role: "player", characterId: null },
  ];

  assert.equal(formatSelectedPlayersLabel([], members), "Jogadores específicos");
  assert.equal(formatSelectedPlayersLabel(["p-1"], members), "Para: Gabriel");
  assert.equal(formatSelectedPlayersLabel(["p-1", "p-2"], members), "Para: Gabriel, Leandro");
  assert.equal(
    formatSelectedPlayersLabel(["p-1", "p-2", "p-3", "p-4"], members),
    "Para: Gabriel, Leandro +2",
  );
  assert.equal(formatSelectedPlayersLabel(["saiu-1"], members), "Para: 1 jogador");
  assert.equal(formatSelectedPlayersLabel(["saiu-1", "saiu-2"], members), "Para: 2 jogadores");
});

test("campaignApi envia visibility selected e visibleToMemberIds ao criar e editar NPC", async () => {
  const calls = [];
  const api = loadTs("services/campaignApi.ts").createCampaignApi({
    baseUrl: "https://example.org",
    getAccessToken: () => "tok",
    fetcher: async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        status: 200,
        json: async () => JSON.parse(options.body),
      };
    },
  });

  const created = await api.createNpc("camp-1", {
    name: "Espião",
    attitude: "unknown",
    visibility: "selected",
    visibleToMemberIds: ["p-1"],
  });
  assert.equal(created.visibility, "selected");
  assert.deepEqual(created.visibleToMemberIds, ["p-1"]);
  assert.equal(calls[0].options.method, "POST");

  const updated = await api.updateNpc("camp-1", "npc-1", {
    name: "Espião",
    attitude: "friendly",
    visibility: "selected",
    visibleToMemberIds: ["p-1", "p-2"],
  });
  assert.deepEqual(updated.visibleToMemberIds, ["p-1", "p-2"]);
  assert.equal(calls[1].options.method, "PUT");
});

test("CampaignWorkspace e CampaignNpcList conectam membros, atalho revelar e badge discreto do jogador", () => {
  const workspace = fs.readFileSync("components/campaign/CampaignWorkspace.tsx", "utf8");
  const list = fs.readFileSync("components/campaign/CampaignNpcList.tsx", "utf8");

  assert.match(workspace, /members=\{selected\.members\}/);
  assert.match(list, /Jogadores Específicos/);
  assert.match(list, /canSaveNpcVisibility/);
  assert.match(list, /visibleToMemberIds:\s*\[\]/);
  assert.match(list, /npc\.visibility !== "party"/);
  assert.match(list, /Visível para você/);
});
