# iOS push report: Surefit (com.samayvashsht.momentummen, ASC 6834676114)
Branch `ios-push/spec-1213` (from `cursor/storekit2-paywall-spec-f2d8`). Not pushed; no EAS build/submit run.

## Already in base (PR #13, verified by reading code)
- RevenueCat fully gone (no `react-native-purchases` in package.json or src). Native StoreKit 2 via `expo-iap` (`src/lib/purchases.js`).
- 4 plans, product IDs (existing in code): `com.samayvashsht.momentummen.weekly / .monthly / .yearly / .lifetime` (lifetime = non-consumable, app-side 7-day trial in `lifetimeTrial.js`). Prices/intro offer come from App Store Connect / `qa/MomentumMen.storekit`; yearly's 7-day intro must be configured in ASC.
- Paywall right after onboarding (`pendingPaywall`), X close button from first frame (`close-paywall`), daily-first-open + after 5 key actions + gated features + settings triggers, Restore Purchases button.
- Onboarding already 10 screens (welcome, goal, level, body, equipment, schedule, focus, building, push primer, summary).

## Changed in this branch
- **Ads (all 5 formats)** in `src/ads/*`, `src/components/AdBanner.js`, `NativeAdCard.js`: banner (tabs), interstitial (after workout), rewarded (opt-in, unlocks Custom workout generator 24h), native (Progress screen), app-open (cold start / foreground). Old `src/lib/ads.js` removed.
- Ads gated by subscription (`usePro`): subscribers never request/see ads.
- **Consent**: UMP (`AdsConsent.gatherConsent`) then ATT (`expo-tracking-transparency`) then `mobileAds().initialize()`; runs only after onboarding for non-subscribers. No ad requests before it finishes.
- **Caps** (`src/ads/adGate.js`, pure): 1 full-screen ad / 3 min, 3 / session, none during onboarding, none while paywall visible or within 60s after it closes, no interstitial in first session, no app-open on first launch. Caps and unit IDs overridable via Firebase Remote Config (`src/ads/remoteConfig.js`, keys `admob_ios_<format>_unit_id`, `admob_fullscreen_min_interval_ms`, `admob_fullscreen_max_per_session`, `admob_post_paywall_quiet_ms`, `admob_reward_unlock_hours`); code defaults otherwise.
- **Test IDs**: `admob.config.js` holds ONLY Google TEST ids (iOS app id `ca-app-pub-3940256099942544~1458002511` and standard test units), each marked `// TEST`. Publisher `pub-1744216572388334`. Replace with real units when created (or via Remote Config).
- **SKAdNetworkItems**: 50 Google ids (copied from the Divi reference) via the plugin config in app.json; `NSUserTrackingUsageDescription` set.
- **Local notifications** (`src/lib/notifications.js`, `notificationPlan.js`): 3 daily (08:00 workout, 12:30 movement break, 18:30 streak), goal-aware copy; new **Settings screen** (gear on Home) with reminders opt-out switch, Go Pro / Manage subscription, Restore Purchases, privacy/terms, "© 2026 Krosz Inc".
- **OneSignal**: existing app id kept (`69c32112-5684-41eb-bb9b-4ad01162b241`, in app.json `extra.oneSignalAppId` and eas.json env); consent-gated init unchanged. **App Group: stripped from every target.** The Apple bundle IDs have no App Group assigned, so signing fails if any target carries `com.apple.security.application-groups`. `onesignal-expo-plugin` adds it to both the main entitlements and the NSE entitlements (and to the EAS `appExtensions` config), so the local plugin `plugins/withNoAppGroups.js` (last in app.json `plugins`) removes it using a finalized mod, which runs after all of OneSignal's mods; base/dangerous mods ran too early and were verified to leave the key in. Push still works without app groups; only badge counts and confirmed delivery degrade. Verified: `npx expo prebuild --platform ios --no-install --clean` then `grep -r application-groups ios/` returns nothing (main target `SurefitAiWorkoutCoach`, plus `OneSignalNotificationServiceExtension`). `ios/` is gitignored and was deleted.
- **Firebase**: `@react-native-firebase/app`, analytics, crashlytics, remote-config; `ios.googleServicesFile ./GoogleService-Info.plist`; plist added to `.gitignore` (not committed); `expo-build-properties` `ios.useFrameworks: "static"` plus `forceStaticLinking` for RNFB pods. RNFirebase 23.8.8 is CocoaPods, not SPM; do not switch this lockfile to `dynamic`. Events: `app_open`, `onboarding_complete`, `paywall_view`, `purchase` (+ existing `purchase_success/fail/attempt`), `ad_shown_interstitial`, `ad_shown_app_open`, `ad_impression_banner`, `ad_click_native`, `ad_reward_earned`. (RNFirebase analytics/remote-config ship no config plugin, so only `app` + `crashlytics` are listed.)
- app.json: version `1.0.1`, buildNumber `9`, `aps-environment` entitlement; eas.json: `appVersionSource: local`, production has no autoIncrement. Copyright strings in docs changed to "2026 Krosz Inc". Bundle id, `owner`, `extra.eas.projectId` untouched.

## Verification
- `npm install`: OK (Node 20 warns; Expo 58 wants Node >= 22).
- `npm test`: 48/48 pass (incl. new `ad-gate.test.mjs` for cap logic and `notification-plan.test.mjs`).
- `npm run typecheck` (repo uses a Babel syntax check; no tsc, project is plain JS): OK, 61 files.
- `npx expo config --type public`: OK (buildNumber 9, googleServicesFile, useFrameworks static).
- `npx expo-doctor`: 1 check failed: pre-existing SDK 58 patch/minor mismatches (expo 58.0.26 vs ~58.1.3, react-native 0.88.1 vs 0.88.2, expo-secure-store, react-native-screens, splash-screen, status-bar). Not changed ("keep Expo SDK as is").

## Remaining gaps
- Nothing was run on a device/simulator (no native build); ads, ATT/UMP, StoreKit and notifications are unverified at runtime.
- Real AdMob iOS units, and a UMP consent message in the AdMob console, still needed before production.
- Yearly 7-day intro offer and prices must exist in ASC for the paywall to show them.
- Analytics event for the ad-opt-in flow and rewarded unlock UX copy are minimal.
- `GoogleService-Info.plist` must be supplied to the EAS build (gitignored; use an EAS file secret).
