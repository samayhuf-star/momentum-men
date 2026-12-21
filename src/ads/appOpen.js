import { logAdEvent } from '../lib/analytics';
import { loadGoogleMobileAds } from './googleMobileAds';
import { adUnitId } from './remoteConfig';
import { appOpenAllowed, recordFullscreenShown, setFullScreenAdShowing } from './fullscreen';
import { loadFullscreen } from './loader';

const MAX_AGE_MS = 4 * 60 * 60 * 1000;
let ad = null;
let loadedAt = 0;
let loading = false;

async function preload() {
  if (loading || ad) return;
  loading = true;
  const AppOpenAd = loadGoogleMobileAds()?.AppOpenAd;
  ad = AppOpenAd ? await loadFullscreen(AppOpenAd, adUnitId('app_open')) : null;
  loadedAt = Date.now();
  loading = false;
}

export function preloadAppOpen(entitled) {
  if (entitled) { ad = null; return; }
  preload();
}

/** Cold start (not the first launch) or return from background, subject to the shared cap. */
export async function maybeShowAppOpen() {
  if (!appOpenAllowed()) return false;
  if (ad && Date.now() - loadedAt > MAX_AGE_MS) ad = null;
  if (!ad) await preload();
  if (!ad || !appOpenAllowed()) return false;
  const a = ad;
  ad = null;
  try {
    setFullScreenAdShowing(true);
    await a.show();
    setFullScreenAdShowing(false);
    recordFullscreenShown();
    logAdEvent('ad_shown_app_open');
    preload();
    return true;
  } catch {
    setFullScreenAdShowing(false);
    preload();
    return false;
  }
}
