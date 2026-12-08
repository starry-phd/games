import { Pressable, StyleSheet, Text, View } from 'react-native';

import { t } from '@/i18n';
import { colors, radius } from '@/theme';

const SIZE = 30;

export function SoundToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <Pressable
      onPress={onToggle}
      hitSlop={8}
      role="switch"
      aria-checked={on}
      aria-label={t(on ? 'soundOn' : 'soundOff')}
      style={({ pressed }) => [styles.button, !on && styles.off, pressed && styles.pressed]}>
      <Text style={[styles.note, !on && styles.noteOff]}>♪</Text>
      {!on && <View style={styles.strike} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.accent,
  },
  off: {
    borderColor: colors.border,
  },
  note: {
    fontSize: 16,
    lineHeight: 20,
    color: colors.accent,
  },
  noteOff: {
    color: colors.textMuted,
  },
  strike: {
    position: 'absolute',
    width: SIZE - 8,
    height: 1.5,
    backgroundColor: colors.textMuted,
    transform: [{ rotate: '-45deg' }],
  },
  pressed: {
    opacity: 0.6,
  },
});
