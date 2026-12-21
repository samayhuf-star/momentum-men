import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { isRewardUnlockActive } from './adGate';
import { adCaps } from './remoteConfig';

/** Named Pro features a free user can unlock for 24h by opting in to a rewarded ad. */
export const REWARD_FEATURES = { generator: 'Custom workout generator' };

const key = (f) => `surefit.ads.rewardUnlock.${f}`;
const cache = {};
const listeners = new Set();

export async function loadRewardUnlock(f) {
  if (cache[f] === undefined) {
    try {
      const raw = await AsyncStorage.getItem(key(f));
      cache[f] = raw ? Number(raw) || null : null;
    } catch {
      cache[f] = null;
    }
    listeners.forEach((l) => l());
  }
  return cache[f];
}

export async function grantRewardUnlock(f, now = Date.now()) {
  const until = now + adCaps().rewardUnlockMs;
  cache[f] = until;
  try { await AsyncStorage.setItem(key(f), String(until)); } catch { /* best effort */ }
  listeners.forEach((l) => l());
  return until;
}

export const isRewardUnlocked = (f, now = Date.now()) => isRewardUnlockActive(cache[f] ?? null, now);

export function useRewardUnlock(f) {
  const [, bump] = useState(0);
  useEffect(() => {
    const l = () => bump((n) => n + 1);
    listeners.add(l);
    loadRewardUnlock(f);
    const t = setInterval(l, 60000);
    return () => { listeners.delete(l); clearInterval(t); };
  }, [f]);
  return isRewardUnlocked(f);
}
