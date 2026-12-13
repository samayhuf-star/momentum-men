import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { usePro } from '../context/ProContext';
import { shouldShowAds } from '../ads/adGate';
import { adUnitId } from '../ads/remoteConfig';
import { areAdsReady, preferNonPersonalizedAds } from '../ads/init';
import { logAdEvent } from '../lib/analytics';
import { colors } from '../theme';

/** Anchored adaptive banner for non-subscribers only; waits for consent/ATT/init. */
export default function AdBanner({ adsReady }) {
  const { isPro, loading } = usePro();
  if (loading || !shouldShowAds(isPro) || !adsReady || !areAdsReady()) return null;
  return (
    <View style={styles.wrap} testID="ad-banner-wrap">
      <BannerAd
        unitId={adUnitId('banner')}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        requestOptions={{ requestNonPersonalizedAdsOnly: preferNonPersonalizedAds() }}
        onAdLoaded={() => logAdEvent('ad_impression_banner')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.line, alignItems: 'center' },
});
