import { logAdEvent } from '../lib/analytics';
import { canOfferRewarded } from './adGate';
import { loadGoogleMobileAds } from './googleMobileAds';
import { adUnitId } from './remoteConfig';
import { getAdContext, setFullScreenAdShowing } from './fullscreen';
import { areAdsReady, preferNonPersonalizedAds, waitForAdsReady } from './init';

export function rewardedOfferAvailable(entitled) {
  const c = getAdContext();
  return canOfferRewarded({ entitled, onboarding: c.onboarding, paywallVisible: c.paywallVisible });
}

/** Opt-in rewarded ad -> 'earned' | 'dismissed' | 'unavailable'. Not counted against the cap. */
export async function showRewardedAd(entitled) {
  if (!rewardedOfferAvailable(entitled)) return 'unavailable';
  if (!areAdsReady() && !(await waitForAdsReady())) return 'unavailable';
  try {
    const gma = loadGoogleMobileAds();
    const RewardedAd = gma?.RewardedAd;
    const RewardedAdEventType = gma?.RewardedAdEventType;
    const AdEventType = gma?.AdEventType;
    if (!RewardedAd || !RewardedAdEventType || !AdEventType) return 'unavailable';
    const a = RewardedAd.createForAdRequest(adUnitId('rewarded'), {
      requestNonPersonalizedAdsOnly: preferNonPersonalizedAds(),
    });
    return await new Promise((resolve) => {
      let earned = false;
      let done = false;
      const finish = (r) => {
        if (done) return;
        done = true;
        setFullScreenAdShowing(false);
        offL(); offE(); offR(); offC();
        resolve(r);
      };
      const offL = a.addAdEventListener(RewardedAdEventType.LOADED, () => {
        setFullScreenAdShowing(true);
        a.show().catch(() => finish('unavailable'));
      });
      const offR = a.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => { earned = true; });
      const offC = a.addAdEventListener(AdEventType.CLOSED, () => {
        if (earned) logAdEvent('ad_reward_earned');
        finish(earned ? 'earned' : 'dismissed');
      });
      const offE = a.addAdEventListener(AdEventType.ERROR, () => finish('unavailable'));
      a.load();
    });
  } catch {
    setFullScreenAdShowing(false);
    return 'unavailable';
  }
}
