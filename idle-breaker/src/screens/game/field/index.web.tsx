import { WithSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme';

import type { GameFieldProps } from './canvas';

export type { GameFieldProps } from './canvas';

/**
 * On the web, Skia is a WebAssembly module that has to finish loading before
 * any Skia code is imported, so the canvas is loaded lazily behind it.
 * `npm run setup-web` copies the module to `public/canvaskit.wasm`.
 */
export function GameField(props: GameFieldProps) {
  return (
    <WithSkiaWeb
      opts={{ locateFile: (file) => `/${file}` }}
      getComponent={async () => ({ default: (await import('./canvas')).FieldCanvas })}
      componentProps={props}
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
