import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { StyleSheet, View } from 'react-native';

import type { GameEngine } from '@/game/engine';
import { colors, radius } from '@/theme';

/**
 * On the web, Skia is a WebAssembly module that has to finish loading before
 * any Skia code is imported, so the canvas is loaded lazily behind it.
 * `public/canvaskit.wasm` is copied there by the postinstall script.
 */
export function GameField({ engine }: { engine: GameEngine }) {
  return (
    <WithSkiaWeb
      opts={{ locateFile: (file) => `/${file}` }}
      getComponent={async () => ({ default: (await import('./canvas')).FieldCanvas })}
      componentProps={{ engine }}
      fallback={<View style={styles.placeholder} />}
    />
  );
}

const styles = StyleSheet.create({
  placeholder: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
