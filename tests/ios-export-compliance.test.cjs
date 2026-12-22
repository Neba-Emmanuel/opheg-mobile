const assert = require("node:assert/strict");
const { test } = require("node:test");
const configure = require("../app.config.js");
const { expo } = require("../app.json");
const keys = [
  "IOS_ENCRYPTION_EXPORT_COMPLIANCE_CODE",
  "EAS_BUILD_PLATFORM",
  "EAS_BUILD_PROFILE",
];

function withEnv(values, work) {
  const before = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  try {
    for (const key of keys) {
      if (values[key] === undefined) delete process.env[key];
      else process.env[key] = values[key];
    }
    work();
  } finally {
    for (const key of keys) {
      if (before[key] === undefined) delete process.env[key];
      else process.env[key] = before[key];
    }
  }
}
test("development config omits missing export code and retains encryption", () => {
  withEnv({}, () => {
    const result = configure({ config: expo });
    assert.equal(result.ios.config.usesNonExemptEncryption, true);
    assert.equal(
      Object.hasOwn(result.ios.infoPlist, "ITSEncryptionExportComplianceCode"),
      false,
    );
    assert.deepEqual(result.plugins, expo.plugins);
  });
});
test("production iOS rejects a missing or empty approved code", () => {
  for (const code of [undefined, "", "  "])
    withEnv(
      {
        EAS_BUILD_PLATFORM: "ios",
        EAS_BUILD_PROFILE: "production",
        IOS_ENCRYPTION_EXPORT_COMPLIANCE_CODE: code,
      },
      () =>
        assert.throws(
          () => configure({ config: expo }),
          /requires IOS_ENCRYPTION_EXPORT_COMPLIANCE_CODE/,
        ),
    );
});
test("approved-code wiring produces a plist string without altering identity", () => {
  withEnv(
    {
      EAS_BUILD_PLATFORM: "ios",
      EAS_BUILD_PROFILE: "production",
      IOS_ENCRYPTION_EXPORT_COMPLIANCE_CODE: "  SAMPLE-TEST-CODE  ",
    },
    () => {
      const result = configure({ config: expo });
      assert.equal(
        result.ios.infoPlist.ITSEncryptionExportComplianceCode,
        "SAMPLE-TEST-CODE",
      );
      assert.equal(result.ios.bundleIdentifier, "org.opheg.central");
      assert.deepEqual(result.extra, expo.extra);
    },
  );
});
test("invalid array and placeholder codes are rejected", () => {
  for (const code of ["[]", " {} ", "null", "undefined"])
    withEnv(
      {
        IOS_ENCRYPTION_EXPORT_COMPLIANCE_CODE: code,
      },
      () =>
        assert.throws(
          () => configure({ config: expo }),
          /exact code issued by Apple/,
        ),
    );
  withEnv({}, () =>
    assert.throws(
      () =>
        configure({
          config: {
            ...expo,
            ios: {
              ...expo.ios,
              infoPlist: { ITSEncryptionExportComplianceCode: [] },
            },
          },
        }),
      /exact code issued by Apple/,
    ),
  );
});
test("Android production does not require an Apple compliance code", () => {
  withEnv(
    { EAS_BUILD_PLATFORM: "android", EAS_BUILD_PROFILE: "production" },
    () => {
      assert.deepEqual(configure({ config: expo }).android, expo.android);
    },
  );
});
