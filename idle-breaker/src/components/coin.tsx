import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme';

export function Coin({ size = 16 }: { size?: number }) {
  return (
    <View style={[styles.coin, { width: size, height: size, borderRadius: size / 2 }]}>
      <View style={[styles.shine, { borderRadius: size / 2 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  coin: {
    backgroundColor: colors.coin,
    borderWidth: 1.5,
    borderColor: '#E0A93A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shine: {
    width: '45%',
    height: '45%',
    backgroundColor: '#FFE9A8',
  },
});
