const {
  withInfoPlist,
  withAndroidManifest,
  AndroidConfig,
} = require("expo/config-plugins");

const ANDROID_PERMISSIONS = [
  "android.permission.ACCESS_NETWORK_STATE",
  "android.permission.ACCESS_WIFI_STATE",
  "android.permission.FOREGROUND_SERVICE",
  "android.permission.FOREGROUND_SERVICE_DATA_SYNC",
  "android.permission.POST_NOTIFICATIONS",
  "android.permission.WAKE_LOCK",
];

const SERVICE_NAME = "expo.modules.mjlumtvdisplay.MjlumTvForegroundService";

/**
 * Configures native iOS and Android settings for MJLum wireless TV display:
 * - iOS: external noninteractive AirPlay scene delegate, Spotify query scheme, LAN usage text.
 * - Android: LAN/foreground-service permissions and MjlumTvForegroundService declaration.
 */
function withTvDisplay(config) {
  config = withInfoPlist(config, (cfg) => {
    const plist = cfg.modResults;

    // Preserve existing scene manifest and add external noninteractive AirPlay scene role.
    const existingManifest = plist.UIApplicationSceneManifest || {};
    const existingConfigs = existingManifest.UISceneConfigurations || {};
    const roleKey = "UIWindowSceneSessionRoleExternalDisplayNonInteractive";
    const existingRole = Array.isArray(existingConfigs[roleKey])
      ? existingConfigs[roleKey]
      : [];
    const hasDelegate = existingRole.some(
      (item) => item && item.UISceneDelegateClassName === "MjlumExternalDisplaySceneDelegate",
    );
    if (!hasDelegate) {
      existingRole.push({
        UISceneConfigurationName: "External NonInteractive Display",
        UISceneDelegateClassName: "MjlumExternalDisplaySceneDelegate",
      });
    }
    plist.UIApplicationSceneManifest = {
      ...existingManifest,
      UIApplicationSupportsMultipleScenes: true,
      UISceneConfigurations: {
        ...existingConfigs,
        [roleKey]: existingRole,
      },
    };

    const existingQueries = Array.isArray(plist.LSApplicationQueriesSchemes)
      ? plist.LSApplicationQueriesSchemes
      : [];
    if (!existingQueries.includes("spotify")) {
      existingQueries.push("spotify");
    }
    plist.LSApplicationQueriesSchemes = existingQueries;

    if (!plist.NSLocalNetworkUsageDescription) {
      plist.NSLocalNetworkUsageDescription =
        "麻雀諗需要使用區域網絡以配合無線電視顯示現時賽果。";
    }

    return cfg;
  });

  config = withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults;
    for (const permission of ANDROID_PERMISSIONS) {
      AndroidConfig.Permissions.addPermission(manifest, permission);
    }

    const mainApp = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);
    const services = Array.isArray(mainApp.service) ? mainApp.service : [];
    const alreadyDeclared = services.some(
      (svc) => svc && svc.$ && svc.$["android:name"] === SERVICE_NAME,
    );
    if (!alreadyDeclared) {
      services.push({
        $: {
          "android:name": SERVICE_NAME,
          "android:exported": "false",
          "android:foregroundServiceType": "dataSync",
        },
      });
    }
    mainApp.service = services;

    return cfg;
  });

  return config;
}

module.exports = withTvDisplay;
