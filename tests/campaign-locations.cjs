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

test("locationHelpers agrupa regiões/localidades, conta vínculos e resolve nomes com segurança", () => {
  const {
    resolveLocationLabel,
    countLocationLinks,
    parentRegionOptions,
  } = loadTs("utils/locationHelpers.ts");

  const locations = [
    { id: "r1", name: "Costa de Terug", kind: "region", parentId: null },
    { id: "l1", name: "Porto de Bruma", kind: "location", parentId: "r1" },
    { id: "l2", name: "Torre Sombria", kind: "location", parentId: null },
  ];

  assert.equal(resolveLocationLabel("l1", locations), "Porto de Bruma (Costa de Terug)");
  assert.equal(resolveLocationLabel("r1", locations), "Costa de Terug");
  assert.equal(resolveLocationLabel("inexistente", locations), null);
  assert.equal(resolveLocationLabel(null, locations), null);

  assert.deepEqual(
    parentRegionOptions(locations, "r1").map((item) => item.id),
    [],
  );
  assert.deepEqual(
    parentRegionOptions(locations, "l1").map((item) => item.id),
    ["r1"],
  );

  const counts = countLocationLinks("r1", {
    sessions: [{ locationId: "r1" }, { locationId: "l1" }],
    encounters: [{ locationId: "r1" }],
    npcs: [{ locationId: "r1" }, { locationId: null }],
    quests: [],
  });
  assert.deepEqual(counts, { sessions: 1, encounters: 1, npcs: 1, quests: 0, total: 3 });
});

test("campaignApi expõe CRUD de localidades e aceita locationId em sessões, encontros, NPCs e missões", async () => {
  const calls = [];
  const api = loadTs("services/campaignApi.ts").createCampaignApi({
    baseUrl: "https://example.org",
    getAccessToken: () => "tok",
    fetcher: async (url, options) => {
      calls.push({ url, options });
      return {
        ok: true,
        status: options?.method === "DELETE" ? 204 : 200,
        json: async () =>
          options?.method === "GET"
            ? []
            : options?.body
              ? JSON.parse(options.body)
              : {},
      };
    },
  });

  await api.listLocations("camp-1");
  await api.createLocation("camp-1", {
    name: "Costa de Terug",
    kind: "region",
    visibility: "selected",
    visibleToMemberIds: ["p1"],
    image: "https://example.org/mapa.png",
  });
  await api.updateLocation("camp-1", "loc-1", {
    name: "Costa de Terug",
    kind: "region",
    visibility: "party",
  });
  await api.deleteLocation("camp-1", "loc-1");

  assert.equal(calls[0].url, "https://example.org/campaigns/camp-1/locations");
  assert.equal(calls[1].options.method, "POST");
  assert.equal(JSON.parse(calls[1].options.body).image, "https://example.org/mapa.png");
  assert.equal(calls[2].url, "https://example.org/campaigns/camp-1/locations/loc-1");
  assert.equal(calls[2].options.method, "PUT");
  assert.equal(calls[3].options.method, "DELETE");
});

test("Workspaces e listas integram aba de Regiões & Locais, imagens com Lightbox e seletor de localidade", () => {
  const gmWs = fs.readFileSync("components/campaign/CampaignWorkspace.tsx", "utf8");
  const playerWs = fs.readFileSync("components/campaign/PlayerCampaignWorkspace.tsx", "utf8");
  const locationsCmp = fs.readFileSync("components/campaign/CampaignLocations.tsx", "utf8");

  assert.match(gmWs, /CampaignLocations/);
  assert.match(gmWs, /Regiões/);
  assert.match(playerWs, /CampaignLocations/);
  assert.match(playerWs, /Regiões/);
  assert.match(locationsCmp, /ImageLightboxModal/);
  assert.match(locationsCmp, /Jogadores Específicos/);
});
