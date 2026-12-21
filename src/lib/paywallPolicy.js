import AsyncStorage from '@react-native-async-storage/async-storage';
import { PAYWALL_KEY_ACTIONS_BEFORE_PROMPT } from './paywallConfig';
import { getLifetimeTrialStatus } from './lifetimeTrial';

const KEYS = {
  lastDaily: 'paywall_last_daily_ymd',
  actionCount: 'paywall_key_action_count',
};

let paywallShownThisSession = false;

function todayYmd() {
  return new Date().toISOString().slice(0, 10);
}

export function markPaywallShownThisSession() {
  paywallShownThisSession = true;
}

export function wasPaywallShownThisSession() {
  return paywallShownThisSession;
}

export async function resetPaywallPromptCounters() {
  paywallShownThisSession = true;
  await AsyncStorage.multiSet([
    [KEYS.lastDaily, todayYmd()],
    [KEYS.actionCount, '0'],
  ]);
}

export async function recordPaywallKeyAction() {
  const raw = (await AsyncStorage.getItem(KEYS.actionCount)) ?? '0';
  const next = Number(raw) + 1;
  await AsyncStorage.setItem(KEYS.actionCount, String(Number.isFinite(next) ? next : 1));
  return next;
}

/**
 * @returns {Promise<null | { placement: 'daily' | 'usage', preselectedPlan?: string }>}
 */
export async function evaluateAutomaticPaywallPrompt({ isPro }) {
  if (isPro || paywallShownThisSession) return null;

  const trial = await getLifetimeTrialStatus();
  if (trial.expired) {
    return { placement: 'daily', preselectedPlan: 'lifetime' };
  }

  const [lastDaily, actionRaw] = await AsyncStorage.multiGet([KEYS.lastDaily, KEYS.actionCount]);
  const lastDailyYmd = lastDaily[1];
  const actionCount = Number(actionRaw[1] ?? '0');

  if (lastDailyYmd !== todayYmd()) {
    return { placement: 'daily' };
  }
  if (Number.isFinite(actionCount) && actionCount >= PAYWALL_KEY_ACTIONS_BEFORE_PROMPT) {
    return { placement: 'usage' };
  }
  return null;
}

export async function notePaywallKeyAction({ isPro, onNavigate }) {
  if (isPro || paywallShownThisSession) return;
  await recordPaywallKeyAction();
  const prompt = await evaluateAutomaticPaywallPrompt({ isPro });
  if (prompt && typeof onNavigate === 'function') {
    markPaywallShownThisSession();
    await resetPaywallPromptCounters();
    onNavigate(prompt);
  }
}