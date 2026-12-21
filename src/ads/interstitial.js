import { logAdEvent } from '../lib/analytics';
import { loadGoogleMobileAds } from './googleMobileAds';
import { adUnitId } from './remoteConfig';
import { interstitialAllowed, recordFullscreenShown, setFullScreenAdShowing } from './fullscreen';
import { loadFullscreen } from './loader';

let loaded = null;
let loading = false;

async function preload() {
  if (loading || loaded) return;
  loading = true;
  const InterstitialAd = loadGoogleMobileAds()?.InterstitialAd;
  loaded = InterstitialAd ? await loadFullscreen(InterstitialAd, adUnitId('interstitial')) : null;
  loading = false;
}

export function preloadInterstitial(entitled) {
  if (entitled) { loaded = null; return; }
  preload();
}

/** Show at a natural break if the shared cap allows. No-op for subscribers. */
export async function maybeShowInterstitial(entitled) {
  if (entitled || !interstitialAllowed()) return false;
  if (!loaded) await preload();
  if (!loaded || !interstitialAllowed()) return false;
  const ad = loaded;
  loaded = null;
  try {
    setFullScreenAdShowing(true);
    await ad.show();
    setFullScreenAdShowing(false);
    recordFullscreenShown();
    logAdEvent('ad_shown_interstitial');
    preload();
    return true;
  } catch {
    setFullScreenAdShowing(false);
    preload();
    return false;
  }
}
