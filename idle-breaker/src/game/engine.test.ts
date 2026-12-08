import { BALL_RADIUS, BOOST_MULTIPLIER, BRICK_HEIGHT, BRICK_WIDTH, MAX_BALLS } from './balance';
import { ballDamage, upgradeCost } from './economy';
import { GameEngine, type SaveData } from './engine';

const FRAME = 1 / 60;
const FIELD_HEIGHT = 440;

function seeded(seed = 1): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function newGame(save: SaveData | null = null, now = 0): GameEngine {
  const engine = new GameEngine(save, now, seeded());
  engine.setFieldHeight(FIELD_HEIGHT);
  return engine;
}

/** Runs the simulation for `seconds`, returning the clock time it ended at. */
function run(engine: GameEngine, seconds: number, startMs = 0): number {
  let now = startMs;
  for (let frame = 0; frame < seconds * 60; frame++) {
    now += 1000 * FRAME;
    engine.tick(FRAME, now);
  }
  return now;
}

function firstBrick(engine: GameEngine) {
  const brick = engine.bricks.find((cell) => cell !== null);
  if (!brick) throw new Error('expected a brick');
  return brick;
}

function save(overrides: Partial<SaveData> = {}): SaveData {
  return {
    v: 1,
    coins: 0,
    totalEarned: 0,
    stage: 1,
    levels: { balls: 1, power: 1, speed: 1 },
    incomeRate: 0,
    boostUntil: 0,
    lastSeen: 0,
    offlineCoins: 0,
    offlineSeconds: 0,
    ...overrides,
  };
}

describe('a new game', () => {
  it('starts on stage 1 with one ball, bricks and no coins', () => {
    const engine = newGame();
    expect(engine.stage).toBe(1);
    expect(engine.balls).toHaveLength(1);
    expect(engine.bricks.some((cell) => cell !== null)).toBe(true);
    expect(engine.getSnapshot().coins).toBe(0);
    expect(engine.getSnapshot().offline).toBeNull();
  });
});

describe('simulation', () => {
  it('keeps every ball inside the field and moving at unit direction', () => {
    const engine = newGame(save({ coins: 0, levels: { balls: 12, power: 1, speed: 21 } }));
    for (let second = 0; second < 60; second++) {
      run(engine, 1, second * 1000);
      for (const ball of engine.balls) {
        expect(ball.x).toBeGreaterThanOrEqual(BALL_RADIUS - 1e-6);
        expect(ball.x).toBeLessThanOrEqual(engine.width - BALL_RADIUS + 1e-6);
        expect(ball.y).toBeGreaterThanOrEqual(BALL_RADIUS - 1e-6);
        expect(ball.y).toBeLessThanOrEqual(engine.height - BALL_RADIUS + 1e-6);
        expect(Math.hypot(ball.dx, ball.dy)).toBeCloseTo(1, 6);
      }
    }
  });

  it('never leaves a ball overlapping a brick', () => {
    const engine = newGame(save({ stage: 30, levels: { balls: 8, power: 1, speed: 10 } }));
    for (let frame = 0; frame < 60 * 30; frame++) {
      engine.tick(FRAME, frame * 1000 * FRAME);
      for (const ball of engine.balls) {
        for (const brick of engine.bricks) {
          if (!brick) continue;
          const dx = ball.x - Math.max(brick.x, Math.min(ball.x, brick.x + BRICK_WIDTH));
          const dy = ball.y - Math.max(brick.y, Math.min(ball.y, brick.y + BRICK_HEIGHT));
          expect(Math.hypot(dx, dy)).toBeGreaterThanOrEqual(BALL_RADIUS - 1e-6);
        }
      }
    }
  });

  it('clears stages on its own and pays for the damage dealt', () => {
    const engine = newGame();
    run(engine, 180);
    expect(engine.stage).toBeGreaterThan(1);
    expect(engine.coins).toBeGreaterThan(0);
    expect(engine.incomeRate).toBeGreaterThan(0);
  });

  it('reports destroyed bricks and cleared stages as events', () => {
    const engine = newGame();
    const seen = new Set<string>();
    let now = 0;
    while (engine.stage === 1 && now < 300_000) {
      now = run(engine, 1, now);
      for (const event of engine.drainEvents()) seen.add(event.type);
    }
    expect(seen.has('destroyed')).toBe(true);
    expect(seen.has('stageCleared')).toBe(true);
    expect(engine.drainEvents()).toHaveLength(0);
  });
});

describe('tapping', () => {
  it('damages the brick under the finger and pays for it', () => {
    const engine = newGame(save({ stage: 10 }));
    const brick = firstBrick(engine);
    const before = brick.hp;
    engine.tap(brick.x + 3, brick.y + 3);
    expect(brick.hp).toBe(before - ballDamage(1));
    expect(engine.coins).toBe(ballDamage(1));
  });

  it('reports a hit, or a destroyed brick, as coming from a tap', () => {
    const engine = newGame(save({ stage: 10 }));
    const brick = firstBrick(engine);
    engine.tap(brick.x + 3, brick.y + 3);
    expect(engine.drainEvents()).toContainEqual({ type: 'hit', col: brick.col, byTap: true });

    const weak = newGame();
    const target = firstBrick(weak);
    weak.tap(target.x + 3, target.y + 3);
    expect(weak.drainEvents()).toContainEqual(
      expect.objectContaining({ type: 'destroyed', col: target.col, byTap: true }),
    );
  });

  it('does nothing on empty space', () => {
    const engine = newGame();
    engine.tap(engine.width / 2, engine.height - 20);
    expect(engine.coins).toBe(0);
  });

  it('pays double while a boost is running', () => {
    const engine = newGame(save({ stage: 10 }));
    engine.activateBoost(0);
    const brick = firstBrick(engine);
    engine.tap(brick.x + 3, brick.y + 3);
    expect(engine.coins).toBe(ballDamage(1) * BOOST_MULTIPLIER);
    expect(engine.getSnapshot().boostRemainingMs).toBeGreaterThan(0);
  });
});

describe('upgrades', () => {
  it('cannot be bought without enough coins', () => {
    const engine = newGame();
    expect(engine.buy('balls')).toBe(false);
    expect(engine.balls).toHaveLength(1);
  });

  it('spend coins, raise the level and add a ball', () => {
    const cost = upgradeCost('balls', 1);
    const engine = newGame(save({ coins: cost + 5 }));
    expect(engine.buy('balls')).toBe(true);
    expect(engine.coins).toBe(5);
    expect(engine.levels.balls).toBe(2);
    expect(engine.balls).toHaveLength(2);
    expect(engine.getSnapshot().levels.balls).toBe(2);
  });

  it('stop at the maximum level', () => {
    const engine = newGame(save({ coins: 1e30, levels: { balls: MAX_BALLS, power: 1, speed: 1 } }));
    expect(engine.buy('balls')).toBe(false);
    expect(engine.balls).toHaveLength(MAX_BALLS);
  });
});

describe('saving and offline earnings', () => {
  it('restores what was saved', () => {
    const first = newGame(save({ coins: 1234, stage: 7, levels: { balls: 3, power: 4, speed: 2 } }));
    const restored = newGame(JSON.parse(JSON.stringify(first.serialize(5000))), 5000);
    expect(restored.coins).toBe(1234);
    expect(restored.stage).toBe(7);
    expect(restored.levels).toEqual({ balls: 3, power: 4, speed: 2 });
    expect(restored.balls).toHaveLength(3);
  });

  it('offers offline earnings after time away, and pays them once', () => {
    const hour = 3600 * 1000;
    const engine = newGame(save({ incomeRate: 10, lastSeen: 0 }), hour);
    const offline = engine.getSnapshot().offline;
    expect(offline).toEqual({ seconds: 3600, coins: 18_000 });
    engine.claimOffline(2);
    expect(engine.coins).toBe(36_000);
    expect(engine.getSnapshot().offline).toBeNull();
    engine.claimOffline(2);
    expect(engine.coins).toBe(36_000);
  });

  it('keeps unclaimed offline earnings across a restart', () => {
    const hour = 3600 * 1000;
    const engine = newGame(save({ incomeRate: 10, lastSeen: 0 }), hour);
    const restored = newGame(engine.serialize(hour), hour);
    expect(restored.getSnapshot().offline?.coins).toBe(18_000);
  });

  it('credits time spent in the background', () => {
    const engine = newGame(save({ incomeRate: 10, lastSeen: 0 }), 0);
    engine.pause(1000);
    expect(engine.serialize(50_000).lastSeen).toBe(1000);
    engine.resume(1000 + 600_000);
    expect(engine.getSnapshot().offline).toEqual({ seconds: 600, coins: 3000 });
  });

  it('survives a damaged save file', () => {
    const broken = {
      v: 1,
      coins: NaN,
      stage: -3,
      levels: { balls: 9999, power: 'x' },
      lastSeen: 'yesterday',
    } as unknown as SaveData;
    const engine = newGame(broken, 1000);
    expect(engine.coins).toBe(0);
    expect(engine.stage).toBe(1);
    expect(engine.levels).toEqual({ balls: MAX_BALLS, power: 1, speed: 1 });
    expect(engine.getSnapshot().offline).toBeNull();
  });
});

describe('snapshot subscription', () => {
  it('notifies listeners and replaces the snapshot as the game runs', () => {
    const engine = newGame();
    const before = engine.getSnapshot();
    let calls = 0;
    const unsubscribe = engine.subscribe(() => calls++);
    run(engine, 1);
    expect(calls).toBeGreaterThan(0);
    expect(engine.getSnapshot()).not.toBe(before);
    unsubscribe();
    const settled = calls;
    run(engine, 1, 1000);
    expect(calls).toBe(settled);
  });
});
