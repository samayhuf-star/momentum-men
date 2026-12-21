import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { safeRequire } from './safeNative';
import { readOneSignalAppIdFromConstants, resolveOneSignalAppId } from './onesignalAppId';

// OneSignal push. Public App ID (not a secret): EXPO_PUBLIC_ONESIGNAL_APP_ID at build
// time, then app.json extra.oneSignalAppId, then the shipped public id.
// Consent first: the SDK is initialised with consent required, so nothing is sent to
// OneSignal until the user opts in on the onboarding reminders screen (grantPushConsent).
const CONSENT_KEY = 'pushConsent';
let started = false;

function loadOneSignal() {
  const mod = safeRequire(() => require('react-native-onesignal'), 'onesignal');
  return mod?.OneSignal ?? null;
}

function appId() {
  return resolveOneSignalAppId({
    envId: process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID,
    extraId: readOneSignalAppIdFromConstants(Constants),
  });
}

export async function initOneSignal() {
  if (started || !appId()) return;
  const OneSignal = loadOneSignal();
  if (!OneSignal) return;
  try {
    OneSignal.setConsentRequired(true);
    OneSignal.initialize(appId());
    started = true;
    if ((await AsyncStorage.getItem(CONSENT_KEY)) === 'yes') OneSignal.setConsentGiven(true);
  } catch (e) {
    console.log('[momentum-onesignal] init failed', e?.message);
  }
}

/** User tapped "Turn on reminders": record consent, release the SDK, ask iOS for permission. */
export async function grantPushConsent() {
  try {
    await AsyncStorage.setItem(CONSENT_KEY, 'yes');
    await initOneSignal();
    const OneSignal = loadOneSignal();
    if (!started || !OneSignal) return false;
    OneSignal.setConsentGiven(true);
    return await OneSignal.Notifications.requestPermission(true);
  } catch (e) {
    console.log('[momentum-onesignal] consent failed', e?.message);
    return false;
  }
}
