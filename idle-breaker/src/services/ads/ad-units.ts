import { Platform } from 'react-native';
import { TestIds } from 'react-native-google-mobile-ads';

/**
 * Paste the ad unit IDs from the AdMob console here before the store release
 * (Apps → your app → Ad units). They look like ca-app-pub-1234567890123456/1234567890.
 * The App IDs (with a ~) go in app.json instead.
 *
 * While a value is empty, and always in development builds, Google's test
 * units are used. Test units never earn revenue, and clicking your own real
 * ads during development can get an AdMob account suspended.
 */
const PRODUCTION_UNITS = {
  ios: { rewarded: '', interstitial: '' },
  android: { rewarded: '', interstitial: '' },
};

const production = Platform.OS === 'ios' ? PRODUCTION_UNITS.ios : PRODUCTION_UNITS.android;

function pick(productionId: string, testId: string): string {
  if (__DEV__) return testId;
  if (!productionId) {
    console.warn('Ad unit ID is not set; using a Google test unit, which earns nothing.');
    return testId;
  }
  return productionId;
}

export const adUnits = {
  rewarded: pick(production.rewarded, TestIds.REWARDED),
  interstitial: pick(production.interstitial, TestIds.INTERSTITIAL),
};
