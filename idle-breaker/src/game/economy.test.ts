import { interstitialDue } from './ad-pacing';
import {
  BOOST_DURATION_MS,
  BOOST_MAX_MS,
  INTERSTITIAL_EVERY_STAGES,
  INTERSTITIAL_GRACE_MS,
  INTERSTITIAL_MIN_INTERVAL_MS,
  OFFLINE_EFFICIENCY,
  OFFLINE_MAX_SECONDS,
} from './balance';
import {
  ballDamage,
  extendBoost,
  offlineEarnings,
  stageBrickHp,
  upgradeCost,
  UPGRADE_IDS,
} from './economy';

describe('progression curves', () => {
  it('every power level hits harder than the one before', () => {
    for (let level = 1; level < 300; level++) {
      expect(ballDamage(level + 1)).toBeGreaterThan(ballDamage(level));
    }
  });

  it('every stage is tougher than the one before', () => {
    for (let stage = 1; stage < 200; stage++) {
      expect(stageBrickHp(stage + 1)).toBeGreaterThan(stageBrickHp(stage));
    }
  });

  it('a new game breaks a first-stage brick in one hit', () => {
    expect(ballDamage(1)).toBeGreaterThanOrEqual(stageBrickHp(1));
  });

  it('every upgrade costs more at each level', () => {
    for (const id of UPGRADE_IDS) {
      for (let level = 1; level < 30; level++) {
        expect(upgradeCost(id, level + 1)).toBeGreaterThan(upgradeCost(id, level));
      }
    }
  });
});

describe('offlineEarnings', () => {
  const now = 1_000_000_000;

  it('ignores short absences', () => {
    expect(offlineEarnings(10, now - 30_000, now)).toBeNull();
  });

  it('pays the offline share of the income rate', () => {
    expect(offlineEarnings(10, now - 600_000, now)).toEqual({
      seconds: 600,
      coins: 600 * 10 * OFFLINE_EFFICIENCY,
    });
  });

  it('caps very long absences', () => {
    const week = 7 * 24 * 3600 * 1000;
    expect(offlineEarnings(10, now - week, now)?.seconds).toBe(OFFLINE_MAX_SECONDS);
  });

  it('pays nothing if the clock went backwards or there is no income', () => {
    expect(offlineEarnings(10, now + 600_000, now)).toBeNull();
    expect(offlineEarnings(0, now - 600_000, now)).toBeNull();
    expect(offlineEarnings(NaN, now - 600_000, now)).toBeNull();
  });
});

describe('extendBoost', () => {
  const now = 5_000_000;

  it('starts a fresh boost from now', () => {
    expect(extendBoost(0, now)).toBe(now + BOOST_DURATION_MS);
  });

  it('adds time to a running boost', () => {
    expect(extendBoost(now + 60_000, now)).toBe(now + 60_000 + BOOST_DURATION_MS);
  });

  it('never extends past the cap', () => {
    expect(extendBoost(now + BOOST_MAX_MS, now)).toBe(now + BOOST_MAX_MS);
  });
});

describe('interstitialDue', () => {
  const start = 0;
  const later = INTERSTITIAL_GRACE_MS + INTERSTITIAL_MIN_INTERVAL_MS;
  const milestone = INTERSTITIAL_EVERY_STAGES;

  it('shows only after milestone stages', () => {
    expect(interstitialDue(milestone, later, start, 0)).toBe(true);
    expect(interstitialDue(milestone + 1, later, start, 0)).toBe(false);
    expect(interstitialDue(0, later, start, 0)).toBe(false);
  });

  it('waits out the grace period after launch', () => {
    expect(interstitialDue(milestone, INTERSTITIAL_GRACE_MS - 1, start, -later)).toBe(false);
  });

  it('keeps its distance from the previous full-screen ad', () => {
    expect(interstitialDue(milestone, later, start, later - 1000)).toBe(false);
  });
});
