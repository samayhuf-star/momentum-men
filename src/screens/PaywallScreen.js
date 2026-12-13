import { setAdContext } from '../ads/fullscreen';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { usePro } from '../context/ProContext';
import {
  APPLE_EULA_URL,
  FREE_FEATURES,
  PLAN_ORDER,
  PRIVACY_URL,
  PRO_FEATURES,
  PRODUCT_IDS,
  TERMS_URL,
} from '../lib/pro';
import {
  getCachedProducts,
  loadStoreProducts,
  manageSubscriptions,
  onEntitlementChange,
  purchasePlan,
  restore,
  subscriptionProduct,
} from '../lib/purchases';
import { startLifetimeTrial } from '../lib/lifetimeTrial';
import {
  logPaywallView,
  logPurchaseAttempt,
  logTrialStart,
} from '../lib/analytics';
import {
  markPaywallShownThisSession,
  resetPaywallPromptCounters,
} from '../lib/paywallPolicy';
import { colors, radius, space, type } from '../theme';

function planLabel(plan) {
  if (plan === 'weekly') return 'Weekly';
  if (plan === 'monthly') return 'Monthly';
  if (plan === 'yearly') return 'Yearly';
  return 'Lifetime';
}

function planSubtitle(plan, product) {
  if (plan === 'lifetime') {
    return '7 days free, then $39.99 one-time';
  }
  if (plan === 'yearly' && product?.introductoryPricePaymentModeIOS === 'free') {
    const price = product.displayPrice || '$29.99';
    return `7 days free, then ${price}/year`;
  }
  const price = product?.displayPrice;
  if (!price) return 'Price from App Store';
  if (plan === 'weekly') return `${price}/week`;
  if (plan === 'monthly') return `${price}/month`;
  return `${price}/year`;
}

function PlanRow({ plan, selected, product, onSelect, testID }) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => onSelect(plan)}
      style={[styles.planRow, selected && styles.planRowOn]}
      testID={testID}
    >
      <View style={styles.planCopy}>
        <Text style={styles.planTitle}>{planLabel(plan)}</Text>
        <Text style={styles.planSub}>{planSubtitle(plan, product)}</Text>
      </View>
      <View style={[styles.radio, selected && styles.radioOn]}>
        {selected ? <Ionicons name="checkmark" size={14} color={colors.onAccent} /> : null}
      </View>
    </TouchableOpacity>
  );
}

export default function PaywallScreen({ navigation, route }) {
  const placement = route?.params?.placement ?? 'settings';
  const initialPlan = route?.params?.preselectedPlan ?? 'yearly';
  const { isPro, refresh } = usePro();
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState(initialPlan);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    markPaywallShownThisSession();
    setAdContext({ paywallVisible: true });
    logPaywallView(placement);
    loadStoreProducts().then(() => setReady(true));
    const off = onEntitlementChange((entitled) => {
      if (entitled) refresh().then(() => navigation.goBack());
    });
    return () => {
      off();
      setAdContext({ paywallVisible: false });
    };
  }, [placement, navigation, refresh]);

  useEffect(() => {
    if (route?.params?.preselectedPlan) setSelected(route.params.preselectedPlan);
  }, [route?.params?.preselectedPlan]);

  const products = getCachedProducts();
  const lifetimeProduct = products.lifetime;

  const selectedProduct = useMemo(() => {
    if (selected === 'lifetime') return lifetimeProduct;
    return subscriptionProduct(selected);
  }, [selected, lifetimeProduct, ready]);

  const dismiss = useCallback(async () => {
    await resetPaywallPromptCounters();
    navigation.goBack();
  }, [navigation]);

  const afterPurchase = useCallback(async () => {
    await refresh();
    await resetPaywallPromptCounters();
    navigation.goBack();
  }, [navigation, refresh]);

  const onRestore = async () => {
    setBusy(true);
    setMessage('');
    try {
      const ok = await restore();
      await refresh();
      setMessage(ok ? 'Purchases restored.' : 'No active subscription found.');
      if (ok) await afterPurchase();
    } catch (e) {
      setMessage(e?.message ?? 'Restore failed.');
    } finally {
      setBusy(false);
    }
  };

  const onStartLifetimeTrial = async () => {
    setBusy(true);
    setMessage('');
    try {
      await startLifetimeTrial();
      await logTrialStart('lifetime_app_trial');
      await refresh();
      setMessage('7-day free access started. Enjoy Pro features.');
      setTimeout(() => afterPurchase(), 600);
    } catch (e) {
      setMessage(e?.message ?? 'Could not start trial.');
    } finally {
      setBusy(false);
    }
  };

  const onSubscribe = async () => {
    if (selected === 'lifetime') {
      setMessage('Choose Start 7-day free trial or Buy lifetime below.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const productId = PRODUCT_IDS[selected];
      await logPurchaseAttempt(productId, selected);
      await purchasePlan(selected);
      setMessage('Complete the purchase in the App Store sheet.');
    } catch (e) {
      setMessage(e?.message ?? 'Purchase could not start.');
    } finally {
      setBusy(false);
    }
  };

  const onBuyLifetime = async () => {
    setBusy(true);
    setMessage('');
    try {
      await logPurchaseAttempt(PRODUCT_IDS.lifetime, 'lifetime');
      await purchasePlan('lifetime');
      setMessage('Complete the purchase in the App Store sheet.');
    } catch (e) {
      setMessage(e?.message ?? 'Purchase could not start.');
    } finally {
      setBusy(false);
    }
  };

  if (isPro) {
    return (
      <SafeAreaView style={styles.center} testID="paywall">
        <Text style={styles.title}>Momentum Pro is active</Text>
        <TouchableOpacity style={styles.primary} onPress={() => manageSubscriptions()} testID="manage-subscription">
          <Text style={styles.primaryText}>Manage subscription</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={dismiss} testID="close-paywall">
          <Text style={styles.link}>Close</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  if (!ready) {
    return (
      <SafeAreaView style={styles.center} testID="paywall">
        <ActivityIndicator color={colors.accent} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.fill} testID="paywall">
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.topRow}>
          <Text style={styles.eyebrow}>MOMENTUM PRO</Text>
          <TouchableOpacity accessibilityRole="button" onPress={dismiss} testID="close-paywall" hitSlop={12}>
            <Ionicons name="close" size={26} color={colors.muted} />
          </TouchableOpacity>
        </View>
        <Text style={styles.title}>Unlock your full plan</Text>
        <Text style={styles.lead}>Intermediate & advanced programs plus the custom workout builder.</Text>

        {PLAN_ORDER.map((plan) => (
          <PlanRow
            key={plan}
            plan={plan}
            selected={selected === plan}
            product={plan === 'lifetime' ? lifetimeProduct : subscriptionProduct(plan)}
            onSelect={setSelected}
            testID={`plan-row-${plan}`}
          />
        ))}

        {selected === 'lifetime' ? (
          <View style={styles.lifetimeActions}>
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.primary}
              disabled={busy}
              onPress={onStartLifetimeTrial}
              testID="lifetime-start-trial"
            >
              <Text style={styles.primaryText}>Start 7-day free trial</Text>
            </TouchableOpacity>
            <Text style={styles.trialFine}>7 days free, then {lifetimeProduct?.displayPrice || '$39.99'} one-time</Text>
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.secondary}
              disabled={busy}
              onPress={onBuyLifetime}
              testID="lifetime-buy"
            >
              <Text style={styles.secondaryText}>Buy lifetime now</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.primary}
            disabled={busy}
            onPress={onSubscribe}
            testID="paywall-continue"
          >
            <Text style={styles.primaryText}>
              {selected === 'yearly' ? 'Start free trial' : 'Continue'}
            </Text>
          </TouchableOpacity>
        )}

        {busy ? <ActivityIndicator color={colors.accent} style={{ marginTop: space.md }} /> : null}
        {message ? <Text style={styles.message}>{message}</Text> : null}

        <Text style={styles.disclosure}>
          Payment is charged to your Apple ID. Subscriptions auto-renew unless cancelled at least 24 hours before the
          end of the period. Manage or cancel in Settings → Apple ID → Subscriptions.
        </Text>

        <View style={styles.featureBlock}>
          <Text style={styles.featureHead}>Free</Text>
          {FREE_FEATURES.map((line) => (
            <Text key={line} style={styles.featureLine}>· {line}</Text>
          ))}
          <Text style={[styles.featureHead, { marginTop: space.md }]}>Pro</Text>
          {PRO_FEATURES.map((line) => (
            <Text key={line} style={styles.featureLine}>· {line}</Text>
          ))}
        </View>

        <TouchableOpacity accessibilityRole="button" onPress={onRestore} disabled={busy} testID="restore-purchases">
          <Text style={styles.link}>Restore Purchases</Text>
        </TouchableOpacity>
        <View style={styles.legalRow}>
          <TouchableOpacity onPress={() => Linking.openURL(TERMS_URL)}>
            <Text style={styles.link}>Terms</Text>
          </TouchableOpacity>
          <Text style={styles.legalDot}>·</Text>
          <TouchableOpacity onPress={() => Linking.openURL(PRIVACY_URL)}>
            <Text style={styles.link}>Privacy</Text>
          </TouchableOpacity>
          <Text style={styles.legalDot}>·</Text>
          <TouchableOpacity onPress={() => Linking.openURL(APPLE_EULA_URL)}>
            <Text style={styles.link}>EULA</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: space.xl, paddingBottom: space.xxl },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg, padding: 24 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eyebrow: { color: colors.accent, fontWeight: '800', fontSize: type.caption, letterSpacing: 1 },
  title: { color: colors.text, fontSize: type.display, fontWeight: '800', marginTop: space.sm },
  lead: { color: colors.muted, fontSize: type.label, lineHeight: 22, marginTop: space.xs, marginBottom: space.lg },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.tile,
    padding: space.lg,
    marginBottom: space.sm,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  planRowOn: { borderColor: colors.accent },
  planCopy: { flex: 1 },
  planTitle: { color: colors.text, fontWeight: '800', fontSize: type.body },
  planSub: { color: colors.muted, fontSize: type.caption, marginTop: 4 },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  primary: {
    marginTop: space.lg,
    minHeight: 56,
    borderRadius: radius.button,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
  },
  primaryText: { color: colors.onAccent, fontWeight: '800', fontSize: type.label, letterSpacing: 0.6 },
  secondary: {
    marginTop: space.md,
    minHeight: 52,
    borderRadius: radius.button,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: { color: colors.accent, fontWeight: '800', fontSize: type.label },
  lifetimeActions: { marginTop: space.sm },
  trialFine: { color: colors.faint, fontSize: 11, textAlign: 'center', marginTop: space.sm },
  message: { color: colors.muted, textAlign: 'center', marginTop: space.md, fontSize: type.caption },
  disclosure: { color: colors.faint, fontSize: 11, lineHeight: 16, marginTop: space.lg },
  featureBlock: { marginTop: space.xl },
  featureHead: { color: colors.text, fontWeight: '800', marginBottom: space.xs },
  featureLine: { color: colors.muted, fontSize: type.caption, lineHeight: 20 },
  link: { color: colors.accent, fontWeight: '700', fontSize: type.label, textAlign: 'center', marginTop: space.lg },
  legalRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: space.sm, marginTop: space.md },
  legalDot: { color: colors.faint },
});