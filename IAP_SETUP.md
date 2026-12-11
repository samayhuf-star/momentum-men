# In-app purchases (StoreKit 2)

Purchases use **expo-iap** (StoreKit 2 on iOS). There is **no RevenueCat** in this app.

## Product IDs (App Store Connect)

| Plan | Product ID | Price | Trial |
|------|------------|-------|-------|
| Weekly | `com.samayvashsht.momentummen.weekly` | $2.99 | None |
| Monthly | `com.samayvashsht.momentummen.monthly` | $5.99 | None |
| Yearly | `com.samayvashsht.momentummen.yearly` | $29.99 | 7-day free (StoreKit intro) |
| Lifetime | `com.samayvashsht.momentummen.lifetime` | $39.99 non-consumable | 7-day **app-side** trial (Keychain via `expo-secure-store`) |

Lifetime trial copy in the paywall: **"7 days free, then $39.99 one-time"**. After 7 days, non-subscribers see the paywall with Lifetime pre-selected.

## Local testing

- Configure the Xcode scheme with `qa/MomentumMen.storekit`.
- Run a development or preview build (`expo run:ios` or EAS local iOS build). IAP does not work in Expo Go.

## Code map

- `src/lib/purchases.js` — connect, products, purchase, restore, entitlements
- `src/lib/lifetimeTrial.js` — lifetime trial start date (secure storage)
- `src/lib/paywallPolicy.js` — daily / usage paywall timing
- `src/screens/PaywallScreen.js` — native paywall UI
- `src/lib/pro.js` — product IDs and feature gates