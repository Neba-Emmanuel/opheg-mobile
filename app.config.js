// Keep shared configuration in app.json. Apple issues this code for the app's
// approved encryption documentation; it must not be guessed or replaced by [].
module.exports = ({ config }) => {
  const ios = config.ios || {};
  const infoPlist = { ...ios.infoPlist };
  const supplied = process.env.IOS_ENCRYPTION_EXPORT_COMPLIANCE_CODE;
  const code =
    supplied === undefined
      ? infoPlist.ITSEncryptionExportComplianceCode
      : supplied.trim();
  const hasCode = code !== undefined && code !== "";

  if (
    hasCode &&
    (typeof code !== "string" ||
      ["[]", "{}", "null", "undefined"].includes(code.trim().toLowerCase()) ||
      !code.trim())
  ) {
    throw new Error(
      "IOS_ENCRYPTION_EXPORT_COMPLIANCE_CODE must contain the exact code issued by Apple, as a string.",
    );
  }

  const productionIos =
    process.env.EAS_BUILD_PLATFORM === "ios" &&
    process.env.EAS_BUILD_PROFILE === "production";
  if (
    productionIos &&
    ios.config?.usesNonExemptEncryption === true &&
    !hasCode
  ) {
    throw new Error(
      "Production iOS build requires IOS_ENCRYPTION_EXPORT_COMPLIANCE_CODE from this app's approved App Store Connect encryption documentation.",
    );
  }

  if (hasCode) infoPlist.ITSEncryptionExportComplianceCode = code.trim();
  else delete infoPlist.ITSEncryptionExportComplianceCode;

  return { ...config, ios: { ...ios, infoPlist } };
};
