import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { usePro } from '../context/ProContext';
import { useProfile } from '../context/ProfileContext';
import { usePaywallPrompt } from '../hooks/usePaywallPrompt';
import { manageSubscriptions, restore } from '../lib/purchases';
import { notificationsEnabled, setNotificationsEnabled } from '../lib/notifications';
import { PRIVACY_URL, TERMS_URL } from '../lib/pro';
import { Linking } from 'react-native';
import { colors, radius } from '../theme';

export default function SettingsScreen({ navigation }) {
  const { isPro, refresh } = usePro();
  const { profile } = useProfile();
  const { openPaywall } = usePaywallPrompt(navigation);
  const [reminders, setReminders] = useState(true);

  useEffect(() => { notificationsEnabled().then(setReminders); }, []);

  const toggle = async (value) => {
    setReminders(value);
    await setNotificationsEnabled(value, profile);
  };

  const onRestore = async () => {
    const ok = await restore();
    await refresh();
    Alert.alert(ok ? 'Purchases restored' : 'Nothing to restore', ok ? 'Surefit Pro is active.' : 'No active purchase was found for this Apple ID.');
  };

  return (
    <SafeAreaView style={styles.container} testID="settings">
      <View style={styles.top}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close" onPress={() => navigation.goBack()} hitSlop={12} testID="settings-close">
          <Ionicons name="close" size={26} color={colors.muted} />
        </TouchableOpacity>
        <Text style={styles.title}>Settings</Text>
        <View style={{ width: 26 }} />
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Daily reminders</Text>
            <Text style={styles.sub}>Up to 3 short nudges a day: workout, movement break, streak.</Text>
          </View>
          <Switch value={reminders} onValueChange={toggle} testID="settings-reminders" />
        </View>
        {isPro ? (
          <Item label="Manage subscription" onPress={() => manageSubscriptions()} testID="settings-manage" />
        ) : (
          <Item label="Go Pro" onPress={() => openPaywall({ placement: 'settings' })} testID="settings-go-pro" />
        )}
        <Item label="Restore Purchases" onPress={onRestore} testID="settings-restore" />
        <Item label="Privacy Policy" onPress={() => Linking.openURL(PRIVACY_URL)} />
        <Item label="Terms of Use" onPress={() => Linking.openURL(TERMS_URL)} />
        <Text style={styles.sub}>© 2026 Krosz Inc</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Item({ label, onPress, testID }) {
  return (
    <TouchableOpacity accessibilityRole="button" style={styles.row} onPress={onPress} testID={testID}>
      <Text style={[styles.label, { flex: 1 }]}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  title: { fontSize: 18, fontWeight: '800', color: colors.text },
  scroll: { padding: 16, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: radius.button, padding: 16, borderWidth: 1, borderColor: colors.line },
  label: { fontSize: 16, fontWeight: '700', color: colors.text },
  sub: { fontSize: 13, color: colors.muted, marginTop: 2 },
});
