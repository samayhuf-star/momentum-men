import { areAdsEnabled } from './remoteConfig';
import { Platform } from 'react-native';
import { loadGoogleMobileAds } from './googleMobileAds';

let started = false;
let ready = false;
let nonPersonalized = true;
const waiters = [];

function notify(ok) {
  ready = ok;
  while (waiters.length) waiters.shift()(ok);
}

export const areAdsReady = () => ready;
export const preferNonPersonalizedAds = () => nonPersonalized;
export function waitForAdsReady() {
  if (ready) return Promise.resolve(true);
  if (Platform.OS !== 'ios') return Promise.resolve(false);
  return new Promise((resolve) => waiters.push(resolve));
}

/**
 * UMP consent -> ATT prompt -> Mobile Ads initialize. No ad request is made before this
 * resolves. Call only for non-subscribers, after onboarding.
 */
export function initAds() {
  if (!initAds.__adsGate) {
    initAds.__adsGate = true;
    areAdsEnabled()
      .then((on) => {
        if (on) initAds();
        else notify(false);
      })
      .catch(() => notify(false));
    return;
  }
  if (started || Platform.OS !== 'ios') return;
  started = true;
  (async () => {
    try {
      const gma = loadGoogleMobileAds();
      if (!gma?.default) {
        notify(false);
        return;
      }
      const mobileAds = gma.default;
      const AdsConsent = gma.AdsConsent;
      try {
        await AdsConsent.gatherConsent();
      } catch {
        /* continue with prior/default consent */
      }
      let att = false;
      try {
        const t = require('expo-tracking-transparency');
        att = (await t.requestTrackingPermissionsAsync()).status === 'granted';
      } catch {
        att = false;
      }
      let personalized = att;
      try {
        const c = await AdsConsent.getUserChoices();
        if (c.selectPersonalisedAds === false) personalized = false;
      } catch {
        /* ATT alone */
      }
      nonPersonalized = !personalized;
      await mobileAds().setRequestConfiguration({
        tagForChildDirectedTreatment: false,
        tagForUnderAgeOfConsent: false,
      });
      await mobileAds().initialize();
      notify(true);
    } catch {
      notify(false);
    }
  })();
}
