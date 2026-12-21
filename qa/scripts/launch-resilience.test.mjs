import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { safeRequire, settleStartupTask } from '../../src/lib/safeNative.js';
import { runStartupTasks } from '../../src/lib/startup.js';

test('safeRequire returns null when a native module throws', () => {
  const loaded = safeRequire(() => {
    throw new Error('TurboModuleRegistry.getEnforcing(...): OneSignal could not be found');
  }, 'onesignal');
  assert.equal(loaded, null);
});

test('safeRequire returns the module when load succeeds', () => {
  assert.deepEqual(safeRequire(() => ({ ok: true }), 'ok'), { ok: true });
});

test('settleStartupTask swallows native rejections', async () => {
  const result = await settleStartupTask(async () => {
    throw new Error('Firebase not configured');
  }, 'firebase');
  assert.equal(result, undefined);
});

test('runStartupTasks continues when OneSignal, Remote Config, session and analytics throw', async () => {
  const calls = [];
  await runStartupTasks({
    initOneSignal: async () => {
      calls.push('onesignal');
      throw new Error('missing OneSignal native module');
    },
    loadAdRemoteConfig: async () => {
      calls.push('remote-config');
      throw new Error('No Firebase App [DEFAULT]');
    },
    loadAdSessionState: async () => {
      calls.push('session');
      throw new Error('AsyncStorage unavailable');
    },
    logAppOpen: async () => {
      calls.push('app-open');
      throw new Error('analytics native rejection');
    },
  });
  assert.deepEqual(calls.sort(), ['app-open', 'onesignal', 'remote-config', 'session']);
});

test('runStartupTasks still runs remaining work after a missing AdMob config throw', async () => {
  let sessionLoaded = false;
  await runStartupTasks({
    initOneSignal: async () => {},
    loadAdRemoteConfig: async () => {
      throw new Error('GADApplicationIdentifier missing');
    },
    loadAdSessionState: async () => {
      sessionLoaded = true;
    },
    logAppOpen: async () => {},
  });
  assert.equal(sessionLoaded, true);
});

test('ErrorBoundary exposes a launch fallback and App wraps the tree', () => {
  const boundary = readFileSync('src/components/ErrorBoundary.js', 'utf8');
  const app = readFileSync('App.js', 'utf8');
  const index = readFileSync('index.js', 'utf8');
  assert.match(boundary, /getDerivedStateFromError/);
  assert.match(boundary, /launch-error-fallback/);
  assert.match(app, /<ErrorBoundary>/);
  assert.match(app, /runStartupTasks/);
  assert.match(index, /LaunchFallback/);
  assert.match(index, /App module failed to load/);
});

test('startup native SDKs are loaded lazily instead of at import time', () => {
  const onesignal = readFileSync('src/lib/onesignal.js', 'utf8');
  const purchases = readFileSync('src/lib/purchases.js', 'utf8');
  const adsInit = readFileSync('src/ads/init.js', 'utf8');
  const remote = readFileSync('src/ads/remoteConfig.js', 'utf8');
  assert.doesNotMatch(onesignal, /import \{ OneSignal \} from 'react-native-onesignal'/);
  assert.match(onesignal, /require\('react-native-onesignal'\)/);
  assert.doesNotMatch(purchases, /from 'expo-iap'/);
  assert.match(purchases, /require\('expo-iap'\)/);
  assert.doesNotMatch(adsInit, /from 'react-native-google-mobile-ads'/);
  assert.doesNotMatch(remote, /from 'react-native-google-mobile-ads'/);
});

test('ErrorBoundary getDerivedStateFromError is implemented for render crashes', () => {
  const boundary = readFileSync('src/components/ErrorBoundary.js', 'utf8');
  assert.match(boundary, /static getDerivedStateFromError\(\) \{\s*return \{ hasError: true \};/);
  assert.match(boundary, /if \(this\.state\.hasError\)/);
});
