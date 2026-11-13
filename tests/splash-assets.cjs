const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

function readPngTopLeftPixel(filePath) {
  const buf = fs.readFileSync(filePath);
  assert.equal(buf.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", `${filePath} must be PNG`);
  const width = buf.readUInt32BE(16);
  const colorType = buf[25];
  if (colorType !== 6) {
    return { width, colorType, alpha: 255 };
  }
  const idatChunks = [];
  let offset = 8;
  while (offset < buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString("ascii");
    if (type === "IDAT") {
      idatChunks.push(buf.subarray(offset + 8, offset + 8 + length));
    }
    offset += 12 + length;
  }
  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const filter = raw[0];
  assert.equal(filter === 0 || filter === 1, true, `unexpected first row filter ${filter}`);
  return {
    width,
    colorType,
    r: raw[1],
    g: raw[2],
    b: raw[3],
    alpha: raw[4],
  };
}

test("splash-icon.png keeps transparent corners", () => {
  const corner = readPngTopLeftPixel("assets/images/splash-icon.png");
  assert.equal(corner.colorType, 6);
  assert.equal(corner.alpha, 0);
});

test("app.json registers withTransparentSplashIcon plugin and aligns splash backgrounds", () => {
  const appJson = JSON.parse(fs.readFileSync("app.json", "utf8"));
  const plugins = appJson.expo.plugins || [];
  assert.ok(plugins.includes("./plugins/withTransparentSplashIcon"));
  const splashEntry = plugins.find((entry) => Array.isArray(entry) && entry[0] === "expo-splash-screen");
  assert.ok(splashEntry);
  assert.equal(splashEntry[1].backgroundColor, "#F0F2F5");
  assert.equal(splashEntry[1].dark.backgroundColor, "#121020");
});

test("generated Android splashscreen_logo assets do not bake an opaque box around the icon", () => {
  const densities = ["mdpi", "hdpi", "xhdpi", "xxhdpi", "xxxhdpi"];
  for (const density of densities) {
    const file = path.join("android/app/src/main/res", `drawable-${density}`, "splashscreen_logo.png");
    if (!fs.existsSync(file)) continue;
    const corner = readPngTopLeftPixel(file);
    assert.equal(corner.colorType, 6, `${file} should be RGBA`);
    assert.equal(corner.alpha, 0, `${file} top-left corner must be transparent (no white box)`);
  }
});
