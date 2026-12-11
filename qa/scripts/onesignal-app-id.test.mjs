import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  ONESIGNAL_APP_ID,
  readOneSignalAppIdFromConstants,
  resolveOneSignalAppId,
} from '../../src/lib/onesignalAppId.js';

const APP_ID = '69c32112-5684-41eb-bb9b-4ad01162b241';

test('shipped public App ID is the Momentum Men OneSignal app', () => {
  assert.equal(ONESIGNAL_APP_ID, APP_ID);
});

test('eas profiles and app.json extra carry the same public App ID', () => {
  const eas = JSON.parse(readFileSync('eas.json', 'utf8'));
  const app = JSON.parse(readFileSync('app.json', 'utf8'));
  for (const profile of ['development', 'preview', 'production']) {
    assert.equal(eas.build[profile].env.EXPO_PUBLIC_ONESIGNAL_APP_ID, APP_ID, profile);
  }
  assert.equal(app.expo.extra.oneSignalAppId, APP_ID);
  const oneSignalPlugin = app.expo.plugins.find(
    (entry) => (Array.isArray(entry) ? entry[0] : entry) === 'onesignal-expo-plugin'
  );
  assert.deepEqual(oneSignalPlugin, ['onesignal-expo-plugin', { mode: 'production' }]);
});

test('startup resolves env, then app config extra, then the shipped id', () => {
  assert.equal(resolveOneSignalAppId({ envId: 'env-id', extraId: 'extra-id' }), 'env-id');
  assert.equal(resolveOneSignalAppId({ envId: '  ', extraId: ' extra-id ' }), 'extra-id');
  assert.equal(resolveOneSignalAppId({ envId: 'PENDING', extraId: '' }), APP_ID);
  assert.equal(resolveOneSignalAppId({}), APP_ID);
});

test('config extra is read from the Expo constants shapes', () => {
  assert.equal(readOneSignalAppIdFromConstants({ expoConfig: { extra: { oneSignalAppId: APP_ID } } }), APP_ID);
  assert.equal(readOneSignalAppIdFromConstants({ manifest: { extra: { oneSignalAppId: 'manifest' } } }), 'manifest');
  assert.equal(
    readOneSignalAppIdFromConstants({
      manifest2: { extra: { expoClient: { extra: { oneSignalAppId: 'client' } } } },
    }),
    'client',
  );
  assert.equal(readOneSignalAppIdFromConstants(undefined), undefined);
});

test('OneSignal still initialises only after consent is required', () => {
  const source = readFileSync('src/lib/onesignal.js', 'utf8');
  const app = readFileSync('App.js', 'utf8');
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  const consent = source.indexOf('OneSignal.setConsentRequired(true)');
  const initialize = source.indexOf('OneSignal.initialize(appId())');
  assert.ok(consent !== -1 && initialize !== -1 && consent < initialize);
  assert.match(app, /initOneSignal\(\)/);
  assert.ok(pkg.dependencies['onesignal-expo-plugin']);
  assert.ok(pkg.dependencies['react-native-onesignal']);
});
