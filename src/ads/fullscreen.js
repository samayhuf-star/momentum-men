import { canShowAppOpen, canShowInterstitial } from './adGate';
import { adCaps } from './remoteConfig';
import { isFirstAdSession } from './session';

const ctx = { entitled: false, onboarding: true, paywallVisible: false, lastPaywallClosedAt: null };
let lastFullscreenAt = null;
let shownThisSession = 0;
let showing = false;

export function setAdContext(patch) {
  if (patch.paywallVisible === false && ctx.paywallVisible) ctx.lastPaywallClosedAt = Date.now();
  Object.assign(ctx, patch);
}
export const getAdContext = () => ctx;
export const setFullScreenAdShowing = (v) => {
  showing = v;
};
export function recordFullscreenShown() {
  lastFullscreenAt = Date.now();
  shownThisSession += 1;
}

const base = () => ({
  entitled: ctx.entitled,
  onboarding: ctx.onboarding,
  paywallVisible: ctx.paywallVisible,
  lastPaywallClosedAt: ctx.lastPaywallClosedAt,
  lastFullscreenAt,
  shownThisSession,
  now: Date.now(),
  caps: adCaps(),
});

export const interstitialAllowed = () =>
  !showing && canShowInterstitial({ ...base(), isFirstSession: isFirstAdSession() });
export const appOpenAllowed = () =>
  !showing && canShowAppOpen({ ...base(), isFirstLaunch: isFirstAdSession() });
