import { BRICK_COLS } from './balance';
import type { GameEvent } from './engine';

export const NOTE_COUNT = 7;
type NoteIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type SoundId =
  | `hit-${NoteIndex}`
  | `chime-${NoteIndex}`
  | 'buy'
  | 'coins'
  | 'stage-clear';

export type Cue = { sound: SoundId; volume: number };

/** Ball hits are quiet background texture: at most about nine a second. */
const HIT_GAP_MS = 110;
const CHIME_GAP_MS = 70;

export const VOLUME = {
  hit: 0.3,
  tapHit: 0.45,
  chime: 0.55,
  stageClear: 0.7,
  buy: 0.6,
  coins: 0.7,
} as const;

/** The brick grid plays like a xylophone: low notes on the left, high on the right. */
export function noteForColumn(col: number): NoteIndex {
  const note = Math.round((col * (NOTE_COUNT - 1)) / (BRICK_COLS - 1));
  return Math.max(0, Math.min(NOTE_COUNT - 1, note)) as NoteIndex;
}

/**
 * Chooses which sounds to play for a frame's game events. With thirty balls
 * there can be a hundred hits a second, so most are dropped: each frame plays
 * at most one sound, spaced out in time. What the player does by tapping is
 * always heard, and a broken brick is preferred over a mere hit.
 */
export class SoundCues {
  private lastHitMs = -Infinity;
  private lastChimeMs = -Infinity;

  fromEvents(events: readonly GameEvent[], nowMs: number): Cue[] {
    let hitCol = -1;
    let hitByTap = false;
    let chimeCol = -1;
    let chimeByTap = false;
    let stageCleared = false;

    for (const event of events) {
      if (event.type === 'stageCleared') {
        stageCleared = true;
      } else if (event.type === 'destroyed') {
        if (chimeCol < 0 || (event.byTap && !chimeByTap)) chimeCol = event.col;
        chimeByTap ||= event.byTap;
      } else if (event.type === 'hit') {
        if (hitCol < 0 || (event.byTap && !hitByTap)) hitCol = event.col;
        hitByTap ||= event.byTap;
      }
    }

    if (stageCleared) {
      this.lastChimeMs = nowMs;
      return [{ sound: 'stage-clear', volume: VOLUME.stageClear }];
    }
    if (chimeCol >= 0 && (chimeByTap || nowMs - this.lastChimeMs >= CHIME_GAP_MS)) {
      this.lastChimeMs = nowMs;
      return [{ sound: `chime-${noteForColumn(chimeCol)}`, volume: VOLUME.chime }];
    }
    if (hitCol < 0) return [];
    if (hitByTap) {
      this.lastHitMs = nowMs;
      return [{ sound: `hit-${noteForColumn(hitCol)}`, volume: VOLUME.tapHit }];
    }
    const quietSince = Math.max(this.lastHitMs, this.lastChimeMs - HIT_GAP_MS / 2);
    if (nowMs - quietSince < HIT_GAP_MS) return [];
    this.lastHitMs = nowMs;
    return [{ sound: `hit-${noteForColumn(hitCol)}`, volume: VOLUME.hit }];
  }
}
