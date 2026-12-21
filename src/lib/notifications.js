import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { NOTIFICATIONS_PREF_KEY, planDailyNotifications } from './notificationPlan';

if (Platform.OS !== 'web') {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
    });
  } catch {
    /* missing native notifications module must not crash launch */
  }
}

export async function notificationsEnabled() {
  return (await AsyncStorage.getItem(NOTIFICATIONS_PREF_KEY)) !== '0';
}

export async function cancelDailyNotifications() {
  try { await Notifications.cancelAllScheduledNotificationsAsync(); } catch { /* ignore */ }
}

/** Replace the schedule with 3 daily local notifications (only if enabled + permitted). */
export async function syncDailyNotifications(profile) {
  if (Platform.OS === 'web') return false;
  try {
    await cancelDailyNotifications();
    if (!(await notificationsEnabled())) return false;
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return false;
    for (const n of planDailyNotifications(profile)) {
      await Notifications.scheduleNotificationAsync({
        identifier: `surefit-${n.id}`,
        content: { title: n.title, body: n.body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: n.hour, minute: n.minute },
      });
    }
    return true;
  } catch {
    return false;
  }
}

export async function setNotificationsEnabled(enabled, profile) {
  await AsyncStorage.setItem(NOTIFICATIONS_PREF_KEY, enabled ? '1' : '0');
  if (!enabled) return cancelDailyNotifications();
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted && perm.canAskAgain) await Notifications.requestPermissionsAsync();
  return syncDailyNotifications(profile);
}
