export type AdsState = {
  /** A rewarded ad is loaded and can be shown right now. */
  rewardedReady: boolean;
  /** The player is in a region where a way to change ad consent must be offered. */
  privacyOptionsRequired: boolean;
};
