import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AdTag } from '@/components/ad-tag';
import { Coin } from '@/components/coin';
import type { OfflineEarnings } from '@/game/economy';
import { t } from '@/i18n';
import { colors, fonts, radius, spacing } from '@/theme';
import { formatDuration, formatNumber } from '@/utils/format-number';

type OfflineOverlayProps = {
  offline: OfflineEarnings;
  adReady: boolean;
  onCollect: () => void;
  onCollectDouble: () => void;
};

/**
 * "Welcome back" card. It is a plain view over the game rather than a native
 * modal, because a full-screen ad cannot be presented on top of a modal.
 */
export function OfflineOverlay({
  offline,
  adReady,
  onCollect,
  onCollectDouble,
}: OfflineOverlayProps) {
  return (
    <View style={styles.backdrop} accessibilityViewIsModal>
      <View style={styles.card}>
        <Text style={styles.title}>{t('welcomeBack')}</Text>
        <Text style={styles.body}>
          {t('offlineBody', { time: formatDuration(offline.seconds) })}
        </Text>
        <View style={styles.amount}>
          <Coin size={28} />
          <Text style={styles.amountText}>{formatNumber(offline.coins)}</Text>
        </View>

        <Pressable
          onPress={onCollectDouble}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.button,
            styles.primary,
            !adReady && styles.dimmed,
            pressed && styles.pressed,
          ]}>
          <Text style={styles.primaryText}>{t('collectDouble')}</Text>
          <AdTag color={colors.boost} background={colors.boostDark} />
        </Pressable>

        <Pressable
          onPress={onCollect}
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, styles.secondary, pressed && styles.pressed]}>
          <Text style={styles.secondaryText}>{t('collect')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.overlay,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 22,
    color: colors.text,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 21,
    color: colors.textMuted,
    textAlign: 'center',
  },
  amount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  amountText: {
    fontFamily: fonts.bold,
    fontSize: 34,
    color: colors.coin,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    alignSelf: 'stretch',
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
  },
  primary: {
    backgroundColor: colors.boost,
  },
  primaryText: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.boostDark,
  },
  secondary: {
    backgroundColor: colors.surfaceRaised,
  },
  secondaryText: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.text,
  },
  dimmed: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.75,
  },
});
