import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { patchAppDelegateSource } = require('../../plugins/withIosLaunchHardening.js');

const app = JSON.parse(readFileSync('app.json', 'utf8'));
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));

function pluginEntry(name) {
  return app.expo.plugins.find((entry) => (Array.isArray(entry) ? entry[0] : entry) === name);
}

test('Firebase plist path is declared and gitignored so EAS must supply the file', () => {
  assert.equal(app.expo.ios.googleServicesFile, './GoogleService-Info.plist');
  const gitignore = readFileSync('.gitignore', 'utf8');
  assert.match(gitignore, /GoogleService-Info\.plist/);
});

test('RNFirebase 23 uses static frameworks, not the v26+ SPM dynamic recipe', () => {
  const buildProps = pluginEntry('expo-build-properties');
  assert.equal(buildProps[1].ios.useFrameworks, 'static');
  assert.deepEqual(buildProps[1].ios.forceStaticLinking, [
    'RNFBApp',
    'RNFBAnalytics',
    'RNFBCrashlytics',
    'RNFBRemoteConfig',
  ]);
  assert.equal(pkg.dependencies['@react-native-firebase/app'], '^23.8.8');
});

test('launch hardening plugin runs after Firebase and OneSignal plugins', () => {
  const names = app.expo.plugins.map((entry) => (Array.isArray(entry) ? entry[0] : entry));
  assert.ok(names.includes('@react-native-firebase/app'));
  assert.ok(names.includes('./plugins/withIosLaunchHardening'));
  assert.ok(names.indexOf('./plugins/withIosLaunchHardening') > names.indexOf('@react-native-firebase/app'));
});

test('static app.json omits Google test AdMob App IDs and keeps ATT copy', () => {
  assert.equal(pluginEntry('react-native-google-mobile-ads'), undefined);
  assert.equal(JSON.stringify(app).includes('3940256099942544'), false);
  assert.ok(app.expo.ios.infoPlist.NSUserTrackingUsageDescription);
  assert.equal(
    app.expo.extra.googleMobileAds.userTrackingUsageDescription,
    app.expo.ios.infoPlist.NSUserTrackingUsageDescription,
  );
  assert.equal(app.expo.extra.googleMobileAds.skAdNetworkItems.length, 50);
});

test('Expo 58 scene AppDelegate gets a guarded FirebaseApp.configure call', () => {
  const expo58Delegate = `internal import Expo
import React
import ReactAppDependencyProvider

@main
class AppDelegate: ExpoAppDelegate, ExpoReactNativeFactoryProvider {
  public override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    let factory = ExpoReactNativeFactory(delegate: ReactNativeDelegate())
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }
}
`;
  const patched = patchAppDelegateSource(expo58Delegate);
  assert.match(patched, /import FirebaseCore/);
  assert.match(patched, /GoogleService-Info/);
  assert.match(patched, /FirebaseOptions\(contentsOfFile: plistPath\)/);
  assert.match(patched, /FirebaseApp\.configure\(options: options\)/);
  assert.doesNotMatch(patched, /FirebaseApp\.configure\(\)/);
});

test('unguarded FirebaseApp.configure() is rewritten to the plist guard', () => {
  const src = `import FirebaseCore
class AppDelegate {
  func application() {
    FirebaseApp.configure()
  }
}
`;
  const patched = patchAppDelegateSource(src);
  assert.match(patched, /FirebaseOptions\(contentsOfFile: plistPath\)/);
  assert.equal(patched.includes('FirebaseApp.configure()\n'), false);
});
