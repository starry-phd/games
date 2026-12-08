# Idle Breaker（放置打磚塊）

放置型打磚塊遊戲：球會自動反彈打磚塊賺金幣，玩家用金幣升級球數、威力和速度。離線也會累積收益。用 Expo（React Native）開發，一套程式碼同時出 iOS 和 Android，廣告使用 Google AdMob。

## 玩法與廣告

- **自動進行**：球自己打磚塊，打完一關自動進下一關，磚塊血量逐關提高。點擊磚塊可以加速。
- **升級**：球數（最多 30）、威力、速度。
- **離線收益**：離開超過 1 分鐘，回來時領取離線期間的金幣（最多累積 4 小時，效率 50%）。
- **獎勵廣告**（玩家自願觀看）：
  - 「金幣 ×2」：看一次廣告，5 分鐘內金幣加倍，可累加到 30 分鐘。
  - 離線收益領雙倍。
- **插頁廣告**：每過 5 關最多出現一次，啟動後 2 分鐘內不出現，且與上一個全螢幕廣告至少間隔 3 分鐘。

- **音效**：磚塊像木琴一樣由左到右排成七個音，球打到是輕輕的敲擊聲，打碎是清脆的音樂盒聲；另有升級、過關、領金幣的提示音。球再多也不會吵，同一時間最多只播一個音。畫面右上角的 ♪ 可以關閉音效，設定會記住；手機開靜音模式時不會出聲，也不會打斷玩家正在聽的音樂。

所有數值都在 `src/game/balance.ts`，改數字就能調整節奏。

## 開發

```bash
npm install
```

在瀏覽器預覽（沒有廣告 SDK，獎勵會直接發放，方便測試流程）：

```bash
npm run web
```

檢查：

```bash
npm test
```

```bash
npm run typecheck
```

```bash
npm run lint
```

音效是用程式合成的（沒有外部素材，不需要授權）。想調整音色或音高，改 `scripts/make-sounds.mjs` 後重新產生：

```bash
node scripts/make-sounds.mjs
```

**手機上要用開發版（development build）才能跑，Expo Go 不行**，因為廣告和繪圖都是原生模組：

```bash
npx eas-cli@latest build --profile development --platform android
```

## 上架前必做

1. **設定套件識別碼**：`app.json` 裡的 `ios.bundleIdentifier` 和 `android.package` 目前是佔位用的 `com.yourcompany.idlebreaker`。這兩個值上傳到商店後就不能改，請先換成自己的。
2. **AdMob App ID**：在 AdMob 後台為 iOS、Android 各建立一個應用程式，把 App ID（含 `~`）填入 `app.json` 的 `react-native-google-mobile-ads` 設定。目前填的是 Google 的測試 ID。
3. **廣告單元 ID**：為兩個平台各建立「獎勵廣告」和「插頁式廣告」單元，把 ID（含 `/`）填入 `src/services/ads/ad-units.ts`。留空時會使用測試廣告，測試廣告沒有收益。
4. **隱私與同意訊息**：在 AdMob 後台「隱私權與訊息」建立 GDPR 訊息和 IDFA 說明訊息。遊戲啟動時會先走 Google UMP 同意流程，再詢問 iOS 追蹤授權（ATT），之後才初始化廣告。如果沒有建立這些訊息，同意流程會失敗，廣告就不會載入。
5. **商店資料**：準備隱私權政策網址；Google Play 的「資料安全性」和 App Store 的「App 隱私權」都要申報廣告識別碼的使用；年齡分級不要選兒童類別。
6. **app-ads.txt**：在開發者網站放上 AdMob 提供的 `app-ads.txt`。

開發期間不要點擊自己的正式廣告，AdMob 可能因此停權。開發版一律使用測試廣告。

## 建置與送審

```bash
npx eas-cli@latest login
```

```bash
npx eas-cli@latest init
```

```bash
npx eas-cli@latest build --profile production --platform all
```

```bash
npx eas-cli@latest submit --profile production --platform all
```

## 專案結構

```
src/
  app/                  路由（只有一個畫面）
  screens/game/         遊戲畫面：HUD、升級面板、離線收益視窗
  screens/game/field/   遊戲場地：Skia 繪圖、每幀迴圈、粒子特效
  game/                 純邏輯，不依賴 React：物理、關卡、經濟、數值、音效挑選
  services/ads/         AdMob（index.ts 為原生，index.web.ts 為瀏覽器預覽用）
  services/sound.ts     音效播放與開關
  services/storage.ts   本機存檔與設定
  i18n.ts               繁體中文 / 英文字串
```

進度只存在手機本機，沒有帳號和伺服器；重新安裝 App 會清空進度。
