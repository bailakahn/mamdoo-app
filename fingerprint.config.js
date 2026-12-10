const { SourceSkips } = require("@expo/fingerprint");

// The native fingerprint ignores the app version (store builds are told apart by
// it already) and the config "extra" section, which carries the over-the-air
// criticalIndex (read from ota/critical.json): bumping it must not look like a
// native change.
/** @type {import('@expo/fingerprint').Config} */
module.exports = {
  ignorePaths: ["ota/**"],
  sourceSkips:
    SourceSkips.PackageJsonAndroidAndIosScriptsIfNotContainRun |
    SourceSkips.ExpoConfigVersions |
    SourceSkips.ExpoConfigExtraSection,
};
