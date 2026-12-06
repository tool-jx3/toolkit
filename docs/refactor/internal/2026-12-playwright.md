# Playwright 升級、CI 改回 ubuntu-latest、這個環境的 e2e 失敗（2026-12，代號 pw）

> 使用者 2026-12-06 從主控整理的推薦清單選的六項之一。分支 `wip/playwright-upgrade`，從 `f267b07`。

## 1. 目標

- `@playwright/test` 從 1.56.1 升到支援在 Ubuntu 26.04 裝 Chromium 的版本；最好是內建的 Chromium 剛好是這個容器預裝的那一版（1243），
  `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers` 直接能用、不必 symlink。
- CI（`.github/workflows/deploy.yml`）改回 `runs-on: ubuntu-latest`（2026-12-06 PR #94 時因為 1.56.1 不支援 26.04 固定在 24.04，見 [2026-12-docs.md](2026-12-docs.md) 7.1）。
- 查清這個環境的 e2e 一直失敗的 9 項（TODO「內部改善」）：瀏覽器版本、環境沒有的東西、測試的寫法，還是工具真的有錯。不 skip、不刪、不放寬。

## 2. 做法

### 2.1 選版本

npm 上 `playwright-core` 各版本的 `browsers.json` 與 host platform 清單（`lib/coreBundle.js`）：

| 版本 | chromium（revision／版本） | Ubuntu 26.04 |
|---|---|---|
| 1.56.1（原本） | 1194／141.0.7390.37 | 沒有（「Playwright does not support chromium on ubuntu26.04-x64」） |
| 1.57.0～1.60.0 | 1200～1223（143～148） | 沒有 |
| 1.61.0～1.62.1 | 1228、1234（149、151） | 有 |
| **1.63.0** | **1243／153.0.8010.12** | **有**（Chromium 與 headless shell 的下載位置、`--with-deps` 的套件清單；`isOfficiallySupportedPlatform`） |
| 1.64.0、1.64.1 | 1248／156.0.8078.4 | 有 |
| 1.65.0 | 1254／158.0.8127.18 | 有 |
| 1.65.1、1.65.2（最新） | 1255／159.0.8154.6 | 有 |

**選 1.63.0**：內建 Chromium 是 1243 的只有這一版，而且支援 26.04。ffmpeg 也是 1011（同預裝的）。
`/opt/pw-browsers/.links` 指的就是容器裡的 `playwright-core` 1.63.0（`/opt/node-tools`），預裝的瀏覽器本來就是給這一版的。

這個容器的瀏覽器（查的時候看到的，寫下來給以後查問題用）：

- `/opt/pw-browsers/chromium_headless_shell-1243/…/chrome-headless-shell` 是一層包裝腳本：實際跑的是**從原始碼建置的 Chromium 158.0.8127.36**
  （加上 `--font-render-hinting=none --disable-lcd-text --force-color-profile=srgb` 等參數，拿掉 `--use-angle=swiftshader` 等）。
  所以 `browser.version()` 是 158，不是 1243 該有的 153。
- 環境變數 `CHROMIUM_HEADLESS_SHELL=playwright` 時改跑 Playwright 原本下載的那一個（**153.0.8010.12**，`/opt/pw-browsers/headless_shell_as_downloaded`）。
  下面 3. 的每一項都在 153 與 158 各跑一次，分得出是 153 就有的還是 158 才有的。
- 字型：英文 Inter、中文 WenQuanYi Zen Hei（2026-11-20 起的容器）。

### 2.2 改動

- `web/package.json`、`web/package-lock.json`：`@playwright/test` 1.56.1 → 1.63.0（`playwright`、`playwright-core` 跟著；1.63 不再帶 macOS 用的 `fsevents`）。其他套件不動。
  根目錄沒有相依，不用裝。
- `.github/workflows/deploy.yml`：`runs-on: ubuntu-latest`，拿掉固定 24.04 的註解（和 `bfc8fdd` 時一樣）。安裝瀏覽器的步驟照舊（`npx playwright install --with-deps chromium`，照 package-lock 的版本裝）。
- `web/playwright.config.ts` 的註解、`web/README.md` 的「需求」：版本與預裝瀏覽器的關係、升級時怎麼選版本。PROCESS.md 沒有提到瀏覽器的位置，沒有改。
- e2e：7 個檔與 `tests/helpers/geoBloomCases.ts`（3.）。9 項本身不用改工具；主控裁定之後 geo-bloom 的摩斯橋改成確定性的排序（5.3）。
- 1.57～1.63 的破壞性變更：這個專案用到的 API 沒有碰到（兩個 tsconfig 的 typecheck 用 1.63 的型別通過；整套 e2e 沒有 API 錯誤）。

## 3. 9 項逐項

「1.63 也失敗」是用 1.63.0 跑**改測試之前的版本**（`f267b07` 的測試檔，單獨跑，153、158 是 2.1 的兩個瀏覽器）：158 上 8 項失敗、153 上 7 項失敗（scratch-card 在 153 通過），session-calendar 兩邊都通過。

| # | 測試 | 1.63 也失敗 | 根本原因 | 處理 |
|---|---|---|---|---|
| 1 | acrylic-goods F28 沉浸模式（`acrylic-goods.spec.ts:880`） | 是（153、158 都是） | **瀏覽器版本**：Chromium 153 起 `DeviceOrientationEvent.requestPermission()` 也有了（141 沒有），無頭時沒給感測器權限回 `'prompt'`，工具當成被拒（說明「陀螺儀的存取被拒絕了…」），不進沉浸模式 | 測試先給 `accelerometer`、`gyroscope` 權限（＝使用者在提示裡按允許）；給了權限時 153、158 都回 `'granted'`。工具照 iOS 的那條路走，沒有錯 |
| 2 | acrylic-goods 搖搖樂（`:294`，@serial） | 是 | 同 1 | 同 1 |
| 3 | char-chart 連線清單…顯示名字（`char-chart.spec.ts:957`） | 是 | **測試的寫法（依賴字型）**：檢查「名字底下的白底」只看 (500, 192) 一點，但名字框是 85% 的白、疊在白色畫布上看不出來；以前能過是因為名字的字形邊緣剛好落在那一點。換了中文字型（WenQuanYi）後字的墨水在 y 193～209，那一點開關前後都是白的 | 改成數名字框裡深色的像素：顯示時 > 20（實際 235）、關掉後 0。工具沒有錯（名字畫了，關掉後不見） |
| 4 | geo-bloom 和原作逐值相同（`geo-bloom.spec.ts:163`） | 是 | **瀏覽器（V8）版本**，兩件事：(a)「只有正方形與雙正方形」：153 起 V8 有浮點計算的結果和 141 不同（這一組沒有摩斯橋，不讓最佳化編譯器接手也一樣），**原作在 153、158 產生的資料和本站逐值相同**（4.2）；(b)「4000 × 3000」（開著摩斯橋）：153 起摩斯橋打亂順序用的瀏覽器排序在最佳化編譯器接手前後呼叫比較函式的次數不同，**原作自己每次重算也不一樣** | (a) 加 `since153`（153 以後原作的值，用原作量的）。(b) 第一版的處理是這一項另開 `--js-flags=--max-opt=0` 的 Chromium 比；**主控裁定要修工具**（5.3）：摩斯橋的洗牌改成本站確定性的排序，一般的 Chromium 就等於 141 的值，另開的瀏覽器拿掉了 |
| 5 | music-frame 影片（逐格）：有音樂的區間 → MP4（`music-frame.spec.ts:875`） | 是 | **瀏覽器的編碼器**：153 起有 H.264 編碼器（141 的無頭版沒有）、沒有 AAC 編碼器，照規格 3.7 給 **MOV（H.264＋PCM）**，沒有「MP4」可選 | 測試直接問瀏覽器的編碼器決定該走哪一條（H.264＋AAC 的 MP4／H.264＋PCM 的 MOV／VP9＋Opus 的 MP4），檢查格式按鈕、檔名、ftyp、畫面與聲音的種類、60 格、關鍵影格；**以前只有 VP9 那條會在頁面上播放驗證，現在每一條都播放**（MOV 在 153、158 都播得了：1920 × 1080、2 秒、聲音峰值 0.81）。工具照規格，沒有錯 |
| 6 | room-zip 淡入淡出動態圖：從素材產生 APNG（`room-zip.spec.ts:293`） | 是 | **測試的寫法（依賴版面的高度）**：選了一張素材後，下方 sticky 的「已選 1 張」批次面板（內容最高 45dvh）在 1280 × 900 是 430～860 px，頁面在最上面時蓋住 y 459 的「淡入淡出動態圖」；頁首也是 sticky，Playwright 的三種捲法（置中、貼上緣、貼下緣）都還是被蓋住，等到 90 秒逾時。面板多高看字型與換行，2026-11-20 換了字型的容器起就點不到 | 點之前先把按鈕捲到頁首下面（使用者會做的），點擊照樣經過 Playwright 的命中檢查。工具能用（往下捲 100 px 就點得到）；面板蓋住半個畫面是不是該改記在 5.2 |
| 7 | room-zip 產生中按 Esc…（F285，`:726`） | 是 | 同 6；另外素材卡的「加工」也被面板、下方的工具列與頁首輪流蓋住（11-05 記的「加工等不到」應該就是這個） | 同 6，「淡入淡出動態圖」與「加工」都先捲到頁首下面 |
| 8 | scratch-card 進階設定（`scratch-card.spec.ts:472`） | 是（只有 158；153 通過） | **瀏覽器版本**：Chromium 158 把計算後的 `align-items`、`justify-content` 的 `flex-start`／`flex-end` 寫成 `flow-start`／`flow-end`（153 還是 `flex-start`）；工具的 inline style 是 `align-items:flex-start` | 改成看標題的字在標題層裡的實際位置：預設上方置中（上 16 px＝內距、左右等距、離下面還遠）、右下（下與右 16 px）。`justify-content: center` 照舊檢查 |
| 9 | session-calendar 送到團報產生器（`session-calendar.spec.ts:585`） | **否**：1.63.0 跑改測試前的版本，158 上 23 次、153 上 3 次都通過；1.56.1（scratchpad 另裝、瀏覽器用 symlink）同一個測試 8 次 8 次失敗、4 次 1 次失敗 | **Playwright 與瀏覽器的版本不合（時機）**：1.56.1 是對 Chromium 141 做的，在 153／158 上 `noopener` 開的新分頁在「page」事件時網址還是 `""`，測試一拿到就讀網址；1.63.0 沒有這個問題 | 升級本身就修好了；測試另外照同一個測試前半（紀錄簿那一段）的寫法，先 `waitForLoadState()` 再看網址，不依賴「page」事件時網址已經有了 |

## 4. 驗證

### 4.1 測試

這段時間另外五位實作者同時在跑建置與測試，load average 10～38。

- `npm run lint`（3,568 個檔）、`npm run typecheck`（兩個 tsconfig）、`npm run build`、根目錄 `npm test`：通過。
- vitest 全部（`--maxWorkers=2`）：545 個檔、11,014 個測試，11,002 通過、11 略過、1 失敗＝`char-cutin-render.test.ts` 的「超過上限就降一級重編…」
  在負載下 20 秒逾時（同 [2026-12-shared.md](2026-12-shared.md) 4.3；單獨重跑 3／3 通過，約 22 秒）。vitest 不用 Playwright，升級不影響。
- `npm run smoke:pages`（1.63.0）：96 頁全部通過，74.7 秒。第一次在 load average 31 時跑，最先同時開的 4 頁等 `<h1>` 30 秒逾時（其中一頁 Google Fonts 連線逾時），負載降下來後重跑通過。

### 4.2 geo-bloom 和原作的對照（2026-12-06）

方法同規格 3.10：原作（al1scut/tkmizGeo `edb6828`）在 Playwright 的瀏覽器裡用 `file://` 開、只放行 `file://`，把原作的 `generate` 包一層記下產生的資料與畫的順序，
照 `canon()` 的欄位序列化；本站用 `__geoBloom.sceneFor`（Worker 裡算）。

| 組 | 141 的 GOLDEN | 153：原作／本站 | 158：原作／本站 |
|---|---|---|---|
| 預設 | `ec33d981…` | 同 GOLDEN／同 GOLDEN | 同 GOLDEN／同 GOLDEN |
| 只有正方形與雙正方形 | `e468dc89…` | `a7f2eb18…`／`a7f2eb18…` | `a7f2eb18…`／`a7f2eb18…` |
| 4000 × 3000 | `79a2e393…` | 每次在 `8fdb8696…`、`bf3d70e7…` 之間跳（原作、本站都是） | 同 153 |

- 「只有正方形與雙正方形」：PNG 也比過，原作的 `toBlob` 和本站匯出的 PNG 逐位元組相同（268,221 B），統計相同（圖形 59、線 86、點 9）。
  `--jitless` 也是 `a7f2eb18…`：不是最佳化編譯器的問題，是 V8 的計算在 141 與 153 之間有差（是哪一個函式沒查到：這個容器沒有 141 可以比）。
- 「4000 × 3000」：`--js-flags=--jitless` 或 `--max-opt=0` 時原作與本站都是 `79a2e393…`（＝141 的值），每次都一樣；預設時同一頁連續算 6 次得到 `bf3d…`、`8fdb…` 兩種。
  記下原作的摩斯橋亂數，第一個分歧的地方是一個 4 個長點的排序：最佳化之後比較函式呼叫 3 次、之前 4 次（亂數本身一樣）。
  另寫一個小程式（熱的函式裡 `slice().sort(() => 亂數 − 0.5)`）在 153、158 也重現：預設時每次跑的比較次數都不同，`--max-opt=0`、`--jitless` 時固定；Node 22（V8 12.4）不會這樣。
- 本站實際的影響：開著摩斯橋時，同一個種子與設定連續匯出 4 次 PNG 得到 4 個不同的檔（`--max-opt=0` 時 4 次相同；沒有摩斯橋的「預設」4 次相同）。
  主控裁定要修，修法與結果見 5.3。

### 4.3 e2e（1.63.0、整套 2,264 個，`--workers=2`；先 main、再一個一個跑 @serial）

| 輪 | 測試檔 | main（2,215） | serial（49） | 失敗的 |
|---|---|---|---|---|
| 第一輪（11:20～12:40，load 15～38） | 改測試之前（跑的途中改了 room-zip、scratch-card、session-calendar 的測試檔，這三個用到的是改過的） | 2,203 通過、5 略過、7 失敗（1.1 小時） | 46 通過、3 失敗（11.7 分） | 9 項裡的 acrylic F28、搖搖樂、char-chart、geo-bloom、music-frame 的 MP4；其他 5 個見下面 |
| 第二輪（12:47～13:54，load 4～15） | 全部改好（`1d46c9a`） | **2,209 通過、5 略過、1 失敗**（59.5 分） | **49 通過**（7.4 分） | scenario-timeline:905（見下面） |

- 9 項：第二輪全部通過；改測試之前的版本在 1.63.0 是否還失敗見 3. 的表（單獨跑，153、158 各一次）。
- 第一輪 9 項以外的失敗，都和升級無關：
  - music-frame:1065（下載的暫存檔 ENOENT）：我在同一個工作樹另外跑單一測試時沒有指定 `--output`，Playwright 開跑時清掉 `test-results/`，刪到這一輪正在下載的檔（之後另外跑的都指定 `--output`）。單獨重跑 3／3 通過。
  - token-maker:463（Page crashed）：那時記憶體不夠（核心砍過行程）。單獨重跑 3／3 通過。
  - rpg-screenshot:552（打字音效少一聲）：一格的時間超過一個字的間隔（60 ms）時，那一格露出的字只響一聲；機器忙時會發生。
    改測試之前的版本用 **1.56.1** 在同樣的負載下 4 次 3 次失敗、1.63.0 4 次 2 次失敗；第二輪（負載低）通過。
  - portrait-size:638（8 張 2000×3000 處理時間 2,077 ms ＞ 1,600 ms）、scene-transition:964（播放的格數）：量時間的 @serial，負載高時；第二輪通過。
- 第二輪的 scenario-timeline:905（泳道清單 Alt＋↑ 之後的順序）：第一輪通過，單獨重跑 4／4 通過，偶發。
- 5 個略過的是本來就要另外的檔才跑的（真的臉部模型、真的去背模型、和舊版並排），和以前相同。

### 4.4 視覺基準

1.63.0 下所有的視覺基準圖都通過（第一輪與第二輪），**沒有更新任何基準圖**。

## 5. 刻意的做法（D 項，需主控確認）與還沒做的

### 5.1 D 項

- **D1 選 1.63.0、不是最新的 1.65.2**：只有 1.63.0 的 Chromium 是預裝的 1243；1.65.x 要 1255，這個環境不能裝（不執行 `playwright install`），要 symlink 騙版本。
  CI 照 package-lock 裝 1243（153）。以後升級時照 `browsers.json` 對預裝的版本。**主控裁定（2026-12-06）：同意**（1.63.0、`ubuntu-latest`）。
- **D2 geo-bloom**（主控裁定 2026-12-06）：摩斯橋不固定是使用者看得到的錯（種子的意義就是重現），**修工具**：洗牌改成確定性的排序（5.3），
  e2e 的比對回到一般的 Chromium 和 141 的值比，第一版另開 `--max-opt=0` 瀏覽器的做法拿掉。「只有正方形與雙正方形」照瀏覽器的版本選 141 或 153 以後的值
  （`since153` 是用原作量的，不是用本站；用 `browser.version()` 判斷，Chromium 142～152 沒有量過）照留。
- **D3 music-frame 依瀏覽器的編碼器決定該走哪一條**：用測試自己問 `VideoEncoder`／`AudioEncoder`（設定照共用的 `mp4ConfigCandidates`），不看工具的判斷；每一條都加了播放的檢查。**主控裁定：同意。**
- **D4 room-zip 先捲到頁首下面再點**：點擊照樣要通過命中檢查（按鈕要真的露出來），只是不依賴頁面在最上面時按鈕剛好沒被面板蓋住。**主控裁定：同意**（acrylic-goods 先給權限、char-chart 數深色像素、scratch-card 看字的實際位置、session-calendar 先 `waitForLoadState` 也都同意）。

### 5.2 還沒做的（記在 TODO「內部改善」）

- **room-zip 的批次面板蓋住素材頁上方的按鈕**（3. 的 6、7）：1280 × 900 時面板高約 430 px，頁面在最上面時「淡入淡出動態圖」與素材卡的「加工」點不到，要往下捲。主控裁定（2026-12-06）：這次不改工具，記在 TODO（使用者介面的改善：預設收成一列，或限制高度）。
- CI 在 `ubuntu-latest`（26.04）上實際跑：這裡沒辦法驗，要在 PR 上看。
- acrylic-goods：`requestPermission()` 回 `'prompt'`（使用者關掉提示、沒有選）時工具說「存取被拒絕了」，沒有改（文字的準確度，不影響功能）。
- **合併之後的本機環境**：其他工作樹用的 node_modules 也要換成 1.63.0；`PLAYWRIGHT_BROWSERS_PATH` 改成 `/opt/pw-browsers`（或不設，`playwright.config.ts`、
  `page-smoke.mjs` 沒設時就用它）。scratchpad 的 `pw-browsers`（只有 symlink 成 1194 的目錄）給 1.63.0 用會找不到 1243。

### 5.3 主控裁定之後的修改（2026-12-06）：geo-bloom 的摩斯橋改成確定性的排序

- `web/src/tools/geo-bloom/shuffle.ts`（新）的 `bridgeOrder(items, compare)`：從第 2 個開始一個一個二分插入
  （和範圍正中間〔偶數個時偏右〕的那一個比，比較結果 < 0 往左、否則往右），比較函式照舊是「摩斯橋那一串亂數 − 0.5」。
  `generate.ts` 的 `dashes.slice().sort(() => br.next() - 0.5)` 換成它。規格 3.12、F73、第 5 節與 D26 跟著改。
- **排法和派工說明不同的地方**：派工說明寫「先找開頭的連續段（遞減就反轉），其餘二分插入」（TimSort 的做法）。
  實際在 Chromium 153、158 不最佳化時記下 `Array.prototype.sort` 的每一次比較：長度 15 以下**沒有找連續段**，第 2 個起直接二分插入
  （例：3 個、比較結果一直 < 0 時是「1 比 0、2 比 0、2 比 1」三次，找連續段的話只要兩次）。照「找連續段」寫的版本從長度 3 起就和 Chromium 不同；
  照「直接二分插入」寫的版本在長度 1～15 各 300 組隨機的比較結果下，順序與呼叫次數和 Chromium 153、158（不最佳化）全部相同（20,000 組、0 組不同），
  長度 16 起 Chromium 換別的排法。一個字母的長點最多 6 個，所以照後者寫；長度 16 以上照樣二分插入（結果固定，不保證和原作相同），寫在 `shuffle.ts` 的說明裡。
- 結果：本站在一般的 Chromium（158，與 153）裡「4000 × 3000」是 `79a2e393…`＝原作在 141 量到的值；同一頁連續算、連續匯出都一樣。
- 測試：
  - 單元測試 `geo-bloom-shuffle.test.ts`（24 個）：長度 0～6 的手算例子（比較結果的正負序列 → 每次比較的兩個參數、呼叫次數、順序；
    和 Chromium 不最佳化時記下的呼叫逐一相同）、不改動傳進來的陣列、NaN 當 0、同一串亂數每次相同；
    開著摩斯橋的 GOLDEN 組把 `Array.prototype.sort` 換成會丟錯的也照樣產生、結果相同（改之前這一項會丟錯）。
  - e2e：「和原作逐值相同」回到一般的 `page`（不再另開 `--max-opt=0` 的瀏覽器），25 組含「4000 × 3000」和 141 的值比；
    新增「摩斯橋開著：同一個種子連續匯出 3 次 PNG 逐位元組相同」（每次確認是新匯出的檔）。
    用改之前的建置跑：「和原作逐值相同」在 4000 × 3000 失敗（`bf3d70e7…`）；連續匯出那一項 4 次 1 次失敗（不固定的程度看最佳化的時機，
    所以真正擋住退步的是前一項）。
  - geo-bloom 的 vitest 8 個檔 153 個測試通過；geo-bloom 的 e2e 27 個在 158 與 153（`CHROMIUM_HEADLESS_SHELL=playwright`）各一次全部通過，
    「和原作逐值相同」「連續匯出 3 次」另外在 158 重跑 4 次都通過；lint（3,570 個檔）、typecheck 通過。
- 既有的輸出：沒有摩斯橋的圖（預設關）不經過這一段，不變；開著摩斯橋的圖在 Chromium 141 和以前相同，在 153 以後從「每次可能不同」變成固定的 141 的值。

## 6. 驗證紀錄（驗證者填）

獨立驗證者 2026-12-06：受測 `78e9502`（`f267b07` 之後 4 個 commit），只讀；這次不跑任何原作（和原作的比較用 e2e 的黃金值與讀程式）。
腳本與輸出在 scratchpad 的 `up-1206b/verify-pw/`。沒有高、中；低 3。

| 項目 | 結果 | 證據 |
|---|---|---|
| 版本 | ✅ | `package.json` 只改 `@playwright/test`；lock 只動 `@playwright/test`、`playwright`、`playwright-core`（fsevents 消失）；1.63.0 的 `browsers.json` 的 chromium 與 headless-shell 都是 1243 |
| CI | ✅ | `deploy.yml` 只改 `runs-on: ubuntu-latest`；安裝 Chromium 在建置之後、`smoke:pages` 之前，順序不變（實際能不能在 26.04 裝好要在 PR 上看，見 7） |
| 找得到瀏覽器 | ✅ | `playwright.config.ts`、`page-smoke.mjs` 沒設 `PLAYWRIGHT_BROWSERS_PATH` 時用 `/opt/pw-browsers`，e2e 與 smoke 都能跑 |
| 9 項 | ✅ | 9 項所在的 7 個 spec（159 個測試）在 158 與 153 各跑一次，9 項本身都通過；讀完 `git diff f267b07..HEAD -- web/tests/e2e`，沒有 skip、`fixme`、放寬的門檻或吞掉的錯。music-frame 每一條都加了播放驗證，比以前強 |
| 原因的重現 | ✅ | 陀螺儀：不給權限時 `requestPermission()` 回 `'prompt'`，工具說「存取被拒絕了」、不進沉浸模式、沒有 pageerror，給權限後 `'granted'` 進沉浸模式；158 的 `flex-start`／`flex-end` 計算值是 `flow-start`／`flow-end`（153 仍是原本的）；153、158 都是 H.264 有、AAC（`mp4a.40.2`）沒有。room-zip 的面板沒有另外重現 |
| geo-bloom 的洗牌 | ✅ | 獨立比對：長度 1～15 各 400 組（種子 987001 起，和實作者不同）、每批換新頁，`Array.prototype.sort` 的每次比較（兩個參數與回傳值）和 `bridgeOrder` 在 158 與 153 都 0 組不同；同一頁連續跑 6 萬次時原生排序與 `bridgeOrder` 約一半不同（158：29,722，153：29,750），就是原作在 153 以後同一個種子不固定的現象 |
| geo-bloom 的輸出 | ✅ | 「4000 × 3000」等於 141 的黃金值（`79a2e393…`）；連續匯出 3 次逐位元組相同（兩個瀏覽器）；摩斯橋關著時 80 組隨機設定和 `f267b07` 的 `generateBloom` 逐值相同；`shuffle.ts` 35 行，命名與註解是本站自己的；一個字母的長點一定 ≤ 15（讀 `morse.ts`）；規格 3.12、F73、第 5 節、D26 與程式一致 |
| 沒有退步 | ✅ | lint（3,570 個檔）、typecheck、build（96 頁）、根目錄 `npm test`；vitest 13 檔 221 項；`smoke:pages` 96 頁；無關的 6 個工具（handout-maker、qr-maker、scene-transition、token-maker 3 檔、obs-tachie、gif-combiner）112 項在 158 全過 |

- **低 1**：5.2 寫「記在 TODO」，TODO 只加了 room-zip 那一點（acrylic-goods 的 `'prompt'` 說法、CI 在 26.04 實際跑沒有進 TODO）。
- **低 2**：`since153` 的值這次不能獨立驗證（不跑原作、沒有 Chromium 141）；只能確認本站在 153、158 等於它，限制已寫在測試的註解。
- **低 3**：`scratch-card.spec.ts:678`（專案檔、Ctrl＋Z 後封面的字回到「專案」）整批跑時失敗一次，單獨重跑 158、153 各 3／3 通過，這次沒改到它；
  153 下 F50、F51 失敗一次是彩帶與橫向捲動的舊問題（工作分支上已由小改進一批修好，這個分支從 `f267b07` 起還沒有）。

## 7. 主控裁定

- D1～D4 同意（5.1）；geo-bloom 的排法照實測（5.3：長度 15 以下直接二分插入，不找連續段），和派工說明不同的地方同意。
- 低 1：acrylic-goods 的 `'prompt'` 說法加進 TODO「內部改善」；CI 在 `ubuntu-latest` 實際跑在合併的 PR 上看，不進 TODO。
- 低 2：接受；`since153` 只對 Chromium 153 以後，CI 與這個環境都是 153 以上。
- 低 3：最後在合併後的工作分支跑整套 e2e 時再看一次；這次沒改到的測試，不在這裡處理。
- room-zip 的批次面板記在 TODO（5.2）。geo-bloom 的修正記在規格 6.2、7.4。PLAN 6.1 改 ✅。
- 本機：合併後 `toolkit/web` 重新 `npm ci`（1.63.0）；之後的派工說明不設 `PLAYWRIGHT_BROWSERS_PATH`（用 `/opt/pw-browsers`）。
- 跑原作：實作者照當時的派工說明（`file://`、對外的請求全擋）在 Playwright 跑了 geo-bloom 的原作來量 `since153` 與排序，沒有被擋；
  使用者決定要不要允許之前，之後的派工不跑原作。
