import { Linking, Platform } from 'react-native';
import { PRODUCT_IDS, SUBSCRIPTION_IDS } from './pro';
import { isLifetimeTrialActive } from './lifetimeTrial';
import { openManageSubscriptions } from './manageSubscriptions';
import { logPurchaseFail, logPurchaseSuccess, recordNonFatalError } from './analytics';
import { safeRequire } from './safeNative';

function iap() {
  return safeRequire(() => require('expo-iap'), 'expo-iap');
}

async function finishTransaction(...args) {
  return iap()?.finishTransaction?.(...args);
}
async function storeFetchProducts(...args) {
  return iap()?.fetchProducts?.(...args);
}
async function getAvailablePurchases(...args) {
  return (await iap()?.getAvailablePurchases?.(...args)) ?? [];
}
async function hasActiveSubscriptions(...args) {
  return (await iap()?.hasActiveSubscriptions?.(...args)) ?? false;
}
async function initConnection(...args) {
  const mod = iap();
  if (!mod?.initConnection) throw new Error('IAP native module unavailable');
  return mod.initConnection(...args);
}
function purchaseErrorListener(...args) {
  return iap()?.purchaseErrorListener?.(...args) ?? { remove() {} };
}
function purchaseUpdatedListener(...args) {
  return iap()?.purchaseUpdatedListener?.(...args) ?? { remove() {} };
}
async function requestPurchase(...args) {
  const mod = iap();
  if (!mod?.requestPurchase) throw new Error('Store not available');
  return mod.requestPurchase(...args);
}
async function storeRestorePurchases(...args) {
  return iap()?.restorePurchases?.(...args);
}
async function showManageSubscriptionsIOS(...args) {
  return iap()?.showManageSubscriptionsIOS?.(...args);
}

const listeners = new Set();
let configured = false;
let purchaseSub = null;
let errorSub = null;

const logErr = (where, e) => {
  if (__DEV__) console.warn(`[purchases] ${where}`, e?.message ?? e);
};

const planFromProductId = (productId) => {
  for (const [plan, id] of Object.entries(PRODUCT_IDS)) {
    if (id === productId) return plan;
  }
  return 'unknown';
};

async function ownsLifetimePurchase() {
  const purchases = await getAvailablePurchases({ onlyIncludeActiveItemsIOS: true });
  return purchases.some((p) => p.productId === PRODUCT_IDS.lifetime);
}

export async function refreshEntitlements() {
  if (Platform.OS !== 'ios') return false;
  if (!(await initIAP())) return false;
  try {
    if (await isLifetimeTrialActive()) return true;
    if (await hasActiveSubscriptions(SUBSCRIPTION_IDS)) return true;
    return await ownsLifetimePurchase();
  } catch (e) {
    logErr('refreshEntitlements', e);
    return false;
  }
}

function notifyListeners(entitled) {
  listeners.forEach((cb) => cb(entitled));
}

async function handlePurchaseUpdate(purchase) {
  try {
    const productId = purchase.productId;
    const plan = planFromProductId(productId);
    await finishTransaction({ purchase, isConsumable: false });
    await logPurchaseSuccess(productId, plan);
    const entitled = await refreshEntitlements();
    notifyListeners(entitled);
  } catch (e) {
    logErr('finishTransaction', e);
    recordNonFatalError(e, { where: 'purchase_finish' });
  }
}

export async function initIAP() {
  if (configured) return true;
  if (Platform.OS !== 'ios') return false;
  try {
    await initConnection();
    if (!purchaseSub) {
      purchaseSub = purchaseUpdatedListener(handlePurchaseUpdate);
    }
    if (!errorSub) {
      errorSub = purchaseErrorListener((error) => {
        logErr('purchaseError', error);
        recordNonFatalError(new Error(error?.message ?? 'purchase_error'), { code: error?.code });
      });
    }
    configured = true;
    return true;
  } catch (e) {
    logErr('initConnection', e);
    return false;
  }
}

export function onEntitlementChange(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

const productCache = {
  subs: [],
  lifetime: null,
};

export async function loadStoreProducts() {
  if (!(await initIAP())) return productCache;
  try {
    const subs = await storeFetchProducts({ skus: SUBSCRIPTION_IDS, type: 'subs' });
    const inApp = await storeFetchProducts({ skus: [PRODUCT_IDS.lifetime], type: 'in-app' });
    productCache.subs = Array.isArray(subs) ? subs : [];
    productCache.lifetime = Array.isArray(inApp) ? inApp[0] ?? null : null;
  } catch (e) {
    logErr('fetchProducts', e);
  }
  return productCache;
}

export function getCachedProducts() {
  return productCache;
}

export function subscriptionProduct(planKey) {
  const id = PRODUCT_IDS[planKey];
  return productCache.subs.find((p) => p.id === id) ?? null;
}

export async function purchasePlan(planKey) {
  if (!(await initIAP())) throw new Error('Store not available');
  const productId = PRODUCT_IDS[planKey];
  if (!productId) throw new Error('Unknown plan');
  const type = planKey === 'lifetime' ? 'in-app' : 'subs';
  try {
    await requestPurchase({
      type,
      request: { apple: { sku: productId } },
    });
  } catch (e) {
    await logPurchaseFail(productId, planKey, e?.message);
    throw e;
  }
}

export async function restore() {
  if (!(await initIAP())) return false;
  try {
    await storeRestorePurchases();
    const entitled = await refreshEntitlements();
    notifyListeners(entitled);
    return entitled;
  } catch (e) {
    logErr('restorePurchases', e);
    return false;
  }
}

export async function manageSubscriptions() {
  return openManageSubscriptions({
    platform: Platform.OS,
    showManage: showManageSubscriptionsIOS,
    openUrl: (url) => Linking.openURL(url),
  });
}