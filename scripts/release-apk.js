const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

/**
 * Increments the patch component of a `MAJOR.MINOR.PATCH` semver string.
 */
function bumpPatchVersion(version) {
  if (typeof version !== "string" || !/^\d+\.\d+\.\d+$/.test(version.trim())) {
    throw new Error(`Invalid semver version "${version}" (expected MAJOR.MINOR.PATCH)`);
  }
  const [major, minor, patch] = version.trim().split(".").map(Number);
  return `${major}.${minor}.${patch + 1}`;
}

/**
 * Increments Android `versionCode` (defaults to 2 when omitted alongside initial 1).
 */
function bumpAndroidVersionCode(currentCode) {
  if (currentCode === undefined || currentCode === null) {
    return 2;
  }
  if (!Number.isInteger(currentCode) || currentCode < 1) {
    throw new Error(`Invalid Android versionCode "${currentCode}"`);
  }
  return currentCode + 1;
}

/**
 * Formats a clean root-level APK filename from app slug/name and version.
 */
function buildReleaseApkFilename(slugOrName, version) {
  const safeBase = String(slugOrName || "app")
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "-")
    .replace(/^[-_]+|[-_]+$/g, "");
  return `${safeBase || "app"}-v${version}.apk`;
}

/**
 * Produces a new `app.json` payload with bumped `expo.version` and `expo.android.versionCode`.
 */
function applyReleaseVersionBump(appJson, explicitVersion) {
  if (!appJson || !appJson.expo) {
    throw new Error("Invalid app.json payload: missing expo object");
  }
  const nextVersion = explicitVersion
    ? explicitVersion.trim()
    : bumpPatchVersion(appJson.expo.version);
  const nextVersionCode = bumpAndroidVersionCode(appJson.expo.android?.versionCode);
  return {
    ...appJson,
    expo: {
      ...appJson.expo,
      version: nextVersion,
      android: {
        ...(appJson.expo.android || {}),
        versionCode: nextVersionCode,
      },
    },
  };
}

function runCommand(command, args, cwd) {
  const result = spawnSync(command, args, {
    cwd,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`Command failed (${result.status}): ${command} ${args.join(" ")}`);
  }
}

function main() {
  const rootDir = path.resolve(__dirname, "..");
  const appJsonPath = path.join(rootDir, "app.json");
  const originalAppJsonText = fs.readFileSync(appJsonPath, "utf8");
  const parsed = JSON.parse(originalAppJsonText);
  const updated = applyReleaseVersionBump(parsed, process.env.RELEASE_VERSION);
  const nextVersion = updated.expo.version;
  const nextVersionCode = updated.expo.android.versionCode;

  console.log(
    `[build:release] Updating app.json version -> v${nextVersion} (versionCode ${nextVersionCode})`,
  );
  fs.writeFileSync(appJsonPath, `${JSON.stringify(updated, null, 2)}\n`, "utf8");

  try {
    runCommand("pnpm", ["run", "prebuild"], rootDir);
    const androidDir = path.join(rootDir, "android");
    const gradlew = process.platform === "win32" ? "gradlew.bat" : "./gradlew";
    runCommand(gradlew, ["assembleRelease"], androidDir);

    const builtApkPath = path.join(
      androidDir,
      "app",
      "build",
      "outputs",
      "apk",
      "release",
      "app-release.apk",
    );
    if (!fs.existsSync(builtApkPath)) {
      throw new Error(`Release APK not found at ${builtApkPath}`);
    }

    const rootApkName = buildReleaseApkFilename(
      updated.expo.slug || updated.expo.name,
      nextVersion,
    );
    const rootApkPath = path.join(rootDir, rootApkName);
    fs.copyFileSync(builtApkPath, rootApkPath);
    console.log(`[build:release] Copied APK -> ${rootApkPath}`);
  } catch (err) {
    fs.writeFileSync(appJsonPath, originalAppJsonText, "utf8");
    console.error("[build:release] Failed; restored app.json:", err.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  bumpPatchVersion,
  bumpAndroidVersionCode,
  buildReleaseApkFilename,
  applyReleaseVersionBump,
};
