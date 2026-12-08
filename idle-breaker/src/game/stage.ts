import {
  BRICK_COLS,
  BRICK_GAP,
  BRICK_HEIGHT,
  BRICK_MARGIN_X,
  BRICK_ROWS,
  BRICK_TOP,
  BRICK_WIDTH,
  TOUGH_BRICK_CHANCE,
  TOUGH_BRICK_HP_MULTIPLIER,
} from './balance';
import { stageBrickHp } from './economy';

export type Brick = {
  col: number;
  row: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  tough: boolean;
  /** Index into the renderer's brick palette. */
  color: number;
  /** Seconds of hit-flash left; purely visual. */
  flash: number;
};

/** One slot per grid cell, row by row; null where there is no brick. */
export type BrickGrid = (Brick | null)[];

type Pattern = (col: number, row: number, random: () => number) => boolean;

const MID = (BRICK_COLS - 1) / 2;

const PATTERNS: Pattern[] = [
  (_c, r) => r < 4,
  (c, r) => r < 6 && (c + r) % 2 === 0,
  (c, r) => r < 5 && Math.abs(c - MID) <= r,
  (c, r) => r < 7 && c % 2 === 0,
  (c, r) => Math.abs(c - MID) + Math.abs(r - 3) <= 3,
  (c, r) => r < 6 && (r === 0 || r === 5 || c === 0 || c === BRICK_COLS - 1),
  (_c, r) => r < 6,
  (_c, r, random) => r < 7 && random() < 0.7,
  (_c, r) => r % 2 === 0,
  () => true,
];

/** Small deterministic generator, so a stage always looks the same. */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function brickX(col: number): number {
  return BRICK_MARGIN_X + col * (BRICK_WIDTH + BRICK_GAP);
}

export function brickY(row: number): number {
  return BRICK_TOP + row * (BRICK_HEIGHT + BRICK_GAP);
}

export function createStage(stage: number): BrickGrid {
  const random = seededRandom(stage * 7919);
  const pattern = PATTERNS[(stage - 1) % PATTERNS.length];
  const baseHp = stageBrickHp(stage);
  const grid: BrickGrid = [];
  for (let row = 0; row < BRICK_ROWS; row++) {
    for (let col = 0; col < BRICK_COLS; col++) {
      if (!pattern(col, row, random)) {
        grid.push(null);
        continue;
      }
      const tough = random() < TOUGH_BRICK_CHANCE;
      const hp = baseHp * (tough ? TOUGH_BRICK_HP_MULTIPLIER : 1);
      grid.push({
        col,
        row,
        x: brickX(col),
        y: brickY(row),
        hp,
        maxHp: hp,
        tough,
        color: row + stage,
        flash: 0,
      });
    }
  }
  return grid;
}
