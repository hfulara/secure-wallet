const { withAppBuildGradle } = require('expo/config-plugins');

module.exports = function withR8OptimizedProguard(config) {
  return withAppBuildGradle(config, (modConfig) => {
    const gradle = modConfig.modResults.contents;
    const defaultProguardFile = /getDefaultProguardFile\(["']proguard-android\.txt["']\)/;

    if (/getDefaultProguardFile\(["']proguard-android-optimize\.txt["']\)/.test(gradle)) {
      return modConfig;
    }

    if (!defaultProguardFile.test(gradle)) {
      throw new Error(
        'Could not find the Android default ProGuard file declaration to enable optimized R8 rules.'
      );
    }

    modConfig.modResults.contents = gradle.replace(
      defaultProguardFile,
      'getDefaultProguardFile("proguard-android-optimize.txt")'
    );

    return modConfig;
  });
};
