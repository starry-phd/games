import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AdTag } from '@/components/ad-tag';
import { Coin } from '@/components/coin';
import { BOOST_DURATION_MS, BOOST_MAX_MS } from '@/game/balance';
import { t } from '@/i18n';
import { colors, fonts, radius, spacing } from '@/theme';
import { formatCountdown, formatNumber } from '@/utils/format-number';

import { SoundToggle } from './sound-toggle';

type HudProps = {
  stage: number;
  stageProgress: number;
  coins: number;
  incomePerSecond: number;
  boostRemainingMs: number;
  adReady: boolean;
  soundOn: boolean;
  onBoost: () => void;
  onToggleSound: () => void;
};

export function Hud({
  stage,
  stageProgress,
  coins,
  incomePerSecond,
  boostRemainingMs,
  adReady,
  soundOn,
  onBoost,
  onToggleSound,
}: HudProps) {
  const boosted = boostRemainingMs > 0;
  // Another ad would add nothing once the boost is close to its cap.
  const boostFull = boostRemainingMs > BOOST_MAX_MS - BOOST_DURATION_MS;

  return (
    <View style={styles.hud}>
      <View style={styles.stageRow}>
        <Text style={styles.stage}>
          {t('stage')} {stage}
        </Text>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${Math.round(stageProgress * 100)}%` }]} />
        </View>
        <SoundToggle on={soundOn} onToggle={onToggleSound} />
      </View>

      <View style={styles.coinRow}>
        <View style={styles.coins}>
          <Coin size={26} />
          <Text style={styles.coinText} numberOfLines={1}>
            {formatNumber(coins)}
          </Text>
          <Text style={[styles.income, boosted && styles.incomeBoosted]} numberOfLines={1}>
            +{formatNumber(incomePerSecond)}
            {t('perSecond')}
          </Text>
        </View>

        <Pressable
          onPress={onBoost}
          disabled={boostFull}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.boost,
            boosted && styles.boostActive,
            !boosted && !adReady && styles.dimmed,
            pressed && styles.pressed,
          ]}>
          {boosted ? (
            <Text style={styles.boostActiveText}>×2 {formatCountdown(boostRemainingMs)}</Text>
          ) : (
            <Text style={styles.boostText}>{t('boost')}</Text>
          )}
          {!boostFull && (
            <AdTag
              color={boosted ? colors.boostDark : colors.boost}
              background={boosted ? colors.boost : colors.boostDark}
            />
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hud: {
    gap: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  stage: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.textMuted,
    letterSpacing: 0.5,
  },
  progressTrack: {
    flex: 1,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceRaised,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  coinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  coins: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  coinText: {
    fontFamily: fonts.bold,
    fontSize: 30,
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  income: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.accent,
    marginTop: 8,
  },
  incomeBoosted: {
    color: colors.boost,
  },
  boost: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.boost,
    backgroundColor: colors.boost,
  },
  boostActive: {
    backgroundColor: 'transparent',
  },
  boostText: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.boostDark,
  },
  boostActiveText: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.boost,
    fontVariant: ['tabular-nums'],
  },
  dimmed: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.75,
  },
});
