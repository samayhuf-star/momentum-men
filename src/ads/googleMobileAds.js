import { safeRequire } from '../lib/safeNative';

let cached;

/** Lazy-load AdMob so a missing/broken native module cannot crash JS startup. */
export function loadGoogleMobileAds() {
  if (cached !== undefined) return cached;
  cached = safeRequire(() => require('react-native-google-mobile-ads'), 'google-mobile-ads');
  return cached;
}

export function resetGoogleMobileAdsCache() {
  cached = undefined;
}
