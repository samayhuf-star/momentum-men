import { Platform } from 'react-native';
import { DEFAULT_AD_CAPS } from './adGate';
import { loadGoogleMobileAds } from './googleMobileAds';
import { safeRequire } from '../lib/safeNative';

const ADMOB = require('../../admob.config.js');

/**
 * Unit ids and caps overridable via Firebase Remote Config (code defaults are the fallback).
 * Keys: admob_ios_{banner,interstitial,rewarded,native,app_open}_unit_id,
 *       admob_fullscreen_min_interval_ms, admob_fullscreen_max_per_session,
 *       admob_post_paywall_quiet_ms, admob_reward_unlock_hours
 */
const FORMATS = ['banner', 'interstitial', 'rewarded', 'native', 'app_open'];
const CAP_KEYS = {
  min: 'admob_fullscreen_min_interval_ms',
  max: 'admob_fullscreen_max_per_session',
  quiet: 'admob_post_paywall_quiet_ms',
  reward: 'admob_reward_unlock_hours',
};
const UNIT_RE = /^ca-app-pub-\d{16}\/\d{10}$/;
const NAMES = { banner: 'Banner', interstitial: 'Interstitial', rewarded: 'Rewarded', native: 'Native', app_open: 'AppOpen' };

// Official Google iOS sample units. Used only when AdMob config and Remote Config are empty
// and the native ads module cannot be loaded.
const FALLBACK_TEST_IDS = {
  banner: 'ca-app-pub-3940256099942544/2934735716',
  interstitial: 'ca-app-pub-3940256099942544/4411468910',
  rewarded: 'ca-app-pub-3940256099942544/1712485313',
  native: 'ca-app-pub-3940256099942544/3986624511',
  app_open: 'ca-app-pub-3940256099942544/5575463023',
};

export const unitKey = (format) => `admob_ios_${format}_unit_id`;
const defaultUnit = (format) => ADMOB[`ios${NAMES[format]}UnitId`] ?? '';

let overrides = {};
let started = false;

function testUnitId(format) {
  const gma = loadGoogleMobileAds();
  const ids = gma?.TestIds;
  if (ids) return ids[format === 'app_open' ? 'APP_OPEN' : format.toUpperCase()];
  return FALLBACK_TEST_IDS[format] ?? '';
}

export function adUnitId(format) {
  const remote = overrides[unitKey(format)]?.trim();
  if (remote && UNIT_RE.test(remote)) return remote;
  return defaultUnit(format) || testUnitId(format);
}

function num(key, fallback, min) {
  const raw = overrides[key];
  if (raw == null || String(raw).trim() === '') return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n >= min ? n : fallback;
}

export function adCaps() {
  return {
    fullscreenMinIntervalMs: num(CAP_KEYS.min, DEFAULT_AD_CAPS.fullscreenMinIntervalMs, 0),
    fullscreenMaxPerSession: Math.floor(num(CAP_KEYS.max, DEFAULT_AD_CAPS.fullscreenMaxPerSession, 0)),
    postPaywallQuietMs: num(CAP_KEYS.quiet, DEFAULT_AD_CAPS.postPaywallQuietMs, 0),
    rewardUnlockMs: num(CAP_KEYS.reward, DEFAULT_AD_CAPS.rewardUnlockMs / 3600000, 0) * 3600000,
  };
}

export function setAdOverrides(values) {
  overrides = { ...values };
}

function defaults() {
  const d = {};
  for (const f of FORMATS) d[unitKey(f)] = defaultUnit(f);
  d[CAP_KEYS.min] = DEFAULT_AD_CAPS.fullscreenMinIntervalMs;
  d[CAP_KEYS.max] = DEFAULT_AD_CAPS.fullscreenMaxPerSession;
  d[CAP_KEYS.quiet] = DEFAULT_AD_CAPS.postPaywallQuietMs;
  d[CAP_KEYS.reward] = DEFAULT_AD_CAPS.rewardUnlockMs / 3600000;
  return d;
}

function loadRemoteConfigModule() {
  return safeRequire(() => require('@react-native-firebase/remote-config'), 'firebase-remote-config');
}

export function loadAdRemoteConfig() {
  if (!adsEnabledPromise) adsEnabledPromise = fetchAdsEnabled();
  if (started || Platform.OS === 'web') return;
  started = true;
  (async () => {
    try {
      const rc = loadRemoteConfigModule();
      if (!rc?.getRemoteConfig) return;
      const remoteConfig = rc.getRemoteConfig();
      remoteConfig.defaultConfig = defaults();
      remoteConfig.settings = { ...remoteConfig.settings, minimumFetchIntervalMillis: 3600000 };
      await rc.fetchAndActivate(remoteConfig);
      const next = {};
      for (const [k, v] of Object.entries(rc.getAll(remoteConfig))) {
        if (k.startsWith('admob_')) next[k] = v.asString();
      }
      overrides = next;
    } catch {
      /* keep code defaults */
    }
  })();
}

// Ads are OFF unless Firebase Remote Config ads_enabled=true (real unit ids come from Remote Config).
let adsEnabled = false;
let adsEnabledPromise = null;
async function fetchAdsEnabled() {
  try {
    const rc = loadRemoteConfigModule();
    if (!rc?.getRemoteConfig) {
      adsEnabled = false;
      return adsEnabled;
    }
    const inst = rc.getRemoteConfig();
    inst.defaultConfig = { ...(inst.defaultConfig || {}), ads_enabled: false };
    await rc.fetchAndActivate(inst);
    const v = rc.getValue(inst, 'ads_enabled');
    adsEnabled = v.asBoolean() || String(v.asString()).trim().toLowerCase() === 'true';
  } catch (e) { adsEnabled = false; }
  return adsEnabled;
}
export function areAdsEnabled() {
  if (!adsEnabledPromise) adsEnabledPromise = fetchAdsEnabled();
  return adsEnabledPromise;
}
