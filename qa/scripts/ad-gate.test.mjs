import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_AD_CAPS,
  canOfferRewarded,
  canShowAppOpen,
  canShowFullscreenAd,
  canShowInterstitial,
  isRewardUnlockActive,
} from '../../src/ads/adGate.js';

const NOW = 1_000_000_000;
const base = {
  entitled: false, onboarding: false, paywallVisible: false, lastPaywallClosedAt: null,
  lastFullscreenAt: null, shownThisSession: 0, now: NOW,
};

test('default caps: 3 min interval, 3 per session, 60s post-paywall, 24h reward', () => {
  assert.equal(DEFAULT_AD_CAPS.fullscreenMinIntervalMs, 180000);
  assert.equal(DEFAULT_AD_CAPS.fullscreenMaxPerSession, 3);
  assert.equal(DEFAULT_AD_CAPS.postPaywallQuietMs, 60000);
  assert.equal(DEFAULT_AD_CAPS.rewardUnlockMs, 86400000);
});

test('subscribers never see ads', () => {
  assert.equal(canShowFullscreenAd({ ...base, entitled: true }), false);
  assert.equal(canOfferRewarded({ entitled: true, onboarding: false, paywallVisible: false }), false);
});

test('max 1 full-screen ad per 3 minutes', () => {
  assert.equal(canShowFullscreenAd({ ...base, lastFullscreenAt: NOW - 179_000 }), false);
  assert.equal(canShowFullscreenAd({ ...base, lastFullscreenAt: NOW - 180_000 }), true);
});

test('max 3 per session', () => {
  assert.equal(canShowFullscreenAd({ ...base, shownThisSession: 2 }), true);
  assert.equal(canShowFullscreenAd({ ...base, shownThisSession: 3 }), false);
});

test('none during onboarding or paywall, nor within 60s after paywall closes', () => {
  assert.equal(canShowFullscreenAd({ ...base, onboarding: true }), false);
  assert.equal(canShowFullscreenAd({ ...base, paywallVisible: true }), false);
  assert.equal(canShowFullscreenAd({ ...base, lastPaywallClosedAt: NOW - 59_000 }), false);
  assert.equal(canShowFullscreenAd({ ...base, lastPaywallClosedAt: NOW - 60_000 }), true);
});

test('no interstitial in first session; no app-open on first launch', () => {
  assert.equal(canShowInterstitial({ ...base, isFirstSession: true }), false);
  assert.equal(canShowInterstitial({ ...base, isFirstSession: false }), true);
  assert.equal(canShowAppOpen({ ...base, isFirstLaunch: true }), false);
  assert.equal(canShowAppOpen({ ...base, isFirstLaunch: false }), true);
});

test('remote caps override defaults', () => {
  const caps = { fullscreenMaxPerSession: 1, fullscreenMinIntervalMs: 10_000 };
  assert.equal(canShowFullscreenAd({ ...base, shownThisSession: 1, caps }), false);
  assert.equal(canShowFullscreenAd({ ...base, lastFullscreenAt: NOW - 11_000, caps }), true);
});

test('rewarded is opt-in: free users outside onboarding/paywall; unlock lasts until expiry', () => {
  assert.equal(canOfferRewarded({ entitled: false, onboarding: false, paywallVisible: false }), true);
  assert.equal(canOfferRewarded({ entitled: false, onboarding: true, paywallVisible: false }), false);
  assert.equal(isRewardUnlockActive(NOW + 1, NOW), true);
  assert.equal(isRewardUnlockActive(NOW, NOW), false);
  assert.equal(isRewardUnlockActive(null, NOW), false);
});
