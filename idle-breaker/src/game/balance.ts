/**
 * Every tunable number in the game lives here.
 * Lengths are in field units: the field is always FIELD_WIDTH units wide and
 * is scaled to fit the screen, so physics behaves the same on every device.
 */

// Field and brick grid
export const FIELD_WIDTH = 360;
export const MIN_FIELD_HEIGHT = 300;
export const BRICK_COLS = 7;
export const BRICK_ROWS = 8;
export const BRICK_GAP = 4;
export const BRICK_MARGIN_X = 10;
export const BRICK_TOP = 12;
export const BRICK_HEIGHT = 20;
export const BRICK_WIDTH =
  (FIELD_WIDTH - BRICK_MARGIN_X * 2 - BRICK_GAP * (BRICK_COLS - 1)) / BRICK_COLS;

// Balls
export const BALL_RADIUS = 5;
export const BALL_BASE_SPEED = 320; // units per second
export const BALL_SPEED_PER_LEVEL = 0.05;
export const MAX_SPEED_LEVEL = 21;
export const MAX_BALLS = 30;
/** Largest distance a ball moves in one physics sub-step, so it cannot skip through a brick. */
export const MAX_STEP = 4;
/** A ball never travels flatter than this, so it cannot get stuck bouncing side to side. */
export const MIN_VERTICAL_DIRECTION = 0.2;
export const BOUNCE_JITTER = 0.08; // radians
/** How long a brick stays lit after being hit. */
export const HIT_FLASH_SECONDS = 0.12;

// Stage difficulty and rewards
export const STAGE_BASE_HP = 10;
export const STAGE_HP_GROWTH = 1.3;
export const TOUGH_BRICK_CHANCE = 0.12;
export const TOUGH_BRICK_HP_MULTIPLIER = 3;
export const STAGE_CLEAR_BONUS = 0.25; // share of the stage's total coin value
export const STAGE_CLEAR_DELAY = 0.7; // seconds before the next stage appears

// Upgrade costs: base * growth^(level - 1)
export const UPGRADE_COST = {
  balls: { base: 50, growth: 2 },
  power: { base: 60, growth: 1.2 },
  speed: { base: 80, growth: 1.9 },
} as const;
export const BASE_DAMAGE = 10;
export const POWER_GROWTH = 1.09;

// Offline earnings
export const OFFLINE_MIN_SECONDS = 60;
export const OFFLINE_MAX_SECONDS = 4 * 60 * 60;
export const OFFLINE_EFFICIENCY = 0.5;
/** Seconds over which the measured income per second is averaged. */
export const INCOME_AVERAGE_SECONDS = 20;

// Rewarded-ad boost
export const BOOST_MULTIPLIER = 2;
export const BOOST_DURATION_MS = 5 * 60 * 1000;
export const BOOST_MAX_MS = 30 * 60 * 1000;
export const OFFLINE_AD_MULTIPLIER = 2;

// Interstitial pacing
export const INTERSTITIAL_EVERY_STAGES = 5;
export const INTERSTITIAL_MIN_INTERVAL_MS = 3 * 60 * 1000;
export const INTERSTITIAL_GRACE_MS = 2 * 60 * 1000; // none this soon after launch
