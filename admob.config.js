/**
 * Single source of truth for AdMob App IDs and ad unit IDs.
 * Publisher: pub-1744216572388334
 *
 * Production Info.plist must never contain a Google test App ID
 * (publisher 3940256099942544). Native AdMob is included only when a
 * real App ID is supplied at build time:
 *
 *   EXPO_PUBLIC_ADMOB_IOS_APP_ID=ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY
 *   EXPO_PUBLIC_ADMOB_ANDROID_APP_ID=ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY
 *
 * Unit IDs stay empty here and are overridden via Remote Config
 * (admob_ios_<format>_unit_id) after a real AdMob app exists.
 */

const GOOGLE_TEST_PUBLISHER = '3940256099942544';
const APP_ID_RE = /^ca-app-pub-\d{16}~\d{10}$/;

function isGoogleTestAdMobId(id) {
  return typeof id === 'string' && id.includes(GOOGLE_TEST_PUBLISHER);
}

/** Return a production AdMob App ID, or '' when missing / test / malformed. */
function resolveAdMobAppId(raw) {
  const id = String(raw || '').trim();
  if (!id || isGoogleTestAdMobId(id) || !APP_ID_RE.test(id)) return '';
  return id;
}

const iosAppId = resolveAdMobAppId(process.env.EXPO_PUBLIC_ADMOB_IOS_APP_ID);
const androidAppId = resolveAdMobAppId(process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_ID);

module.exports = {
  publisherId: 'pub-1744216572388334',
  iosAppId,
  androidAppId,
  iosBannerUnitId: '',
  iosInterstitialUnitId: '',
  iosRewardedUnitId: '',
  iosNativeUnitId: '',
  iosAppOpenUnitId: '',
  nativeAdMobEnabled: Boolean(iosAppId),
  usingTestIds: false,
  isGoogleTestAdMobId,
  resolveAdMobAppId,
};
