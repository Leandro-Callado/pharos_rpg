const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const {
  bumpPatchVersion,
  bumpAndroidVersionCode,
  buildReleaseApkFilename,
  applyReleaseVersionBump,
} = require("../scripts/release-apk.js");

test("bumpPatchVersion increments semantic patch version", () => {
  assert.equal(bumpPatchVersion("1.5.0"), "1.5.1");
  assert.equal(bumpPatchVersion("2.0.9"), "2.0.10");
  assert.throws(() => bumpPatchVersion("invalid"), /semver/i);
  assert.throws(() => bumpPatchVersion("1.5"), /semver/i);
  assert.throws(() => bumpPatchVersion("1.-1.0"), /semver/i);
});

test("bumpAndroidVersionCode increments integer Android versionCode safely", () => {
  assert.equal(bumpAndroidVersionCode(undefined), 2);
  assert.equal(bumpAndroidVersionCode(1), 2);
  assert.equal(bumpAndroidVersionCode(7), 8);
  assert.throws(() => bumpAndroidVersionCode(0), /versionCode/i);
  assert.throws(() => bumpAndroidVersionCode(1.5), /versionCode/i);
});

test("buildReleaseApkFilename formats clean root APK filename", () => {
  assert.equal(
    buildReleaseApkFilename("pharos_rpg_mestre", "1.5.1"),
    "pharos_rpg_mestre-v1.5.1.apk",
  );
  assert.equal(
    buildReleaseApkFilename("Pharos RPG (Mestre)", "1.5.2"),
    "pharos-rpg-mestre-v1.5.2.apk",
  );
});

test("applyReleaseVersionBump bumps expo.version and expo.android.versionCode immutably", () => {
  const original = {
    expo: {
      name: "Pharos RPG (Mestre)",
      slug: "pharos_rpg_mestre",
      version: "1.5.0",
      android: {
        package: "com.yagomaia.pharos_rpg_mestre",
      },
    },
  };
  const updated = applyReleaseVersionBump(original);

  assert.equal(original.expo.version, "1.5.0");
  assert.equal(original.expo.android.versionCode, undefined);
  assert.equal(updated.expo.version, "1.5.1");
  assert.equal(updated.expo.android.versionCode, 2);
  assert.equal(updated.expo.android.package, "com.yagomaia.pharos_rpg_mestre");

  const second = applyReleaseVersionBump(updated);
  assert.equal(second.expo.version, "1.5.2");
  assert.equal(second.expo.android.versionCode, 3);
});

test("gitignore excludes generated root *.apk files and build:release invokes release script", () => {
  const gitignore = fs.readFileSync(".gitignore", "utf8");
  assert.match(gitignore, /^\*\.apk$/m, ".gitignore must exclude root *.apk builds");

  const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
  assert.equal(pkg.scripts["build:release"], "node scripts/release-apk.js");
});
