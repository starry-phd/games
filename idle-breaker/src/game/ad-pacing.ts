import {
  INTERSTITIAL_EVERY_STAGES,
  INTERSTITIAL_GRACE_MS,
  INTERSTITIAL_MIN_INTERVAL_MS,
} from './balance';

/**
 * Whether to show an interstitial after `clearedStage`. Ads appear only at a
 * stage boundary, never right after launch, and never close to another
 * full-screen ad (rewarded ads count), so the game stays relaxing.
 */
export function interstitialDue(
  clearedStage: number,
  nowMs: number,
  sessionStartMs: number,
  lastFullscreenAdMs: number,
): boolean {
  if (clearedStage < 1 || clearedStage % INTERSTITIAL_EVERY_STAGES !== 0) return false;
  if (nowMs - sessionStartMs < INTERSTITIAL_GRACE_MS) return false;
  return nowMs - lastFullscreenAdMs >= INTERSTITIAL_MIN_INTERVAL_MS;
}
