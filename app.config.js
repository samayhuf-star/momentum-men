const admob = require('./admob.config.js');

const GOOGLE_MOBILE_ADS_PLUGIN = 'react-native-google-mobile-ads';

function pluginName(entry) {
  return Array.isArray(entry) ? entry[0] : entry;
}

function pluginOptions(entry) {
  return Array.isArray(entry) && entry[1] && typeof entry[1] === 'object' ? entry[1] : {};
}

/**
 * Dynamic Expo config wrapping app.json.
 * The Google Mobile Ads plugin is added only when a production App ID is
 * present, so a missing GADApplicationIdentifier cannot crash iOS at launch
 * and Google test App IDs never ship.
 */
module.exports = ({ config }) => {
  const plugins = Array.isArray(config.plugins) ? [...config.plugins] : [];
  const staticAds = plugins.find((entry) => pluginName(entry) === GOOGLE_MOBILE_ADS_PLUGIN);
  const staticOpts = pluginOptions(staticAds);
  const preserved = config.extra?.googleMobileAds || {};

  const userTrackingUsageDescription =
    staticOpts.userTrackingUsageDescription ||
    preserved.userTrackingUsageDescription ||
    config.ios?.infoPlist?.NSUserTrackingUsageDescription;

  const skAdNetworkItems = staticOpts.skAdNetworkItems || preserved.skAdNetworkItems || [];

  const filtered = plugins.filter((entry) => pluginName(entry) !== GOOGLE_MOBILE_ADS_PLUGIN);
  const iosAppId = admob.iosAppId;
  const androidAppId = admob.androidAppId;

  if (iosAppId || androidAppId) {
    const options = {
      userTrackingUsageDescription,
      skAdNetworkItems,
    };
    if (androidAppId) options.androidAppId = androidAppId;
    if (iosAppId) options.iosAppId = iosAppId;
    filtered.push([GOOGLE_MOBILE_ADS_PLUGIN, options]);
  }

  return {
    ...config,
    plugins: filtered,
    extra: {
      ...(config.extra || {}),
      admobNativeIosEnabled: Boolean(iosAppId),
      admobNativeAndroidEnabled: Boolean(androidAppId),
    },
  };
};
