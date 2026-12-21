# Surefit 1.0.1 cold-launch crash audit

Guideline 2.1(a): Surefit 1.0.1 (build 12) crashed on launch on iPhone 18 Pro Max and iPad Air M4, iOS/iPadOS 27.3. This note records what static analysis and `expo prebuild` verified on `ios-push/spec-1213`. No EAS build or App Store submission was run.

## Verified native findings

1. **Firebase is never configured on Expo SDK 58.** `@react-native-firebase/app@23.8.8` inserts `FirebaseApp.configure()` only when `AppDelegate.swift` contains `factory.startReactNative()` or `self.moduleName`. Expo 58 starts React Native from `SceneDelegate` (iOS 27 scene lifecycle). Prebuild logs: `Unable to determine correct Firebase insertion point in AppDelegate.swift. Skipping Firebase addition.` The generated AppDelegate imports `FirebaseCore` and never calls `configure()`.
2. **Missing `GoogleService-Info.plist` fails prebuild**, it does not silently ship. `ios.googleServicesFile` is set and the file is gitignored. A clean `npx expo prebuild --platform ios --no-install --clean` without the plist exits with `ENOENT` copying `GoogleService-Info.plist`. If build 12 reached App Review, EAS almost certainly had the file. JS Firebase calls still fail when native configure is skipped.
3. **`useFrameworks: "dynamic"` is the wrong recipe for this lockfile.** Installed RNFirebase is 23.8.8 and resolves Firebase via CocoaPods `Firebase/CoreOnly` 12.10.0, not SPM. Dynamic linkage was introduced in `231da03` with the message “RNFirebase SPM requires it”. Expo SDK 58 + RN 0.88.1 + `useFrameworks: dynamic` + default precompiled modules has a documented launch crash: `Library not loaded: @rpath/ReactNativeDependencies.framework/ReactNativeDependencies`. That dyld abort happens before JS, on iPhone and on iPad compatibility mode (`supportsTablet: false`).
4. **AdMob Info.plist is present after a successful prebuild.** The Google Mobile Ads plugin writes `GADApplicationIdentifier` (`ca-app-pub-3940256099942544~1458002511`, Google sample id). Missing app id is a known instant iOS crash; this project is not missing it.
5. **OneSignal App Group stripping still works.** After prebuild, the main entitlements contain only `aps-environment=production`.

## JS startup findings

- `App.js` called `initOneSignal`, `loadAdRemoteConfig`, `loadAdSessionState`, and `logAppOpen` on mount. Several of those already had try/catch, but `react-native-onesignal`, `react-native-google-mobile-ads`, and `expo-iap` were imported at module load. Those packages use `TurboModuleRegistry.getEnforcing` / `requireNativeModule`, which throw during import if the native binary is missing — before any ErrorBoundary can render.
- There was no top-level React ErrorBoundary.
- `ProProvider` called StoreKit on launch without a surrounding try/finally, so a thrown IAP init could leave the tree unloaded.

## Fixes in this branch

- Restore `useFrameworks: "static"` and `forceStaticLinking` for the four RNFirebase pods.
- Add `plugins/withIosLaunchHardening.js` to configure Firebase only when a readable `GoogleService-Info.plist` is in the bundle, and to set `$RNFirebaseAsStaticFramework` / `$RNGoogleMobileAdsAsStaticFramework`.
- Guard startup SDK work, lazy-load OneSignal / AdMob / IAP, wrap the tree in `ErrorBoundary`, and catch App module load failure in `index.js`.

## Remaining device / ASC checks

Crash logs from App Store Connect or the build 12 `.ips` file are still required to confirm whether Review hit the dyld missing-framework abort, a Firebase native exception, or a JS import crash. After the next binary:

1. Confirm the EAS build log includes `GoogleService-Info.plist` and does **not** contain `Skipping Firebase addition`.
2. Confirm the built `AppDelegate.swift` contains the guarded `FirebaseApp.configure(options:)`.
3. Cold-launch a fresh install on a real iPhone and on iPad (compatibility mode) at least five times.
4. Upload dSYMs and re-check Crashlytics / ASC crash reports.
5. Do not submit until Samay’s explicit permission, a real-device recording, and the 20-point Apple Final Check.
