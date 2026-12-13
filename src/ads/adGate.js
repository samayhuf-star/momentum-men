/**
 * Pure ad gating rules. Subscribers see zero ads. Unrequested full-screen ads
 * (interstitial, app-open) share one cap: 1 per 3 min, 3 per session, never during
 * onboarding, never within 60s after a paywall closes. Rewarded is opt-in only.
 */
export const FULLSCREEN_MIN_INTERVAL_MS = 3 * 60 * 1000;
export const FULLSCREEN_MAX_PER_SESSION = 3;
export const POST_PAYWALL_QUIET_MS = 60 * 1000;
export const REWARD_UNLOCK_MS = 24 * 60 * 60 * 1000;

export const DEFAULT_AD_CAPS = {
  fullscreenMinIntervalMs: FULLSCREEN_MIN_INTERVAL_MS,
  fullscreenMaxPerSession: FULLSCREEN_MAX_PER_SESSION,
  postPaywallQuietMs: POST_PAYWALL_QUIET_MS,
  rewardUnlockMs: REWARD_UNLOCK_MS,
};

export const shouldShowAds = (entitled) => !entitled;

export function canShowFullscreenAd(i) {
  if (!shouldShowAds(i.entitled)) return false;
  if (i.onboarding || i.paywallVisible) return false;
  const caps = { ...DEFAULT_AD_CAPS, ...(i.caps ?? {}) };
  if (i.lastPaywallClosedAt != null && i.now - i.lastPaywallClosedAt < caps.postPaywallQuietMs) return false;
  if (i.shownThisSession >= caps.fullscreenMaxPerSession) return false;
  if (i.lastFullscreenAt != null && i.now - i.lastFullscreenAt < caps.fullscreenMinIntervalMs) return false;
  return true;
}

/** Interstitials never show in the first session. */
export function canShowInterstitial(i) {
  if (i.isFirstSession) return false;
  return canShowFullscreenAd(i);
}

/** App-open ads: never on first launch; otherwise the shared cap. */
export function canShowAppOpen(i) {
  if (i.isFirstLaunch) return false;
  return canShowFullscreenAd(i);
}

export const canOfferRewarded = ({ entitled, onboarding, paywallVisible }) =>
  shouldShowAds(entitled) && !onboarding && !paywallVisible;

export const isRewardUnlockActive = (until, now) => until != null && now < until;
