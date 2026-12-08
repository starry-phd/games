import {
  getTrackingPermissionsAsync,
  PermissionStatus,
  requestTrackingPermissionsAsync,
} from 'expo-tracking-transparency';
import { Platform } from 'react-native';
import mobileAds, {
  AdEventType,
  AdsConsent,
  AdsConsentPrivacyOptionsRequirementStatus,
  InterstitialAd,
  RewardedAd,
  RewardedAdEventType,
  type AdsConsentInfo,
} from 'react-native-google-mobile-ads';

import { adUnits } from './ad-units';
import type { AdsState } from './types';

export type { AdsState } from './types';

const RETRY_BASE_MS = 15_000;
const RETRY_MAX_MS = 5 * 60_000;
/** On some devices the reward event arrives just after the ad closes. */
const REWARD_GRACE_MS = 500;

type Slot = {
  ad: RewardedAd | InterstitialAd;
  rewarded: boolean;
  earned: boolean;
  failures: number;
  /** Resolves the promise returned to the caller of show. */
  finish: ((completed: boolean) => void) | null;
};

let state: AdsState = { rewardedReady: false, privacyOptionsRequired: false };
const listeners = new Set<() => void>();
let started = false;
let rewardedSlot: Slot | null = null;
let interstitialSlot: Slot | null = null;

function setState(patch: Partial<AdsState>): void {
  state = { ...state, ...patch };
  for (const listener of listeners) listener();
}

export function subscribeAds(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getAdsState(): AdsState {
  return state;
}

function applyConsentInfo(info: AdsConsentInfo): void {
  setState({
    privacyOptionsRequired:
      info.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED,
  });
}

function settle(slot: Slot, completed: boolean): void {
  const finish = slot.finish;
  slot.finish = null;
  finish?.(completed);
}

function createSlot(ad: RewardedAd | InterstitialAd, rewarded: boolean): Slot {
  const slot: Slot = { ad, rewarded, earned: false, failures: 0, finish: null };
  const setReady = (ready: boolean) => {
    if (rewarded) setState({ rewardedReady: ready });
  };

  // One listener for every event of this ad; the cast covers the two ad
  // classes having differently typed (but compatible) listener signatures.
  (ad as RewardedAd).addAdEventsListener(({ type }) => {
    switch (type) {
      case AdEventType.LOADED:
      case RewardedAdEventType.LOADED:
        slot.failures = 0;
        setReady(true);
        break;
      case RewardedAdEventType.EARNED_REWARD:
        slot.earned = true;
        break;
      case AdEventType.CLOSED:
        setReady(false);
        if (slot.rewarded && !slot.earned) {
          setTimeout(() => settle(slot, slot.earned), REWARD_GRACE_MS);
        } else {
          settle(slot, true);
        }
        ad.load();
        break;
      case AdEventType.ERROR: {
        setReady(false);
        settle(slot, false);
        slot.failures++;
        const delay = Math.min(RETRY_BASE_MS * 2 ** (slot.failures - 1), RETRY_MAX_MS);
        setTimeout(() => ad.load(), delay);
        break;
      }
    }
  });
  ad.load();
  return slot;
}

function show(slot: Slot | null): Promise<boolean> {
  if (!slot || !slot.ad.loaded || slot.finish) return Promise.resolve(false);
  return new Promise((resolve) => {
    slot.earned = false;
    slot.finish = resolve;
    slot.ad.show().catch(() => settle(slot, false));
  });
}

/**
 * Asks for ad consent where the law requires it (Google UMP), then for the iOS
 * tracking permission, and only then starts the ad SDK and preloads ads.
 * Safe to call more than once.
 */
export async function initAds(): Promise<void> {
  if (started) return;
  started = true;

  let consent: AdsConsentInfo;
  try {
    consent = await AdsConsent.gatherConsent();
  } catch (error) {
    // Usually no network. Fall back to whatever consent an earlier session stored.
    console.warn('Could not update ad consent.', error);
    consent = await AdsConsent.getConsentInfo();
  }
  applyConsentInfo(consent);

  if (Platform.OS === 'ios') {
    const { status } = await getTrackingPermissionsAsync();
    if (status === PermissionStatus.UNDETERMINED) await requestTrackingPermissionsAsync();
  }

  if (!consent.canRequestAds) {
    // No ads this session; try again from scratch next launch.
    started = false;
    return;
  }

  await mobileAds().initialize();
  rewardedSlot = createSlot(RewardedAd.createForAdRequest(adUnits.rewarded), true);
  interstitialSlot = createSlot(InterstitialAd.createForAdRequest(adUnits.interstitial), false);
}

/** Resolves true only when the player watched far enough to earn the reward. */
export function showRewarded(): Promise<boolean> {
  return show(rewardedSlot);
}

/** Resolves true when an interstitial was shown and closed. */
export function showInterstitial(): Promise<boolean> {
  return show(interstitialSlot);
}

export async function showPrivacyOptions(): Promise<void> {
  try {
    applyConsentInfo(await AdsConsent.showPrivacyOptionsForm());
  } catch (error) {
    console.warn('Could not show the privacy options form.', error);
  }
}
