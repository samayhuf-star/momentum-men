import { Platform } from 'react-native';
import { loadGoogleMobileAds } from './googleMobileAds';
import { areAdsReady, preferNonPersonalizedAds, waitForAdsReady } from './init';

/** Create + load a full-screen ad (interstitial / app-open). Resolves to the ad or null. */
export async function loadFullscreen(Klass, unitId) {
  if (Platform.OS !== 'ios') return null;
  if (!Klass) return null;
  if (!areAdsReady() && !(await waitForAdsReady())) return null;
  try {
    const gma = loadGoogleMobileAds();
    const AdEventType = gma?.AdEventType;
    if (!AdEventType) return null;
    const ad = Klass.createForAdRequest(unitId, { requestNonPersonalizedAdsOnly: preferNonPersonalizedAds() });
    return await new Promise((resolve) => {
      const offL = ad.addAdEventListener(AdEventType.LOADED, () => { offL(); offE(); resolve(ad); });
      const offE = ad.addAdEventListener(AdEventType.ERROR, () => { offL(); offE(); resolve(null); });
      ad.load();
    });
  } catch {
    return null;
  }
}
