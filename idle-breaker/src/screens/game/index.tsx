import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { interstitialDue } from '@/game/ad-pacing';
import { OFFLINE_AD_MULTIPLIER } from '@/game/balance';
import type { UpgradeId } from '@/game/economy';
import type { GameEngine } from '@/game/engine';
import { useGameEngine } from '@/hooks/use-game-engine';
import { t } from '@/i18n';
import {
  getAdsState,
  initAds,
  showInterstitial,
  showPrivacyOptions,
  showRewarded,
  subscribeAds,
} from '@/services/ads';
import { colors, fonts, MAX_CONTENT_WIDTH, radius, spacing } from '@/theme';

import { GameField } from './field';
import { Hud } from './hud';
import { OfflineOverlay } from './offline-overlay';
import { UpgradePanel } from './upgrade-panel';

const TOAST_MS = 2500;

export function GameScreen() {
  const engine = useGameEngine();
  return (
    <SafeAreaView style={styles.screen}>{engine && <Game engine={engine} />}</SafeAreaView>
  );
}

function Game({ engine }: { engine: GameEngine }) {
  const game = useSyncExternalStore(engine.subscribe, engine.getSnapshot);
  const ads = useSyncExternalStore(subscribeAds, getAdsState);
  const [toast, setToast] = useState<string | null>(null);
  const [sessionStart] = useState(() => Date.now());
  const lastFullscreenAd = useRef(0);

  useEffect(() => {
    initAds().catch((error) => console.warn('Ads could not start.', error));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  // An interstitial may follow a cleared stage; the pacing rules decide.
  useEffect(() => {
    if (!interstitialDue(game.stage - 1, Date.now(), sessionStart, lastFullscreenAd.current)) return;
    showInterstitial().then((shown) => {
      if (shown) lastFullscreenAd.current = Date.now();
    });
  }, [game.stage, sessionStart]);

  /** Shows a rewarded ad and reports whether the reward was earned. */
  const watchAd = async (): Promise<boolean> => {
    if (!ads.rewardedReady) {
      setToast(t('adNotReady'));
      return false;
    }
    const earned = await showRewarded();
    if (earned) lastFullscreenAd.current = Date.now();
    return earned;
  };

  const onBoost = async () => {
    if (await watchAd()) engine.activateBoost(Date.now());
  };

  const onCollectDouble = async () => {
    if (await watchAd()) engine.claimOffline(OFFLINE_AD_MULTIPLIER);
  };

  const onBuy = (id: UpgradeId) => {
    engine.buy(id);
  };

  return (
    <View style={styles.content}>
      <Hud
        stage={game.stage}
        stageProgress={game.stageProgress}
        coins={game.coins}
        incomePerSecond={game.incomePerSecond}
        boostRemainingMs={game.boostRemainingMs}
        adReady={ads.rewardedReady}
        onBoost={onBoost}
      />

      <View style={styles.field}>
        <GameField engine={engine} />
        {game.stage === 1 && (
          <Text style={styles.hint} pointerEvents="none">
            {t('tapHint')}
          </Text>
        )}
      </View>

      <UpgradePanel levels={game.levels} coins={game.coins} onBuy={onBuy} />

      {ads.privacyOptionsRequired && (
        <Pressable onPress={showPrivacyOptions} hitSlop={8} accessibilityRole="button">
          <Text style={styles.privacy}>{t('privacy')}</Text>
        </Pressable>
      )}

      {game.offline && (
        <OfflineOverlay
          offline={game.offline}
          adReady={ads.rewardedReady}
          onCollect={() => engine.claimOffline(1)}
          onCollectDouble={onCollectDouble}
        />
      )}

      {toast && (
        <View style={styles.toast} pointerEvents="none">
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    gap: spacing.md,
    padding: spacing.md,
  },
  field: {
    flex: 1,
  },
  hint: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: spacing.lg,
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.textMuted,
  },
  privacy: {
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.textMuted,
    textDecorationLine: 'underline',
  },
  toast: {
    position: 'absolute',
    left: spacing.xl,
    right: spacing.xl,
    bottom: 190,
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
  },
  toastText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text,
    textAlign: 'center',
  },
});
