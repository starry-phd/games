import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Coin } from '@/components/coin';
import { BALL_SPEED_PER_LEVEL } from '@/game/balance';
import {
  ballDamage,
  maxLevel,
  UPGRADE_IDS,
  upgradeCost,
  type UpgradeId,
  type UpgradeLevels,
} from '@/game/economy';
import { t } from '@/i18n';
import { colors, fonts, radius, spacing } from '@/theme';
import { formatNumber } from '@/utils/format-number';

type UpgradePanelProps = {
  levels: UpgradeLevels;
  coins: number;
  onBuy: (id: UpgradeId) => void;
};

/** What a level of an upgrade gives, as shown on its card. */
function effect(id: UpgradeId, level: number): string {
  if (id === 'balls') return String(level);
  if (id === 'power') return formatNumber(ballDamage(level));
  return `${Math.round(100 * (1 + BALL_SPEED_PER_LEVEL * (level - 1)))}%`;
}

export function UpgradePanel({ levels, coins, onBuy }: UpgradePanelProps) {
  return (
    <View style={styles.panel}>
      {UPGRADE_IDS.map((id) => (
        <UpgradeCard key={id} id={id} level={levels[id]} coins={coins} onBuy={onBuy} />
      ))}
    </View>
  );
}

type UpgradeCardProps = {
  id: UpgradeId;
  level: number;
  coins: number;
  onBuy: (id: UpgradeId) => void;
};

function UpgradeCard({ id, level, coins, onBuy }: UpgradeCardProps) {
  const maxed = level >= maxLevel(id);
  const cost = upgradeCost(id, level);
  const affordable = !maxed && coins >= cost;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title} numberOfLines={1}>
          {t(id)}
        </Text>
        <Text style={styles.level}>
          {t('level')} {level}
        </Text>
      </View>

      <View style={styles.effect}>
        <Text style={styles.current} numberOfLines={1}>
          {effect(id, level)}
        </Text>
        {!maxed && (
          <Text style={styles.next} numberOfLines={1}>
            → {effect(id, level + 1)}
          </Text>
        )}
      </View>

      <Pressable
        onPress={() => onBuy(id)}
        disabled={!affordable}
        accessibilityRole="button"
        accessibilityLabel={`${t(id)} ${maxed ? t('max') : formatNumber(cost)}`}
        style={({ pressed }) => [
          styles.button,
          affordable && styles.buttonAffordable,
          pressed && styles.pressed,
        ]}>
        {maxed ? (
          <Text style={styles.cost}>{t('max')}</Text>
        ) : (
          <>
            <Coin size={14} />
            <Text style={[styles.cost, affordable && styles.costAffordable]} numberOfLines={1}>
              {formatNumber(cost)}
            </Text>
          </>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  card: {
    flex: 1,
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  title: {
    flexShrink: 1,
    fontFamily: fonts.bold,
    fontSize: 14,
    color: colors.text,
  },
  level: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.textMuted,
  },
  effect: {
    minHeight: 46,
  },
  current: {
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.text,
  },
  next: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.accent,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceRaised,
  },
  buttonAffordable: {
    backgroundColor: colors.coin,
  },
  cost: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.textMuted,
  },
  costAffordable: {
    color: colors.coinDark,
  },
  pressed: {
    opacity: 0.75,
  },
});
