import type { AdsState } from './types';

export type { AdsState } from './types';

/**
 * The web build exists only to preview the game in a browser. There is no ad
 * SDK here: rewarded ads are granted instantly so the reward flows can be
 * tried, and interstitials are skipped.
 */
const state: AdsState = { rewardedReady: true, privacyOptionsRequired: false };

export function subscribeAds(): () => void {
  return () => {};
}

export function getAdsState(): AdsState {
  return state;
}

export async function initAds(): Promise<void> {}

export async function showRewarded(): Promise<boolean> {
  return true;
}

export async function showInterstitial(): Promise<boolean> {
  return false;
}

export async function showPrivacyOptions(): Promise<void> {}
