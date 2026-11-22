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

test("tableHelpers parseDiceSides, rollCampaignTable e filterCampaignTables", () => {
  const {
    parseDiceSides,
    rollCampaignTable,
    filterCampaignTables,
  } = loadTs("utils/tableHelpers.ts");

  assert.equal(parseDiceSides("d100"), 100);
  assert.equal(parseDiceSides("1d20"), 20);
  assert.equal(parseDiceSides("d6"), 6);

  const chaosTable = {
    id: "t1",
    title: "Tabela de Caos Arcano",
    kind: "roll",
    category: "Caos Arcano",
    diceFormula: "d100",
    description: "",
    columns: ["Faixa", "Efeito"],
    rows: [
      { id: "r1", min: 1, max: 35, cells: ["01-35", "Brisa fria"] },
      { id: "r2", min: 36, max: 100, cells: ["36-100", "Raio caótico"] },
    ],
  };

  const rolled = rollCampaignTable(chaosTable, 42);
  assert.equal(rolled.roll, 42);
  assert.equal(rolled.rowIndex, 1);
  assert.equal(rolled.row.id, "r2");

  const randomRoll = rollCampaignTable(chaosTable);
  assert.ok(randomRoll.roll >= 1 && randomRoll.roll <= 100);
  assert.ok(randomRoll.rowIndex === 0 || randomRoll.rowIndex === 1);

  const filtered = filterCampaignTables([chaosTable], {
    kind: "roll",
    category: "Caos Arcano",
    search: "raIo",
  });
  assert.equal(filtered.length, 1);
  assert.equal(
    filterCampaignTables([chaosTable], { kind: "reference", category: "all", search: "" }).length,
    0,
  );
});

test("parseTablePaste converte tabelas TSV de expedição/equipamentos e Markdown d100", () => {
  const { parseTablePaste } = loadTs("utils/tableHelpers.ts");

  const routesTsv = [
    "Destino\tTempo\tTransporte\tGuia (Pratas)\tTotal",
    "Pedra Branca (Rota Longa)\t80 dias\t800\tAqituq Nalliq — 500\t1.300",
    "Talras\t112 dias\t1.000 + 500\tSamira Al-Nasir — 600\t2.100",
  ].join("\n");

  const parsedRef = parseTablePaste(routesTsv, "reference");
  assert.deepEqual(parsedRef.columns, [
    "Destino",
    "Tempo",
    "Transporte",
    "Guia (Pratas)",
    "Total",
  ]);
  assert.equal(parsedRef.rows.length, 2);
  assert.equal(parsedRef.rows[1].cells[4], "2.100");

  const chaosMd = [
    "| Faixa | Efeito |",
    "| --- | --- |",
    "| 01-10 | Troca de cor |",
    "| 11-100 | Explosão |",
  ].join("\n");

  const parsedRoll = parseTablePaste(chaosMd, "roll");
  assert.deepEqual(parsedRoll.columns, ["Faixa", "Efeito"]);
  assert.equal(parsedRoll.rows[0].min, 1);
  assert.equal(parsedRoll.rows[0].max, 10);
  assert.equal(parsedRoll.rows[1].min, 11);
  assert.equal(parsedRoll.rows[1].max, 100);
});

test("campaignApi expõe CRUD de tabelas e workspaces integram aba Tabelas", async () => {
  const calls = [];
  const api = loadTs("services/campaignApi.ts").createCampaignApi({
    baseUrl: "https://example.org",
    getAccessToken: () => "tok",
    fetcher: async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        status: options?.method === "DELETE" ? 204 : 200,
        json: async () => [],
      };
    },
  });

  await api.listTables("camp-1");
  await api.createTable("camp-1", {
    title: "Equipamentos",
    kind: "reference",
    columns: ["Equipamento", "Custo"],
    rows: [{ id: "e1", cells: ["Aquam", "700"] }],
    visibility: "party",
  });
  await api.updateTable("camp-1", "t-1", {
    title: "Equipamentos",
    kind: "reference",
    columns: ["Equipamento", "Custo"],
    rows: [],
    visibility: "gm",
  });
  await api.deleteTable("camp-1", "t-1");

  assert.equal(calls[0].url, "https://example.org/campaigns/camp-1/tables");
  assert.equal(calls[1].options.method, "POST");
  assert.equal(calls[2].url, "https://example.org/campaigns/camp-1/tables/t-1");
  assert.equal(calls[3].options.method, "DELETE");

  const gmWs = fs.readFileSync("components/campaign/CampaignWorkspace.tsx", "utf8");
  const playerWs = fs.readFileSync("components/campaign/PlayerCampaignWorkspace.tsx", "utf8");
  const tablesCmp = fs.readFileSync("components/campaign/CampaignTables.tsx", "utf8");

  assert.match(gmWs, /CampaignTables/);
  assert.match(playerWs, /CampaignTables/);
  assert.match(tablesCmp, /rollCampaignTable/);
  assert.match(tablesCmp, /parseTablePaste/);
});
