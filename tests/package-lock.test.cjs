const { test } = require("node:test");
const assert = require("node:assert/strict");
const lock = require("../package-lock.json");

test("every registry package has complete metadata, including optional platforms", () => {
  const problems = [];
  for (const [location, entry] of Object.entries(lock.packages)) {
    if (!location || entry.link) continue;
    if (
      typeof entry.version !== "string" ||
      !/^\d+\.\d+\.\d+(?:-[\da-z.-]+)?(?:\+[\da-z.-]+)?$/i.test(entry.version)
    ) {
      problems.push(`${location}: missing or invalid version`);
    }
    if (
      typeof entry.resolved !== "string" ||
      !entry.resolved.startsWith("https://registry.npmjs.org/")
    ) {
      problems.push(`${location}: missing npm tarball URL`);
    }
    if (
      typeof entry.integrity !== "string" ||
      !/^sha(?:256|384|512)-[A-Za-z\d+/]+=*$/.test(entry.integrity)
    ) {
      problems.push(`${location}: missing or invalid integrity metadata`);
    }
  }
  assert.deepEqual(
    problems,
    [],
    "Regenerate complete lockfile metadata before running npm ci.",
  );
});

test("noxcturnal native packages retain their parent's exact version on every platform", () => {
  const location = "node_modules/noxcturnal";
  const parent = lock.packages[location];
  assert.ok(parent, "Expo's noxcturnal dependency must be present");
  const dependencies = Object.entries(parent.optionalDependencies);
  assert.equal(dependencies.length, 8);
  for (const [name, version] of dependencies) {
    const entry =
      lock.packages[`${location}/node_modules/${name}`] ||
      lock.packages[`node_modules/${name}`];
    assert.ok(entry, `${name}: missing native package`);
    assert.equal(entry.version, version, name);
    assert.equal(entry.optional, true, name);
    assert.ok(entry.cpu?.length, `${name}: missing CPU restrictions`);
    assert.ok(entry.os?.length, `${name}: missing OS restrictions`);
  }
});
