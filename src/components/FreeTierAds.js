import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { usePro } from '../context/ProContext';
import { BannerAd, BannerAdSize, IOS_BANNER_UNIT, initAds } from '../lib/ads';
import { colors } from '../theme';

export default function FreeTierAds() {
  const { isPro, loading } = usePro();

  useEffect(() => {
    if (!loading && !isPro) initAds();
  }, [loading, isPro]);

  if (loading || isPro) return null;

  return (
    <View style={styles.wrap} testID="ad-banner-wrap">
      <BannerAd unitId={IOS_BANNER_UNIT} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    alignItems: 'center',
  },
});