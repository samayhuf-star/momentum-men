const admob = require('./admob.config.js');

/**
 * Keep the Google Mobile Ads native SDK out of the binary unless a production
 * App ID is present. Linking the SDK without GADApplicationIdentifier crashes
 * iOS at launch.
 */
module.exports = {
  dependencies: {
    'react-native-google-mobile-ads': {
      platforms: {
        ios: admob.iosAppId ? undefined : null,
        android: admob.androidAppId ? undefined : null,
      },
    },
  },
};
