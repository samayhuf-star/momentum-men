# StoreKit 2 paywall implementation report

## Branch

`cursor/storekit2-paywall-spec-f2d8`

## Summary

- Removed RevenueCat (`react-native-purchases`, `react-native-purchases-ui`) entirely.
- Added native **expo-iap** (StoreKit 2) with a custom `PaywallScreen`.
- Paywall after onboarding (not between steps), plus daily first-open or every **5** key actions (`PAYWALL_KEY_ACTIONS_BEFORE_PROMPT`), at most once per session.
- **Lifetime** 7-day trial is **app-side** (Keychain via `expo-secure-store`), labelled **"7 days free, then $39.99 one-time"**.
- Firebase Analytics events + Crashlytics hooks; AdMob test units for free tier ads.
- Updated `qa/MomentumMen.storekit` to match ASC product IDs and pricing.

## Product IDs

| Plan | Product ID |
|------|------------|
| Weekly ($2.99, no trial) | `com.samayvashsht.momentummen.weekly` |
| Monthly ($5.99, no trial) | `com.samayvashsht.momentummen.monthly` |
| Yearly ($29.99, StoreKit 7-day intro) | `com.samayvashsht.momentummen.yearly` |
| Lifetime ($39.99, app-side 7-day trial) | `com.samayvashsht.momentummen.lifetime` |

## Firebase events

`app_open`, `onboarding_complete`, `paywall_view` (`placement`: post_onboarding | daily | usage | settings), `trial_start`, `purchase_attempt`, `purchase_success`, `purchase_fail`.

## Blockers / follow-ups

1. **GoogleService-Info.plist** and **google-services.json** are not in the repo — add before production Firebase Analytics/Crashlytics will report in builds.
2. **AdMob** uses Google test app/unit IDs unless `EXPO_PUBLIC_ADMOB_BANNER_IOS` / `EXPO_PUBLIC_ADMOB_INTERSTITIAL_IOS` are set.
3. IAP requires a **dev client / EAS iOS build** with `qa/MomentumMen.storekit` on the Xcode scheme (not Expo Go).
4. OneSignal App ID is present in `app.json` (`69c32112-5684-41eb-bb9b-4ad01162b241`); confirm the iOS extension/profile in EAS matches your OneSignal dashboard.