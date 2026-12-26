import React, { useEffect } from 'react';
import { View } from 'react-native';

/** Android is 100% free with ads: there is no paywall. Any navigation to this route just goes back. */
export default function PaywallScreen({ navigation }) {
  useEffect(() => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('Main');
  }, [navigation]);
  return <View />;
}
