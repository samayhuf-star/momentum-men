import { Platform } from 'react-native';
import Constants from 'expo-constants';

let analyticsModule = null;
let crashlyticsModule = null;
let initAttempted = false;
let firebaseReady = false;

function loadNativeFirebase() {
  if (initAttempted) return;
  initAttempted = true;
  if (Platform.OS === 'web') return;
  try {
    analyticsModule = require('@react-native-firebase/analytics').default;
    crashlyticsModule = require('@react-native-firebase/crashlytics').default;
    firebaseReady = true;
  } catch (e) {
    if (__DEV__) console.warn('[analytics] Firebase native modules unavailable', e?.message);
    firebaseReady = false;
  }
}

/** True when native Firebase was linked and GoogleService-Info.plist / google-services.json are present in the build. */
export function isFirebaseNativeReady() {
  loadNativeFirebase();
  return firebaseReady;
}

export function getFirebaseConfigGapMessage() {
  const extra = Constants.expoConfig?.extra ?? {};
  if (extra.firebaseConfigured === true) return null;
  return (
    'Firebase Analytics/Crashlytics packages are installed but GoogleService-Info.plist ' +
    '(iOS) and google-services.json (Android) were not found in the repo — add them before production builds.'
  );
}

async function logEvent(name, params = {}) {
  loadNativeFirebase();
  if (!analyticsModule) return;
  try {
    await analyticsModule.logEvent(name, params);
  } catch (e) {
    if (__DEV__) console.warn(`[analytics] ${name}`, e?.message);
  }
}

export async function logAdEvent(name, params = {}) {
  await logEvent(name, params);
}

export async function logAppOpen() {
  await logEvent('app_open');
}

export async function logOnboardingComplete() {
  await logEvent('onboarding_complete');
}

export async function logPaywallView(placement) {
  await logEvent('paywall_view', { placement });
}

export async function logTrialStart(source) {
  await logEvent('trial_start', { source });
}

export async function logPurchaseAttempt(productId, plan) {
  await logEvent('purchase_attempt', { product_id: productId, plan });
}

export async function logPurchaseSuccess(productId, plan) {
  await logEvent('purchase_success', { product_id: productId, plan });
  await logEvent('purchase', { product_id: productId, plan });
}

export async function logPurchaseFail(productId, plan, reason) {
  await logEvent('purchase_fail', {
    product_id: productId,
    plan,
    reason: String(reason ?? 'unknown').slice(0, 120),
  });
}

export function recordNonFatalError(error, context = {}) {
  loadNativeFirebase();
  if (!crashlyticsModule) return;
  try {
    crashlyticsModule.recordError(error, context);
  } catch {
    // no-op
  }
}