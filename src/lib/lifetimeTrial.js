import * as SecureStore from 'expo-secure-store';

const STORAGE_KEY = 'mm_lifetime_trial_started_at_v1';
import { LIFETIME_TRIAL_DAYS } from './paywallConfig';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function parseStartMs(raw) {
  if (!raw) return null;
  const ms = Number(raw);
  return Number.isFinite(ms) ? ms : null;
}

export function trialDurationMs() {
  return LIFETIME_TRIAL_DAYS * MS_PER_DAY;
}

export async function getLifetimeTrialStartMs() {
  try {
    return parseStartMs(await SecureStore.getItemAsync(STORAGE_KEY));
  } catch {
    return null;
  }
}

export async function startLifetimeTrial() {
  const now = Date.now();
  await SecureStore.setItemAsync(STORAGE_KEY, String(now));
  return now;
}

export async function getLifetimeTrialStatus() {
  const startMs = await getLifetimeTrialStartMs();
  if (startMs == null) {
    return { phase: 'never', active: false, expired: false, endsAtMs: null };
  }
  const endsAtMs = startMs + trialDurationMs();
  const active = Date.now() < endsAtMs;
  return {
    phase: active ? 'active' : 'expired',
    active,
    expired: !active,
    endsAtMs,
    startMs,
  };
}

export async function isLifetimeTrialActive() {
  const status = await getLifetimeTrialStatus();
  return status.active;
}

export async function clearLifetimeTrialRecord() {
  try {
    await SecureStore.deleteItemAsync(STORAGE_KEY);
  } catch {
    // no-op
  }
}