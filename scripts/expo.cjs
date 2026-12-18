#!/usr/bin/env node
// SDK 55's CLI assumes Simulator.app. Xcode 27 ships DeviceHub.app instead.
// Adapt only this CLI process: no Xcode files, dependencies or global settings are edited.
const fs = require("node:fs");
const path = require("node:path");
const { createRequire } = require("node:module");
const { execFile, execFileSync } = require("node:child_process");
const { promisify } = require("node:util");
const run = promisify(execFile);
const expoRequire = createRequire(require.resolve("expo/package.json"));

function deviceHubPath() {
  if (process.platform !== "darwin") return null;
  const developer =
    process.env.DEVELOPER_DIR ||
    execFileSync("xcode-select", ["-p"], { encoding: "utf8" }).trim();
  if (fs.existsSync(path.join(developer, "Applications/Simulator.app")))
    return null;
  const hub = path.resolve(developer, "../Applications/DeviceHub.app");
  if (!fs.existsSync(hub)) return null;
  const id = execFileSync(
    "/usr/libexec/PlistBuddy",
    ["-c", "Print :CFBundleIdentifier", path.join(hub, "Contents/Info.plist")],
    { encoding: "utf8" },
  ).trim();
  return id === "com.apple.dt.Devices" ? hub : null;
}

function installDeviceHubAdapter(hub) {
  const cliRoot = path.dirname(expoRequire.resolve("@expo/cli/package.json"));
  const cliVersion = require(path.join(cliRoot, "package.json")).version;
  // Remove this compatibility layer after upgrading to a CLI with native Device Hub support.
  if (!cliVersion.startsWith("55."))
    throw new Error(
      `Review the Device Hub adapter for Expo CLI ${cliVersion}, or use the CLI's built-in Xcode 27 support.`,
    );
  const internal = (name) => path.join(cliRoot, "build/src", name);
  const { SimulatorAppPrerequisite } = require(
    internal("start/doctor/apple/SimulatorAppPrerequisite.js"),
  );
  SimulatorAppPrerequisite.prototype.assertImplementation = async function () {
    await run("xcrun", ["simctl", "help"]);
    console.log("› Using Xcode Device Hub (Xcode 27 compatibility).");
  };
  // The singleton memoizes a bound method during module initialization.
  SimulatorAppPrerequisite.instance.resetAssertion();
  const openHub = async () => {
    await run("open", ["-a", hub]);
  };
  const ensureFile = internal(
    "start/platforms/ios/ensureSimulatorAppRunning.js",
  );
  const original = require(ensureFile);
  require.cache[ensureFile].exports = {
    ...original,
    ensureSimulatorAppRunningAsync: openHub,
  };
  const { AppleDeviceManager } = require(
    internal("start/platforms/ios/AppleDeviceManager.js"),
  );
  AppleDeviceManager.prototype.activateWindowAsync = openHub;
}

if (require.main === module) {
  try {
    if (["start", "run:ios"].includes(process.argv[2])) {
      const hub = deviceHubPath();
      if (hub) installDeviceHubAdapter(hub);
    }
    expoRequire("@expo/cli");
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = { deviceHubPath, installDeviceHubAdapter };
