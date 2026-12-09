import { BRICK_COLS } from './balance';
import type { GameEvent } from './engine';
import { NOTE_COUNT, noteForColumn, SoundCues, VOLUME } from './sound-cues';

const LAST = BRICK_COLS - 1;

const hit = (col: number, byTap = false): GameEvent => ({ type: 'hit', col, byTap });
const destroyed = (col: number, byTap = false): GameEvent => ({
  type: 'destroyed',
  x: 0,
  y: 0,
  col,
  color: 0,
  byTap,
});
const stageCleared: GameEvent = { type: 'stageCleared', stage: 1 };

describe('noteForColumn', () => {
  it('uses the whole scale, lowest note on the left', () => {
    expect(noteForColumn(0)).toBe(0);
    expect(noteForColumn(LAST)).toBe(NOTE_COUNT - 1);
  });

  it('never falls as columns go right', () => {
    for (let col = 1; col < BRICK_COLS; col++) {
      expect(noteForColumn(col)).toBeGreaterThanOrEqual(noteForColumn(col - 1));
    }
  });
});

describe('SoundCues', () => {
  it('is silent when nothing happened', () => {
    const cues = new SoundCues();
    expect(cues.fromEvents([], 0)).toEqual([]);
    expect(cues.fromEvents([{ type: 'tap', x: 1, y: 1 }], 0)).toEqual([]);
  });

  it('plays a soft note for a ball hit', () => {
    const cues = new SoundCues();
    expect(cues.fromEvents([hit(0)], 0)).toEqual([{ sound: 'hit-0', volume: VOLUME.hit }]);
  });

  it('plays one sound per frame however many balls hit', () => {
    const cues = new SoundCues();
    const frame = Array.from({ length: 30 }, (_, i) => hit(i % BRICK_COLS));
    expect(cues.fromEvents(frame, 0)).toHaveLength(1);
  });

  it('spaces ball hits out in time', () => {
    const cues = new SoundCues();
    let played = 0;
    // One hit every frame for a second at 60 frames per second.
    for (let frame = 0; frame < 60; frame++) {
      played += cues.fromEvents([hit(0)], frame * (1000 / 60)).length;
    }
    expect(played).toBeGreaterThanOrEqual(6);
    expect(played).toBeLessThanOrEqual(10);
  });

  it('prefers a broken brick over a hit in the same frame', () => {
    const cues = new SoundCues();
    expect(cues.fromEvents([hit(3), destroyed(LAST), hit(5)], 0)).toEqual([
      { sound: `chime-${NOTE_COUNT - 1}`, volume: VOLUME.chime },
    ]);
  });

  it('keeps ball hits quiet right after a chime', () => {
    const cues = new SoundCues();
    cues.fromEvents([destroyed(0)], 1000);
    expect(cues.fromEvents([hit(0)], 1020)).toEqual([]);
    expect(cues.fromEvents([hit(0)], 1200)).toHaveLength(1);
  });

  it('always answers a tap, even right after another sound', () => {
    const cues = new SoundCues();
    cues.fromEvents([hit(0)], 1000);
    expect(cues.fromEvents([hit(2), hit(0, true)], 1005)).toEqual([
      { sound: 'hit-0', volume: VOLUME.tapHit },
    ]);
    cues.fromEvents([destroyed(LAST)], 2000);
    expect(cues.fromEvents([destroyed(0, true)], 2005)).toEqual([
      { sound: 'chime-0', volume: VOLUME.chime },
    ]);
  });

  it('plays only the fanfare when a stage is cleared', () => {
    const cues = new SoundCues();
    expect(cues.fromEvents([hit(1), destroyed(2), stageCleared], 0)).toEqual([
      { sound: 'stage-clear', volume: VOLUME.stageClear },
    ]);
  });
});
