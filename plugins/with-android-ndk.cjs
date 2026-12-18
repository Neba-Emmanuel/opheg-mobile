const {
  withProjectBuildGradle,
  createRunOncePlugin,
} = require("expo/config-plugins");
const marker = "// OPHEG: use the root NDK for every Android native module";
function withAndroidNdk(config) {
  return withProjectBuildGradle(config, (config) => {
    if (config.modResults.contents.includes(marker)) return config;
    if (config.modResults.language !== "groovy")
      throw new Error(
        "The OPHEG NDK plugin expects the Expo Groovy root build.gradle.",
      );
    config.modResults.contents += `
${marker}
subprojects { subproject ->
  ['com.android.application', 'com.android.library'].each { pluginId ->
    subproject.pluginManager.withPlugin(pluginId) {
      subproject.extensions.getByName('android').ndkVersion = rootProject.ext.ndkVersion
    }
  }
}
`;
    return config;
  });
}
module.exports = createRunOncePlugin(
  withAndroidNdk,
  "opheg-android-ndk",
  "1.0.0",
);
