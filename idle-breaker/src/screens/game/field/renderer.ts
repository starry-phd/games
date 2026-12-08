import {
  BlurStyle,
  createPicture,
  PaintStyle,
  Skia,
  type SkFont,
  type SkPicture,
  type SkRRect,
} from '@shopify/react-native-skia';

import {
  BALL_RADIUS,
  BRICK_COLS,
  BRICK_HEIGHT,
  BRICK_ROWS,
  BRICK_WIDTH,
  HIT_FLASH_SECONDS,
} from '@/game/balance';
import type { GameEngine } from '@/game/engine';
import { brickX, brickY } from '@/game/stage';
import { brickPalette, colors } from '@/theme';
import { formatNumber } from '@/utils/format-number';

import type { Effects } from './effects';

const BRICK_RADIUS = 5;
const MAX_CACHED_LABELS = 400;

export type Renderer = { draw(engine: GameEngine, effects: Effects): SkPicture };

/**
 * Draws one frame of the field into a Skia picture, in field units.
 * Paints and brick shapes are created once and reused every frame.
 */
export function createRenderer(font: SkFont): Renderer {
  const palette = brickPalette.map((color) => Skia.Color(color));

  const fill = Skia.Paint();
  fill.setAntiAlias(true);

  const flash = Skia.Paint();
  flash.setAntiAlias(true);
  flash.setColor(Skia.Color('#FFFFFF'));

  const toughStroke = Skia.Paint();
  toughStroke.setAntiAlias(true);
  toughStroke.setStyle(PaintStyle.Stroke);
  toughStroke.setStrokeWidth(2);
  toughStroke.setColor(Skia.Color(colors.coin));

  const label = Skia.Paint();
  label.setAntiAlias(true);
  label.setColor(Skia.Color('#2A2350'));

  const ball = Skia.Paint();
  ball.setAntiAlias(true);
  ball.setColor(Skia.Color(colors.ball));

  const glow = Skia.Paint();
  glow.setAntiAlias(true);
  glow.setColor(Skia.Color(colors.ball));
  glow.setAlphaf(0.35);
  glow.setMaskFilter(Skia.MaskFilter.MakeBlur(BlurStyle.Normal, 4, true));

  const ripple = Skia.Paint();
  ripple.setAntiAlias(true);
  ripple.setStyle(PaintStyle.Stroke);
  ripple.setStrokeWidth(2);
  ripple.setColor(Skia.Color(colors.ball));

  // Bricks only ever sit on grid cells, so their shapes can be built up front.
  const shapes: SkRRect[] = [];
  const toughShapes: SkRRect[] = [];
  for (let row = 0; row < BRICK_ROWS; row++) {
    for (let col = 0; col < BRICK_COLS; col++) {
      const x = brickX(col);
      const y = brickY(row);
      shapes.push(
        Skia.RRectXY(Skia.XYWHRect(x, y, BRICK_WIDTH, BRICK_HEIGHT), BRICK_RADIUS, BRICK_RADIUS),
      );
      toughShapes.push(
        Skia.RRectXY(
          Skia.XYWHRect(x + 1, y + 1, BRICK_WIDTH - 2, BRICK_HEIGHT - 2),
          BRICK_RADIUS - 1,
          BRICK_RADIUS - 1,
        ),
      );
    }
  }

  const metrics = font.getMetrics();
  const baseline = BRICK_HEIGHT / 2 - (metrics.ascent + metrics.descent) / 2;
  const labelOffsets = new Map<string, number>();
  const labelOffset = (text: string): number => {
    let offset = labelOffsets.get(text);
    if (offset === undefined) {
      const bounds = font.measureText(text);
      offset = BRICK_WIDTH / 2 - bounds.width / 2 - bounds.x;
      if (labelOffsets.size >= MAX_CACHED_LABELS) labelOffsets.clear();
      labelOffsets.set(text, offset);
    }
    return offset;
  };

  return {
    draw(engine, effects) {
      return createPicture(
        (canvas) => {
          for (let index = 0; index < engine.bricks.length; index++) {
            const brick = engine.bricks[index];
            if (!brick) continue;
            const shape = shapes[index];
            fill.setColor(palette[brick.color % palette.length]);
            // Bricks fade as they lose health.
            fill.setAlphaf(0.6 + 0.4 * (brick.hp / brick.maxHp));
            canvas.drawRRect(shape, fill);
            if (brick.tough) canvas.drawRRect(toughShapes[index], toughStroke);
            if (brick.flash > 0) {
              flash.setAlphaf(0.6 * (brick.flash / HIT_FLASH_SECONDS));
              canvas.drawRRect(shape, flash);
            }
            const text = formatNumber(brick.hp);
            canvas.drawText(text, brick.x + labelOffset(text), brick.y + baseline, label, font);
          }

          for (const particle of effects.particles) {
            fill.setColor(palette[particle.color % palette.length]);
            fill.setAlphaf(particle.life);
            canvas.drawCircle(particle.x, particle.y, 1 + 2.5 * particle.life, fill);
          }

          for (const item of effects.ripples) {
            ripple.setAlphaf(0.5 * item.life);
            canvas.drawCircle(item.x, item.y, 8 + 22 * (1 - item.life), ripple);
          }

          for (const item of engine.balls) {
            canvas.drawCircle(item.x, item.y, BALL_RADIUS + 4, glow);
            canvas.drawCircle(item.x, item.y, BALL_RADIUS, ball);
          }
        },
        { width: engine.width, height: engine.height },
      );
    },
  };
}
