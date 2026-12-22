const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const {
  translate,
  pluralSource,
  isLanguage,
} = require("../src/i18n/engine.ts");
const french = require("../src/i18n/fr.json");

test("English, French and unknown messages resolve without inherited properties", () => {
  assert.equal(translate("en", french, "Settings"), "Settings");
  assert.equal(translate("fr", french, "Settings"), "Paramètres");
  assert.equal(translate("fr", {}, "__proto__"), "__proto__");
  assert.equal(
    translate("fr", french, "An unknown message"),
    "An unknown message",
  );
  assert.equal(isLanguage("fr"), true);
  assert.equal(isLanguage("en"), true);
  assert.equal(isLanguage("de"), false);
  assert.equal(isLanguage(null), false);
});
test("interpolation preserves authored values and replacement characters", () => {
  const catalog = { "Hello {name}": "Bonjour {name}" };
  assert.equal(
    translate("fr", catalog, "Hello {name}", { name: "$& {other} <Ada> 👩🏾" }),
    "Bonjour $& {other} <Ada> 👩🏾",
  );
  assert.equal(
    translate("en", catalog, "Hello {name}", { name: "Ada" }),
    "Hello Ada",
  );
  assert.equal(translate("fr", catalog, "Hello {name}"), "Bonjour {name}");
});
test("generated app notices match templates, escape punctuation and prefer specificity", () => {
  const catalog = {
    "{thing} saved.": "{thing} enregistré.",
    "Draft {name} saved.": "Brouillon {name} enregistré.",
    "Count ({count})\nready?": "Total ({count})\nprêt ?",
  };
  assert.equal(
    translate("fr", catalog, "Draft $& Ada saved."),
    "Brouillon $& Ada enregistré.",
  );
  assert.equal(
    translate("fr", catalog, "Count (12)\nready?"),
    "Total (12)\nprêt ?",
  );
  assert.equal(
    translate("fr", catalog, "Count [12]\nready?"),
    "Count [12]\nready?",
  );
});
test("French and English plural rules cover zero, one and many", () => {
  assert.equal(pluralSource("fr", "one", "many", 0), "one");
  assert.equal(pluralSource("fr", "one", "many", 1), "one");
  assert.equal(pluralSource("fr", "one", "many", 2), "many");
  assert.equal(pluralSource("en", "one", "many", 0), "many");
  assert.equal(pluralSource("en", "one", "many", 1), "one");
});
test("French catalog preserves all interpolation parameters", () => {
  const params = (value) =>
    [...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  for (const [source, value] of Object.entries(french)) {
    assert.equal(typeof value, "string", source);
    assert.ok(value.trim(), source);
    assert.deepEqual(params(value), params(source), source);
  }
});
test("every explicit UI translation has a French entry", () => {
  const missing = new Set();
  function visit(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) visit(file);
      else if (/\.tsx?$/.test(file)) {
        const ast = ts.createSourceFile(
          file,
          fs.readFileSync(file, "utf8"),
          ts.ScriptTarget.Latest,
          true,
        );
        function node(n) {
          if (
            ts.isCallExpression(n) &&
            ts.isIdentifier(n.expression) &&
            ["t", "tn"].includes(n.expression.text)
          ) {
            for (const argument of n.arguments.slice(
              0,
              n.expression.text === "tn" ? 2 : 1,
            ))
              if (
                ts.isStringLiteralLike(argument) &&
                !Object.hasOwn(french, argument.text)
              )
                missing.add(argument.text);
          }
          ts.forEachChild(n, node);
        }
        node(ast);
      }
    }
  }
  visit(path.join(__dirname, "../src"));
  assert.deepEqual([...missing], []);
});

test("web preference storage is isolated from field records and propagates save failures", async () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const values = new Map([["sample-field-record", "participant notes"]]);
  let fail = false;
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => {
        if (fail) throw new Error("Store unavailable");
        values.set(key, value);
      },
    },
  });
  try {
    const {
      readLanguage,
      writeLanguage,
    } = require("../src/i18n/storage.web.ts");
    assert.equal(await readLanguage(), null);
    await writeLanguage("fr");
    assert.equal(await readLanguage(), "fr");
    fail = true;
    await assert.rejects(writeLanguage("en"), /Store unavailable/);
    assert.equal(await readLanguage(), "fr");
    assert.equal(values.get("sample-field-record"), "participant notes");
  } finally {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else delete globalThis.localStorage;
  }
});
