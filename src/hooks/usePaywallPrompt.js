import { useCallback, useEffect, useRef } from 'react';
import { usePro } from '../context/ProContext';
import {
  evaluateAutomaticPaywallPrompt,
  markPaywallShownThisSession,
  notePaywallKeyAction,
  resetPaywallPromptCounters,
  wasPaywallShownThisSession,
} from '../lib/paywallPolicy';
import { logPaywallView } from '../lib/analytics';

export function usePaywallPrompt(navigation) {
  const { isPro, loading } = usePro();
  const checkedOpen = useRef(false);

  const openPaywall = useCallback(
    async ({ placement, preselectedPlan } = {}) => {
      markPaywallShownThisSession();
      await resetPaywallPromptCounters();
      await logPaywallView(placement ?? 'settings');
      navigation.navigate('Paywall', {
        placement: placement ?? 'settings',
        preselectedPlan,
      });
    },
    [navigation]
  );

  useEffect(() => {
    if (loading || isPro || checkedOpen.current) return;
    checkedOpen.current = true;
    (async () => {
      if (wasPaywallShownThisSession()) return;
      const prompt = await evaluateAutomaticPaywallPrompt({ isPro });
      if (prompt) await openPaywall(prompt);
    })();
  }, [loading, isPro, openPaywall]);

  const noteKeyAction = useCallback(async () => {
    if (loading || isPro) return;
    await notePaywallKeyAction({
      isPro,
      onNavigate: (prompt) => openPaywall(prompt),
    });
  }, [loading, isPro, openPaywall]);

  return { openPaywall, noteKeyAction };
}