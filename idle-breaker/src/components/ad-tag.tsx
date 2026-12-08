import { StyleSheet, Text, View } from 'react-native';

import { t } from '@/i18n';
import { fonts, radius } from '@/theme';

/** Small label that marks a button as "watch an ad to get this". */
export function AdTag({ color, background }: { color: string; background: string }) {
  return (
    <View style={[styles.tag, { backgroundColor: background }]}>
      <Text style={[styles.text, { color }]}>{t('ad')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    borderRadius: radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  text: {
    fontFamily: fonts.bold,
    fontSize: 11,
  },
});
