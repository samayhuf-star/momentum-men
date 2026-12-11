import { Platform } from 'react-native';
import mobileAds, {
  BannerAd,
  BannerAdSize,
  InterstitialAd,
  AdEventType,
  TestIds,
} from 'react-native-google-mobile-ads';

const IOS_BANNER_UNIT =
  process.env.EXPO_PUBLIC_ADMOB_BANNER_IOS || TestIds.BANNER;
const IOS_INTERSTITIAL_UNIT =
  process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_IOS || TestIds.INTERSTITIAL;

let adsInitialized = false;
let interstitialShownThisSession = false;
let interstitial = null;

export { BannerAd, BannerAdSize, IOS_BANNER_UNIT };

export async function initAds() {
  if (adsInitialized || Platform.OS !== 'ios') return;
  try {
    await mobileAds().initialize();
    adsInitialized = true;
  } catch (e) {
    if (__DEV__) console.warn('[ads] init failed', e?.message);
  }
}

function loadInterstitial() {
  if (interstitial || Platform.OS !== 'ios') return;
  interstitial = InterstitialAd.createForAdRequest(IOS_INTERSTITIAL_UNIT);
  interstitial.addAdEventListener(AdEventType.LOADED, () => {
    // ready
  });
  interstitial.addAdEventListener(AdEventType.CLOSED, () => {
    interstitial = null;
    loadInterstitial();
  });
  interstitial.load();
}

export async function prepareInterstitial() {
  await initAds();
  if (!interstitial) loadInterstitial();
}

/** At most one interstitial per app session for free users. */
export async function maybeShowInterstitial(isPro) {
  if (isPro || interstitialShownThisSession || Platform.OS !== 'ios') return false;
  await prepareInterstitial();
  if (!interstitial?.loaded) return false;
  try {
    await interstitial.show();
    interstitialShownThisSession = true;
    return true;
  } catch (e) {
    if (__DEV__) console.warn('[ads] interstitial show failed', e?.message);
    return false;
  }
}

export function usingTestAdUnits() {
  return (
    IOS_BANNER_UNIT === TestIds.BANNER ||
    IOS_INTERSTITIAL_UNIT === TestIds.INTERSTITIAL
  );
}