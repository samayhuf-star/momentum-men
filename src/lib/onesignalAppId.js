// Public OneSignal App ID (dashboard Settings > Keys & IDs). Not a secret.
// Same value as app.json extra.oneSignalAppId and EXPO_PUBLIC_ONESIGNAL_APP_ID in eas.json.
export const ONESIGNAL_APP_ID = '69c32112-5684-41eb-bb9b-4ad01162b241';

export function usableOneSignalAppId(value) {
  const id = String(value ?? '').trim();
  if (!id || id.toUpperCase() === 'PENDING') return '';
  return id;
}

/** Build-time env, then Expo extra, then the shipped public App ID. */
export function resolveOneSignalAppId({ envId, extraId } = {}) {
  return usableOneSignalAppId(envId) || usableOneSignalAppId(extraId) || ONESIGNAL_APP_ID;
}

export function readOneSignalAppIdFromConstants(constants) {
  return (
    constants?.expoConfig?.extra?.oneSignalAppId ??
    constants?.manifest?.extra?.oneSignalAppId ??
    constants?.manifest2?.extra?.expoClient?.extra?.oneSignalAppId
  );
}
