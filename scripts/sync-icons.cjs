#!/usr/bin/env node
// Refresh only launcher resources in existing native projects. EAS generates
// these through Expo prebuild when the ignored native folders aren't uploaded.
const fs = require("node:fs");
const path = require("node:path");
const { createRequire } = require("node:module");
const { getConfig } = require("expo/config");
const { AndroidConfig, XML } = require("expo/config-plugins");

async function main() {
  const args = process.argv.slice(2);
  const platform = args.length === 0 ? "all" : args[1];
  if (
    (args.length !== 0 && (args.length !== 2 || args[0] !== "--platform")) ||
    !["all", "android", "ios"].includes(platform)
  ) {
    throw new Error("Usage: npm run icons:sync -- --platform android|ios|all");
  }
  const projectRoot = path.resolve(__dirname, "..");
  const expoRequire = createRequire(require.resolve("expo/package.json"));
  const prebuildRoot = path.dirname(
    expoRequire.resolve("@expo/prebuild-config/package.json"),
  );
  const version = require(path.join(prebuildRoot, "package.json")).version;
  // Expo's icon generators are SDK internals; review this adapter on SDK upgrade.
  if (!version.startsWith("55."))
    throw new Error(
      `Review icon generation for Expo prebuild-config ${version}.`,
    );
  const { exp: config } = getConfig(projectRoot);
  for (const source of [
    config.icon,
    config.android?.adaptiveIcon?.foregroundImage,
  ]) {
    if (!source || !fs.existsSync(path.resolve(projectRoot, source))) {
      throw new Error(
        `Missing launcher icon asset: ${source || "not configured"}`,
      );
    }
  }
  if (platform !== "ios") {
    if (fs.existsSync(path.join(projectRoot, "android/app/src/main"))) {
      const { setIconAsync, getAdaptiveIcon, getIcon } = require(
        path.join(prebuildRoot, "build/plugins/icons/withAndroidIcons.js"),
      );
      const adaptive = getAdaptiveIcon(config);
      await setIconAsync(projectRoot, {
        ...adaptive,
        icon: adaptive.foregroundImage || getIcon(config),
        isAdaptive: !!config.android?.adaptiveIcon,
      });
      const colorPath =
        await AndroidConfig.Colors.getProjectColorsXMLPathAsync(projectRoot);
      const xml = await AndroidConfig.Resources.readResourcesXMLAsync({
        path: colorPath,
      });
      AndroidConfig.Colors.assignColorValue(xml, {
        name: "iconBackground",
        value: adaptive.backgroundColor || "#FFFFFF",
      });
      await XML.writeXMLAsync({ path: colorPath, xml });
      console.log(
        "Android launcher icons refreshed (legacy, round and adaptive).",
      );
    } else
      console.log(
        "Android project absent; Expo prebuild will generate its icons.",
      );
  }
  if (platform !== "android") {
    if (fs.existsSync(path.join(projectRoot, "ios"))) {
      const { setIconsAsync } = require(
        path.join(prebuildRoot, "build/plugins/icons/withIosIcons.js"),
      );
      await setIconsAsync(config, projectRoot);
      console.log("iOS AppIcon asset catalog refreshed.");
    } else
      console.log("iOS project absent; Expo prebuild will generate its icons.");
  }
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
