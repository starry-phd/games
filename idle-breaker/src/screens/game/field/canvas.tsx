import { Canvas, createPicture, Group, Picture, useFont } from '@shopify/react-native-skia';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { FIELD_WIDTH } from '@/game/balance';
import type { GameEngine, GameEvent } from '@/game/engine';
import { colors, radius } from '@/theme';

import { Effects } from './effects';
import { createRenderer } from './renderer';

/** A slow frame advances the game by at most this much, so nothing jumps. */
const MAX_FRAME_SECONDS = 0.05;
const LABEL_FONT_SIZE = 11;

type Size = { width: number; height: number };

export type GameFieldProps = {
  engine: GameEngine;
  /** Called every frame that something happened, with that frame's events. */
  onEvents?: (events: readonly GameEvent[]) => void;
};

/**
 * The play field. Runs the frame loop: advance the simulation, redraw the
 * field into a Skia picture, hand it to the canvas. Taps damage bricks.
 */
export function FieldCanvas({ engine, onEvents }: GameFieldProps) {
  // The frame loop outlives renders, so it reads the latest callback from a ref.
  const onEventsRef = useRef(onEvents);
  useEffect(() => {
    onEventsRef.current = onEvents;
  }, [onEvents]);
  const [size, setSize] = useState<Size | null>(null);
  const font = useFont(
    require('@expo-google-fonts/nunito/800ExtraBold/Nunito_800ExtraBold.ttf'),
    LABEL_FONT_SIZE,
  );
  const [emptyPicture] = useState(() => createPicture(() => {}));
  const picture = useSharedValue(emptyPicture);
  const scale = size ? size.width / FIELD_WIDTH : 1;

  useEffect(() => {
    if (!size || !font) return;
    engine.setFieldHeight(size.height / (size.width / FIELD_WIDTH));
    const renderer = createRenderer(font);
    const effects = new Effects();
    let previous: number | null = null;
    let frame = requestAnimationFrame(function loop(time) {
      const dt = previous === null ? 0 : Math.min((time - previous) / 1000, MAX_FRAME_SECONDS);
      previous = time;
      engine.tick(dt, Date.now());
      const events = engine.drainEvents();
      effects.update(dt, events);
      if (events.length > 0) onEventsRef.current?.(events);
      picture.set(renderer.draw(engine, effects));
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, [engine, font, size, picture]);

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0 && (width !== size?.width || height !== size?.height)) {
      setSize({ width, height });
    }
  };

  const onTap = (event: GestureResponderEvent) => {
    engine.tap(event.nativeEvent.locationX / scale, event.nativeEvent.locationY / scale);
  };

  return (
    <View
      style={styles.field}
      onLayout={onLayout}
      onStartShouldSetResponder={() => true}
      onResponderGrant={onTap}>
      {size && (
        <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
          <Group transform={[{ scale }]}>
            <Picture picture={picture} />
          </Group>
        </Canvas>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
});
