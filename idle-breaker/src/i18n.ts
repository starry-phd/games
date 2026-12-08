import { getLocales } from 'expo-localization';

const en = {
  stage: 'Stage',
  perSecond: '/s',
  balls: 'Balls',
  power: 'Power',
  speed: 'Speed',
  level: 'Lv',
  max: 'MAX',
  boost: '×2 coins',
  boostActive: '×2 active',
  ad: 'AD',
  adNotReady: 'No ad available right now. Try again in a moment.',
  welcomeBack: 'Welcome back!',
  offlineBody: 'While you were away for {time}, your balls earned',
  collect: 'Collect',
  collectDouble: 'Watch an ad for ×2',
  privacy: 'Privacy options',
  tapHint: 'Tap bricks to break them faster',
  soundOn: 'Sound on',
  soundOff: 'Sound off',
};

const zh: typeof en = {
  stage: '關卡',
  perSecond: '/秒',
  balls: '球數',
  power: '威力',
  speed: '速度',
  level: 'Lv',
  max: '已滿',
  boost: '金幣 ×2',
  boostActive: '×2 生效中',
  ad: '廣告',
  adNotReady: '目前沒有可播放的廣告，請稍後再試。',
  welcomeBack: '歡迎回來！',
  offlineBody: '你離開了 {time}，球幫你賺到',
  collect: '領取',
  collectDouble: '看廣告領雙倍',
  privacy: '隱私選項',
  tapHint: '點擊磚塊可以更快打碎',
  soundOn: '音效：開',
  soundOff: '音效：關',
};

export type StringKey = keyof typeof en;

const strings = getLocales()[0]?.languageCode === 'zh' ? zh : en;

export function t(key: StringKey, values?: Record<string, string>): string {
  let text = strings[key];
  if (values) {
    for (const name in values) text = text.replace(`{${name}}`, values[name]);
  }
  return text;
}
