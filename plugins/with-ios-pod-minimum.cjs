const { withPodfile, createRunOncePlugin } = require("expo/config-plugins");
const marker =
  "# OPHEG: align old dependency targets with React Native iOS minimum";
function withIosPodMinimum(config) {
  return withPodfile(config, (config) => {
    const source = config.modResults.contents;
    if (source.includes(marker)) return config;
    const anchor = /post_install do \|installer\|\r?\n/;
    if (!anchor.test(source))
      throw new Error(
        "Cannot find the CocoaPods post_install hook to set the iOS minimum.",
      );
    config.modResults.contents = source.replace(
      anchor,
      (match) =>
        match +
        `    ${marker}
    minimum_ios = Gem::Version.new(podfile_properties['ios.deploymentTarget'] || min_ios_version_supported)
    installer.pods_project.targets.each do |target|
      target.build_configurations.each do |build_config|
        current = build_config.build_settings['IPHONEOS_DEPLOYMENT_TARGET']
        if current && Gem::Version.correct?(current) && Gem::Version.new(current) < minimum_ios
          build_config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = minimum_ios.to_s
        end
      end
    end
`,
    );
    return config;
  });
}
module.exports = createRunOncePlugin(
  withIosPodMinimum,
  "opheg-ios-pod-minimum",
  "1.0.0",
);
