# Surefit - Ai Workout Coach

Guided strength sessions for iPhone, with a timer or a rep counter and on-screen form cues.

Built with Expo and React Native.

## Features
- Beginner plan, workout player, and on-device progress (free)
- Intermediate and Advanced plans, plus a custom generator (Momentum Pro)
- Native StoreKit 2 purchases and paywall through `expo-iap` (no RevenueCat)
- Firebase Analytics + Crashlytics (requires `GoogleService-Info.plist` in the iOS project)
- OneSignal push (App ID in `app.json` `extra.oneSignalAppId`)
- AdMob banner + session interstitial for free users (`react-native-google-mobile-ads`)

## Run
```bash
npm ci
npx expo start
```

## Scripts
- `npm run typecheck` – syntax check all JavaScript entry files
- `npm run lint` – same as typecheck

Exercise stills in `assets/exercise-media/` come from Open Exercise Illustrations (CC0 1.0). See `assets/exercise-media/LICENSE-SOURCES.md`. Unmatched exercises use a neutral placeholder. Do not add files under `assets/gifs/`.
