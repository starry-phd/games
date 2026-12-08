import {
  BALL_RADIUS,
  BOOST_MULTIPLIER,
  BOUNCE_JITTER,
  BRICK_COLS,
  BRICK_GAP,
  BRICK_HEIGHT,
  BRICK_MARGIN_X,
  BRICK_ROWS,
  BRICK_TOP,
  BRICK_WIDTH,
  FIELD_WIDTH,
  HIT_FLASH_SECONDS,
  INCOME_AVERAGE_SECONDS,
  MAX_STEP,
  MIN_FIELD_HEIGHT,
  MIN_VERTICAL_DIRECTION,
  STAGE_CLEAR_BONUS,
  STAGE_CLEAR_DELAY,
} from './balance';
import {
  ballDamage,
  ballSpeed,
  extendBoost,
  maxLevel,
  offlineEarnings,
  STARTING_LEVELS,
  UPGRADE_IDS,
  upgradeCost,
  type OfflineEarnings,
  type UpgradeId,
  type UpgradeLevels,
} from './economy';
import { createStage, type Brick, type BrickGrid } from './stage';

export type Ball = { x: number; y: number; dx: number; dy: number };

/** Things the screen may want to react to (effects, sound, ads). Drained once per frame. */
export type GameEvent =
  | { type: 'hit'; col: number; byTap: boolean }
  | { type: 'destroyed'; x: number; y: number; col: number; color: number; byTap: boolean }
  | { type: 'tap'; x: number; y: number }
  | { type: 'stageCleared'; stage: number };

export type SaveData = {
  v: 1;
  coins: number;
  totalEarned: number;
  stage: number;
  levels: UpgradeLevels;
  incomeRate: number;
  boostUntil: number;
  lastSeen: number;
  offlineCoins: number;
  offlineSeconds: number;
};

/** Immutable view of the game for the React UI; replaced a few times per second. */
export type GameSnapshot = {
  coins: number;
  incomePerSecond: number;
  stage: number;
  stageProgress: number;
  levels: UpgradeLevels;
  boostRemainingMs: number;
  offline: OfflineEarnings | null;
};

const SNAPSHOT_INTERVAL = 0.1;
const TAP_TOLERANCE = 6;
const CELL_WIDTH = BRICK_WIDTH + BRICK_GAP;
const CELL_HEIGHT = BRICK_HEIGHT + BRICK_GAP;
const FLAT_HORIZONTAL = Math.sqrt(1 - MIN_VERTICAL_DIRECTION * MIN_VERTICAL_DIRECTION);

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function validNumber(value: unknown, fallback: number, min = 0): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min ? value : fallback;
}

export class GameEngine {
  readonly width = FIELD_WIDTH;
  height = MIN_FIELD_HEIGHT;

  bricks: BrickGrid = [];
  balls: Ball[] = [];

  coins = 0;
  totalEarned = 0;
  stage = 1;
  levels: UpgradeLevels = { ...STARTING_LEVELS };
  boostUntil = 0;
  /** Average coins per second earned by the balls, before any boost. */
  incomeRate = 0;
  offline: OfflineEarnings | null = null;

  private alive: Brick[] = [];
  private stageTotalHp = 1;
  private stageRemainingHp = 1;
  private clearTimer = 0;
  private incomeSamples = 0;
  private earnedThisSecond = 0;
  private secondTimer = 0;
  private snapshotTimer = 0;
  private nowMs: number;
  private pausedAt: number | null = null;
  private events: GameEvent[] = [];
  private listeners = new Set<() => void>();
  private snapshot: GameSnapshot;

  constructor(
    save: SaveData | null,
    nowMs: number,
    private readonly random: () => number = Math.random,
  ) {
    this.nowMs = nowMs;
    if (save) this.restore(save, nowMs);
    this.startStage(this.stage);
    for (let i = 0; i < this.levels.balls; i++) this.spawnBall();
    this.snapshot = this.buildSnapshot();
  }

  // ---- React subscription (useSyncExternalStore) ----

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): GameSnapshot => this.snapshot;

  // ---- Frame loop ----

  setFieldHeight(height: number): void {
    this.height = Math.max(MIN_FIELD_HEIGHT, height);
    for (const ball of this.balls) {
      ball.y = Math.min(ball.y, this.height - BALL_RADIUS);
    }
  }

  tick(dt: number, nowMs: number): void {
    this.nowMs = nowMs;

    if (this.clearTimer > 0) {
      this.clearTimer -= dt;
      if (this.clearTimer <= 0) this.startStage(this.stage + 1);
    }

    for (const brick of this.alive) {
      if (brick.flash > 0) brick.flash = Math.max(0, brick.flash - dt);
    }

    const distance = ballSpeed(this.levels.speed) * dt;
    const damage = ballDamage(this.levels.power);
    for (const ball of this.balls) this.moveBall(ball, distance, damage);

    this.secondTimer += dt;
    while (this.secondTimer >= 1) {
      this.secondTimer -= 1;
      this.recordIncomeSample();
    }

    this.snapshotTimer += dt;
    if (this.snapshotTimer >= SNAPSHOT_INTERVAL) this.publish();
  }

  /** Returns this frame's events and clears the queue. */
  drainEvents(): GameEvent[] {
    if (this.events.length === 0) return this.events;
    const drained = this.events;
    this.events = [];
    return drained;
  }

  // ---- Player actions ----

  tap(x: number, y: number): void {
    this.events.push({ type: 'tap', x, y });
    let target: Brick | null = null;
    let nearest = Infinity;
    for (const brick of this.alive) {
      if (
        x < brick.x - TAP_TOLERANCE ||
        x > brick.x + BRICK_WIDTH + TAP_TOLERANCE ||
        y < brick.y - TAP_TOLERANCE ||
        y > brick.y + BRICK_HEIGHT + TAP_TOLERANCE
      ) {
        continue;
      }
      const cx = brick.x + BRICK_WIDTH / 2 - x;
      const cy = brick.y + BRICK_HEIGHT / 2 - y;
      const distance = cx * cx + cy * cy;
      if (distance < nearest) {
        nearest = distance;
        target = brick;
      }
    }
    if (target) this.hitBrick(target, ballDamage(this.levels.power), false);
  }

  canBuy(id: UpgradeId): boolean {
    const level = this.levels[id];
    return level < maxLevel(id) && this.coins >= upgradeCost(id, level);
  }

  buy(id: UpgradeId): boolean {
    if (!this.canBuy(id)) return false;
    this.coins -= upgradeCost(id, this.levels[id]);
    this.levels = { ...this.levels, [id]: this.levels[id] + 1 };
    if (id === 'balls') this.spawnBall();
    this.publish();
    return true;
  }

  activateBoost(nowMs: number): void {
    this.nowMs = nowMs;
    this.boostUntil = extendBoost(this.boostUntil, nowMs);
    this.publish();
  }

  claimOffline(multiplier: number): void {
    if (!this.offline) return;
    const amount = this.offline.coins * multiplier;
    this.coins += amount;
    this.totalEarned += amount;
    this.offline = null;
    this.publish();
  }

  // ---- App lifecycle and saving ----

  /** The app went to the background; the frame loop stops until `resume`. */
  pause(nowMs: number): void {
    if (this.pausedAt === null) this.pausedAt = nowMs;
  }

  resume(nowMs: number): void {
    if (this.pausedAt === null) return;
    this.addOffline(offlineEarnings(this.incomeRate, this.pausedAt, nowMs));
    this.pausedAt = null;
    this.nowMs = nowMs;
    this.publish();
  }

  serialize(nowMs: number): SaveData {
    return {
      v: 1,
      coins: this.coins,
      totalEarned: this.totalEarned,
      stage: this.stage,
      levels: this.levels,
      incomeRate: this.incomeRate,
      boostUntil: this.boostUntil,
      lastSeen: this.pausedAt ?? nowMs,
      offlineCoins: this.offline?.coins ?? 0,
      offlineSeconds: this.offline?.seconds ?? 0,
    };
  }

  private restore(save: SaveData, nowMs: number): void {
    this.coins = validNumber(save.coins, 0);
    this.totalEarned = validNumber(save.totalEarned, this.coins);
    this.stage = Math.floor(validNumber(save.stage, 1, 1));
    const levels = { ...STARTING_LEVELS };
    for (const id of UPGRADE_IDS) {
      const level = Math.floor(validNumber(save.levels?.[id], 1, 1));
      levels[id] = Math.min(level, maxLevel(id));
    }
    this.levels = levels;
    this.incomeRate = validNumber(save.incomeRate, 0);
    // A saved average is already settled; do not let the first second overwrite it.
    if (this.incomeRate > 0) this.incomeSamples = INCOME_AVERAGE_SECONDS;
    this.boostUntil = validNumber(save.boostUntil, 0);

    const unclaimed = validNumber(save.offlineCoins, 0);
    if (unclaimed > 0) {
      this.offline = { coins: unclaimed, seconds: validNumber(save.offlineSeconds, 0) };
    }
    this.addOffline(offlineEarnings(this.incomeRate, validNumber(save.lastSeen, nowMs), nowMs));
  }

  private addOffline(earned: OfflineEarnings | null): void {
    if (!earned) return;
    this.offline = {
      coins: (this.offline?.coins ?? 0) + earned.coins,
      seconds: (this.offline?.seconds ?? 0) + earned.seconds,
    };
  }

  // ---- Simulation ----

  private startStage(stage: number): void {
    this.stage = stage;
    this.bricks = createStage(stage);
    this.alive = this.bricks.filter((brick): brick is Brick => brick !== null);
    this.stageTotalHp = this.alive.reduce((sum, brick) => sum + brick.maxHp, 0);
    this.stageRemainingHp = this.stageTotalHp;
    this.clearTimer = 0;
  }

  private spawnBall(): void {
    const angle = (this.random() - 0.5) * (Math.PI / 1.5);
    this.balls.push({
      x: this.width * (0.3 + 0.4 * this.random()),
      y: this.height - BALL_RADIUS - 10,
      dx: Math.sin(angle),
      dy: -Math.cos(angle),
    });
  }

  private moveBall(ball: Ball, distance: number, damage: number): void {
    let remaining = distance;
    while (remaining > 0) {
      const step = Math.min(remaining, MAX_STEP);
      remaining -= step;
      ball.x += ball.dx * step;
      ball.y += ball.dy * step;

      let bounced = false;
      if (ball.x < BALL_RADIUS) {
        ball.x = BALL_RADIUS;
        ball.dx = Math.abs(ball.dx);
        bounced = true;
      } else if (ball.x > this.width - BALL_RADIUS) {
        ball.x = this.width - BALL_RADIUS;
        ball.dx = -Math.abs(ball.dx);
        bounced = true;
      }
      if (ball.y < BALL_RADIUS) {
        ball.y = BALL_RADIUS;
        ball.dy = Math.abs(ball.dy);
        bounced = true;
      } else if (ball.y > this.height - BALL_RADIUS) {
        ball.y = this.height - BALL_RADIUS;
        // The floor works like an invisible paddle: it sends the ball at a
        // brick, so the last few bricks of a stage do not take forever.
        if (!this.aimAtBrick(ball)) ball.dy = -Math.abs(ball.dy);
        continue;
      }

      const brick = this.collide(ball);
      if (brick) {
        this.hitBrick(brick, damage, true);
        bounced = true;
      }
      if (bounced) this.settleDirection(ball);
    }
  }

  private aimAtBrick(ball: Ball): boolean {
    if (this.alive.length === 0) return false;
    const target = this.alive[Math.floor(this.random() * this.alive.length)];
    const dx = target.x + BRICK_WIDTH * this.random() - ball.x;
    const dy = target.y + BRICK_HEIGHT / 2 - ball.y;
    const length = Math.hypot(dx, dy);
    if (length === 0 || dy >= 0) return false;
    ball.dx = dx / length;
    ball.dy = dy / length;
    return true;
  }

  /** Finds the brick the ball overlaps, pushes the ball out of it and reflects it. */
  private collide(ball: Ball): Brick | null {
    const row0 = Math.floor((ball.y - BALL_RADIUS - BRICK_TOP) / CELL_HEIGHT);
    const row1 = Math.floor((ball.y + BALL_RADIUS - BRICK_TOP) / CELL_HEIGHT);
    if (row0 >= BRICK_ROWS || row1 < 0) return null;
    const col0 = Math.floor((ball.x - BALL_RADIUS - BRICK_MARGIN_X) / CELL_WIDTH);
    const col1 = Math.floor((ball.x + BALL_RADIUS - BRICK_MARGIN_X) / CELL_WIDTH);

    let hit: Brick | null = null;
    let hitDistance = BALL_RADIUS * BALL_RADIUS;
    let offsetX = 0;
    let offsetY = 0;
    for (let row = Math.max(row0, 0); row <= Math.min(row1, BRICK_ROWS - 1); row++) {
      for (let col = Math.max(col0, 0); col <= Math.min(col1, BRICK_COLS - 1); col++) {
        const brick = this.bricks[row * BRICK_COLS + col];
        if (!brick) continue;
        const dx = ball.x - clamp(ball.x, brick.x, brick.x + BRICK_WIDTH);
        const dy = ball.y - clamp(ball.y, brick.y, brick.y + BRICK_HEIGHT);
        const distance = dx * dx + dy * dy;
        if (distance < hitDistance) {
          hit = brick;
          hitDistance = distance;
          offsetX = dx;
          offsetY = dy;
        }
      }
    }
    if (!hit) return null;

    if (hitDistance > 1e-9) {
      // Ball centre is outside the brick: bounce off the nearest face or corner.
      const length = Math.sqrt(hitDistance);
      const nx = offsetX / length;
      const ny = offsetY / length;
      ball.x += nx * (BALL_RADIUS - length);
      ball.y += ny * (BALL_RADIUS - length);
      const into = ball.dx * nx + ball.dy * ny;
      if (into < 0) {
        ball.dx -= 2 * into * nx;
        ball.dy -= 2 * into * ny;
      }
    } else {
      // Ball centre ended up inside the brick: leave through the closest side.
      const left = ball.x - hit.x;
      const right = hit.x + BRICK_WIDTH - ball.x;
      const top = ball.y - hit.y;
      const bottom = hit.y + BRICK_HEIGHT - ball.y;
      const nearest = Math.min(left, right, top, bottom);
      if (nearest === left) {
        ball.x = hit.x - BALL_RADIUS;
        ball.dx = -Math.abs(ball.dx);
      } else if (nearest === right) {
        ball.x = hit.x + BRICK_WIDTH + BALL_RADIUS;
        ball.dx = Math.abs(ball.dx);
      } else if (nearest === top) {
        ball.y = hit.y - BALL_RADIUS;
        ball.dy = -Math.abs(ball.dy);
      } else {
        ball.y = hit.y + BRICK_HEIGHT + BALL_RADIUS;
        ball.dy = Math.abs(ball.dy);
      }
    }
    return hit;
  }

  /** After a bounce: add a little randomness and keep the ball from going flat. */
  private settleDirection(ball: Ball): void {
    const angle = (this.random() - 0.5) * 2 * BOUNCE_JITTER;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    let dx = ball.dx * cos - ball.dy * sin;
    let dy = ball.dx * sin + ball.dy * cos;
    if (Math.abs(dy) < MIN_VERTICAL_DIRECTION) {
      dy = dy > 0 ? MIN_VERTICAL_DIRECTION : -MIN_VERTICAL_DIRECTION;
      dx = dx < 0 ? -FLAT_HORIZONTAL : FLAT_HORIZONTAL;
    }
    const length = Math.hypot(dx, dy);
    ball.dx = dx / length;
    ball.dy = dy / length;
  }

  private hitBrick(brick: Brick, damage: number, byBall: boolean): void {
    const dealt = Math.min(brick.hp, damage);
    if (dealt <= 0) return;
    brick.hp -= dealt;
    brick.flash = HIT_FLASH_SECONDS;
    this.stageRemainingHp -= dealt;
    this.earn(dealt, byBall);
    if (brick.hp > 0) {
      this.events.push({ type: 'hit', col: brick.col, byTap: !byBall });
      return;
    }

    this.bricks[brick.row * BRICK_COLS + brick.col] = null;
    this.alive.splice(this.alive.indexOf(brick), 1);
    this.events.push({
      type: 'destroyed',
      x: brick.x + BRICK_WIDTH / 2,
      y: brick.y + BRICK_HEIGHT / 2,
      col: brick.col,
      color: brick.color,
      byTap: !byBall,
    });
    if (this.alive.length === 0) {
      this.earn(STAGE_CLEAR_BONUS * this.stageTotalHp, byBall);
      this.events.push({ type: 'stageCleared', stage: this.stage });
      this.clearTimer = STAGE_CLEAR_DELAY;
    }
  }

  private earn(base: number, countsAsIncome: boolean): void {
    const amount = base * (this.nowMs < this.boostUntil ? BOOST_MULTIPLIER : 1);
    this.coins += amount;
    this.totalEarned += amount;
    // Taps are left out so the offline rate reflects what the balls earn alone.
    if (countsAsIncome) this.earnedThisSecond += base;
  }

  private recordIncomeSample(): void {
    const earned = this.earnedThisSecond;
    this.earnedThisSecond = 0;
    if (this.incomeSamples < INCOME_AVERAGE_SECONDS) {
      // Plain mean while warming up, then an exponential moving average.
      this.incomeRate = (this.incomeRate * this.incomeSamples + earned) / (this.incomeSamples + 1);
      this.incomeSamples++;
    } else {
      this.incomeRate += (earned - this.incomeRate) / INCOME_AVERAGE_SECONDS;
    }
  }

  // ---- Snapshot ----

  private buildSnapshot(): GameSnapshot {
    const boostRemainingMs = Math.max(0, this.boostUntil - this.nowMs);
    return {
      coins: this.coins,
      incomePerSecond: this.incomeRate * (boostRemainingMs > 0 ? BOOST_MULTIPLIER : 1),
      stage: this.stage,
      stageProgress: 1 - this.stageRemainingHp / this.stageTotalHp,
      levels: this.levels,
      boostRemainingMs,
      offline: this.offline,
    };
  }

  private publish(): void {
    this.snapshotTimer = 0;
    this.snapshot = this.buildSnapshot();
    for (const listener of this.listeners) listener();
  }
}
