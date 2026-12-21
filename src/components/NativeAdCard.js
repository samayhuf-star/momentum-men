import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { usePro } from '../context/ProContext';
import { shouldShowAds } from '../ads/adGate';
import { loadGoogleMobileAds } from '../ads/googleMobileAds';
import { adUnitId } from '../ads/remoteConfig';
import { areAdsReady, preferNonPersonalizedAds } from '../ads/init';
import { logAdEvent } from '../lib/analytics';
import { colors, radius } from '../theme';

/** Native ad card (labelled "Ad") for non-subscribers, shown in the Progress list. */
export default function NativeAdCard({ adsReady }) {
  const { isPro } = usePro();
  const show = shouldShowAds(isPro) && adsReady && areAdsReady();
  const [ad, setAd] = useState(null);
  const gma = loadGoogleMobileAds();

  useEffect(() => {
    if (!show) return undefined;
    const NativeAd = gma?.NativeAd;
    if (!NativeAd) return undefined;
    let cancelled = false;
    let loaded = null;
    NativeAd.createForAdRequest(adUnitId('native'), {
      requestNonPersonalizedAdsOnly: preferNonPersonalizedAds(),
    })
      .then((n) => {
        if (cancelled) { n.destroy(); return; }
        loaded = n;
        setAd(n);
      })
      .catch(() => {});
    return () => { cancelled = true; loaded?.destroy(); };
  }, [show]);

  if (!show || !ad || !gma) return null;
  const { NativeAdView, NativeAsset, NativeAssetType, NativeMediaView } = gma;
  if (!NativeAdView || !NativeAsset || !NativeAssetType) return null;
  return (
    <NativeAdView nativeAd={ad} style={styles.card} testID="native-ad-card">
      <View style={styles.row}>
        {ad.icon ? (
          <NativeAsset assetType={NativeAssetType.ICON}>
            <Image source={{ uri: ad.icon.url }} style={styles.icon} />
          </NativeAsset>
        ) : null}
        <View style={{ flex: 1 }}>
          <View style={styles.row}>
            <Text style={styles.badge}>Ad</Text>
            <NativeAsset assetType={NativeAssetType.HEADLINE}>
              <Text style={styles.headline} numberOfLines={1}>{ad.headline}</Text>
            </NativeAsset>
          </View>
          {ad.body ? (
            <NativeAsset assetType={NativeAssetType.BODY}>
              <Text style={styles.body} numberOfLines={2}>{ad.body}</Text>
            </NativeAsset>
          ) : null}
        </View>
      </View>
      {ad.mediaContent && NativeMediaView ? <NativeMediaView resizeMode="cover" style={styles.media} /> : null}
      {ad.callToAction ? (
        <NativeAsset assetType={NativeAssetType.CALL_TO_ACTION}>
          <View style={styles.cta} onTouchEnd={() => logAdEvent('ad_click_native')}>
            <Text style={styles.ctaText}>{ad.callToAction}</Text>
          </View>
        </NativeAsset>
      ) : null}
    </NativeAdView>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.button, padding: 12, marginTop: 12, borderWidth: 1, borderColor: colors.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  icon: { width: 40, height: 40, borderRadius: 10 },
  badge: { fontSize: 10, fontWeight: '800', color: colors.muted, borderWidth: 1, borderColor: colors.muted, borderRadius: 4, paddingHorizontal: 4 },
  headline: { flex: 1, color: colors.text, fontWeight: '700' },
  body: { color: colors.muted, fontSize: 13, marginTop: 4 },
  media: { width: '100%', height: 140, borderRadius: 10, marginTop: 8 },
  cta: { marginTop: 8, alignSelf: 'flex-start', backgroundColor: colors.accent, borderRadius: 12, paddingVertical: 6, paddingHorizontal: 14 },
  ctaText: { color: colors.onAccent, fontWeight: '800', fontSize: 13 },
});
