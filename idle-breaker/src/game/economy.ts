import {
  BALL_BASE_SPEED,
  BALL_SPEED_PER_LEVEL,
  BASE_DAMAGE,
  BOOST_DURATION_MS,
  BOOST_MAX_MS,
  MAX_BALLS,
  MAX_SPEED_LEVEL,
  OFFLINE_EFFICIENCY,
  OFFLINE_MAX_SECONDS,
  OFFLINE_MIN_SECONDS,
  POWER_GROWTH,
  STAGE_BASE_HP,
  STAGE_HP_GROWTH,
  UPGRADE_COST,
} from './balance';

export type UpgradeId = 'balls' | 'power' | 'speed';
export const UPGRADE_IDS: readonly UpgradeId[] = ['balls', 'power', 'speed'];
export type UpgradeLevels = Record<UpgradeId, number>;

export const STARTING_LEVELS: UpgradeLevels = { balls: 1, power: 1, speed: 1 };

/**
 * Health of an ordinary brick. Every point of damage dealt pays one coin, so
 * this is also what a brick is worth.
 */
export function stageBrickHp(stage: number): number {
  return Math.round(STAGE_BASE_HP * Math.pow(STAGE_HP_GROWTH, stage - 1));
}

export function ballDamage(powerLevel: number): number {
  return Math.round(BASE_DAMAGE * Math.pow(POWER_GROWTH, powerLevel - 1));
}

export function ballSpeed(speedLevel: number): number {
  return BALL_BASE_SPEED * (1 + BALL_SPEED_PER_LEVEL * (speedLevel - 1));
}

export function maxLevel(id: UpgradeId): number {
  if (id === 'balls') return MAX_BALLS;
  if (id === 'speed') return MAX_SPEED_LEVEL;
  return Infinity;
}

/** Cost of going from `level` to `level + 1`. */
export function upgradeCost(id: UpgradeId, level: number): number {
  const { base, growth } = UPGRADE_COST[id];
  return Math.ceil(base * Math.pow(growth, level - 1));
}

export type OfflineEarnings = { seconds: number; coins: number };

/**
 * What the player earned while away. Returns null when the absence was too
 * short to mention, or when the device clock moved backwards.
 */
export function offlineEarnings(
  incomePerSecond: number,
  lastSeenMs: number,
  nowMs: number,
): OfflineEarnings | null {
  const away = (nowMs - lastSeenMs) / 1000;
  if (!(away >= OFFLINE_MIN_SECONDS) || !(incomePerSecond > 0)) return null;
  const seconds = Math.min(away, OFFLINE_MAX_SECONDS);
  const coins = Math.floor(incomePerSecond * seconds * OFFLINE_EFFICIENCY);
  return coins > 0 ? { seconds, coins } : null;
}

/** New boost end time after one more rewarded ad. Time stacks up to BOOST_MAX_MS ahead. */
export function extendBoost(boostUntilMs: number, nowMs: number): number {
  return Math.min(Math.max(boostUntilMs, nowMs) + BOOST_DURATION_MS, nowMs + BOOST_MAX_MS);
}
