import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'surefit.ads.hasCompletedSession';
let isFirst = true;

/** First launch after install = first session (no interstitial / app-open). */
export async function loadAdSessionState() {
  try {
    isFirst = (await AsyncStorage.getItem(KEY)) !== '1';
  } catch {
    isFirst = true;
  }
  return isFirst;
}
export const isFirstAdSession = () => isFirst;

export async function markAdSessionCompleted() {
  if (!isFirst) return;
  try {
    await AsyncStorage.setItem(KEY, '1');
  } catch {
    /* best effort; stays first-session until next launch */
  }
}
