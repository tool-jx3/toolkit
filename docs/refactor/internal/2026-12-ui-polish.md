# 介面質感（內部改善，代號 ui-polish；2026-12-13 起，分四批）

使用者 2026-12-13 問「kiin 的介面質感都比較好，可以參考並學習嗎？」，看過研究報告（scratchpad 的 `up-1213/ui-report.md`）後選
「質感細節＋跟隨系統」：保留紫色主色與深淺兩套，第一次造訪照系統的深淺色；四批都做。這份紀錄四批共用，每一批寫在各節的「第 N 批」小節。

- **守則**：只學做法，不搬 KIIN 的 CSS、數值表、圖示、文字；不加第二強調色（主控裁定，這一輪不加）；對比照本站的 token 測試，
  不為了「細緻」降低對比；全部改在共用的 token 與元件，工具不必改。
- **分批**（TODO.md「進行中」）：
  - 第一批（不動視覺基準圖）：淺色模式的輸入框白底、第一次造訪跟隨系統、對話框與通知的進場與遮罩、卡片浮起與按下的回饋、數字用等寬字；寫作原則。
  - 第二批（視覺基準圖一次重產）：分段選擇改成浮起的按鈕、區塊標題的層次與小標樣式。
  - 第三批：工作台的點格底與作品陰影，先在 room-layout、handout-maker、world-map 試用。
  - 第四批：選填的新元件（區塊標題顯示目前的值、分頁的步驟號碼、頁首的匯出按鈕、統計小格、開頁的範本畫面）。

## 1. 問題

### 1.1 第一批

研究報告第 2 節對照本站與 KIIN 三個工具（Dual Atlas、Room Atelier、Handout Studio）找到的差距裡，不動深色大面積、可以只改共用層的幾項：

- **淺色模式的輸入框偏重**：輸入框、選單觸發鈕的底色是 `--surface-2`（淺色 `#f0ede8` 的米色）加深框，放在白色的面板上像是一塊塊陰影；KIIN 是白底細框。
- **第一次造訪一律深色**：`THEME_INIT` 只看存過的選擇，系統是淺色的人第一次打開也是深色（而且 `<meta name="color-scheme" content="dark light">` 讓瀏覽器先畫淺色的底，
  樣式載入後才變深色）。
- **對話框、通知沒有進場**：對話框一出現就在那裡，遮罩是中性的黑（深色）／暖灰（淺色），後面不模糊；通知也是直接出現。
- **可以點的卡片、按鈕沒有回饋**：範本卡、ThumbChoice、首頁的工具卡滑鼠移上去只換框色；按鈕按下去沒有變化；主要按鈕和其他按鈕一樣是平的。
- **數字會跳**：Field 標籤右邊的目前值（`labelSuffix`，25 個工具用）用比例數字，值變了文字寬度跟著變；尺寸、座標沒有共用的等寬樣式。
- **說明太長**：欄位底下的說明常寫成好幾行操作步驟（報告舉的例子：預覽下面兩行提示、拖放區三行說明）。

## 2. 盤點

### 2.1 第一批（2026-12-13，`web/src`）

**輸入欄的底色**（`grep -n "bg-surface-2" src/ui/*.tsx`，再看哪些是輸入欄）：

| 元件 | 用到的工具 | 改版前 | 處理 |
|---|---|---|---|
| `inputClass`：`TextInput`、`TextArea`、`NumberInput`（Slider 的數字欄）、`NativeNumberInput`、`OptionalNumberInput`、`ColorField` 的色碼欄 | TextInput／TextArea 91 個、NumberInput／Slider 82 個 | `bg-surface-2` | 改 `bg-input`（D1） |
| `Select` 的觸發鈕 | 78 個 | `bg-surface-2` | 改 |
| `FontPicker` 的欄位（開對話框的按鈕） | 16 個 | `bg-surface-2` | 改 |
| `PostEditor` 的文字欄 | 1 個（session-report） | `bg-surface-2` | 改 |
| `TextOutputPanel` 的文字區 | — | `bg-surface-2`、細框、唯讀 | 不改：是結果不是輸入，和輸入欄分得出來比較好 |
| `HighlightTextArea` | coc-typesetter | 上色層 `bg-surface`（淺色本來就是白） | 不改 |
| `RichTextEditor`、`RichTextField` | — | 紙的顏色由呼叫端給、或固定白紙 | 不改 |
| `Checkbox`、`Toggle` | — | 不是輸入欄 | 不改（`Checkbox` 的未勾底色 `bg-surface-2`，之後可以考慮，記在 TODO） |
| 工具自己寫的輸入欄（`src/tools` 的 `<input>`／`<textarea>`／`<select>` 平常就用 `bg-surface-2` 的；修正輪〔2026-12-13〕照大括號配對找整個標籤，第一輪的寫法漏了 `className={cn(…)}` 跨行的） | house-rules `RuleRow.tsx` 2 處（注記、自訂條文）、scenario-cards `SourcePanel.tsx`（劇本內文）與 `CardItem.tsx`（卡片內文）、scenario-editor `SourcePane.tsx`（表格名稱）、room-zip `App.tsx` 2 處（備忘、待辦）與 `pages/Scenes.tsx`（場景備忘） | `bg-surface-2` | **修正輪改 `bg-input`**（深色不變；D1） |
| 同上，平常透明、聚焦時才有底色的 | session-log `ImportSheet.tsx`（匯入預覽的儲存格） | `bg-transparent`、聚焦 `bg-surface-2` | 不改（表格儲存格的編輯，不是一般的輸入欄） |

工具傳給這些元件的 `className` 有沒有 `bg-*`、`shadow-*`（`cn` 只是串起來，兩個底色並存時看 CSS 的順序）：只有 char-chart 的 `TextInput` 給 `shadow-2`，和底色無關。
工具給 `Button` 的 `className` 有 `shadow-*` 的：cutin 預覽上的播放鈕（`variant="primary"`＋`shadow-2`）、scenario-cards 的捲動鈕（secondary＋`shadow-2`）——
所以主要按鈕的主色陰影放在 components 層（D8），工具的 `shadow-*` 照舊優先。

**對話框與通知**：所有對話框都經過 `ui/Dialog.tsx`（`Dialog`、`ConfirmDialog`、`ChoiceDialog`；`CropDialog`、`ImageFrameDialog`、`LocalFontDialog`、
`InteractiveHtmlDialog`、`ShortcutHelp`、ToolShell 的「說明」都用 `Dialog`），所以每個工具都有；通知只有 `ui/Toast.tsx` 一個（78 個工具用 `useToast`）。
工具沒有自己直接用 Radix 的 Dialog。`--overlay` 另外用在：`WindowDrop` 的拖放遮罩、`GuidedTour`、`Viewport3D` 處理中、char-cutin 預覽的處理中、lyric-fx 的編輯範圍（30%）、
session-log 表格的捲動陰影、room-zip 與 psd-studio 的處理中遮罩——這些只跟著換顏色，不模糊、不加動畫。

**可以點的卡片**：`TemplateGallery`（10 個工具）、`ThumbChoice`（10 個工具）、首頁的工具卡。`EffectGrid`（效果卡片）、`SelectableCardList`、`PartPicker` 也是卡片，
這一批照派工只做前三種，之後要不要跟進記在 TODO。

**等寬數字**：`NumberInput`、`NativeNumberInput`、`OptionalNumberInput`（所以 Slider 的數字欄）、Stage 的縮放 %、Transport、ExportPanel 的大小與尺寸、ProjectMenu 的存檔時間
已經是 `tabular-nums`；沒有的是 `Field` 的 `labelSuffix`（25 個工具、100 處）。

**視覺基準圖**：224 張，除了 `gallery-1280-light-controls.png`（元件展示頁的「控制項」分頁、淺色）都是深色；有 `toHaveScreenshot` 的 spec 106 個、測試 184 個（`playwright test --list`
加上每一處 `toHaveScreenshot` 所在的測試）。截圖時對話框都關著（floor-plan 的範本對話框只截清單本身），滑鼠都先移到 (0, 0)。

## 3. 做法

### 3.1 第一批

**token**（`ui/tokens.css`；Tailwind 對應在 `styles.css` 的 `@theme inline`）

| token | 深色 | 淺色 | 用途 |
|---|---|---|---|
| `--input-bg`（`bg-input`） | `#25232b`（＝`--surface-2`，不變） | `#ffffff`（＝`--surface`） | 輸入框、文字區、選單觸發鈕、數字欄 |
| `--surface-active`（`bg-surface-active`） | `#3a3742` | `#dbd6ce` | secondary 按鈕按下（比 hover 的 `--surface-3` 再一階） |
| `--accent-active`（`bg-accent-active`） | `#d6c6ef` | `#4c3275` | primary 按鈕按下（比 `--accent-hover` 再一階） |
| `--danger-active`（`bg-danger-active`；修正輪新增） | `#f7aaa3` | `#8c1c16` | danger 按鈕按下（深色往亮、淺色往暗，和其他按鈕同方向） |
| `--shadow-lift`（`shadow-lift`） | `0 4px 14px rgb(0 0 0 / 0.4), 0 1px 3px rgb(0 0 0 / 0.3)` | 同樣的形狀、紫灰 0.12／0.1 | 卡片浮起 |
| `--shadow-accent` | `0 0 #0000`（看不見） | 主色 0.22／0.32 的兩層 | primary 按鈕（`tk-accent-shadow`） |
| `--overlay`（改） | `rgb(6 5 9 / 0.66)` → `rgb(14 11 21 / 0.66)` | `rgb(28 27 25 / 0.45)` → `rgb(40 32 54 / 0.42)` | 遮罩帶底色的紫調 |

對比（`tokens.test.ts`，`contrastRatio`）：輸入框邊框對 `--input-bg` 深色 3.32、淺色 3.71（≥ 3）；預留字（`--text-muted`）對 `--input-bg` 深色 6.35、淺色 7.17；
文字對 `--surface-active` 深色 9.78、淺色 11.90；`--accent-contrast` 對 `--accent-active` 深色 11.22、淺色 10.39；`--danger-contrast` 對 `--danger-active` 深色 9.58、淺色 9.16。

**第一次造訪跟隨系統**（`build/plugins.ts` 的 `THEME_INIT`、`ui/theme.ts`）

- `THEME_INIT`（`<head>` 裡同步執行，比樣式與 JS 早）：存過 light／dark 照存的；沒有存過時 `matchMedia('(prefers-color-scheme: light)')` 成立就設 `data-theme="light"`，
  不成立就不設（和改版前的 DOM 一樣）。讀不到 localStorage、沒有 matchMedia 時不出錯（退回深色）。同一段程式聽 `change`：系統改了、沒存過時即時換（D2）。
- `ui/theme.ts`：`storedTheme()`、`preferredTheme(systemLight)`（同一套規則）；`useTheme` 的訂閱多聽同一個媒體查詢，系統改了時套用 `preferredTheme` 再通知
  （頁首的切換按鈕的圖示與文字跟著換）；卸下時拿掉監聽。`setTheme` 照舊存起來，之後不再跟系統。

**對話框與通知**（`ui/Dialog.tsx`、`ui/Toast.tsx`、`styles.css`）

- 關鍵影格：`tk-dialog-in`（淡入＋`translateY(6px)` → 0）、`tk-toast-in`（淡入＋從右邊 `calc(100% + 1rem)` 滑進來）；遮罩用既有的 `tk-fade-in`。
  對話框置中用的是 `translate` 屬性（Tailwind v4），動畫動的是 `transform`，兩者不互相蓋掉。
- `@theme` 的 `--animate-dialog-in`／`--animate-overlay-in`＝`calc(var(--duration) * 0.8)`（160 ms）、`--animate-toast-in`＝`var(--duration)`（200 ms），
  元件寫成 `motion-safe:animate-*`。側欄（`placement="right"`）原本的 `animate-[tk-sheet-in_280ms…]` 也改成 `motion-safe:`。
- 遮罩：`bg-overlay`＋`md:backdrop-blur-[3px]`（寬 768 px 以上）。
- 只有進場：Radix 的 Presence 在關閉時看動畫名稱有沒有變，名稱沒變就馬上拿掉，所以關閉、Esc、通知 300 ms 後移出清單的時機都和改版前一樣。

**微互動**

- `LIFT_ON_HOVER`（`ui/cn.ts`，從 `@/ui` export）：`transition duration-(--duration-fast) not-disabled:hover:shadow-lift motion-safe:not-disabled:hover:-translate-y-px`；
  `TemplateGallery` 的卡、`ThumbChoice` 的選項、首頁的工具卡用它（取代原本的 `transition-colors`）。
- 按下：`styles.css` 的 `@custom-variant press (&:active:not(:disabled, [aria-disabled='true']))`；`Button` 的變體加 `press:bg-surface-active`（secondary）、
  `press:bg-surface-3`（ghost）、`press:bg-accent-active`（primary）、`press:bg-danger-active press:opacity-100`（danger；第一輪是 `press:opacity-80`，修正輪改，見 D7）。`IconButton` 用同一組變體；切換型（`pressed`）不變。
- 主要按鈕的主色陰影：`styles.css` 的 `@layer components { .tk-accent-shadow { box-shadow: var(--shadow-accent) } }`，`Button` 的 primary 加這個 class。
- 焦點框（`:focus-visible` 的 2 px `--focus` outline）不變。

**等寬數字**：`Field` 的 `labelSuffix` 加 `tabular-nums`。新元件 `SizeBadge`／`SIZE_BADGE_CLASS`（`ui/SizeBadge.tsx`，總入口）：`font-mono`＋`tabular-nums`、
`--surface-2` 底、`--border` 細框、`--text-muted` 字；`width`＋`height` 顯示「1280 × 720 px」，或放任意內容。展示頁放在「對話框」分頁（「控制項」分頁有淺色基準圖，不放那裡）。

**寫作原則**：只改 DESIGN.md 第 1 節（「說明的寫法」），程式不動。

## 4. 測試

### 4.1 第一批

- **單元**：
  - `tests/unit/tokens.test.ts`：文字對比多 6 組（`--input-bg` 上的文字與預留字、`--surface-active`、`--surface-3`、`--accent-hover`、`--accent-active` 上的字）、
    輸入框邊框對 `--input-bg` ≥ 3、深色 `--input-bg`＝`--surface-2` 而淺色＝白、按下比 hover 再一階（兩個主題、兩組顏色）、`--shadow-accent` 只在淺色、新 token 都有定義（8 項）。
  - `tests/components/theme-system.test.tsx`（新，9 項）：直接執行建置時注入的 `THEME_INIT` 字串——系統淺色／深色、存過的優先、認不得的值、讀不到 localStorage、
    沒有 matchMedia、系統改了即時跟、存過不跟；`preferredTheme`；頁首按鈕跟著系統換、按過就不跟、卸下拿掉監聽。
- **e2e**：`tests/e2e/ui-polish.spec.ts`（新，12 項，元件展示頁、首頁、textbox）——系統淺色時首頁與工具頁是淺色、**把頁面的 JS 全部擋掉時也已經是淺色**（不等 JS，開頁不閃）、
  存過深色照存的、系統深色時不設屬性、`emulateMedia` 改系統即時跟著而按過之後不跟（重新整理也是）；輸入框／選單／數字欄深色 `rgb(37, 35, 43)`、淺色白、框線照舊；
  對話框 `tk-dialog-in` 0.16 s、遮罩 `tk-fade-in`、1280 寬 `blur(3px)`、390 寬 `none`、遮罩顏色；通知 `tk-toast-in` 0.2 s、在右下角；**減少動態時對話框、遮罩、通知的
  `animation-name` 都是 none、`getAnimations()` 是空的**；範本卡與首頁工具卡浮起 `0px -1px`＋陰影、減少動態時只有陰影；次要按鈕 hover `rgb(48, 46, 55)` → 按下 `rgb(58, 55, 66)`；危險按鈕按下深色 `rgb(247, 170, 163)`、淺色 `rgb(140, 28, 22)`、不透明度 1（修正輪）；
  主要按鈕的陰影深色看不見、淺色是主色；`labelSuffix` 是 `tabular-nums`；390／360／320 寬在通知滑進來、對話框進場的途中都沒有橫向捲動、對話框在畫面裡。
  同一份 spec 對改版前（`a6c3a51`）的建置跑：8 項失敗、4 項通過（存過深色、系統深色、減少動態、窄畫面——這四項本來就是那樣，留著防退步）。
- **視覺基準圖**：**深色 223 張不變；淺色的元件展示頁 1 張（`gallery-1280-light-controls.png`）照新的外觀更新**（修正輪）。
  - 第一輪：184 個有 `toHaveScreenshot` 的測試（224 張）不加 `--update-snapshots` 全部通過（190 passed，2.3 分鐘），沒有寫出新的圖。
  - 驗證者指出淺色那張過期：基準圖還是米色輸入框，新的是白色，原始差 149,394 像素（其中 101,033 像素是 `#f0ede8` → 白），但色差判斷只認 51 像素，
    所以照樣通過、守不住「淺色輸入框白底」。修正輪只換這一張：把舊檔拿掉、`--update-snapshots=missing` 只跑 `gallery.spec.ts` 的「視覺回歸：1280 寬（深色、淺色）」
    （同一個測試的 `gallery-1280-dark.png` 照常比對，sha256 沒變），再不加旗標跑一次通過。
  - 驗證者實際比對深色的 220 張：181 張逐像素相同，其餘是預期的小差或雜訊——
    - Field 標籤右邊的值改等寬數字，7 張的標籤值微移；
    - `--overlay` 換了顏色，session-log 表格的捲動陰影變色；
    - token-maker、polaroid 縮小顯示的 canvas 在動畫之後取樣不同（設定減少動態時相同）。
  - 修正輪改完後重跑 184 個測試（不加旗標，用新的淺色那張）：190 passed（3.2 分鐘），沒有寫出新的圖。
- **用到對話框、通知的工具的整份 e2e**：gallery、home、session-log（側欄）、combat-tracker、room-zip（對話框與通知的 Esc）、height-board（通知的焦點）、emotion-maker、
  5e-calc、house-rules、status-bar、ambience-mixer、coc-dice 加上 ui-polish，204 項全過（3.7 分鐘）。
- **修正輪（2026-12-13）**：house-rules、scenario-cards、scenario-editor、gallery、room-zip、ui-polish 的整份 e2e 116 項全過；有 `toHaveScreenshot` 的 184 個測試 190 passed；
  vitest 的 `tests/components` 全部、tokens、ui-entries、build-chunks 共 74 個檔 498 項，改了輸入欄的四個工具的單元測試 18 個檔 495 項，都通過；
  淺色時工具自己寫的輸入欄（開頁就看得到的：house-rules 54 個、scenario-cards 3 個、room-zip 1 個）是白、深色是 `rgb(37, 35, 43)`（和改版前相同）。
- **其他**：vitest 全部 605 個檔、12,004 項通過（11 項本來就 skip）；`npm run lint`、`npm run typecheck`（兩個 tsconfig）、`npm run build`、`npm run smoke:pages`（104 頁）、
  根目錄的 `npm test` 通過。

## 5. 輸出不變

### 5.1 第一批

改的都是介面（token、class、主題初始化），沒有動 store、專案檔格式、localStorage 的鍵與值、匯出的程式。改版前（`a6c3a51`）與改版後的建置各開一次，預設內容、按同一個按鈕下載：

| 工具 | 輸出 | 改版前深色 vs 改版後深色 | 改版前深色 vs 改版後**第一次造訪淺色** |
|---|---|---|---|
| grid-maker | PNG（61,492 bytes） | 逐位元組相同 | 逐位元組相同 |
| handout-maker | PNG（88,481 bytes） | 逐位元組相同 | 逐位元組相同 |
| coc-sheet | PNG（505,473 bytes） | 逐位元組相同 | 逐位元組相同 |
| room-layout | PNG（360,204 bytes） | 逐位元組相同 | 逐位元組相同 |
| 元件展示頁的示範動畫 | APNG（1,070,192 bytes；共用 ExportPanel＋timeline） | 逐位元組相同 | 逐位元組相同 |
| session-log | 匯出 JSON | 拿掉 `exportedAt` 與範例紀錄的隨機 id 後相同（同一個建置跑兩次也只差這兩樣） | — |

建置產物會變的：每一頁 `<head>` 裡的主題初始化那段、共用的 CSS（新 token、新 class）、`@/ui` 的區塊。

## 6. 驗證紀錄（驗證者填）

### 6.1 第一批（2026-12-13）

獨立驗證者，兩輪：
- **第一輪**：受測 `558205a`（程式 `70d7461`），對照 `a6c3a51`。沒有高，中 1、低 3。
- **第二輪**：修正輪 `3eaab03` 針對性重查，全部通過、沒有新問題。

腳本在 `up-1213/verify-ui1/`。

| 項目 | 結果 | 方法與證據 | 備註 |
|---|---|---|---|
| 1 淺色輸入框白底 | ✅ 通過 | 14 個輸入類元件淺色都是白，深色和 `a6c3a51` 逐值相同；唯讀的 `TextOutputPanel` 照舊；框線對比淺色 3.71、深色 3.32；工具自寫的 8 個輸入欄（house-rules 2、scenario-cards 2、scenario-editor 1、room-zip 3）淺色白、深色不變，逐一實測。全站淺色掃 105 頁、3,193 個輸入類元素，可編輯又是米色的只剩 session-log 匯入預覽的儲存格（聚焦時才有底色，D1 註明不改）。 | 修正輪 `3eaab03` |
| 2 第一次造訪跟隨系統 | ✅ 通過 | 6 頁 × 系統淺／深 × 存過與沒存過；系統即時改，沒選過的跟、選過的不跟；擋掉 JS 時 `<head>` 已經是對的主題（不閃）；沒選過時不寫 localStorage；建置的 105 頁 `<head>` 都有新的初始化。 | |
| 3 對話框與通知 | ✅ 通過 | 遮罩寬 ≥ 768 模糊 3 px、< 768 沒有，帶紫調；對話框 160 ms 淡入上移、通知 200 ms 從右邊滑入；減少動態時 `getAnimations()` 是空的；關閉的時機與焦點回到原處和改版前相同；Tab 在對話框內循環。 | |
| 4 微互動 | ✅ 通過 | 範本卡、首頁卡、ThumbChoice 浮起 1 px 加陰影，減少動態時只有陰影；四種按鈕按下深一階，對比 ≥ 4.5；第一輪 danger 用不透明度、淺色反而變淺（L2），修正後用實色 `--danger-active`（深色往亮、淺色往暗，對比 9.58／9.16）；主色陰影只在淺色；焦點框照舊。 | 修正輪 `3eaab03` |
| 5 等寬數字 | ✅ 通過 | Field 的 labelSuffix、NumberInput 是 `tabular-nums`；SizeBadge 在元件展示頁，對比 ≥ 4.5。 | |
| 6 說明的寫法 | ✅ 通過 | DESIGN.md 第 1 節三條，程式沒動。 | |
| 視覺基準圖 | ✅ 通過 | 不加 `--update-snapshots` 190 項全過。實際比對 220 張：181 張逐像素相同；標籤值改等寬讓 7 張的小區塊微移、`--overlay` 讓 session-log 的捲動陰影變色、token-maker／polaroid 縮小顯示的 canvas 在動畫後取樣不同（減少動態時相同），其餘是雜訊等級。第一輪淺色的 `gallery-1280-light-controls.png` 已經過期、只靠色差容許通過（M1），修正後只更新這一張，其餘 223 張的雜湊不變，新圖以 0 像素的嚴格設定通過。 | 修正輪 `3eaab03` |
| 輸出不變 | ✅ 通過 | polaroid、icon-maker、color-palette、status-bar、message-box、loading-maker 的匯出：改版前、改版後深色、改版後第一次造訪淺色，雜湊相同；localStorage 的鍵不變。 | 和實作者抽的組合不同 |
| 全站 | ✅ 通過 | 105 頁 × 1280／390／360／320 × 深淺，840 次載入沒有橫向捲動、沒有錯誤；smoke 104 頁。 | |
| 測試 | ✅ 通過 | vitest 全部 605 檔 12,004 項；`ui-polish` 與 gallery、home、6 個工具的 e2e；tokens 與 theme-system 17 項；lint、typecheck、根目錄 `npm test`。 | |
| 授權 | ✅ 通過 | 新增的程式和 KIIN 三個原作的 30 字以上相同片段 0 個，token、關鍵影格、元件名在原作都沒有；`THIRD_PARTY_NOTICES` 和改版前逐位元組相同。 | |

## 7. 主控裁定

### 7.1 第一批（受測 558205a、修正 3eaab03；lead 2026-12-13）

- **D1～D11**：同意。
  - D2：系統改了、使用者沒選過時即時跟著。
  - D3：遮罩帶紫調。
  - D4：160 ms 用 `--duration × 0.8`。
  - D7：深色按下往亮。
  - D11：不加第二強調色。
- **第一輪的問題**：修正輪修完，重查通過。
  - M1：淺色基準圖過期。
  - L1：工具自寫的輸入欄。實作者比點名的多找到 4 處，同意一起改。
  - L2：danger 按下的方向。
- **L3**（canvas 取樣在動畫後不同）：只影響螢幕截圖、不影響匯出，知道即可。
- **候選，記在 TODO**：room-layout 手機寬時通知蓋住兩顆按鈕（改版前就有）。
- 併入主線。第二批（分段選擇與層次，視覺基準圖一次重產）接著做。

## 8. D 項

### 8.1 第一批

- **D1 輸入欄的底色**：新 token `--input-bg`，深色＝`--surface-2` 的值（深色畫面逐像素不變）、淺色＝白。用在 `inputClass`（TextInput、TextArea、NumberInput、
  NativeNumberInput、OptionalNumberInput、ColorField 的色碼欄）、Select 的觸發鈕、FontPicker 的欄位、PostEditor 的文字欄；修正輪加上工具自己寫、平常就用 `bg-surface-2` 的
  8 個輸入欄（house-rules 2、scenario-cards 2、scenario-editor 1、room-zip 3；2.1 節的表）。唯讀的 `TextOutputPanel` 不改（結果和輸入分得出來）；
  session-log 匯入預覽的儲存格（平常透明）、Checkbox 不在這一批。框線照舊（`--border-strong` 對白 3.71）。
- **D2 第一次造訪跟隨系統、系統改了即時跟著**：沒有存過時照 `prefers-color-scheme`；**系統的深淺色改了、使用者又沒選過時即時跟著換**——沒選過表示「照系統就好」，
  系統排程切換（白天淺色、晚上深色）時網頁跟著換才一致；按過一次頁首的切換就存起來，之後照存的、不跟系統（和改版前存過的人完全一樣）。
  系統深色、沒存過時不設 `data-theme`（DOM 和改版前一樣）。`<head>` 裡同步決定，開頁不閃（e2e 把 JS 全部擋掉也已經是淺色）。
  e2e 的 `colorScheme: 'dark'`（`playwright.config.ts`；測試裡自己 `newContext` 的也會帶入），所以深色的基準圖照舊。
- **D3 遮罩**：`--overlay` 帶底色的紫調（深色 `rgb(14 11 21 / 0.66)`、淺色 `rgb(40 32 54 / 0.42)`，原本是中性的黑與暖灰），寬 768 px 以上把後面模糊 3 px，
  手機（768 px 以下）不模糊。用 `--overlay` 的其他地方（拖放遮罩、處理中遮罩、操作導覽、session-log 的捲動陰影…）只跟著換顏色。
- **D4 對話框的進場**：遮罩淡入、對話框淡入＋往上 6 px，`calc(var(--duration) * 0.8)`＝160 ms（只用既有的 `--duration`，減少動態時是 0）；`motion-safe:`，
  設定減少動態時沒有動畫。只有進場、沒有退場（關閉的時機和改版前一樣）。側欄的滑入（280 ms，原有）也改成 `motion-safe:`，減少動態時從 0.01 ms 的動畫變成沒有動畫（看起來一樣）。
- **D5 通知的進場**：從右邊滑進來，`var(--duration)`＝200 ms，`motion-safe:`。位置照舊在右下角（不學 KIIN 放在頁首下方正中間：手機上會蓋住工具列）。
- **D6 卡片浮起**：`LIFT_ON_HOVER`，滑鼠移上去浮起 1 px＋`--shadow-lift`；只在有滑鼠的裝置（Tailwind 的 `hover:` 是 `@media (hover: hover)`）；
  停用的不浮起；減少動態時只出現陰影、不移動。用在範本卡、ThumbChoice、首頁的工具卡。
- **D7 按鈕按下深一階**：按著的時候（`press:`，沒有停用）底色比 hover 再一階。深色模式的 hover 是往亮的方向，按下也往同一個方向再一階（`--surface-active`、`--accent-active` 都比 hover 亮），
  這樣按下的樣子和原本、hover 都分得出來；淺色模式往暗的方向。ghost 按下用 `--surface-3`。danger 按下用實色的 `--danger-active`（深色 `#f7aaa3` 往亮、淺色 `#8c1c16` 往暗），
  同時把 hover 的不透明度 90% 拿掉（`press:opacity-100`）——第一輪是不透明度 80%，在淺色面板上變淺（字的對比 4.58，剛過線）、在深色面板上變深，方向和其他三種相反（驗證者 L2，修正輪改）。
  切換型按鈕（`pressed`）不變。
- **D8 主要按鈕的主色陰影只在淺色**：深色模式本來就暗，陰影看不出來，`--shadow-accent` 給看不見的空陰影。放在 CSS 的 components 層，工具自己給按鈕 `shadow-*` 時以工具的為準
  （cutin 預覽上的播放鈕照舊 `shadow-2`）。
- **D9 等寬數字**：Field 的 `labelSuffix` 用 `tabular-nums`（NumberInput、Slider 的數字欄本來就是）。尺寸、座標的等寬小徽章做成共用的 `SizeBadge`／`SIZE_BADGE_CLASS`，
  這一批沒有工具改用（工具逐步採用；第四批的「區塊標題顯示目前的值」也可以用它）。
- **D10 說明的寫法**：控制項底下的說明一行講完；長說明放進「使用方式」；操作提示寫在預覽的狀態列（DESIGN.md 第 1 節）。這一批只寫原則，既有的說明不改。
- **D11 不加第二強調色**：主控裁定這一輪不加；小標、步驟號碼、焦點框照舊用紫色。
