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

const {
  validateAvatarUrl,
  toPickerDataUri,
  isRemoteHttpUrl,
} = loadTs("utils/avatarImage.ts");

test("validateAvatarUrl trims valid http/https links, allows empty removal, and rejects invalid schemes", () => {
  assert.equal(validateAvatarUrl("  https://example.com/a.jpg  "), "https://example.com/a.jpg");
  assert.equal(validateAvatarUrl("http://localhost:8080/a.png"), "http://localhost:8080/a.png");
  assert.equal(validateAvatarUrl("   "), "");
  assert.equal(validateAvatarUrl("ftp://example.com/a.png"), null);
  assert.equal(validateAvatarUrl("file:///storage/a.jpg"), null);
});

test("toPickerDataUri prefers compressed base64 data URI and falls back to asset uri", () => {
  assert.equal(
    toPickerDataUri({ base64: "abc123", uri: "file:///tmp/a.jpg", mimeType: "image/png" }),
    "data:image/png;base64,abc123",
  );
  assert.equal(
    toPickerDataUri({ base64: "xyz", uri: "file:///tmp/a.jpg" }),
    "data:image/jpeg;base64,xyz",
  );
  assert.equal(
    toPickerDataUri({ uri: "file:///tmp/a.jpg" }),
    "file:///tmp/a.jpg",
  );
  assert.equal(toPickerDataUri({}), "");
});

test("isRemoteHttpUrl detects http/https URLs without matching data URIs", () => {
  assert.equal(isRemoteHttpUrl("https://cdn.example.com/pic.png"), true);
  assert.equal(isRemoteHttpUrl("http://example.com/pic.png"), true);
  assert.equal(isRemoteHttpUrl("data:image/jpeg;base64,abc"), false);
  assert.equal(isRemoteHttpUrl(undefined), false);
});
