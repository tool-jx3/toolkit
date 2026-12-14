# 介面質感（內部改善，代號 ui-polish；2026-12-13 起，四批＋推廣三批）

使用者 2026-12-13 問「kiin 的介面質感都比較好，可以參考並學習嗎？」，看過研究報告（scratchpad 的 `up-1213/ui-report.md`）後選
「質感細節＋跟隨系統」：保留紫色主色與深淺兩套，第一次造訪照系統的深淺色；四批都做。2026-12-14 看過四批的建議後，再把試用的做法推廣到建議的工具（第五批：工作台推廣到 27 個工具；第六批：選填元件推廣）；看過第五批「逐個看」的建議（D62）後，再把建議的 4 個改成工作台（第七批）。這份紀錄七批共用，每一批寫在各節的「第 N 批」小節。

- **守則**：只學做法，不搬 KIIN 的 CSS、數值表、圖示、文字；不加第二強調色（主控裁定，這一輪不加）；對比照本站的 token 測試，
  不為了「細緻」降低對比；全部改在共用的 token 與元件，工具不必改。
- **分批**（TODO.md「進行中」）：
  - 第一批（不動視覺基準圖）：淺色模式的輸入框白底、第一次造訪跟隨系統、對話框與通知的進場與遮罩、卡片浮起與按下的回饋、數字用等寬字；寫作原則。
  - 第二批（視覺基準圖一次重產）：分段選擇改成浮起的按鈕、區塊標題的層次與小標樣式；頁首的兩個小地方（群組分頁開頁時左端對齊完整的分頁、自動儲存的膠囊；群組分頁不搬位置）。
  - 第三批：工作台的點格底與作品陰影，先在 room-layout、handout-maker、world-map 試用。
  - 第四批：選填的新元件（區塊標題顯示目前的值、分頁的步驟號碼、頁首的匯出按鈕、統計小格、開頁的範本畫面；派工另加：匯出面板可以放沒有像素尺寸的檔）。
  - 第五批（2026-12-14，使用者「推廣到建議的 27 個」）：Stage 的預設改成工作台（紙、卡、圖檔類的 27 個工具），不適合的明寫 `surface="plain"`；一起做 lock-screen 頁首的「匯出」捷徑、token-maker 區塊標題的值。
  - 第六批（2026-12-14，使用者看過第四批的建議後選；第五批是工作台推廣）：第四批的選填元件推廣到建議的工具——頁首的「匯出」捷徑 7 個工具、區塊標題的值 map-editor 與 scenario-timeline、
    StatGrid 換掉 room-zip、session-log 自己寫的。
  - 第七批（2026-12-14，使用者看過 D62 後選「改建議的 4 個」）：「逐個看」的 bg-remover、line-boil、variant-manager 改成工作台；ccfolia-cropper 看過臉部對齊模式後兩種模式都改
    （≥ 1280 px 上下的桌面 12 px，直立的圖時規格 7.1 的預覽比例不變）；anime-rig、table-buttons、map-fx、screenshot-fx 維持素色。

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

### 1.2 第二批

研究報告第 1 節第 4、8 點，第 3 節第 1、2、10 項：

- **選取狀態太重**：分段選擇（Segmented，98 個工具，加上 ExportPanel 的「格式」34 個）的選取中是實心主色，一個畫面常有 5～10 塊實心紫，
  主要按鈕（真正的動作）反而不突出。KIIN 的模式切換是淡色軌道上浮起一顆白色按鈕，實心色只留給主要按鈕。
- **層次分不出來**：區塊標題（Section）13 px、600，欄位標籤 13 px、500，幾乎一樣；沒有「小標」這一層（KIIN 的小標＋粗標題＋灰色說明）。
- **頁首的兩個小地方**（主控裁定只做這兩點，群組分頁**不搬位置**）：
  - 開頁自動捲到目前的群組分頁時，左端露出前一個分頁的半個字（room-layout 的「器」：1280 寬露出 34 px、390 寬 46 px，在淡出範圍裡）；
  - 自動儲存的狀態只是一行灰字（KIIN 是一顆點加短字的小膠囊）。

### 1.3 第三批

研究報告第 1 節第 2 點（作品像放在桌上的紙）、第 2 節「預覽」那一列、第 3 節第 6 項：

- **作品和介面在同一層**：Stage 的背景（透明時的棋盤格）鋪滿整個舞台區域，作品的邊只是棋盤格和作品的交界，作品沒有陰影；
  PanZoomViewport 的盤面是一塊單色（預設白、room-layout 是工作台的底色），world-map 的畫布區是 `bg-surface-2`。
  KIIN 的做法：工作台比面板深一階、上面有很淡的點格，作品不加外框線、只有兩層帶主色色調的陰影，介面退到後面。
- 主控派工：新 token（`--desk`、`--desk-dot`、`--sheet-shadow`，深淺兩套）、Stage 選填的 `surface="desk"`、PanZoomViewport 照同樣的想法給選填的桌面；
  先在 room-layout、handout-maker、world-map 試用，**不改成預設**（建議寫在 3.3 的最後，主控與使用者決定）。

### 1.4 第四批

研究報告第 1 節第 4、6～8 點，第 2 節「面板與卡片」「空狀態」「匯出」三列，第 3 節第 8、9、11、12 項（選填的新元件，工具逐步採用，不改成全站的預設）：

- **收起來的區塊看不出狀態**：Section 收起來時只剩標題，要展開才知道開著沒、多大、多長（例：vhs-frame 的「映像管」「數位攝影」「NTSC 訊號」「Screen Loop」預設都收著；
  character-select 的「畫面尺寸與角色排列」「播放時間與速度」）。KIIN 的區塊收起來時標題列照樣寫目前的值。
- **照順序做的分頁沒有步驟的樣子**：era-map-puzzle 的「出題／地點／地圖／故事」、character-select 的四步（工具自己在分頁上寫灰色的「01～04」）。
  Stepper 目前的步驟、完成的步驟是實心的圓（主色、綠；第二批留下「和第四批的步驟號碼一起看」）。
- **匯出區常在畫面外**：寬畫面的預覽欄固定在畫面上、自己捲動，ExportPanel 在最下面；要先捲預覽欄才看得到「匯出」。
- **統計小格各寫各的**：world-map 的檢查欄、cross-section 的地圖概要都是「標籤＋數字」的小格，樣子不同。
- **沒有統一的開頁起點**：範本放在設定欄的區塊、對話框或整頁的範本一覽；第一次打開時預覽是預設的作品，看不到「做得出什麼」。
- **匯出面板放不了沒有像素尺寸的檔**：結果卡一律寫「尺寸 寬×高 px」，放 TXT 會寫 0 × 0；era-map-puzzle 的 GM 台本只好另外放（規格 D12）。

### 1.5 第五批（工作台推廣）

使用者 2026-12-14 看過四批的建議後選「推廣到建議的 27 個」（TODO.md「進行中」；第六批〔選填元件的推廣〕同時另外做）：

- 第三批的工作台只在 handout-maker、room-layout、world-map 試用；其他 Stage 工具的預覽照舊是棋盤格鋪滿整個舞台區域，作品的邊只是棋盤格和作品的交界。
- D29 的建議：紙、卡、圖檔類的 27 個 Stage 工具一次改成預設；Stage 的預設改成工作台的同時，「不給」的樣子改成明確的 `surface="plain"`，不適合的工具寫出來（讀程式的人看得出哪些是刻意保留舊樣子）。
- 派工一起交給這一批的兩件（這兩個工具本來就要重產基準圖，避免兩批同時改）：lock-screen 頁首的「匯出」捷徑（第四批 2.4 節的表：1280 × 800 開頁時匯出區只露出標題）、token-maker 區塊標題的值（D48 的建議）。

### 1.6 第六批（選填元件推廣）

使用者 2026-12-14 看過第四批的建議（D48）後選：頁首「匯出」捷徑「擴大到約 8 個工具」；其他元件「加到建議的工具」——區塊標題的值加到 token-maker、map-editor、
scenario-timeline 這類預設收合的區塊，StatGrid 換掉 room-zip、session-log 自己寫的；開頁的範本畫面先不擴大。和第五批（工作台推廣）同時做：lock-screen 的頁首捷徑、
token-maker 的區塊標題的值在第五批的 27 個工具裡，歸第五批；這一批做其餘的 11 個工具。

- **匯出區常在畫面外**（2.4 節的表）：prose-card（1280 × 800 時在畫面外 67 px）、scene-transition（剛好在外面）、floria-veins、vhs-frame、map-fx、screenshot-fx、
  bg-motion（只露出標題）。
- **收起來的區塊看不出狀態**：map-editor 的「陰影」「這張地圖」、scenario-timeline 的「分頁（PNG）」預設收合，要展開才知道開著沒、是哪一種網格、分成幾頁。
- **統計小格各寫各的**：room-zip 首頁的統計（6 格、20 px 的數字）、session-log 的統計（4 格、有框、20 px 的數字、單位在右下角）和共用的 StatGrid 樣子不同。

### 1.7 第七批（逐個看的 4 個改成工作台）

使用者 2026-12-14 看過第五批的建議（D62）後選「改建議的 4 個」：bg-remover、line-boil、variant-manager 改成工作台；ccfolia-cropper 先看過臉部對齊模式再改。
anime-rig、table-buttons、map-fx、screenshot-fx 維持素色，不動。

- 這 4 個工具第五批明寫 `surface="plain"`（D62）：棋盤格鋪滿整個舞台區域，去背後的透明範圍、差分圖、抖動的線稿和舞台的空白連成一片，看不出圖到哪裡為止
  （例：bg-remover 的範例圖、variant-manager 的立繪，圖的左右都是棋盤格，圖的邊只能靠角色的輪廓猜）。
- ccfolia-cropper 兩種模式共用一個 Stage：依角色高度（作品是整張圖，裁切框與框外變暗疊在圖上）、臉部對齊（作品是輸出的框加四周 30% 的留白，框外的圖變暗）。
  這個工具的規格 7.1 對預覽的大小有裁定（「預覽區的大小」：1440 × 900 時顯示比例不小於 0.6；7.2 核准 0.62），工作台的留白會讓它變小。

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

### 2.2 第二批（2026-12-13，`web/src`）

**選取中的樣子**（`grep -n "bg-accent" src/ui/*.tsx`，再看哪些是「選取中」；用到的工具數是直接 import 的工具資料夾）：

| 元件 | 用到的工具 | 改版前（選取中） | 處理 |
|---|---|---|---|
| `Segmented`（含 ExportPanel 的「格式」、Stage 的底色切換等共用元件裡的） | 98 個直接用；ExportPanel 34 個 | 實心主色底＋`--accent-contrast` 字 | **改**：浮起的按鈕（D12） |
| `AnchorPicker`（九宮格位置） | 3 | 實心主色的格子＋對比色的點 | **改**：`RAISED_SELECTED`，點改主色（D13） |
| `AnchorGrid`（錨點） | 2 | 實心主色的格子 | **改**：同上 |
| `ItemListEditor` 的「選取／編輯中」（`onRename`、`onSelect` 都給時） | coc-sheet、yuyake-sheet | 實心的主要按鈕（`variant="primary"`） | **改**：`Button` 的 `pressed`（淡主色底；D14） |
| `Button`／`IconButton` 的 `pressed`、`buttonClass(…, pressed)` | — | 淡主色底＋主色框與字 | 不改（已經是輕的）；`Button` 多一個 `pressed` prop（以前只能經 `buttonClass`） |
| `Chips`（`value`／`values`） | 12 | 淡主色底＋主色框與字 | 不改 |
| `Tabs` | 16 | 底線主色、字變一般字色 | 不改 |
| `GroupTabs` 目前的分頁 | 全站 | 淡主色底 | 不改 |
| `ThumbChoice`、`TemplateGallery` 的選取 | 10、7 | 主色框＋1 px ring（共 2 px），範本卡右上角另有實心的小勾 | 不改：已經是框線；放在縮圖上要 2 px 才看得出來；勾是 16 px 的小標記 |
| `EffectGrid` 的選取 | 1 | 主色框＋淡底，左上角實心的小勾（20 px） | 不改（小標記） |
| `Stepper` 目前的步驟 | 2 | 卡片淡主色底；號碼圓（24 px）實心主色 | 不改：號碼是進度標記，完成的步驟是實心綠，只改目前的會比完成的還輕；第四批「分頁的步驟號碼」一起看 |
| `Checkbox`、`SelectableCardList` 的勾選框、`Toggle` 的「開」 | 38、1、83 | 實心主色 | 不改：勾選框、開關的「開」是控制項本身的狀態標記（16～20 px），改成外框反而不容易看出勾了沒 |
| `LocalFontDialog` 的「目前」徽章 | 2 | 實心主色的小標籤 | 不改（狀態徽章，不是選取控制項） |
| `ProgressBar`、`Slider`／`TestValueRow` 的已填部分、`Transport` 的進度、`DirectionPad` 的把手、`GuidedTour` 的步驟點、`CropFrame` 的尺寸標籤 | — | 實心主色 | 不改：不是選取 |
| **工具自己寫的** | 31 個工具 66 處 `variant={on ? 'primary' : 'secondary'}` 的切換鈕（room-zip 14、scenario-editor 6、relation-chart 6、floor-plan 4、anime-rig 4…）；8 個工具各 1 處 `bg-accent text-accent-contrast` 的選取（combat-tracker 狀態、house-rules 規則、scenario-editor 段落類型、plot-deck、scenario-cards、psd-studio 圖層、mystery-cast、prose-card） | 實心主色 | 第一輪只改共用層；**主控追加（2026-12-13）這一批一起改**，逐處的盤點在下面「工具自己寫的選取」 |

**工具自己寫的選取**（主控 2026-12-13 追加：使用者要的「實心色塊少、主要動作突出」大半落在工具自己的切換鈕上，這一批一起做、基準圖只重產一次）。
`grep` 工具裡的 `? 'primary'`／`: 'primary'`（含 `buttonClass(on ? 'primary' …)`、反過來寫的 `on ? 'secondary' : 'primary'`）與實心的 `bg-accent`，逐處看是「選取中／開著」還是「主要動作」：

| 工具 | 位置（意思） | 改版前 | 處理 |
|---|---|---|---|
| anime-rig | 預設動作、表情、錨點編輯（`aria-pressed`） | primary／secondary | `pressed` |
| captcha-card | 排列模式 | 同上 | `pressed` |
| coc-typesetter | 封面／目錄／章節／頁首（4 顆開關） | 同上 | `pressed` |
| cross-section | 淹水 | 同上 | `pressed` |
| cutin | 尺寸預設 | 同上 | `pressed` |
| fantasy-gen | 產生器 | 同上 | `pressed` |
| floor-plan | 演出、隱藏工具、樓層隱藏、路線工具 | 同上 | `pressed`（4 處） |
| foreground-frame | 差分切換、名牌位置 | 同上 | `pressed`（2 處） |
| line-boil | 預設集（`Button`） | 同上 | `pressed` |
| line-boil | 影格、按住看原圖、洋蔥皮（`buttonClass(on ? 'primary' …, on)`） | 已經是按下的樣子（`buttonClass` 的 `pressed` 蓋掉變體） | 變體改 `'secondary'`（畫面不變，只是寫法一致） |
| lyric-fx | 選範圍編輯中 | primary／secondary | `pressed` |
| magic-circle | 工具列（`IconButton` 有 `pressed`） | 已經是按下的樣子 | 變體改 `ghost`（畫面不變） |
| map-editor | 燈色（原本沒有 `aria-pressed`） | primary／secondary | `pressed`（補上 `aria-pressed`） |
| obs-tachie | 選項按鈕組（共用的 `controls.tsx`） | 同上 | `pressed` |
| pair-maker | 單人顯示 | 同上 | `pressed` |
| plot-deck | 卡的鎖定（2 處，ghost）、目錄的加入 | primary／ghost、primary／secondary | `pressed`（3 處） |
| rank-chart | 擺放模式 | primary／secondary | `pressed` |
| relation-chart | 角色庫、標籤篩選、便條釘選、磁吸、上次的排列（補 `aria-pressed`）、表格的排序鍵（補 `aria-pressed`） | 同上 | `pressed`（6 處） |
| relation-chart | 播放速度（不是 1 倍時）、檢視選單的觸發鈕（唯讀模式） | primary／secondary | 只要樣子（`pressedLook`、`buttonClass(…, readonly)`）：一個是循環切換、一個是選單，不是切換鈕 |
| room-layout | 介面遮擋 | primary／secondary | `pressed` |
| room-zip | 右欄：全部／標籤、縮放、預覽高度、參考線、圖層隱藏；素材：標籤、範本素材的篩選（全部／種類）；場景：多選模式；房間：快速編輯的模式；設定：錄製中；立繪：全部／群組；選圖：全部／這個角色 | primary／ghost 或 secondary（多半沒有 `aria-pressed`） | `pressed`（16 處，原本是 ghost 的照舊 ghost；補上 `aria-pressed`） |
| room-zip | 場景的書籤（`IconButton` 有 `pressed`） | 已經是按下的樣子 | 變體改 `ghost`（畫面不變） |
| rpg-screenshot | 鎖定 | primary／secondary | `pressed` |
| scenario-editor | 總覽、設定欄固定（ghost）、這頁設為單欄／雙欄、段落範本（2 處） | 同上 | `pressed`（6 處） |
| scenario-timeline | 階段的開放（`aria-pressed`＝開放中；以前實心的是「還沒開放」那一邊） | secondary／primary | `pressed={開放中}`：照 `aria-pressed` 的意思，開放中是按下的樣子 |
| session-calendar | 空檔的月份 | primary／secondary | `pressed` |
| session-log | 新增欄位、刪除欄位（開合面板，`aria-expanded`） | 同上 | `pressedLook`（不加 `aria-pressed`） |
| mystery-cast | 玩家的展開（`aria-expanded`） | 同上 | `pressedLook` |
| status-bar | 預覽對象 | 同上 | `pressed` |
| text-fx、ui-frame | 自己的樣式「套用中」 | 同上 | `pressed` |
| vhs-frame | 樣子的預設 | 同上 | `pressed` |
| combat-tracker | 狀態的選項（自己寫的按鈕） | `border-accent bg-accent text-accent-contrast` | `PRESSED_CLASS` |
| scenario-editor | 段落類型（自己寫的按鈕；選取中時快捷鍵提示的 `opacity-80` 拿掉，淡底上 80% 的主色字對比只有 4.1／3.8） | 同上 | `PRESSED_CLASS` |
| plot-deck | 線索與推理的連結 | 同上 | `PRESSED_CLASS` |
| psd-studio | 圖層的 Solo「S」 | 同上 | `PRESSED_CLASS` |
| id-ticket | SF 證件的執照（原本的字色 class `text-on-accent` 不存在，字色是繼承的） | `bg-accent` | `PRESSED_CLASS`（圖示照字色重畫，跟著變主色） |
| scenario-cards | 類型篩選的「全部」 | 實心主色 | 浮起的底＋主色的框與字（修正輪：和同一排的類型篩選一致；第一輪是 `PRESSED_CLASS`） |
| scenario-cards | 類型篩選的各類型、卡片上的類型切換 | 實心的類型色（字用對比色） | 浮起的底＋類型色的框與字（修正輪；第一輪的類型色淡底在淺色對比不足，D21）；篩選另加 600 |
| house-rules | 規則的選項（F28：○ 綠、× 灰、※ 橘、其他主色） | 實心的那個顏色 | 浮起的按鈕：`--surface-raised` 底＋那個顏色的框與字＋`shadow-1`（淡底上的綠字在淺色只有 4.4，浮起的白底 5.87） |
| **維持實心**（主要動作） | bg-remover「AI 去背」（還沒去背時）、log-converter「下載 HTML」（只有一個檔時）、explore-turns「結束遭遇」、crossword 題目版的「PNG」、psd-studio 空畫面的「選擇檔案」、coc-chase「結束回合」、通過／失敗（建議的那一個）、擲骰／填入（主要的那一個）、pl-profile「下載」（只有一張時）、anime-rig「儲存設定」（有沒存的變更時）、prose-card 手機底部的「儲存」、map-fx 交接對話框的選項 | primary | 不改：是「現在該按這個」的主要動作，不是選取狀態 |
| **不是選取**（不改） | mystery-cast 第一志望的徽章、psd-studio 素材的徽章、explore-turns 時間軌的格子、table-buttons 的機率圖、room-zip 漸層的停止點把手、magic-circle 時間軸的條、lyric-fx 的把手、各工具的計數徽章與進度條 | 實心主色 | 不改 |

改了 34 個工具 55 個檔：`pressed` 59 處、只要樣子 5 處、`PRESSED_CLASS`／類型色淡底 8 處、house-rules 1 處、畫面不變的寫法整理 5 處；拿掉和 `pressed` 重複的 `aria-pressed` 45 行。
主色的 `bg-accent text-accent-contrast` 在工具裡只剩主要動作（prose-card 的儲存、session-log 的浮動新增鈕、session-log 表格的新增）與徽章、把手、進度。

**區塊標題**：`Section`（92 個工具）的標題 `text-sm font-semibold`；和 Section 同一層的卡片（`rounded-lg border bg-surface p-3`）的標題也是 13 px、600：
`ExportPanel`（34 個）、`TextOutputPanel`（17 個）、`PostEditor`（session-report）。區塊**裡面**的小標題（`ItemListEditor`、`PartPicker`、`SelectableCardList`、`ObsGuide`、
`QrEmbedFields` 的清單標題）比區塊標題低一層，不改。對話框標題 `text-lg font-semibold` 不改。

**小標**：本站沒有。對話框沒有麵包屑（`grep -rn "麵包屑\|breadcrumb" src` 只有名字產生器的詞庫），所以這一批只放在元件展示頁。

**頁首**：
- `GroupTabs` 的 `revealCurrent` 把目前的分頁的右端對齊到分頁列的右端（`scrollLeft = right − clientWidth`），左端落在哪裡不管；
  room-layout 是 G5 的最後一個，1280 寬左端露出「劇本資訊卡片產生器」34 px、1024 寬「CCFOLIA 角色批次產生器」62 px、390 寬 46 px（都在 1.5 rem 的淡出範圍裡，半透明的半個字）。
- 自動儲存的狀態在 `ProjectMenu`（80 個工具；`hidden sm:inline` 的一行灰字，窄於 640 px 不顯示）。`statusText` 有 37 個工具與共用的 `ImageFxApp`（map-fx、screenshot-fx）給，
  除了 height-board（「角色會自動儲存在這個瀏覽器」「已自動儲存（時:分）」「自動儲存無法使用」三種）都是「自動儲存失敗…」這類失敗訊息，只在失敗時給。

**視覺基準圖**：224 張（深色 223、淺色 1），有 `toHaveScreenshot` 的 spec 106 個。

### 2.3 第三批（2026-12-13，`web/src`）

**預覽的元件**（`grep -rl "<Stage" src/tools`、`grep -rl PanZoomViewport src/tools`）：

| 元件 | 用到的工具 | 現在的預覽 | 這一批 |
|---|---|---|---|
| `Stage` | 52 個工具＋元件展示頁（map-fx、screenshot-fx 經 `ImageFxPreview`） | 舞台區域 `p-3`，背景鋪滿（`backgroundArea="content"` 的 scene-transition 是內容裡鋪背景、四周 `bg-surface-2`），內容沒有陰影 | 加選填的 `surface="desk"`；不給時完全照舊 |
| `PanZoomViewport` | room-layout、era-map-puzzle、floria-veins、height-board、magic-circle、table-buttons、tile-map、map-editor（校正對話框）＋元件展示頁 | 外框 `style={{ background }}`（預設白），工具在 `draw` 裡畫整個畫布或只畫內容 | 加選填的 `surface="desk"`、`sheet`；不給時完全照舊 |
| world-map `editor/CanvasArea.tsx` | world-map | 外框 `bg-surface-2`，畫布 `clearRect` 之後在 `(ox, oy)` 畫地圖，地圖以外是透明的 | 用同一組 class：`tk-desk`＋地圖底下的 `tk-sheet` |

**三個試用的工具**

| 工具 | 現況 | 規格裡相關的項目 | 決定 |
|---|---|---|---|
| handout-maker | Stage 預設透明（棋盤格鋪滿）；內容是一張 `layout.width × layout.height` 的畫布（散開的碎片、現場桌面〔F68～F70，資料的一部分〕都畫在裡面）；手形平移用 Stage 的 `dragPan` | F25（舞台、2 倍像素）、F77（手形、空白鍵平移） | 直接用 `surface="desk"`（D24） |
| room-layout | `PanZoomViewport` 的 `background={DESK_BG[desk]}`，`draw` 先把整個畫布鋪工作台的底色（F76：深色、灰、淺色、棋盤格、藍圖，原作的「製圖台、ダーク、グレー、ライト、透過市松」），房間的範圍鋪背景；格線鋪滿整個畫布 | F76、D22（工作台的底色）、F05（`…:preview` 存 `desk`） | 五種照舊（房間預覽的一部分），**加一個「跟著介面」當新的預設**；存過的值意思不變（D25） |
| world-map | 自己寫的畫布（`controller.ts` 的 `render`）；外框 `bg-surface-2` | F64（移動畫面與縮放）、F75（窄畫面） | 套用同一組 token 與 class，陰影由 controller 重畫時搬過去（D26） |

room-layout 的 `…:preview` 是整個物件一起存（`createPreviewStore` 的 `partialize` 存整個 `data`，讀回時和預設值合併），所以動過任何一個畫面設定的人，`desk` 一定存著（大部分是 `'dark'`）；
只有完全沒存過的人才吃預設值。

**視覺基準圖**：228 張（加了這一批的 2 張）；有 `toHaveScreenshot` 的測試 187 個（`playwright test --list` 加上每一處 `toHaveScreenshot` 所在的測試，scratchpad 的 `impl-ui3/scripts/shots.mjs`）。
三個工具裡 room-layout 沒有視覺基準圖；handout-maker、world-map 各 2 張（1280、390）；元件展示頁 3 張截的是「示範動畫」「控制項」分頁，示範放在「圖片」分頁，不影響。

**高對比**：全站沒有 `prefers-contrast`、`forced-colors` 的規則（`grep -rn "prefers-contrast\|forced-colors" src`）。

### 2.4 第四批（2026-12-13，`web/src`，基底 `41dd3c0`）

**Section**：93 個工具用；28 個工具有預設收合的區塊（共 65 個）。收合的多、而且收合的內容有「一個值」可以寫的：vhs-frame（4 個效果區塊，各是一個開關＋細節）、
character-select（13 個區塊、8 個預設收合；尺寸、總長）、token-maker（24 個、3 個收合）、map-editor（12 個、3 個）。

**Tabs**：61 個工具用。照順序做的：era-map-puzzle（出題 → 地點 → 地圖 → 故事，分頁上是各自的圖示）、character-select（角色 → 畫面樣式 → 選擇演出 → 匯出，
工具自己在分頁上寫灰色的「01～04」，每一步最後有「下一步：…」）。其他多半是分類（樣式／形狀／動態…），不是步驟。
**Stepper**：obs-tachie（三步）、plot-deck（做劇本的五步、先挑餘韻的三步）、元件展示頁。

**ExportPanel 在畫面上的位置**（scratchpad 的 `impl-ui4/pw/survey.cjs`，改版前的建置、深色、開頁 0.8 秒後，匯出區的標題離畫面上緣幾 px；畫面高 800／844）：

| 工具 | 1280 × 800 | 390 × 844 |
|---|---|---|
| magic-circle | 987（在畫面外 187） | 1264（畫面外 420） |
| prose-card | 867（畫面外 67） | 0（手機版另排） |
| scene-transition、geo-bloom | 813、812（剛好在外面） | 718、756 |
| loading-maker | 801（只差 1 px） | 650 |
| floria-veins、vhs-frame、map-fx、screenshot-fx、lock-screen、bg-motion | 759～768（只露出標題） | 578～1576 |
| era-map-puzzle | 741 | 837（只露出 7 px） |
| 其他 24 個 | 271～703 | 407～828 |

（family-tree、qr-maker 的匯出區在對話框或另一頁；character-select、floor-plan、lyric-fx、music-frame、relation-chart、scenario-text、scenario-timeline、speech-bubble、tile-map、video-anim
開頁時匯出區不在畫面上〔在別的分頁、對話框或要先放素材〕。）

**統計小格**：world-map `editor/Inspector.tsx`（國・地域、據點・素材；2 格、置中、淡底、數字 600）、cross-section `editor/Inspector.tsx`（樓層、區域、祕密區域、通道；橫向車廂另一組 4 格；
有框、靠左、數字 700）、room-zip 首頁（6 格、20 px）、session-log 的統計（數字會跑）。world-map 的小格不在 `CanvasArea.tsx`、`controller.ts`（第三批改的檔），可以改。

**TemplateGallery**（11 個工具）有三種放法：對話框（era-map-puzzle 的「範例與新題目」、floor-plan 的範本）、整頁的範本一覽（cutin、pair-maker、speech-bubble：ToolShell 的 `body`，
開始之前就是範本頁）、設定欄的區塊（geo-bloom、magic-circle、qr-maker、table-buttons、text-fx）；handout-maker 是對話框。都不會自動彈出對話框。
這些工具都會自動儲存，開頁就回到上次的作業；第一次造訪時是預設的作品（magic-circle 是「古典魔法陣」範本、geo-bloom 是預設值加隨機種子）。

**沒有像素尺寸的檔**：ExportPanel 的結果卡一律顯示「尺寸 寬×高 px」（`ExportOutput` 的 `width`／`height` 必填）。用到的工具裡，只有 era-map-puzzle 因此把 GM 台本（TXT）放在匯出區外面；
era 的對照頁（HTML）、ZIP 類的輸出、social-post 的互動 HTML 都填了裡面的圖的尺寸（照舊）。

**頁首**：`ToolHeader` 的右邊是工具自己的按鈕（復原、重做、ProjectMenu〔自動儲存的膠囊＋「專案」〕）、說明、快捷鍵、深淺色。窄於 1024 px 時群組分頁自成一行，右邊的按鈕列不換行
（`shrink-0`），整列太寬時會凸出頁首（不會讓頁首變高）——所以「頁首不變高」以外也要看橫向有沒有凸出去。

**視覺基準圖**：226 張（`41dd3c0`），有 `toHaveScreenshot` 的測試 190 個。

### 2.5 第五批（2026-12-14，`web/src`，基底 `d1fa8d9`）

**Stage 的呼叫**（`grep -rn "<Stage[ <>]\|<Stage$" src/tools`，加上 `ui/ImageFxPreview.tsx` 的一處）：工具裡 58 處、52 個工具；`ImageFxPreview`（map-fx、screenshot-fx）1 處；元件展示頁 9 處。**用到 Stage 的工具共 53 個**：直接呼叫的 52 個，加上只經 `ImageFxPreview` 的 screenshot-fx（＝工作台的 27 個＋明寫 `desk` 的 handout-maker＋明寫素色的 25 個；第一版的 PLAN 寫成 52 個，修正輪改正，驗證者低 2）。
`ui/CropFrame.tsx`、`LayoutCanvas.tsx`、`LayoutEditor.tsx` 只在說明的範例裡寫 `<Stage …>`（不是呼叫）。

| 分類（3.3 節最後的表） | 工具 | 呼叫 | 這一批 |
|---|---|---|---|
| 紙、卡、圖檔類 | 27 個（G6、G7、G3、G1、G5、G10，見 1.5 節） | 32 處（card-print、char-chart、color-palette 各 2，id-ticket 3） | 預設（工作台），不用寫 |
| 已經試用 | handout-maker | 1 處（`surface="desk"`） | 照舊（明寫 desk，和預設相同） |
| 疊在畫面上的透明動畫與整個畫面 | 17 個：cutin、lyric-fx、text-fx、typewriter、speech-bubble、apng-wipe、bg-motion（2 處）、char-cutin、loading-maker、scene-transition、ui-frame、foreground-frame、geo-bloom、gif-combiner、music-frame、vhs-frame、video-anim | 18 處 | 明寫 `plain`（D61） |
| 逐個看 | 8 個：anime-rig、bg-remover、ccfolia-cropper、line-boil、variant-manager、table-buttons（Stage）；map-fx、screenshot-fx（`ImageFxPreview`） | 6 處＋2 處 | 明寫 `plain`，建議另外寫（D62） |
| 3.3 節沒有列到 | map-fx 的「移動路線」平面圖（`WalkPlan.tsx`）；元件展示頁 9 處 | 10 處 | 各自決定（D63） |

**27 個工具開頁時的舞台**（1280 × 800 與 390 × 844，深色；pair-maker 開頁是範本一覽，scenario-text 要先有文字與圖、image-split 要先放圖，開頁沒有舞台）：
card-print、color-palette 的配色卡、char-chart 的關係圖、id-ticket 的 SF 證件另有分頁或模式。疊在作品上的東西（LayoutEditor 的控點、clue-map 的熱點與編號、captcha-card 的格子工具列、
social-post 的貼紙與「‹」「›」、token-maker 的提示層、range-ruler 的選取框、rank-chart 的擺放層…）都在 Stage 的內容裡，跟著作品縮放；
27 個工具都沒有放在 Stage 外面、以舞台外框定位的浮動元件（geo-bloom 的「繪製中」是 Stage 外面的絕對定位，但它是 plain）。

**工具自己的「背景」**：Stage 工具列的背景（透明、黑、白、色、圖、景）在工作台時只鋪在作品上（第三批 D24）。27 個裡另外有自己的背景設定的：clue-map（黑、白、透明，`backgrounds` 限三種）、
scratch-card（白、黑、透明）、character-select（透明、黑、白）、collage-letter（透明、黑、白、色）、rpg-screenshot（預設黑）、scenario-text（預設示意場景）——都是 Stage 的 `background`，跟著一起只鋪在作品上。
card-print 的紙是畫布自己的白底＋`shadow-1`（舊的「紙的陰影」）。

**PanZoomViewport**：era-map-puzzle、floria-veins、magic-circle、tile-map（3.3 節「適合，但要各自給 `sheet` 並改 `draw`」）、height-board（不適合）、table-buttons 的盤面、map-editor 的校正對話框——這一批不動（派工）。

**e2e 裡寫死倍率或座標的**（27 個工具的 36 份 spec，`grep -n "data-zoom\|目前縮放"`）：color-palette（工具自己的倍率，不是「符合畫面」）、icon-maker 一處（「從符合畫面縮小 3 次＝25%」）。
其他 spec 的拖曳、點選都是用畫布或元素的 `boundingBox()` 換算，不受舞台的內距影響。

**視覺基準圖**：232 張；27 個工具的 61 張（D29 的「約 61 張」）在 42 個截圖測試裡；有 `toHaveScreenshot` 的測試 188 處（195 個測試）。

### 2.6 第六批（2026-12-14，`web/src`，基底 `d1fa8d9`）

**頁首捷徑的 7 個工具的匯出區**：都是 ExportPanel（沒有自己寫的匯出區），照第四批的做法。

| 工具 | 匯出區在哪裡 | 頁首的工具按鈕（改版前） |
|---|---|---|
| prose-card | `Preview.tsx`，標題「下載」，預覽欄最下面。窄畫面（< 1024 px）分「編輯／預覽」：「編輯」時整個預覽欄（含下載區）`max-lg:hidden`，底部的切換列有「儲存」（切到預覽、捲到下載區並匯出） | 復原、重做、專案 |
| scene-transition | `Preview.tsx`，預覽欄最下面 | 復原、重做（沒有專案選單，也就沒有膠囊） |
| floria-veins | `ExportArea.tsx`，標題「匯出 PNG」，**設定欄**裡（畫布、圖層、圖形的下面） | 復原、重做、專案 |
| vhs-frame | `Preview.tsx`，預覽欄最下面 | 復原、重做、專案 |
| map-fx | 共用的 `ImageFxExportArea`（`ui/ImageFxExport.tsx`，只有 map-fx、screenshot-fx 用）。「進階 3D」分頁另有自己的 ExportPanel（`WalkPreview.tsx`）：開過一次之後一直掛著，離開分頁時藏起來（`hidden`），做到一半的 3D 影片不會被取消 | 復原、重做、專案 |
| screenshot-fx | 共用的 `ImageFxExportArea` | 復原、重做、專案 |
| bg-motion | 兩種模式各一個（`Preview.tsx`「動態效果」、`DeckPreview.tsx`「圖片切換」；同時只掛一個），預覽欄最下面 | 「動態效果」沒有；「圖片切換」復原、重做、專案 |

**預設收合的區塊**：
- map-editor（3 種）：「陰影」（`ShadowFields`：作圖工具的一般圖形、地面、牆壁、裝飾，房間的地面與牆，選取物件，5 個地方同一個元件；一個開關＋顏色、模糊、偏移 X、Y）、
  「圖樣細節」（`PatternDetailFields`，5 個地方；偏移 X、Y、旋轉、縮放四個數）、地圖設定分頁的「這張地圖」（網格種類、格子大小，唯讀；格子大小固定 72 px）。
- scenario-timeline（2 個，都在匯出分頁）：「圖面的樣式」（紙、老舊、翻角、外側透明、標題字體、圖框、格線、記號、空白、調書、聚光十多個設定）、
  「分頁（PNG）」（一張／A4 自動分頁一個選項；A4 時另有頁碼、每頁的長邊）。

**統計小格**：
- room-zip `pages/Home.tsx`：`<dl data-testid="room-stats" class="grid grid-cols-3 gap-2 text-center sm:grid-cols-6">`，每格 `rounded-md bg-surface-2 p-2`、數字 20 px 600。
  `room-stats` 沒有測試用到。
- session-log `Stats.tsx`：`<section aria-label="統計" class="grid grid-cols-2 gap-2 lg:grid-cols-4">`，每格有框（`rounded-lg border bg-surface px-3 py-2`）、標籤 12 px、
  數字 20 px 600（`data-testid="stat-*"`，終值在 `data-value`）、單位在右下角（`aria-hidden`）；數字從 0 跑到終值（規格 F14）。e2e 用 testid 與 `data-value` 找（6 處），
  視覺回歸先等 `stat-days` 的字是「0」。

**視覺基準圖**：232 張（`d1fa8d9`），有 `toHaveScreenshot` 的測試 188 處、195 個。改到的工具裡有基準圖的：prose-card、scene-transition、floria-veins、vhs-frame、map-fx、
bg-motion（「動態效果」與「圖片切換」各 2 張）、map-editor（3 張，含清單頁）、scenario-timeline、room-zip（場景頁）、session-log 各 2 張；screenshot-fx 沒有。

### 2.7 第七批（2026-12-14，`web/src`，基底 `35cd124`）

**4 個工具的舞台**（每個工具一處 Stage，都是 `surface="plain"`＋上一行的理由）：

| 工具 | Stage | 作品（Stage 的內容） | 疊在作品上的（在內容裡，跟著作品縮放） | 疊在舞台上的（在 Stage 外，以預覽欄定位） | 特別的選項 |
|---|---|---|---|---|---|
| bg-remover | `Preview.tsx` 的 `PreviewStage` | 預覽畫布（沒有圖時是 800 × 600 的空舞台） | 筆刷層（筆刷的游標、同色擦掉／補回的範圍） | 讀取中、還沒 AI 去背、錯誤、沒有圖時的說明（置中）；「處理中…」（左上）、取色的提示（右上）、同色的像素數（下方） | `dragPan`、`wheelZoom="plain"`、`zoomBase="fit"`；預覽背景存在工具的設定（背景圖在素材庫）；≥ 1280 px 的 `--stage-max-h` |
| line-boil | `Preview.tsx` 的 `BoilStage` | 正在看的那一張（畫布；背景不是透明時畫布自己鋪底色） | 固定筆刷的範圍（`mask-overlay`）、筆刷層與游標 | — | — |
| variant-manager | `App.tsx` 的 `BigPreview` | 選取中的圖（`<img>`） | — | — | 背景只有透明、黑、白；舞台區域固定高 `min(46dvh, 440px)`（`viewportClassName`） |
| ccfolia-cropper | `App.tsx`（兩種模式同一個） | 依角色高度：整張圖（框比圖寬時連右側補的透明）；臉部對齊：框＋四周各留長邊的 30%（`faceStageLayout`） | 依角色高度：`CropFrame`（框外變暗是框的大陰影，裁在作品裡；「可以左右拖曳」的標籤在框上方，放不下時在框裡）；臉部對齊：畫布（框外變暗）、導引的 SVG（框、三條線與字、橢圓、中心線）、操作層 | 沒有圖時的說明（置中） | `dragPan`（依角色高度）、`zoomBase="fit"`、背景透明、黑、白、色；≥ 1280 px 的 `--stage-max-h` |

疊在作品上的東西都在 Stage 的內容裡，座標都用自己的 `getBoundingClientRect()` 換算（筆刷、裁切框、臉部的操作層），和舞台的內距無關。
疊在舞台上的提示以預覽欄（Stage 的外框）定位，和作品的位置無關（不是「疊在作品上的」）。

**e2e 裡寫死倍率或座標的**（5 份 spec，`grep -n "data-zoom\|/ 664\|/ 700\|/ 1200\|+ 12"` 再逐處看）：
- ccfolia-cropper：`data-zoom` 的 110、121、109、500、20、100——`zoomBase="fit"`，以符合畫面為 100%，和留白無關；`cb.width / 700`（畫布的實際寬度換算）；
  拖曳平移從舞台區域的 (12, 12) 開始（素色時是棋盤格、工作台時是桌面，都是舞台區域，照樣平移）；「預覽區的大小」畫布高 ÷ 1200 ≥ 0.6（規格 7.1，見 3.7 第 2 點）。
- ccfolia-cropper-face：Ctrl＋滾輪之後 `data-zoom` 不是 100；其他都用操作層的 `boundingBox()` 換算。
- line-boil：`box.width / 664`（筆刷層的實際寬度換算）。
- bg-remover：位置都用畫布的 `boundingBox()` 換算；**F41 那一項查的是舞台區域的 `background-image`**（素色時背景鋪在舞台區域；工作台時鋪在作品上）。
- variant-manager：只有載入區的 (12, 12)，和預覽無關。
- ui-polish-5「明寫素色的工具照舊」的清單有 bg-remover、ccfolia-cropper。

**視覺基準圖**：這 4 個工具 10 張（bg-remover、line-boil、variant-manager、ccfolia-cropper、ccfolia-cropper-face 各 1280／390），都拍到預覽。
有 `toHaveScreenshot` 的測試 188 處（195 個測試），基準圖 232 張。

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

### 3.2 第二批

**token**：`--surface-raised`（`bg-surface-raised`）：深色 `#302e37`（比軌道 `--surface-2` 亮一階，和 `--surface-3` 同值）、淺色 `#ffffff`（＝`--surface`）。

| 對比（`tokens.test.ts`） | 深色 | 淺色 |
|---|---|---|
| 選取中的主色字對 `--surface-raised` | 5.63 | 6.72 |
| 主色框對軌道 `--surface-2` | 6.53 | 5.75 |
| 沒選的灰字（`--text-muted`）對 `--surface-raised`（Segmented 以外沒選的格子） | 6.35 以上 | 6.14 以上 |
| 焦點色對主色（兩者靠粗細與外推分開） | 1.46 | 1.00（同色） |

**浮起的選取**（`ui/cn.ts` 的 `RAISED_SELECTED`＝`border-accent bg-surface-raised font-bold text-accent shadow-1`）

- `Segmented`：選項 `border border-transparent px-[9px]`（以前 `px-2.5`、沒有框：框和內距加起來一樣；文字選項另外佔粗體的寬度，軌道可能寬 0.2～2.3 px，見 D12），選取中 `data-[state=on]:` 的同一組（`SEGMENT_ON`），
  `not-data-[state=on]:hover:text-fg`（選取中滑鼠移上去維持主色）。轉場 `color, background-color, border-color, box-shadow`。
- 文字選項的寬度：`<span class="tk-bold-reserve" data-tk-label="…"><span class="truncate">…</span></span>`；`styles.css` components 層的 `.tk-bold-reserve`
  是直排的 inline-flex，`::after { content: attr(data-tk-label) / '' }` 用 700 排一次（高 0、`visibility: hidden`），寬度取一般字與粗體字較寬的那個。
  屬性名第一版是 `data-label`，scenario-editor 的 e2e 失敗：它自己用 `[data-label]` 標段落的標籤（`SourcePane` 點選、`keys.ts` 判斷焦點在不在標籤上都用 `closest('[data-label]')`），
  分段選擇的字也被當成段落標籤；改成 `data-tk-label`（全站沒有別的地方用）。
  `/ ''` 是 CSS 的替代文字（給輔助技術的是空字串），無障礙名稱、`textContent` 都不變。放不下時（`columns`、`fullWidth`）照舊截斷加「…」。
  圖示選項、label 不是字串的選項照舊（沒有佔位）。
- `AnchorPicker`：格子 `border`，選取中 `RAISED_SELECTED`、沒選 `border-transparent hover:bg-surface-3`；點 `bg-accent`（以前 `bg-accent-contrast`）。
- `AnchorGrid`：選取中 `RAISED_SELECTED`（以前 `border-accent bg-accent`），點 `bg-accent`。
- `ItemListEditor`：「選取／編輯中」改 `<Button size="sm" pressed={selected}>`；`Button` 多 `pressed?`（`aria-pressed`＋`buttonClass` 的 `pressed`，和 IconButton 相同）。
- 焦點框不變（全站 `:focus-visible` 2 px `--focus`、外推 2 px）：選取框是貼著選項的 1 px，焦點框是隔 2 px 的 2 px 外框，淺色兩者同色也分得出來（D15）。

**工具自己寫的切換鈕**（主控追加，2.2 節的表）

- 共用：`PRESSED_CLASS`（`ui/cn.ts`＝`border-accent bg-accent-soft text-accent`；`Button`／`IconButton` 的 `pressed` 就是 `border` 加這一組）、
  `Button` 多一個 `pressedLook`（只要按下的樣子、不加 `aria-pressed`：開合面板的 `aria-expanded`、循環切換、選單觸發鈕；和 `pressed` 一起給時以 `pressed` 為準）。
- 66 處的寫法：`variant={on ? 'primary' : 'secondary'}`＋`aria-pressed={on}` → `pressed={on}`（一行）；原本是 ghost 的改成 `variant="ghost" pressed={on}`（沒按下時照舊 ghost）；
  反過來寫的（`tags.length ? 'ghost' : 'primary'`）改 `pressed={!tags.length}`。原本沒有 `aria-pressed` 的切換鈕（room-zip 的篩選、map-editor 的燈色、relation-chart 的排序）跟著補上。
  轉換用 scratchpad 的 `impl-ui2/scripts/toggles.py`（逐處列出、條件相同的 `aria-pressed` 才拿掉），再逐處看過 diff：條件不同的保留（relation-chart 標籤篩選改成 `pressed={label !== undefined}`，和原本的 `aria-pressed` 一致）。
- 對比（`tokens.test.ts` 新增）：淡主色底上的主色字疊在 `--bg`、`--surface`、`--surface-2` 上 深色 6.07／5.46／4.85、淺色 5.31／5.81／5.01（≥ 4.5）；
  house-rules 浮起的底上的綠字、橘字 深色 7.19、8.10，淺色 5.87、5.91。

**層次**

- `SECTION_TITLE_CLASS`＝`text-base font-bold text-fg`（14 px、700）：`Section` 的標題（可以收合的 trigger 與 `fixed` 的 h3）、`ExportPanel`、`TextOutputPanel`、`PostEditor` 的標題。
  欄位標籤照舊（`Field` 的 `text-sm font-medium`）。行高 `text-base` 的 1.6（22.4 px），比以前（13 × 1.55＝20.15 px）高約 2 px：每個區塊的標題列高約 2 px，版面往下移。
- `Eyebrow`／`EYEBROW_CLASS`（`ui/Eyebrow.tsx`，總入口）：`m-0 text-xs font-semibold tracking-[0.08em] text-accent`，預設 `<p>`（`as` 可換 span、div）。
  元件展示頁「對話框」分頁的「小標 Eyebrow」區塊示範三層（小標、區塊標題、說明）。

**頁首**

- 群組分頁（`ui/GroupTabs.tsx`）：`tabScrollTarget(tabs, current, view, fade)` 算開頁的捲動位置（純函式，單元測試）——
  - 目前的分頁不捲就整個看得到（後面還有分頁時，字的右端加上右端淡出 24 px 也在可見範圍裡）→ 不捲；
  - 否則候選位置是「第 k 個分頁的字的左端減 24 px」（`left + padLeft − fade`）：這時前一個分頁的字剛好結束在左端外面（內距 10＋間距 4＋內距 10＝24），
    淡出範圍裡只有空白；取讓目前的分頁整個看得到的最小那一個；都放不下時讓目前的分頁的字從淡出範圍的右邊開始；
  - 捲動位置超過內容能捲的範圍時，`tail`＝分頁列尾端要補的空白（px）。
  - 元件：量每個分頁（`getBoundingClientRect`，扣掉目前的捲動）、算、把 `tail` 寫在清單的 `style.paddingRight`（React 不管這個元素的 style，同一個時間點就捲得到）、`scrollLeft`。
    ResizeObserver（分頁列與清單）觸發時再對一次——字型載入、頁首的按鈕寬度變了；使用者自己動過（`wheel`、`pointerdown`、`touchstart`、`keydown`、`focusin`）之後不再對齊。
    第一版用「捲動位置不是我們捲的」判斷使用者捲過，分頁列變寬時瀏覽器把捲動位置夾回範圍也觸發 scroll，誤判成使用者捲過、之後不再對齊（1280 寬還露出 21 px）；改成看輸入事件。
  - 改版後 room-layout：1280／1024／390 寬左端的前一個分頁只露出它右邊的內距（9～11 px 的空白），字從淡出範圍的右邊開始。
- 自動儲存的膠囊（`ui/ProjectMenu.tsx`）：`hidden items-center gap-1.5 rounded-xl border border-border bg-surface-2 px-2 py-0.5 text-xs text-muted tabular-nums sm:inline-flex`，
  前面一顆 6 px 的點（`aria-hidden`）。點的顏色（`data-tone`）：讀取／準備專案檔中 `bg-accent`、存過 `bg-success`、還沒存 `bg-muted`、給了 `statusText` 時 `bg-warning`；
  選填 `statusTone` 指定（height-board 給：存不了 warning、存好了 success、還沒存 neutral——這是共用元件改了要跟著改的呼叫端，只加這一個 prop）。
  文字照舊；窄於 640 px 照舊不顯示；高 24 px（頁首的按鈕 32 px），頁首一行的高度不變。
  **修正輪**：膠囊會讓頁首變高時是一行字（`fitStatusPill`：量頁首在膠囊與 `data-compact` 兩種樣子的高度，`data-compact:` 拿掉框、內距、圓角、間距，點用 `[[data-compact]>&]:hidden` 藏起來），
  觸發是 `useLayoutEffect`（字變了才量，讀 `textContent` 比較）、`resize`、頁首的 ResizeObserver、`document.fonts.ready`（後三個排到下一格的 `requestAnimationFrame` 再量，
  不在 ResizeObserver 的回呼裡改版面）。量的時候頁首暫時變寬，瀏覽器會把群組分頁列的捲動位置夾回去、量完不還原——修正輪第一版就這樣在 card-print、skill-card 等 1280 寬又露出半個字，
  所以量之前記下頁首裡捲動過的元素、量完放回去。失敗訊息很長時照舊可以換行（圓角 12 px，兩行時是圓角矩形）。

### 3.3 第三批

**token**（`ui/tokens.css`；不是 Tailwind 的顏色，用下面兩個 class）

| token | 深色 | 淺色 | 用途 |
|---|---|---|---|
| `--desk` | `#141318`（面板 `#1b1a20` 往暗一階，帶一點紫） | `#ece8e1`（白色面板往暗一點的暖灰白；比 `--surface-2` `#f0ede8` 再暗一點） | 工作台的底 |
| `--desk-dot` | `#302d38` | `#cdc6ba` | 工作台的點格（每 18 px 一顆，實心半徑 1 px、1.6 px 淡出） |
| `--sheet-shadow` | `0 0 0 1px rgb(183 156 224 / 0.18), 0 14px 32px -8px rgb(4 2 10 / 0.75)` | `0 1px 3px rgb(56 38 92 / 0.22), 0 12px 28px -8px rgb(56 38 92 / 0.28)` | 作品的陰影：一圈貼近的＋一片大而柔的，都帶主色的色調 |
| 高對比 `--desk-dot` | `transparent` | `transparent` | `@media (prefers-contrast: more)` |
| 高對比 `--sheet-shadow` | `0 0 0 1px var(--border-strong), 0 14px 32px -8px rgb(4 2 10 / 0.75)` | `0 0 0 1px var(--border-strong), 0 12px 28px -8px rgb(56 38 92 / 0.28)` | 同上（大陰影照舊） |

KIIN 的值（工作台 `#e9ede6`／`#e7ece4` 的綠灰、點的間距 13／15／20 px 與半徑 0.75～1.2 px、陰影 `#20382e18` 這類綠色調）都沒有用；只學「深一階的底＋很淡的點格＋兩層帶色調的陰影」的做法。
`--desk` 這個名字和 KIIN 的 CSS 變數同名，是派工指定的 token 名（一般的英文字），值與用法都不同（D23）。

**對比**（token 的值；`tests/unit/tokens.test.ts`）與**實際畫出來的**（scratchpad 的 `impl-ui3/pw/measure.cjs`：元件展示頁的工作台示範，1 倍與 2 倍像素截圖取像素）：

| 項目 | 深色 | 淺色 | 理由 |
|---|---|---|---|
| 工作台對面板（`--surface`） | 1.07（較暗） | 1.22（較暗） | 「比面板深一階」：舞台的卡片是面板色，工作台凹下去一點 |
| **點格對工作台**（點的中心，1 倍、2 倍都一樣） | **1.37** | **1.39** | 裝飾（不傳達資訊，WCAG 的 3:1 不適用），但要看得到：1.25 以下在很多螢幕上看不出來；1.6 以上在 18 px 的格子裡變成一張網，和作品、工具自己的格線（room-layout、world-map）搶。測試鎖在 1.25～1.6 |
| 作品貼近的一圈對工作台（作品外 1 px） | token 1.37；實際 1.28～1.31（作品的位置不是整數 px，邊上的像素只蓋到一部分） | 實際 1.31～1.59（作品外 1 px）、1.27～1.30（4 px）、1.21（8 px）、1.10（16 px） | 深色的大陰影在暗的桌面上只有 1.03～1.06（作品下方 4～16 px），作品的邊靠比桌面亮的外圈（派工的「必要時用比桌面亮一點的外圈」）；淺色靠陰影本身 |
| 高對比時作品的邊（`--border-strong`） | 3.96 | 3.04 | 和輸入框邊框同一個顏色（全站「有意思的邊界 ≥ 3:1」）；淺色剛好過 3，工作台的淺色就是照這個選的（`#ebe7df` 只有 3.007，`#ece8e1` 是 3.037） |
| 高對比時的點格 | 沒有（實測最不一樣的像素只差 1.008） | 沒有（1.000） | 裝飾，少一層紋路 |
| 工作台上的字 | 文字 15.5、灰字 7.57 | 文字 14.1、灰字 5.88 | 預覽裡偶爾有提示字壓在底上（測試 ≥ 4.5） |

**共用的 class**（`ui/styles.css`）
- `tk-desk`：`background-color: var(--desk)`＋`radial-gradient(circle, var(--desk-dot) 0 1px, transparent 1.6px)`、`background-size: 18px 18px`；`forced-colors: active` 時 `background-image: none`。
- `tk-sheet`：`box-shadow: var(--sheet-shadow)`；`forced-colors: active` 時 `outline: 1px solid CanvasText`（強制色彩模式會拿掉陰影，作品的邊才看得到）。
- 名字加 `tk-` 前綴：`desk`、`sheet` 這兩個字在工具裡常用（crossword 匯出的 HTML 有 `class="sheet"`），Tailwind 掃到字就產生 class，不加前綴會套到別的東西上。

**Stage 的 `surface="desk"`**（`ui/Stage.tsx`）
- 舞台區域：`tk-desk p-4 sm:p-6`（不給時照舊 `p-3`＋背景；class 字串和以前一字不差，元件測試鎖住）。四周 16 px／24 px 的桌面：`p-3` 時作品放得下只剩 12 px，陰影與點格都看不到；手機上 16 px，作品不會縮太多。
- 內容（作品）：背景（棋盤格、黑、白、自訂色、背景圖、示意場景）一律鋪在內容上（同 `backgroundArea="content"`），加 `tk-sheet` 與 `data-stage-sheet`；
  自訂色本來是用 `inset 0 0 0 9999px` 的陰影疊在棋盤格上，會蓋掉 class 的陰影，所以在 inline 的 `box-shadow` 裡寫在一起（`inset …, var(--sheet-shadow)`）。
- 「符合畫面」的留白：以前寫死 24（`p-3` 的兩倍），工作台時讀實際的內距（`getComputedStyle`），寬窄畫面不同的內距也對。
- `dragPan` 的平移是內容的 `transform`，陰影在同一個元素上，跟著走。

**PanZoomViewport 的 `surface="desk"`＋`sheet`**（`ui/PanZoomViewport.tsx`）
- 外框：`tk-desk`，不用 `background`。工具作畫時只畫作品（畫布 `clearRect` 之後沒畫到的地方是透明的）。
- `sheet`（世界座標）：在可以捲動的盤面（`section`）之前放一層（`absolute`、裁在盤面裡、`pointer-events-none`、`aria-hidden`），裡面一個 `tk-sheet` 的元素。
  作畫（`paint`，requestAnimationFrame）時用 `view.toScreen(sheet)` 設它的 `transform`、寬、高：和畫布同一格更新，平移、縮放、捲動都不會慢一格（React 不重新繪製）。
  **修正輪**（驗證者低 2）：陰影的元素是自己的一層（`will-change-transform`），位置、寬高都記下來、沒變就不寫：平移只改 `transform`（合成就好，不重畫陰影和底下的點格），
  寬高只在縮放、作品變大變小時才改；元素換了（關掉再打開工作台）時記錄清掉（`setSheetEl`）。理由與量測見 4.3 的修正輪。
  考慮過畫在畫布上（`ctx.shadowBlur`）：要把 CSS 的陰影拆成畫布的參數，兩層要畫兩次，高對比、強制色彩也要另外處理；DOM 元素直接用 token。
- 座標換算、指標事件、`toScreen`／`toWorld` 都沒有動。

**點格不跟著平移、縮放**（D27）：點畫在不捲動的那一層（Stage 的舞台區域是捲動容器，背景預設 `background-attachment: scroll`＝固定在容器上；PanZoomViewport、world-map 是外框），不用 JS。
理由在 D27。

**三個工具**
- **handout-maker**（`Preview.tsx`）：`<Stage surface="desk" …>`，其他不變。現場桌面、散開的碎片是資料的一部分，照舊畫在作品裡。
- **room-layout**（`store.ts`、`strings.ts`、`BoardView.tsx`）：`Desk` 多一個 `'ui'`（「跟著介面」），排第一個、是 `VIEW_DEFAULT` 的值；讀回時認不得的值照舊退回 `'dark'`。
  `'ui'` 時 `PanZoomViewport` 給 `surface="desk"`、`sheet={roomBounds(doc, view.ghosts)}`（和背景、PNG 同一個範圍），`draw` 不鋪工作台；
  格線用 `ctx.clip()` 只畫在房間的範圍，顏色看房間的底色（`contrastRatio` 對黑、白哪個大）。其他五種一個像素都不變（e2e：選深色之後畫布左上角是 `[21, 24, 30, 255]`）。
- **world-map**（`editor/CanvasArea.tsx`、`editor/controller.ts`）：外框 `bg-surface-2` → `tk-desk`；畫布前面放一個 `tk-sheet` 的元素（`invisible`、`absolute`），`attach(canvas, wrap, sheet)` 交給 controller；
  `render()` 每次重畫時把它搬到 `(ox, oy)`、寬高＝地圖寬高 × 倍率，第一次搬完才 `visibility: visible`（`useEffect` 在畫面畫出來之後才掛上，不先閃一個 0×0 的外圈）。畫布改成 `relative`，照順序畫在陰影上面。
  **修正輪**：同 PanZoomViewport——陰影的元素加 `will-change-transform`，`sheetAt`／`sheetSize` 記下位置與寬高，沒變就不寫（畫筆、滑鼠移過去的重畫不動陰影），`attach` 時清掉。
  畫布是自己寫的，改不了共用的 `PanZoomViewport`；同一組 token 與 class 都用得上，沒有改不動的地方。

**元件展示頁**：「圖片」分頁最後加「工作台 Stage／PanZoomViewport surface="desk"」（`sections/DeskDemo.tsx`）：一個 Stage（四角透明的卡片，看得出棋盤格只在作品裡）、
一個 PanZoomViewport（作品範圍＝`sheet`，可以滾輪縮放、拖曳平移），分段選擇切換「工作台／不給（原本）」比較。視覺基準圖深色、淺色各一張（元素截圖）。

**減少動態**：這一批沒有加任何動畫或轉場（`tk-desk`、`tk-sheet`、陰影的元素的 `transition-duration` 都是 0s，e2e 檢查）；平移、縮放時陰影是跟著重畫，不是動畫。

**要不要改成預設的建議**（這一批不改；主控與使用者決定，D29）

| 類別 | 工具 | 建議 | 理由 |
|---|---|---|---|
| 作品是一張紙、一張卡、一張圖檔（G6 書頁與紙本、G7 梗圖與社群圖、G3 的頭像與棋子） | card-print、clue-map、crossword、id-ticket、lock-screen、review-grid、scratch-card（G6，handout-maker 已試用）；ai-fail、captcha-card、char-chart、character-select、pair-maker、polaroid、qr-maker、rank-chart、skill-card、social-post（G7）；icon-maker、token-maker、color-palette（G3）；collage-letter、rpg-screenshot（G1）；scenario-text、image-split（G5）；battlemap、grid-maker、range-ruler（G10） | **適合**，一次改成預設 | 和 KIIN 同類（紙、卡、資料），作品的邊與透明的範圍更清楚。基準圖約 **61 張**（這 27 個工具的 1280／390 等） |
| 輸出是疊在畫面上的透明動畫或整個畫面（OBS、CCFOLIA 的疊加、轉場） | cutin、lyric-fx、text-fx、typewriter、speech-bubble（G1）；apng-wipe、bg-motion、char-cutin、loading-maker、scene-transition（G2）；ui-frame（G4）；foreground-frame（G5）；geo-bloom、gif-combiner、music-frame、vhs-frame、video-anim（G8） | **先不改** | 預覽的 16:9 是「整個畫面」不是一張紙；這些工具常切到示意場景、背景圖看疊在真實背景上的樣子，四周再多一圈有點格、有陰影的桌面，會影響判斷字與邊的對比（同時對比）；scene-transition 已經是「背景只在內容裡」 |
| 工具自己控制背景、或主要在看邊緣與透明 | anime-rig（綠幕／深色，`backgrounds={[]}`）、bg-remover、ccfolia-cropper、line-boil、variant-manager、map-fx、screenshot-fx（`ImageFxPreview` 自己的底色選項）、table-buttons | **逐個看** | 看去背的邊、裁切範圍時，四周是桌面還是棋盤格各有好處；要的話各自改 |
| PanZoomViewport | era-map-puzzle（A／B 兩張紙，KIIN 原作就是並排的兩張紙；`sheet` 要能給兩個範圍）、floria-veins、magic-circle、tile-map | 適合，但要各自給 `sheet` 並改 `draw` 只畫作品 | 不能只改預設：工具的 `draw` 會鋪滿畫布；height-board（`extend="x"`，盤面永遠填滿畫面）不適合 |

改成預設的做法：Stage 加 `surface="plain"`，不適合的工具明寫 `surface="plain"`，預設改成 `'desk'`；全部 Stage 工具都改的話基準圖約 **117 張**
（直接用 Stage 的 52 個工具現有的基準圖合計，含已經試用的 handout-maker 2 張；元件展示頁的「示範動畫」另外 2 張不在內）。兩個數字怎麼算見 D29。

### 3.4 第四批

每一項都是選填：不給新的 prop 時標記與 class 和改版前一樣（`tests/components/ui-polish-4-defaults.test.tsx`：Section、Tabs、ExportPanel、TemplateGallery、ToolHeader、ProjectMenu
的 HTML 是在改版前的程式上錄的，改版後逐字相同）。只有 Stepper 的號碼圓改了預設（第二批留下的「一起看」；用到的只有 obs-tachie、plot-deck）。

**1. Section 的 `summary`（`ui/Section.tsx`；D40）**

- `summary?: ReactNode`、`summaryText?: string`。**收起來時**標題按鈕裡、標題右邊多一段 `[data-section-summary]`：12 px、灰字（`--text-muted`）、`tabular-nums`、靠右、
  一行（`truncate`）；字串或數字時也是 `title`（滑鼠提示的全文），不是字串時用 `summaryText`。要徽章時放 `<SizeBadge>`。展開、`fixed`、空字串／null／false 時不畫。
- 版面：標題照舊是 `flex: 0 1 auto` 的 `truncate`，summary 是 `min-w-0 flex-1`（從 0 起算、只拿剩下的寬度）——寬度不夠時先截斷 summary，標題只有自己放不下時才截斷（和改版前一樣）；
  不換行，標題列不變高（summary 的行高 12 px × 1.55 比標題的 22.4 px 矮）。
- 螢幕閱讀器：summary `aria-hidden`，按鈕 `aria-describedby` 指到它（隱藏的元素被 describedby 直接指到時照樣算進描述）。按鈕的名稱照舊是標題。
- 試用：**vhs-frame** 的「映像管」（螢光粉遮罩的種類、有光暈時加「光暈」，都沒有時「關閉」）、「數位攝影」（格式或「關閉」）、「NTSC 訊號」（磁帶速度或「關閉」）、
  「Screen Loop」（「N 層」或「關閉」）；**character-select** 的「畫面尺寸與角色排列」（`SizeBadge` 的「1280 × 720 px」，滑鼠提示「畫面 1280 × 720 px」）、
  「播放時間與速度」（「總長 8.30 秒」）。

**2. Tabs 的 `steps`、Stepper（`ui/Tabs.tsx`、`ui/Stepper.tsx`、新的 `ui/StepNumber.tsx`；D41、D42）**

- `StepNumber`（`n`、`state: 'current' | 'done' | 'todo'`、`size: 'sm' | 'md'`）與 `STEP_NUMBER_CLASS`、`STEP_NUMBER_STATE`：細圓框裡的號碼，沒有底色——
  目前＝主色字、主色框、粗體；完成＝綠色的勾、綠框；還沒到＝灰字（`--text-muted`）、`--border-strong` 的框。`aria-hidden`。
- `Tabs` 的 `steps`：每個分頁前面加 1、2、3…（20 px，`[data-step]`），**取代圖示**；平常是「還沒到」的樣子，所在的分頁是目前的（Radix 的 `data-state=active`）時用 CSS
  換成主色（`[[data-state=active]>&]:…`），受控、不受控的 Tabs 都一樣。分頁的名稱照舊（e2e 用 `exact` 找的都不用改）。
- `Stepper` 的號碼圓改用 `StepNumber`（24 px）：目前的步驟以前是實心主色、完成的實心綠、還沒到的 `--surface-3` 底，現在都是細框；目前的步驟照舊另外有淡主色底的卡片。
- 試用：**era-map-puzzle**（四個分頁的圖示拿掉，換成 1～4）、**character-select**（拿掉工具自己的「01～04」與字串裡的 `n`，換成共用的步驟號碼；`title` 的副標照舊）。
  Stepper 的兩個工具（obs-tachie、plot-deck）跟著變（共用元件的預設）。

**3. 頁首的「匯出」捷徑（新的 `ui/exportShortcut.tsx`、`ExportPanel` 的 `headerShortcut`、`ToolHeader`、`UiProvider`；D43）**

- 登記：`UiProvider` 多一個 `ExportShortcutProvider`（一頁一份登記表，沒有畫面）；`ExportPanel` 給 `headerShortcut` 時把自己的外框與標題登記上去（卸載、關掉時拿掉），
  標題加 `tabIndex={-1}`、外框加 `scroll-mt-16`（寬畫面固定的頁首約 49 px）。一頁有好幾個時用最先登記的。
- 按鈕：`ToolHeader` 在工具自己的按鈕後面、「說明」前面放 `ExportShortcutButton`（沒有登記時不畫）。一般按鈕（`buttonClass('secondary', 'sm')`，和「專案」同一種），
  `Download` 圖示＋「匯出」，名稱「前往匯出區」（包含看得到的字「匯出」），滑鼠提示同一句。
- 按了（`revealExportPanel`）：先 `scrollIntoView({ block: 'nearest' })`——匯出區比畫面矮時捲到剛好整個看得到，比畫面高時對齊開頭；減少動態時 `behavior: 'auto'`，
  不然 `smooth`。再把焦點放在匯出區裡第一個可以用 Tab 到的控制項（停用的、`tabindex=-1` 的、看不到的不算；都沒有時放在標題），`preventScroll`。
  第一個控制項是 Radix 的選項組（格式的分段選擇）時，直接放在組裡選中的那一項（`entryItem`；沒有選中時第一個能用的）：放在組上的話 Radix 會再對選中的那一項
  呼叫 `focus()`（沒有 `preventScroll`），瀏覽器立刻跳過去（**修正輪 L1**：第一版先給焦點再捲動，平滑捲動其實沒有發生，驗證者插樁看到 geo-bloom 第一個 3 ms 的取樣就從 0 跳到 363）。
- **不讓頁首變高**（`fitExportShortcut`，第二批膠囊的做法）：量頁首「沒有這顆按鈕、膠囊是一行字」時的高度與 `scrollWidth`（＝改版前的頁首），依序試「圖示＋匯出」「只有圖示」
  （28 px 的方塊），不比它高、橫向也不比它寬的就用（`data-fit="full" | "icon"`），都不行就不顯示（`data-fit="hidden"`，`display: none`）。最後替膠囊再選一次
  （膠囊不讓頁首變高才用膠囊，規則和 ProjectMenu 自己量的相同，兩邊不會來回改）。量之前記下頁首裡捲過的元素、量完放回去（群組分頁的開頁對齊）。
  開頁（`useLayoutEffect`，畫面出來之前）、視窗大小、頁首的 ResizeObserver、字型載入時再量（後三個排到下一格）。
  橫向的檢查是派工以外加的：窄畫面時右邊的按鈕列不換行，多一顆按鈕可能讓整列凸出頁首、頁首卻不變高（loading-maker 320 px 第一版凸出 10 px，e2e 抓到）。
- 試用：**magic-circle**、**geo-bloom**、**loading-maker**（2.4 節的表：匯出區在畫面外或只露出標題，設定欄很長）。

**4. StatGrid（新的 `ui/StatGrid.tsx`；D44）**

- `items: { label, value, unit?, key?, testId? }[]`、`columns?: 1 | 2 | 3 | 4`（預設 2）。`<dl class="m-0 grid gap-1.5 text-center grid-cols-N">`，每格
  `<div class="min-w-0 rounded-md bg-surface-2 px-2 py-1"><dt class="text-xs text-muted">…</dt><dd class="m-0 font-semibold tabular-nums">…</dd></div>`——
  class 照 world-map 以前自己寫的那一組（`p` 換成 `dt`／`dd`，Tailwind 的 preflight 讓它們的外距都是 0）；單位是 `dd` 裡的 12 px 灰字。
- **world-map**：只改 `editor/Inspector.tsx`（統計小格所在的檔；不是第三批改的 `CanvasArea.tsx`、`controller.ts`）。`region-count`、`object-count` 的 testid 照舊在數字上。
  畫面相同：重產的 world-map-1280、-390 和改版前的建置重產的逐像素相同（4.4 節）。
- **cross-section**（試用）：地圖概要（樓層、區域、祕密區域、通道）與橫向車廂的概要（車廂、區域、祕密區域、設備）改用 StatGrid，拿掉自己的 `Stat`；
  樣子跟著共用的（沒有框、置中、數字 600，以前有框、靠左、數字 700），testid 照舊。

**5. 開頁的範本畫面（新的 `ui/TemplateStart.tsx`、`core/storage/startScreen.ts`、`ProjectMenu` 的 `ref`；D45）**

- `TemplateStart`：放在**預覽區**取代預覽（不是對話框，不會自動彈出）。`<section aria-labelledby>`：小標（`Eyebrow`）、問句標題（20 px、700）、一句說明、步驟路徑（`ol`，
  每一步是 `StepNumber` 的樣子，第一步是目前的；分隔的「›」放在每一項左邊的間隔裡、清單 `overflow-hidden`，換行之後行首那一項的「›」被裁掉——修正輪 L4）、「上次的作業」（有的時候：「上次的作業（12/13 14:05 重設之前）」＋「回到上次的作業」）、「從範本開始」＋TemplateGallery
  （套用前不確認：作業是新的）、最下面「空白開始」（文字可以換）與「開啟專案檔…」。窄畫面範本卡照 TemplateGallery 的格線排。
- `createStartScreen(store)`（`@/core/storage`）：工具在 store 旁邊建立一次；`use()`（React hook）、`get()`、`start()`、`newWork(reset)`、`resume()`、`storageKey`。
  - **什麼時候顯示**：第一次造訪（這個工具還沒有自動儲存）、清空之後（`newWork` 包住工具原本的重設）。
  - **什麼時候關掉**：選範本、空白開始（`start()`）、開啟專案檔、回到上次的作業，或作業的內容變了（store 的 `data` 換了；設定欄改了任何東西、復原也算）；記住「已經開始」，
    重新整理不再出現，直到下一次清空。
  - **上次的作業**＝最近一次清空之前的作業：`newWork` 先記下清空前的 `data`，清空不算開始，打開開頁畫面；還沒開始又清空時留著原本的；清空前後一樣（本來就是新的）時沒有。
    開始了就丟掉（從那時起「上次的作業」就是自動儲存的這一份）。`resume()` 用 `replace` 換回來（可以復原），關掉。
  - 記在 localStorage `trpg-toolkit:start:<工具 id>`：`{"started":true}`，或清空之後 `{"started":false,"previous":{"savedAt":…,"data":…}}`。**沒有這個鍵時照舊**：
    有自動儲存就算已經開始（改版前就在用的人開頁不會看到開頁畫面）。讀寫失敗時照常運作，只是記不住（寫不進上次的作業時沒有那個入口）。
- `ProjectMenu` 的 `ref?: Ref<ProjectMenuHandle>`（`openFile()`）：和選單的「開啟專案檔…」同一段程式（確認、選檔、讀檔、通知）。沒有 DOM 的改變。
- 試用：
  - **magic-circle**：`startScreen = createStartScreen(useProject)`；預覽欄在開頁畫面開著時是 `Start`（`Start.tsx`），不掛編輯畫面、時間軸、匯出區。範本卡是畫布分頁的「快速範本」
    （古典、盧恩輪、簽名；縮圖同一份，`useTemplateItems()` 抽出來共用），「空白的畫布」＝畫布分頁的「空白作品」（保留畫布設定、只清空元素）；選了之後播放頭放在結尾（和畫布分頁套用時一樣）。
    專案選單的「新的空白魔法陣…」＝`newWork(newProject)`。
  - **geo-bloom**：`startScreen = createStartScreen(useSettings)`；範本卡是設定欄的花紋範本（同一份 `TEMPLATE_ITEMS`），「用預設值開始」＝`start()`（預設值本來就是一張完整的花紋，
    不用另外做空白）；專案選單的「全部重設」＝`newWork(resetSettings)`（全部重設照舊可以復原：復原也是「改了設定」，回到平常的預覽）。
  - 兩個都在設定欄保留原本的範本區（畫布分頁的快速範本、範本區塊），開頁畫面只是多一個起點。

**6. 沒有像素尺寸的檔（`ExportPanel`；D46）**

- `ExportFormatOption.sized?: boolean`（預設 true）：`false` 時不顯示「尺寸」欄（倍率），結果卡不顯示尺寸。`ExportOutput` 的 `width`／`height` 改成選填
  （有像素尺寸的格式照舊要給；沒給時結果卡也不顯示尺寸）。結果卡的預覽格：圖片照舊；`sized: false` 的檔照 MIME 放圖示（文字 `FileText`、HTML／JSON／XML `FileCode`、
  ZIP `FileArchive`、其他 `File`），有像素尺寸但不是圖片的（ZIP、HTML）照舊 `FileArchive`。大小、用途上限、資訊列、下載照舊。
- **era-map-puzzle 改用**（規格 D12 修訂）：匯出區的格式多「GM 台本（TXT）」（`sized: false`，放在「GM 整組（ZIP）」後面；檢算有錯誤時和其他格式一樣停用），
  內容是 `scriptText`（和「GM 台本」區塊下載的同一個字串、同一種 Blob），結果卡的資訊列照舊有 FILE 代碼與答案。「GM 台本」區塊的下載、複製、預覽都留著（GM ZIP 照舊）。
  `ExportFormatId` 多 `'script'`（只在 `…:view` 的匯出格式；專案檔不變）。

**元件展示頁**：「對話框」分頁最後多四個區塊（`sections/PolishDemo.tsx`：summary、步驟號碼與 Stepper、StatGrid、「匯出」捷徑的開關＋PNG／TXT／JSON 的匯出區），
「範本」分頁多「開頁的範本畫面 TemplateStart」（預設收合，有「上次的作業」的開關）。都不在既有的視覺基準圖的範圍裡（預設分頁、「控制項」分頁），新增 4 張只截示範的基準圖。

### 3.5 第五批（工作台推廣）

**1. Stage 的預設改成工作台（`ui/Stage.tsx`；D60）**

- `export type StageSurface = 'desk' | 'plain'`（`@/ui` 也匯出），`surface` 的預設 `'desk'`。`'plain'` 走以前「不給」的那一條路：舞台區域 `p-3`＋背景（或 `backgroundArea="content"` 時
  `bg-surface-2`、背景在內容上），內容沒有 `tk-sheet`、沒有 `data-stage-sheet`——程式只改了預設值，`desk` 的判斷（`surface === 'desk'`）沒動，所以 `plain` 和以前不給時一字不差
  （`tests/components/desk-surface.test.tsx` 的舊斷言改給 `surface: 'plain'`，在改版前的程式上也照樣通過）。
- `ImageFxPreview`（`@/ui/imagefx`，map-fx、screenshot-fx 共用的預覽欄）加選填的 `surface`，轉給它的 Stage；不給時跟著 Stage 的預設。
- 說明（Stage 開頭的註解、prop 的說明、DESIGN.md 4.1 的 Stage 那一列與第 1 節）寫新的預設與 `plain` 的意思。

**2. 明寫 `surface="plain"` 的地方**：每一處在 `surface="plain"` 的上一行寫一句理由（JSX 屬性之間的註解），只動呼叫 Stage（或 `ImageFxPreview`）的那一個開頭標籤；
一行寫完的呼叫（cutin、geo-bloom、map-fx 的移動路線…）由 biome 排成一行一個屬性。

| 分類 | 工具（處） | 理由（程式裡的那一句） |
|---|---|---|
| 疊在畫面上的 17 個（D61） | cutin、lyric-fx、text-fx、typewriter、speech-bubble、apng-wipe、bg-motion（預覽、牌組預覽）、char-cutin、loading-maker、scene-transition、ui-frame、foreground-frame、geo-bloom、gif-combiner、music-frame、vhs-frame、video-anim（18） | 「素色：疊在畫面上的透明動畫或整個畫面，預覽不是一張紙（介面質感 D61）」 |
| 逐個看的 8 個（D62） | anime-rig | 背景由工具自己控制（透明／綠幕／深色） |
| | bg-remover | 看去背的邊與透明 |
| | ccfolia-cropper | 看裁切範圍與框外變暗的部分 |
| | line-boil | 看抖動的線條與透明 |
| | variant-manager | 看差分圖的邊與透明 |
| | table-buttons | 按鈕疊在 CCFOLIA 的盤面上，預設的深灰底是盤面的樣子 |
| | map-fx、screenshot-fx（`ImageFxPreview`） | 舞台有自己的底色選項，看框與圖的邊 |
| 3.3 節沒有列到（D63） | map-fx 的「移動路線」平面圖 | 和地圖演出的舞台一樣，這一批先不改 |
| | 元件展示頁：示範動畫、G1「文字演出」、G2「轉場與動態」三處、G3 的裁切框 | 同類的工具（OBS 類、G1、G2、ccfolia-cropper）是 plain |

元件展示頁的工作台示範（`DeskDemo`）：分段選擇「工作台／不給（原本）」改成「工作台／素色（原本）」，Stage 給 `'desk' | 'plain'`，PanZoomViewport 照舊給 `'desk'` 或不給；
`ui-polish-3` 的 e2e 跟著改名。G3 的頭像版面（`LayoutView`，同 icon-maker）、「圖片」分頁的貼紙操作層（`LayoutCanvasDemo`，同 social-post）用預設的工作台。

**3. 27 個工具**（D64）：都不用改程式（用 Stage 的預設），只有 card-print 的兩個預覽（卡牌、小冊子）拿掉畫布的 `shadow-1`——那是以前在棋盤格上分出紙的邊用的小陰影，
現在紙的陰影由工作台給，兩層疊在一起時紙的邊比其他工具重。

- **「符合畫面」的倍率**：四周的留白從 12 px 變成 24 px（640 px 以上）／16 px，倍率小一點。1280 × 800 與 390 × 844 開頁（深色）的倍率，改版前 → 改版後：
  card-print 51→48／54→53、clue-map 57→54／28→28、crossword 45→42／24→23、id-ticket 78→74／83→81、lock-screen 38→36／28→28、review-grid 90→87／38→37、scratch-card 100→100／96→94、
  ai-fail 46→43／34→33、captcha-card 40→38／43→42、char-chart 57→54／43→42、character-select 82→78／35→35、polaroid 54→51／49→48、qr-maker 100→100／100→100、rank-chart 34→32／31→31、
  skill-card 46→43／22→21、social-post 20→19／21→21、icon-maker 45→42／33→32、token-maker 45→42／33→32、color-palette 100→100／100→100（工具自己的倍率）、collage-letter 71→67／42→40、
  rpg-screenshot 73→69／41→39、battlemap 41→39／22→21、grid-maker 63→60／47→46、range-ruler 74→70／64→63、pair-maker 41→39／18→17（範本「雙人資料卡」）、scenario-text 96→93／41→40（填入範例）、image-split 84→78／52→51（一張 640 × 400 的圖）——後三個開頁沒有舞台，照括號裡的狀態量。
  **1280 寬少 0～6 個百分點**（作品放不下時少 1～6：image-split 6 最多，id-ticket、character-select、collage-letter、rpg-screenshot、range-ruler 4，social-post 1 最少；放得下的 qr-maker、scratch-card 與用自己倍率的 color-palette 照舊 100%），**390 寬少 0～2**（修正輪 2026-12-14 重量，scratchpad 的 `impl-ui5a/pw/fitall.cjs`；第一版寫的「約少 2～4」不對，驗證者低 2）。
- **工具自己的背景**只鋪在作品上：scratch-card 的作品是卡片加 2 px 的框（`CARD_BORDER`），預覽背景（白、黑、透明）鋪在這個長方形上，卡片的圓角外露出預覽背景（以前整個舞台區域都是）；
  卡片自己的陰影照舊畫在作品外面（疊在桌面上）。
- **e2e**：icon-maker「版面：點選、拖曳與夾限…」以前從「符合畫面」縮小 3 次＝25%（1280 × 900 時符合畫面比 50% 大）；工作台的留白讓符合畫面比 50% 小，縮 3 次到 10%。
  改成先按「目前縮放…按一下回到 100%」再縮小 5 次（100 → 75 → 67 → 50 → 33 → 25），不靠符合畫面的倍率。其他 spec 都是用元素的位置換算，沒有改。

**4. PanZoomViewport 的預設不改**（D65）：era-map-puzzle、floria-veins、magic-circle、tile-map 要各自給 `sheet`、把 `draw` 改成只畫作品，era 的 A／B 兩張紙要先讓 `sheet` 能給兩個範圍；
寫進 TODO 第三批「還沒做的」。

**5. lock-screen 頁首的「匯出」捷徑**（`lock-screen/Preview.tsx`；D66）：`ExportPanel` 加 `headerShortcut`（第四批 D43 的做法，旁邊寫理由）。匯出區裡有兩個分段選擇（格式、輸出），
按了焦點在第一個（格式）選中的那一項。

**6. token-maker 區塊標題的值**（`token-maker/Panels.tsx`、`strings.ts`；D67）：預設收起來的三個區塊都加 `summary`——

| 區塊（分頁） | 值 | 都沒有時 |
|---|---|---|
| 色彩調整（圖片） | 改過的項目與值，「・」分開（例「亮度 102%・色相 -1°」；順序同滑桿：亮度、對比、飽和度、色相） | 未調整 |
| 參考輪廓（圖片） | 參考的種類與輔助線（例「頭肩・中心十字」） | 關閉 |
| 自訂外框與遮罩（外框） | 讀入了哪些（「外框」「遮罩」「外框・遮罩」） | 沒有 |

其他 21 個區塊預設展開（使用者自己收起來才看得到值），內容多半是好幾個控制項，這一批不加（D67）。

### 3.6 第六批

每一項都用第四批的共用元件，元件本身（Section、ExportPanel、ToolHeader、`exportShortcut.tsx`、StatGrid 的樣子）沒改；共用層只多兩個選填的 prop（第 4 點）。
第五批的 27 個工具、`Stage.tsx`，以及 scene-transition、vhs-frame、bg-motion、map-fx、screenshot-fx 呼叫 Stage／`ImageFxPreview` 的那一行都沒動。

**1. 頁首的「匯出」捷徑（D80、D81）**

- prose-card、scene-transition、floria-veins、vhs-frame、bg-motion（兩種模式）的 ExportPanel 加 `headerShortcut`；map-fx、screenshot-fx 的匯出區是共用的 `ImageFxExportArea`，
  給它新的 `headerShortcut`（轉給 ExportPanel，D84）。
- **匯出區看不到時不登記**（D81）：
  - prose-card：寬畫面（≥ 1024 px，`useMediaQuery('(min-width: 1024px)')`，和共用外框、`max-lg:hidden` 同一個斷點）或窄畫面在「預覽」時才給。「編輯」時下載區藏起來
    （`display: none`），登記了的話按下去捲不過去、焦點也給不進去。「預覽」時底部有固定的切換列（約 65 px），下載區比畫面矮時 `block: 'nearest'` 會把它的底對齊畫面底、
    「匯出 PNG」躲在切換列底下：給捷徑時下載區多 `max-lg:scroll-mb-20`（捲動時底下留 80 px；寬畫面不作用）。
  - map-fx 的「進階 3D」：3D 的匯出區只在分頁開著時登記（`headerShortcut={active}`）。不這樣的話，去過 3D 分頁再回來時，藏起來的 3D 匯出區還掛著、而且比重新掛上的 2D 匯出區先登記
    （一頁有好幾個時用最先登記的，D43），捷徑會指到看不到的那一個。
- 每個工具都照第四批重新掃描頁首（4.6 節）。改過設定（膠囊是「已自動儲存（時:分）」）之後，600～1280 每 10 px 加 390／360／320 的樣子。
  **數字是開頁後改設定欄第一個沒選的選項時量的**：膠囊的寬度跟著改了哪個設定變，改別的設定時斷點會差幾十 px（驗證者在 floria-veins 改最後一個選項時，不顯示在 780～800 px、
  只有圖示在 810～840 px；修正輪 L3）。頁首高度和改版前差 0 這件事不受影響（怎麼改都是先量頁首再決定樣子）。

| 工具 | 完整（圖示＋匯出） | 只有圖示 | 不顯示 | 因為捷徑優先，膠囊改成一行字的寬度（改版前就是一行字的不算） |
|---|---|---|---|---|
| prose-card（寬畫面） | 1030～1280（≥ 1024 px 都是） | — | — | — |
| prose-card（窄畫面「預覽」） | 600～640、720～1020、390、360 | 680～710、320 | 650～670 | 680～700、720～740 |
| scene-transition | 全部（沒有專案選單） | — | — | （沒有膠囊） |
| floria-veins | 600～800、880～1280、390、360 | 840～870、320 | 810～830 | 840～860、880～900 |
| vhs-frame | 600～660、740～1280、390、360 | 700～730、320 | 670～690 | 700～720、740～760 |
| map-fx、screenshot-fx | 600～640、720～1280、390、360 | 680～710、320 | 650～670 | 680～700、720～740 |
| bg-motion「動態效果」 | 600～1280、360、320 | — | 390 | （沒有膠囊） |
| bg-motion「圖片切換」 | 600～640、720～1280、390、360 | 680～710、320 | 650～670 | 680～700、720～740 |

  - 600～630 px 膠囊本來就不顯示（`sm:` 以下），所以捷徑放得下完整的；640 px 以上膠囊出現，頁首最擠的是 650～700 px 一帶（群組分頁自成一行，右邊的按鈕列和標題同一行）。
  - floria-veins 的工具名稱長（「魔法脈繪製工具（翠緑のフローリア）」），擠的範圍往右移到 810～900 px。
  - bg-motion「動態效果」沒有專案選單：390 px 加了捷徑會讓右邊的按鈕換到下一行，所以不顯示；360、320 px 改版前右邊的按鈕就已經排在標題下面一行，放得下完整的。
  - 第四批的試用工具（magic-circle、geo-bloom、loading-maker）的程式與共用的量法都沒動。
- prose-card 的下載區標題照舊是「下載」（規格的用詞）；頁首捷徑的字照共用的「匯出」、名稱「前往匯出區」（D43）。

**2. 區塊標題的值（D82）**

- map-editor：
  - 「陰影」＝「關閉」／「模糊 N・偏移 X, Y」（`S.shadow.summary`）。5 個地方都是 `ShadowFields`，一起有；值是各自的（作圖的預設、房間的地面或牆、選取的物件）。
  - 「這張地圖」＝網格的種類（`S.gridTypes`：方格、六角格・平頂、六角格・尖頂・對齊網格…，和編輯列、清單卡的寫法一樣）。
- scenario-timeline：「分頁（PNG）」＝「一張（不分頁）」／「A4 自動分頁・N 頁」（N 是展開時說明的頁數，同一個 `pageCount`；算不出來〔0〕時只寫「A4 自動分頁」）。
  匯出的格式是 SVG 時寫「A4 自動分頁（SVG 不分頁）」，不寫頁數（展開時的說明是「照時間切成 N 頁…SVG 不分頁。」；修正輪 L2）。
- 沒加的：map-editor 的「圖樣細節」（四個數）、scenario-timeline 的「圖面的樣式」（十多個設定）——不是一個值（D82）。
- 值跟著變、窄畫面截斷、標題優先不換行、`aria-describedby`、名稱不變都是共用 Section 的（D40），工具只給字串。

**3. StatGrid（D83）**

- room-zip：`<StatGrid columns={3} className="sm:grid-cols-6" testId="room-stats" items=…>`，6 格的順序、標籤、數字照舊；`room-stats` 照舊在整組的 `<dl>` 上（StatGrid 新的 `testId`，D84）。
- session-log：照舊是 `<section aria-label="統計">`，裡面放 `<StatGrid className="lg:grid-cols-4">`（窄畫面 2 格、寬畫面 4 格，和以前一樣）。會跑的數字做成 `CountUp`
  （`useCountUp` 沒改）放在格子的值裡：`<span data-testid="stat-days" data-value="40">…</span>`，testid 與終值照舊在同一個元素上、字照舊是跑到一半的數字，e2e 不用改。
  單位接在數字後面（StatGrid 的 `unit`，螢幕閱讀器也念）；總遊玩時間的「h」是數字的一部分（規格 F12「整數或一位小數＋h」），不再另外寫「小時」（`S.stats.hours.unit` 拿掉）。
- 版面的變化（1280 寬）：

| | room-zip 首頁（改版前 → 後） | session-log（改版前 → 後） |
|---|---|---|
| 一格 | 淡底、置中，上下左右 8 px → 上下 4、左右 8 px；高 62 → 48 px | 有框、白底（`--surface`）、靠左、單位在右下角 → 沒有框、淡底（`--surface-2`）、置中、單位接在數字後面；高 64 → 48 px |
| 數字 | 20 px 600 → 14 px 600（等寬數字照舊） | 20 px 600 → 14 px 600（等寬數字照舊） |
| 格距 | 8 → 6 px | 8 → 6 px |
| 一排幾格 | 3 格、≥ 640 px 6 格（照舊） | 2 格、≥ 1024 px 4 格（照舊） |

  session-log 的統計區因此矮了 16 px（1280 寬：64 → 48 px）、窄畫面兩排矮了 33 px（390 寬：136 → 103 px；基準圖的整頁高 1159 → 1143、1575 → 1542）。

**4. 共用層（D84）**

- `ImageFxExportArea` 的 `headerShortcut?: boolean`：轉給 ExportPanel（不給時 ExportPanel 拿到 `undefined`，用它自己的預設 false）。
- `StatGrid` 的 `testId?: string`：整組 `<dl>` 的 `data-testid`（不給時沒有這個屬性）。
- 不給時標記和改版前逐字相同：`tests/components/ui-polish-6.test.tsx` 的兩個快照是在改版前的 `ImageFxExport.tsx`、`StatGrid.tsx` 上錄的，改版後照樣通過。DESIGN.md 4.1 登記。

### 3.7 第七批（逐個看的 4 個改成工作台）

共用層（`Stage.tsx`、token、class）沒有改；4 個工具只改呼叫 Stage 的那一個開頭標籤。

**1. bg-remover、line-boil、variant-manager 改成工作台（D90）**

- `bg-remover/Preview.tsx`、`line-boil/Preview.tsx`、`variant-manager/App.tsx`：拿掉 `surface="plain"` 和上一行的理由，用 Stage 的預設（工作台）。其他沒改（line-boil 的開頭標籤剩三個屬性，biome 排成一行）。
- 看過的結論（放了圖之後 1280 × 800／390 × 844 × 深淺色，改版前後並排看；scratchpad 的 `impl-ui7/pw/look.cjs`，截圖看完刪掉）：
  - **bg-remover**（純色背景＋範例圖）：去背後透明的範圍只在圖上，圖的邊界一眼看得出來（素色時棋盤格鋪滿整個舞台）；預覽背景（黑、白、色、圖）只鋪在圖上。
    筆刷的游標（直徑＝筆刷大小，跟著倍率）、同色擦掉／補回的範圍都在作品裡，放大、拖曳平移時跟著作品。舞台上的提示（讀取中、處理中、取色、同色的像素數）以預覽欄定位，位置不變。
  - **line-boil**（範例圖）：抖動的線條與透明的範圍清楚；固定筆刷的藍色範圍與游標在作品裡；背景選了紙色、白、指定顏色時作品照舊鋪那個顏色（畫在畫布上），四周是桌面。
  - **variant-manager**（600 × 900 與 150 × 400 的立繪）：差分圖的邊界與透明的範圍清楚；比區域小的圖照舊以原尺寸顯示、四周是桌面，比區域大的圖縮到桌面以內。
  - 深色時棋盤格的暗格和桌面接近，作品的邊靠工作台那一圈淡色的外框（第三批：token 1.37、實際 1.28～1.31）；淺色時靠陰影。和第五批的 27 個工具相同。

**2. ccfolia-cropper：兩種模式都改成工作台（D91）**

- `ccfolia-cropper/App.tsx`：拿掉 `surface="plain"` 和理由，加 `viewportClassName="xl:py-3"`（旁邊寫理由，下面第 3 點）。
- **依角色高度**（600 × 900 的立繪）：作品是整張圖。裁切框（主色細框）、框外變暗、「可以左右拖曳」的標籤都在圖上，1280 × 800 時倍率和以前相同（0.72），畫布、框與標籤在畫面上的位置也相同。
  框外變暗的範圍到圖的邊為止、圖外是桌面——素色時圖外是沒變暗的棋盤格，「圖外比框外亮」，現在框外變暗的部分就是圖的範圍。
  深色時框外變暗的棋盤格（截圖取色 (15, 15, 18)／(21, 20, 24)）和桌面（(18, 18, 22)）很接近，圖的邊靠工作台那一圈淡色的外框（(45, 39, 56)，對桌面 1.30，同其他工具）；
  淺色時變暗的部分是中灰、桌面是淺的暖灰，很清楚。框比圖寬時作品連右側補的透明（`stageW`），和以前一樣是作品的一部分。
- **臉部對齊**（256 × 256 的頭像）：作品是框加四周 30% 的留白（框外的圖變暗的那一圈），陰影圍著整個留白；輸出的範圍照舊是主色細框，導引的線、橢圓、中心線與
  「頭頂」「眼睛」「下巴」的字都在框裡（字有深色描邊），位置與大小和素色時相同（1280 × 800 兩版倍率都是 100%；390 × 844 82.9% → 81.0%）。
  框外變暗的那一圈在深色時和桌面接近、靠外圈分開（同上），淺色時清楚；素色時這一圈外面是沒變暗的棋盤格，現在是桌面，「哪裡是輸出、哪裡是留白、哪裡是預覽的外面」三層分得開。
  操作層有焦點時的外框（`focus-visible:ring-2`）照舊畫在作品外一圈、疊在桌面上。
- 兩種模式的拖曳、方向鍵、滾輪縮放、拖曳平移、標出臉的位置都用作品（畫布、裁切框、操作層）實際的位置換算，座標與下載兩版相同（4.7 節）。
- 規格 F21、F47 加註、D20。

**3. ccfolia-cropper ≥ 1280 px 上下的桌面只留 12 px（D91）**

- 規格 7.1「預覽區的大小」：1440 × 900 時 700 × 1200 的圖的顯示比例要和舊版相近（約 0.69、不小於 0.6），每個螢幕像素不超過約 1.5 原圖 px；7.2 核准 0.62（1.60 px）。
  工作台四周都留 24 px 時 0.603（1.66 px）：還在下限以上、e2e 照過，但貼著下限，比核准的值退步。
- ≥ 1280 px 是兩欄的版面，舞台區域的最高高度是畫面高 − 8rem，立繪多半是直的（高度先碰到上限），所以只把**上下**的桌面改成 12 px（和素色的 `p-3` 相同），左右照舊 24 px：
  1440 × 900、1280 × 900 0.623，1280 × 800 0.54，1920 × 1080 0.773，1366 × 768 0.513——都和改版前相同（scratchpad 的 `impl-ui7/pw/cc-size.cjs`）。
  上下 12 px 時作品下方的大陰影只露出 12 px，貼近的外圈照樣看得到；窄畫面（< 1280 px，一欄）照共用的 16／24 px。
- 考慮過的：把這個工具的 `--stage-max-h` 加高 24 px（1280 × 900 時舞台區域的下緣 881 → 905 px，超出畫面；同一項 e2e 查「整個預覽在畫面內」）；只留 16 px（`xl:py-4`，0.617，還是比以前小）。
- Tailwind 的 `xl:py-3`（`padding-block`）排在 `sm:p-6` 後面；Stage 量「符合畫面」時讀實際的內距（第三批），所以倍率照實際的 12／24 px 算。共用的 CSS 多一條 `xl:py-3`。

**4. 「符合畫面」的倍率（D92）**

實際的顯示倍率（Stage 的 `--stage-scale`；bg-remover、ccfolia-cropper 用 `zoomBase="fit"`，工具列與 `data-zoom` 以符合畫面為 100%，所以不看 `data-zoom`），深色，改版前 → 改版後
（scratchpad 的 `impl-ui7/pw/fit7.cjs`，第五批 `fitall.cjs` 的做法：開頁或放了內容之後、滑鼠移開、等兩格）：

| 工具（內容） | 1280 × 800 | 390 × 844 |
|---|---|---|
| bg-remover（開頁，空的舞台 800 × 600） | 57.8% → 53.8% | 41.5% → 40.2% |
| bg-remover（純色背景＋範例圖 480 × 640） | 97.9% → 92.9% | 70.8% → 69.2% |
| line-boil（範例圖，作業大小 664 × 664） | 68.7% → 65.1% | 51.2% → 50.0% |
| variant-manager（600 × 900 的立繪） | 38.2% → 35.6% | 40.4% → 39.6% |
| ccfolia-cropper（開頁，空的舞台 800 × 600） | 57.8% → 55.8% | 41.5% → 40.2% |
| ccfolia-cropper（依角色高度，600 × 900） | 72.0% → 72.0% | 53.6% → 52.7% |
| ccfolia-cropper（臉部對齊，頭像 256 × 256，作品 410 × 410） | 100% → 100% | 82.9% → 81.0% |

- 1280 寬少 0～5 個百分點（bg-remover 的範例圖 5.0 最多；ccfolia-cropper 直的圖上下只留 12 px、臉部對齊放得下，照舊），390 寬少 0.8～1.9 個百分點。在第五批 D64 的範圍裡。
- variant-manager 的舞台區域是固定高（368 px，1280 × 800）：比區域大的圖以前縮到約 93%（(368 − 24) ÷ 368），現在約 87%（(368 − 48) ÷ 368）；比區域小的圖照舊以原尺寸顯示。
- 100% 時作品的大小不變（`--stage-scale` 一樣）；bg-remover、ccfolia-cropper 的「100%」是符合畫面，按 100% 本來就是回到符合畫面。

**5. e2e（D93）**

- `bg-remover.spec.ts`「F41：預覽背景「圖」存在素材庫，重新整理後還在」：查背景圖的元素從舞台區域（`region '去背預覽'`）改成裡面的作品（`[data-stage-background]`）。
  工作台時預覽背景鋪在作品上（第三批 D24），舞台區域的 `background-image` 是桌面的點格；這一項要查的事（存著的背景圖、換黑再換回不跳選檔、重新整理與「全部重來」後還在、
  圖的大小 32 × 24）都沒變。
- `ui-polish-5.spec.ts`「明寫 surface="plain" 的工具照舊」：清單拿掉 bg-remover、ccfolia-cropper（改成工作台），其他 14 頁照舊；註解寫改到 ui-polish-7。
- 新增 `ui-polish-7.spec.ts`（17 項，4.7 節）。
- 2.7 節列的其他倍率與座標（ccfolia-cropper 的 `data-zoom`、`/ 700`、`/ 1200`、(12, 12)，line-boil 的 `/ 664`，face 的 `data-zoom`）都是以符合畫面為準或用元素的位置換算，和留白無關，沒改；
  「預覽區的大小」≥ 0.6 照舊（上面第 3 點，值也和以前相同）。

**6. 維持素色的 4 個（D94）**

anime-rig、table-buttons、map-fx（含移動路線的平面圖）、screenshot-fx 的程式沒動，理由照 D62。DESIGN.md 第 1 節與 4.1 的 Stage 一列：明寫素色的理由改寫成「疊在畫面上的透明動畫與整個畫面、
工具自己控制背景或預覽就是要擷取的畫面的」（拿掉「主要在看去背的邊與裁切範圍的」——那幾個現在是工作台），並記一句「工作台的內距可以用 `viewportClassName` 調整（ccfolia-cropper ≥ 1280 px 上下 12 px）」。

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

### 4.2 第二批

- **單元與元件**：
  - `tests/unit/tokens.test.ts`（10 項）：選取中的主色字對 `--surface-raised`、沒選的灰字對它 ≥ 4.5；主色框對軌道 `--surface-2`、對浮起的底、對 `--surface` ≥ 3；
    深色的浮起底比軌道亮、淺色＝白；膠囊的四種點（success、warning、主色、灰）對膠囊底 ≥ 3；新 token 有定義。
  - `tests/unit/group-tabs-scroll.test.ts`（新，6 項）：`tabScrollTarget`——放得下不捲；不捲就看得到時不捲（右端淡出也算）；最後一個分頁時左端淡出範圍裡沒有字、
    目前的分頁整個看得到、只補需要的空白（可見寬 250～607 px 六種）；中間的分頁取最小的對齊位置；比可見寬度還寬的分頁；空清單、找不到目前的分頁。
  - `tests/components/ui-polish-selection.test.tsx`（新，8 項）：`RAISED_SELECTED` 的內容；Segmented 的選取中與透明框、內距、粗體佔位（`data-tk-label`）、
    textContent 與無障礙名稱不變；AnchorPicker、AnchorGrid；Button 的 `pressed`；ItemListEditor 的「編輯中」；Section 標題與欄位標籤；小標。
  - `tests/components/ProjectMenu.test.tsx` 加 1 項（15 項）：膠囊的字照舊、`data-tone` 與點的顏色（還沒存、存過、`statusText`、`statusTone`）。
- **e2e**：
  - `tests/e2e/ui-polish-2.spec.ts`（新，16 項，元件展示頁）：深色、淺色各 5 項——分段選擇的選取中（底、字、1 px 框、700、陰影；沒選的透明框）、換選取時每個選項與軌道的寬度不變（元件展示頁的「對齊」、匯出區的「格式」；別的頁可能差 0.3 px 以內，D12）、
    匯出區的「格式」也是；鍵盤焦點在沒選的選項上是 2 px 外推 2 px 的焦點框、選取中的選項沒有焦點框；九宮格位置；Section 標題 14 px／700、欄位標籤 13 px／500、匯出區的標題、小標
    （12 px、600、字距 0.96 px、主色）；頁首的膠囊（還沒存灰點→改一個值→「已自動儲存（時:分）」綠點，頁首高度 < 56 px）。窄畫面 390／360／320 × 深淺 6 項：沒有橫向捲動、
    頁首沒有溢出、頁首的按鈕都在畫面裡、每個分段選擇的選項都在軌道裡、標題沒有溢出、膠囊不顯示。
  - `tests/e2e/group-tabs.spec.ts` 加 5 項（共 9 項）：390 寬 G3 最後一個工具左端淡出範圍裡沒有字、目前的分頁整個看得到，滾輪捲回最左之後視窗變窄也不被拉回；
    room-layout 在 1280／1024／390／320 寬開頁時左端對齊、捲到底右端不淡出。
  - 同兩份 spec 對改版前（`3b2bd91`）的建置跑：15 項失敗、10 項通過（窄畫面 6 項與 group-tabs 原本的 4 項，本來就是那樣，留著防退步）。
- **全站掃描**（scratchpad 的 `impl-ui2/pw/audit.cjs`，改版前與改版後各跑一次）：首頁與 106 個工具頁 × 1280／390／360／320 × 深淺，856 次載入——
  改版前後都沒有橫向捲動；頁首高度每一頁都和改版前相同；頁首的按鈕沒有被擠出畫面（多出畫面的只有群組分頁的連結，捲動位置改了）；
  分段選擇 7,038 個選項沒有超出軌道，截斷（「…」）的選項改版前後都是同樣的 42 個；區塊標題沒有截斷（0 → 0）；沒有新的錯誤；膠囊在 1280 寬顯示 158 次，都不比 26 px 高。
- **群組分頁的半個字**（`impl-ui2/pw/halfchar.cjs`，每個工具頁 × 1280／390）：改版前開頁有捲動的 125 次全部在左端淡出範圍裡有字，另外 fantasy-gen 1280 寬目前的分頁沒有整個看得到；
  改版後 132 次有捲動、0 次有字、目前的分頁都看得到。
- **視覺基準圖**：`--update-snapshots=all` 重產 184 個測試（190 passed，3.5 分鐘）：224 張裡 223 張有變、home-390 不變。逐張比對（`impl-ui2/snap-list.md`，每一張一列）用三份：
  改版前的建置重產一次（base2）、改版後的建置在 CSS 最後加一段把預期的外觀改回改版前的樣子（比對用，neutral：分段選擇與九宮格的選取、區塊標題、頁首的膠囊）、重產後的基準圖（new）。
  - neutral 和 base2 在頁首以下（1280 寬 50 px、390 寬 110 px 以下；群組分頁的捲動是 JS，CSS 改不回去）逐像素相同的 196 張；其餘 28 張都查過：
    - 雜訊 17 張（≤ 60 px、幾乎都是差 ≤ 32 的反鋸齒，多在 x 1262～1264 的捲軸）；
    - 預期但比對用 CSS 沒改回的 4 張：ItemListEditor 的「編輯中」（coc-sheet-1280、yuyake-sheet-1280／390）、floria-veins-390 的頁首比 110 px 高（群組分頁那一列）；
    - 比對用 CSS 誤改到工具自己的元件 3 張（cutin 1280／390 自己的匯出對象按鈕、house-rules 自己的「輸出」標題原本就是 14 px／700——new 和 base2 在那裡相同）；
    - 改版前就不固定的內容 4 張：scenario-editor-1280 的「字數 0／97」（載入時機）、image-split-390 的整頁高度（base 與 base2 也差 20 px）、bg-motion 1280／390 的動態縮圖。
    - **預期以外的變化：0 張**（沒有版面位移、沒有文字溢出）。
  - 預期的變化（new 和 neutral 之間）：154 張整頁截圖變高 1～37 px（區塊標題每個高約 2 px，寬度都不變、沒有變矮的），61 張同尺寸但內容往下移或選取的樣子改了，9 張相同。
  - 改版前的基準圖和今天的環境重產的 base2 就有 165 張不同（107 張在頁首以下差異明顯：整頁的字形取樣差 1 px 上下、home-1280 的 G2 工具數 5 → 6 之類過期但在 2% 容許內的），
    和這一批無關，重產一起更新。
  - 重產後不加旗標跑一次：190 passed（3.0 分鐘）；常變動的 bg-motion、image-split、token-maker（6 個測試）`--repeat-each=3`：18 passed。
- **用到分段選擇多的工具與共用的整份 e2e**：ui-polish、ui-polish-2、group-tabs、gallery（含 g1、g2、g3、obs）、home、scenario-editor、id-ticket、vhs-frame、speech-bubble、npc-names、coc-sheet、
  yuyake-sheet、height-board、text-fx：269 項 268 passed、1 failed（5.7 分鐘）——scenario-editor「彈出視窗的編輯」：第一版的粗體佔位用了 `data-label`，和 scenario-editor 自己的段落標籤撞名
  （3.2 節）；改成 `data-tk-label` 後 scenario-editor 五份 spec（含 se26 系列）與 ui-polish-2、group-tabs 80 項全過。e2e 沒有用顏色判斷分段選擇的選取（`grep` 主色的 rgb 只在 ui-polish）。
- **其他**：vitest 全部 608 個檔（607 passed、1 skipped）、12,021 項通過（11 項本來就 skip）；`npm run lint`、`npm run typecheck`（兩個 tsconfig）、`npm run build`、`npm run smoke:pages`（104 頁）、
  根目錄的 `npm test` 通過。
- **截圖看過**：首頁、元件展示頁（控制項、對話框分頁，深淺色、放大看選取框與焦點框）、speech-bubble、id-ticket、scenario-editor、room-layout、session-log、coc-sheet、vhs-frame、npc-names、
  floor-plan、map-fx、height-board、textbox 的 1280 寬深淺色（截圖用完刪掉）。

**主控追加：工具自己寫的切換鈕**（2.2 節的表）

- **單元與元件**：`tokens.test.ts` 11 項（加：淡主色底上的主色字疊在三種底上 ≥ 4.5；浮起的底上的綠字、橘字）；`ui-polish-selection.test.tsx` 9 項（加：`pressedLook` 不加 `aria-pressed`、
  和 `pressed` 同一組 class，`PRESSED_CLASS` 的內容）；`icon-button-pressed` 照舊通過（`PRESSED` 改成由 `PRESSED_CLASS` 組成，class 一樣）。
- **e2e**：改到的 34 個工具的整份 e2e（58 份 spec）加上 ui-polish-2、gallery-obs：996 項 991 passed、3 skipped、2 failed（27.5 分鐘）。兩項失敗單獨重跑 `--repeat-each=3` 都通過（6 passed）：
  floor-plan-kiin2「下繪圖」（讀畫布的一點、沒有等重畫）、scenario-editor「舊式彈出視窗的按鈕」（打字後馬上設選取範圍），都是負載高時的時機問題，和改的程式無關。
  這些工具的 e2e 都用 `aria-pressed` 判斷選取（`grep` 主色的 rgb、`bg-accent` 的 class 只在 ui-polish），不必改。
- **視覺基準圖再重產一次**：184 個測試 `--update-snapshots=all`（190 passed，3.8 分鐘），和第一次重產（`0f7c3bf`）逐張比（scratchpad 的 `impl-ui2/snap-list2.md`）：
  - 224 張的尺寸全部相同（沒有版面位移：`pressed` 和 primary 一樣是 1 px 框）；183 張逐像素相同；
  - 預期的 19 張：coc-typesetter、house-rules（1280、390-rows）、line-boil、obs-tachie、room-zip、scenario-cards、scenario-editor、vhs-frame 的 1280／390，fantasy-gen-1280、
    foreground-frame-390、mystery-cast-390——都是切換鈕從實心變成按下的樣子（放大看過）；
  - 雜訊 22 張：頁首「已自動儲存（時:分）」的時間 4 張、反鋸齒與捲軸 16 張（≤ 60 px 或差都 ≤ 32，relation-chart-390 的連線 2,930 px 也都 ≤ 32）、bg-motion 的動態縮圖、bg-remover 的時間＋散點；
  - **預期以外的變化：0 張**。重產時 PNG 編碼不同、像素相同的 3 張（floor-plan-390、ui-frame-390、world-map-390）還原，不提交。
  - 不加旗標再跑一次：190 passed（3.6 分鐘）。
- **其他**：`npm run lint`、`npm run typecheck`（兩個 tsconfig）、`npm run build`、vitest 全部 608 檔（607 passed、1 skipped）12,023 項通過（11 項 skip）、`npm run smoke:pages`（104 頁）、根目錄的 `npm test` 通過。

**修正輪（2026-12-13，驗證者 M1、L1、L2）**

- **M1 頁首的膠囊**：
  - 改版前（`3b2bd91`，另建工作樹建置、用完移除）與修正後的建置，有膠囊的 79 頁 × 600～1280 px 每 10 px（69 個寬度）量頁首高度：5,451 次**差 0**
    （其中膠囊 5,027 次、一行字 108 次〔55 頁、多在 640～720 px，floria-veins 780～800 px〕、窄於 640 px 不顯示 316 次）；
    換行最容易發生的 630～820 px 再每 2 px 量一次（96 個寬度）：7,584 次**差 0**（膠囊 6,755、一行字 434）。量法：scratchpad 的 `impl-ui2/pw/headerscan.cjs`（每頁開一次、改視窗寬、等三格再量）。
  - e2e（`ui-polish-2.spec.ts` 加 12 項）：acrylic-goods、ai-fail、captcha-card、card-print、char-chart、combat-tracker、crossword、discord-color、obs-tachie、speech-bubble、status-bar
    在 640／700／720／768 px 的頁首高度＝把狀態換成改版前那一行字（測試自己注入樣式，不靠元件的 `data-compact`）時的高度；寬畫面放得下時是膠囊。
    判斷用「改版前那一行字」而不是「沒有字」：discord-color 等在 640 px 時改版前的字本來就放不下、頁首本來就是三行。
  - 修正輪第一版量的時候會把群組分頁列的捲動位置夾回去（1280 寬 card-print、skill-card、room-layout 又露出半個字，重產時發現），量完放回捲動位置；
    `group-tabs.spec.ts` 的開頁對齊改成 room-layout、card-print、skill-card × 1280／1024／390／320（等兩格再看），拿掉放回捲動位置時 1280 寬的 2 項失敗、放回後全過。
    每個工具頁 × 1280／1024／768／390 開頁：有捲動的 249 次、左端淡出範圍裡有字 0 次（目前的分頁比可見寬度還寬的只有 floria-veins 1024 寬，D18、驗證者已接受）。
  - 元件測試（`ProjectMenu.test.tsx` 加 1 項，用假的頁首高度）：膠囊讓頁首變高時是一行字、放得下了而且字變了時重量變回膠囊。
- **L1 scenario-cards**：類型篩選、卡片的類型切換、「全部」都是浮起的按鈕（D21 的表）；`scenario-cards-logic.test.ts` 加 2 項（深淺色：類型色對 `--surface-raised` ≥ 4.5、框對 `--surface`／`--surface-2` ≥ 3）。
- **L2**：程式不改，`Segmented.tsx`、`styles.css` 的註解與 D12、3.2、DESIGN.md 的說明改成實際的情形（軌道可能寬 0.2～2.3 px、換選取時最多移 0.3 px）。
- **基準圖**：有 `toHaveScreenshot` 的 184 個測試不加旗標 190 passed。另外把全部截到暫存資料夾和提交的比：只有 scenario-cards-1280、scenario-cards-390 因為這一輪而變
  （「全部」淡底 → 浮起、卡片的類型切換淡底 → 浮起；兩張都在 2% 容許內，所以不加旗標也過）；其餘是頁首的時間、捲軸的反鋸齒、bg-motion 的動態縮圖、scenario-editor 的字數這些雜訊。
  只用 `--update-snapshots=all` 跑 scenario-cards 的那 2 個截圖測試重產這 2 張。
- **其他**：`npm run lint`、`npm run typecheck`（兩個 tsconfig）、`npm run build`、相關 vitest（ProjectMenu、ui-polish-selection、scenario-cards、tokens、group-tabs-scroll、segmented-columns）、
  e2e ui-polish-2（28 項）、group-tabs（17 項）、scenario-cards 整份（共 60 項全過）、根目錄的 `npm test` 通過。

### 4.3 第三批

- **單元與元件**：
  - `tests/unit/tokens.test.ts`（18 項，第三批加 7 項）：深淺色各 3 項——工作台比面板暗、點格對工作台 1.25～1.6、工作台上的字與灰字 ≥ 4.5；作品的陰影兩層、
    每一層都是帶主色色調的 `rgb()`（藍 > 紅 > 綠，不是純黑）、大的那一層往下模糊；高對比的區塊只改 `--desk-dot`（透明）與 `--sheet-shadow`（貼近的一圈＝`var(--border-strong)`，
    對工作台 ≥ 3、大陰影照舊）。深色貼近的一圈疊在工作台上比工作台亮、≥ 1.3。新 token 有定義。
  - `tests/components/desk-surface.test.tsx`（新，6 項）：Stage 不給 `surface` 時舞台區域的 class 字串和改版前一字不差（`… overflow-auto p-3 checker`）、內容沒有陰影與新屬性；
    `surface="desk"` 時 `tk-desk p-4 sm:p-6`、內容 `checker tk-sheet`、`data-stage-sheet`；黑色背景在內容上、自訂色的 inset 陰影和作品的陰影寫在一起；
    PanZoomViewport 不給時照舊白底、沒有陰影的元素；工作台時不用 `background`、給了 `sheet` 才有陰影（`aria-hidden`、不接指標、在盤面之前）；沒有 `surface` 時給了 `sheet` 也沒有。
- **e2e**：`tests/e2e/ui-polish-3.spec.ts`（新，22 項，`--repeat-each=2` 44 項全過）——
  - 深淺色各 4 項：元件展示頁的 Stage 工作台（桌面的底色與點、作品兩層陰影、沒有框、棋盤格只在作品裡、作品四周有桌面、黑色背景只在作品上；「不給（原本）」時背景鋪滿、內容沒有陰影）；
    PanZoomViewport 的陰影貼齊畫好的作品（作品四邊往內 3 px 不透明、往外 3 px 透明；開頁、以游標為中心滾輪放大、拖曳平移之後都是）；
    高對比（`emulateMedia({ contrast: 'more' })`：點格透明、貼近的一圈是 `--border-strong`、大陰影不變，欄位標籤與分段選擇的字色、底色不變）；
    強制色彩（點格 `none`、作品 1 px 外框）。
  - 減少動態：切換、縮放之後工作台與作品的 `transition-duration` 都是 0s、`getAnimations({ subtree: true })` 是 0。
  - 三個工具：handout-maker（桌面、作品的陰影與棋盤格、手形平移 40／20 px 時作品與陰影一起移動）；room-layout（預設「工作台：跟著介面」、陰影貼齊房間〔房間外 3 px 透明＝沒有鋪工作台也沒有格線〕、
    放大後也是；改成深色時沒有陰影、畫布左上角是 `[21, 24, 30, 255]`）；room-layout 已經存的 `dark`、`blueprint`、認不得的值 → 深色、藍圖、深色，沒有陰影；
    world-map（地圖的陰影和 `toClient(0, 0)`～`toClient(地圖寬, 高)` 差不到 0.6 px：開頁、放大、移動畫面之後）。
  - 窄畫面 390／360／320 × 深淺色 6 項：元件展示頁、三個工具沒有橫向捲動，作品的左右都在預覽區裡（沒有被裁掉）。
  - 視覺基準：元件展示頁的工作台示範 1280 寬深色、淺色（新增 `gallery-desk-dark.png`、`gallery-desk-light.png`，元素截圖）。
- **三個工具的整份 e2e**：room-layout、room-layout-zip、handout-maker、handout-maker-evidence、handout-maker-extras、world-map 共 67 項全過（座標換算、拖曳、縮放、平移都沒有受影響）。
- **用到共用層的 e2e**：元件展示頁 5 份（gallery、g1、g2、g3、obs）、PanZoomViewport 的工具（era-map-puzzle、floria-veins、height-board 三份、magic-circle、table-buttons、map-editor）、
  Stage 有特別選項的工具（scene-transition〔`backgroundArea`〕、ccfolia-cropper〔`dragPan`、`zoomBase`〕、anime-rig〔`backgrounds={[]}`、按兩下〕、foreground-frame、screenshot-fx〔`viewportRef`〕）、
  ui-polish、ui-polish-2：20 份 360 項，357 passed、3 skipped（本來就 skip）。
- **視覺基準圖**：
  - 重產（`--update-snapshots=all` 只跑那幾個截圖測試：handout-maker 的「390 寬沒有橫向捲動；1280 與 390 的視覺基準」、world-map 的兩個、gallery 的兩個）：
    寫出來和原本不同的只有 4 張——`handout-maker-1280.png`、`handout-maker-390.png`（舞台：棋盤格鋪滿 → 工作台＋點格，資料帶陰影、棋盤格只在資料裡，倍率 98% → 93%／390 寬也小一點）、
    `world-map-1280.png`、`world-map-390.png`（地圖四周 `bg-surface-2` → 工作台＋點格、地圖帶陰影；地圖本身的位置不變，差異的像素都 ≤ 32）。逐張放大看過。
    元件展示頁的 3 張逐位元組相同（示範在「圖片」分頁）。這 4 張的差異大部分在 2% 的容許之內（handout-maker-1280 原始差 291,739 像素，但色差判斷只認一小部分），
    不重產也會過，但守不住新的樣子（同第一批的 M1），所以重產。
  - 新增 2 張：`gallery-desk-dark.png`、`gallery-desk-light.png`。
  - 其他基準圖：有 `toHaveScreenshot` 的 187 處（193 個測試）不加旗標跑一次全過（2.5 分鐘）。
  - 另外逐張比（scratchpad 的 `impl-ui3/pw.gen.config.mts` 把截圖寫到暫存資料夾）：改版前的建置截兩次（base、base2）、改版後一次（new），226 張：
    new 和 base 有差異的 28 張裡，handout-maker 2 張、world-map 2 張是預期的；其餘 24 張都是雜訊——20 張在 base 和 base2 之間也不同（頁首的時間、捲軸的反鋸齒、bg-motion 的動態縮圖、home-390 等），
    另外 4 張（coc-sheet-1280 8 px、family-tree-1280 14 px、gif-combiner-1280 6 px、scenario-cards-390 4 px，差都 ≤ 32）再各跑改版前兩次、改版後兩次：coc-sheet 改版前也會變，
    另外三張改版後再跑都和改版前相同。**沒給 `surface` 的工具：預期以外的變化 0 張。**
- **其他**：`npm run lint`、`npm run typecheck`（兩個 tsconfig）、`npm run build`、根目錄的 `npm test` 通過；vitest 全部 614 個檔（613 passed、1 skipped）、12,158 項通過（11 項本來就 skip）；`npm run smoke:pages` 105 頁全過。
- **截圖看過**（截圖用完刪掉）：元件展示頁的工作台示範（1280 的 1 倍與 2 倍像素、390，深淺色）、handout-maker、room-layout、world-map 的 1280、390 深淺色；
  沒有橫向捲動、沒有錯誤。
- **修正輪（2026-12-13，驗證者低 2：world-map 平移、縮放時每格多 3 ms）**：
  - **量法**（scratchpad 的 `impl-ui3/pw/perf.cjs`、`perf-trace.cjs`）：CDP `Emulation.setCPUThrottlingRate` 4 倍，拖曳平移 3 秒（＋滾輪縮放 1.5 秒），
    三個建置（`41dd3c0`＝改版前、`fd985bd`＝修正前、修正後）輪流各 5 次；每格的時間用 requestAnimationFrame 的間隔，另外錄 trace 數每格的 Paint、RasterTask、
    PrePaint、Layerize、UpdateLayoutTree、Layout（機器上同時有別的工作樹在跑，每格的時間雜訊大，trace 的事件數比較穩）。
  - **原因**：修正前陰影的元素和工作台的點格在同一層，平移時每一格陰影一動，那一層就要重畫（Paint 約每格 0.8 次、Raster 約每格 0.9 ms：點格的漸層和 32 px 的模糊陰影），
    加上每格寫 `transform`、`width`、`height` 的樣式重算。關掉陰影的那一項（驗證者）沒有明顯改善，是因為元素還在、照樣每格寫樣式。寬高沒變時瀏覽器沒有重新排版（Layout 每格 0 次）。
  - **world-map 的結果**（5 次的平均；括號裡是 trace：不含 Commit 的管線每格 ms／Paint 次數／Raster ms）：

    | 操作 | 改版前 `41dd3c0` | 修正前 `fd985bd` | 修正後 |
    |---|---|---|---|
    | 只平移 | 23.9 ms（0.24／0／0） | 26.1 ms（1.95／0.81／0.92） | 26.6 ms（1.17／**0**／**0**） |
    | 平移＋縮放 | 25.9 ms（0.75／0.16／0.01） | 29.4 ms（2.25／0.71／0.91） | 26.9 ms（1.39／0.25／0.06） |

    前一輪（同樣 5 次；那時修正後還沒加「位置沒變就不寫」，平移時每格位置都變，所以一樣）：只平移 24.5／25.8／24.9 ms，平移＋縮放 26.3／27.2／26.5 ms。每格的時間在三輪之間差 1～3 ms，修正後和改版前的差在雜訊裡；
    trace 穩定地看到：平移時**不再重畫、不再點陣化**，剩下的是每格寫 `transform` 的樣式重算、PrePaint、Layerize，合計約每格 0.8 ms（4 倍節流；實際約 0.2 ms）。
  - **room-layout**（PanZoomViewport，空白鍵＋拖曳平移；第一次量的腳本先按空白鍵才移進盤面，變成框選、沒有平移，修正後重量）：只平移的 Raster 每格 0.00／1.22／0.00 ms，
    每格的時間 28.2／30.6／30.0 ms（雜訊大，三個版本之間看不出差別，和驗證者量的相同）。
  - **停在這裡的理由**：再往下只剩每格寫一次 `transform`。試過把點格另外放一層（`::before`＋`will-change`）、把畫布放到自己的一層，每格的時間都在雜訊裡；
    把陰影畫進畫布（`ctx.shadowBlur`）每格要多畫兩層模糊，軟體畫布更慢，也要把 token 拆成畫布的參數。
  - **基準圖**：沒有動。有 `toHaveScreenshot` 的 187 處（193 個測試）不加旗標全過；另外把 world-map 與元件展示頁的工作台示範截到暫存資料夾和提交的比：
    陰影改成自己的一層之後，模糊的邊緣點陣化的取整不同，world-map-1280 4,329 像素、world-map-390 1,590 像素、gallery-desk 深色 1,525、淺色 5,430 像素有差，
    每個顏色最多差 9（256 階），看不出來，比對的門檻也不算差異；handout-maker 兩張逐像素相同。所以不重產。
  - e2e：`ui-polish-3` 的 room-layout 那一項加「換回跟著介面後，新的陰影元素也貼齊房間」（位置與寬高的記錄要重來）。

- **相似度**（scratchpad 的 `impl-ui3/scripts/sim.py`，`python3 -I`）：新增的程式（`web/src` 的 diff 加上新檔，約 10 KB）和 `kiin-ref/`、`upload/` 的 11 個檔比：
  30 字以上相同的片段 9 段、最長 40 字（`; ctx.save(); ctx.beginPath(); ctx.rect(`、`background-image: radial-gradient(`、``.style.transform = `translate(${`` 這類一般的 canvas、CSS 寫法），
  合計佔新增的 3.2%；同名的只有一般的英文字當區域變數（`ctx`、`card`、`draw`、`light`、`padX`、`sheet`、`desk`），和 CSS 變數 `--desk`（派工指定的名字，D23）。

### 4.4 第四批

- **不給新 prop 時不變**（`tests/components/ui-polish-4-defaults.test.tsx`，6 項）：Section（可以收合／收起來／固定）、Tabs、ExportPanel、TemplateGallery、ToolHeader（在 UiProvider 裡）、
  ProjectMenu 的 HTML 在改版前的程式上錄成快照（React、Radix 的 id 換成固定的字），改版後逐字相同；把改版的 `web/src` 拿掉、只留這份測試時也通過（兩邊都對過）。
- **元件**（`tests/components/ui-polish-4.test.tsx`，14 項）：Section 的 summary（收起來才有、`aria-hidden`＋`aria-describedby`、名稱照舊、`title`、`summaryText`、空值與固定的不畫）；
  Tabs 的 steps（號碼、`aria-hidden`、圖示不畫、跟著 `data-state=active` 的 class、沒有實心主色）；StepNumber 三種狀態；Stepper 的 done／current／todo 與「（已完成）」；StatGrid 的 dl 與 class
  （和 world-map 以前的相同）；ExportPanel 的 `sized: false`（沒有尺寸欄、結果卡只有大小、文字檔圖示）與有尺寸的照舊；「匯出」捷徑（登記才出現、一般按鈕、拿掉就不見、標題 `tabIndex=-1`、
  `scroll-mt-16`；按了焦點進到「格式」、減少動態時 `behavior: 'auto'`）、`firstControl`、`fitExportShortcut`（用假的頁首：完整、只有圖示、不顯示、橫向凸出時不顯示、捷徑比膠囊優先）；
  ProjectMenu 的 `ref.openFile()`；TemplateStart 的每一個部分。
- **單元**（`tests/unit/ui-polish-4.test.ts`，10 項）：深淺色的對比——步驟號碼的字與勾對 `--bg`、`--surface`、目前步驟的卡片（淡主色疊在 `--surface`）≥ 4.5，細框（主色、綠、`--border-strong`）
  對 `--bg`、`--surface`、`--surface-2`、卡片 ≥ 3，summary、StatGrid、上次的作業的字 ≥ 4.5（第一版號碼圓有 `--surface-raised` 的底，深色的灰框對它 2.86，拿掉底色）；
  `createStartScreen`：第一次造訪開著、還沒寫東西；有自動儲存時不開；改了作業就關掉並記住；`start()`；`newWork` 記下清空前的作業、清空不算開始、重新整理也是開著、`resume` 換回來；
  還沒開始又清空時留著原本的、清空前後一樣時沒有；紀錄壞掉、寫不進去時照常運作；`get()` 的物件變了才換。
- **e2e**（`tests/e2e/ui-polish-4.spec.ts`，第一輪 44 項、修正輪之後 47 項）：
  - 元件展示頁 × 深淺色：summary（描述、截斷、滑鼠提示、標題沒有截斷、標題列和沒有 summary 的一樣高、展開時不顯示）、步驟號碼（顏色、名稱、換分頁）、Stepper 三種狀態都不是實心、
    StatGrid、TXT／JSON 的結果卡只有大小（下載的 TXT 內容）、PNG 照舊、頁首的捷徑（登記才出現、頁首高度不變、按了焦點在「格式」、匯出區在畫面裡、關掉就不見）、TemplateStart、
    新的 4 張基準圖；
  - 試用的工具 × 深淺色：vhs-frame 的四個區塊（「關閉」→ 打開之後「網路攝影機」「N 層」）、character-select（分頁的號碼、尺寸與總長）、era-map-puzzle（分頁的號碼、TXT 在匯出區、沒有尺寸欄、
    和區塊下載的逐位元組相同）、obs-tachie 的 Stepper（換步驟後有完成的綠框）、world-map 與 cross-section 的 dl；
  - 頁首的捷徑：magic-circle、geo-bloom、loading-maker × 1280／1024／800／700／640／390／360／320 px，頁首高度＝把捷徑藏起來、膠囊換成一行字時的高度（注入樣式模擬改版前），1280 是完整的；
    loading-maker、geo-bloom 平滑捲動時捲動中取樣得到中間的位置、減少動態時按了同一個時間點就捲到，兩種的焦點都在「格式」選中的那一項（修正輪 L1）；
  - 開頁畫面：magic-circle、geo-bloom 各 6 項——第一次造訪（預覽區是範本畫面、沒有對話框、頁首沒有捷徑、沒有匯出區、還沒寫鍵；選範本之後是預覽、記住、重新整理不再出現）、
    「空白的畫布」／「用預設值開始」、有存檔（沒有紀錄）時直接回到上次的作業、清空之後（上次的作業、重新整理還在、回到上次的作業換回原本的作品）、清空之後改設定也算開始、
    範本畫面的「開啟專案檔…」；
  - 窄畫面 390／360／320 × 深淺色：元件展示頁與 8 個試用的工具沒有橫向捲動、頁首高度＝改版前、頁首的按鈕都在畫面裡、開頁畫面不溢出、
    步驟換行時行首那一項的「›」在清單外面（被裁掉），同一行的「›」在前一項與這一項之間（修正輪 L4）。
  - 第一版的 e2e 抓到兩個問題，修了：loading-maker 320 px 時捷徑只有圖示、頁首沒變高但右邊的按鈕列凸出 10 px（加了橫向的檢查，D43）；元件展示頁的通知文字找到兩個元素（改在通知區裡找）。
- **改到的 e2e**：magic-circle、geo-bloom 的 `open()` 先把開頁畫面記成已經開始（`skipStartScreen`：這兩份測開始之後的編輯；清空之後記成還沒開始的，重新整理也照記的），
  geo-bloom 的另一個環境（Worker 不能用時）也是；magic-circle「新的空白魔法陣」之後先看到開頁畫面的「回到上次的作業」，按「空白的畫布」回到編輯畫面；geo-bloom「全部重設」之後是開頁畫面、
  復原後回到預覽。其他工具的 e2e 沒改。
- **頁首高度的掃描**（scratchpad 的 `impl-ui4/pw/headerscan.cjs`，改版前 `41dd3c0` 與改版後的建置，深色、減少動態、每個寬度等六格再量）：
  - 試用捷徑的 magic-circle、geo-bloom、loading-maker 與元件展示頁（打開示範的開關）× 600～1280 每 10 px＋390／360／320（72 個寬度）：288 次**頁首高度差 0**、沒有新的橫向捲動。
    捷徑的樣子：完整 275 次、只有圖示 11 次（geo-bloom、loading-maker 的 650～680 px 與 320 px，元件展示頁的 320 px）、不顯示 2 次（geo-bloom、loading-maker 的 640 px）；magic-circle 都是完整的。
    自動儲存的膠囊：geo-bloom、loading-maker 在 640～710 px 有幾個寬度因為捷徑變成一行字（捷徑優先，D43）。
    這是開頁還沒改過設定（膠囊是「設定會自動儲存」）時量的。**驗證者改過設定之後量**（膠囊是比較寬的「已自動儲存（時:分）」）：magic-circle 的膠囊在 640、650 px 是一行字，
    geo-bloom、loading-maker 的捷徑在 650／660／670 px 不顯示——斷點跟著膠囊的字與工具的按鈕變，頁首高度兩種都差 0（修正輪 L5）。
  - 全部 107 頁（首頁、105 個工具頁、元件展示頁）× 600～1280 每 40 px＋390／360／320（21 個寬度）：2,247 次**頁首高度差 0**、沒有新的橫向捲動（沒有登記捷徑的頁，頁首和改版前一樣）。
- **視覺基準圖**：
  - 改版前的建置重產一次（base2）、改版後的建置重產一次（new），逐張比（`impl-ui4/scripts/cmp.py`）：226 張裡 188 張逐像素相同（含 world-map-1280、-390：StatGrid 換掉之後畫面相同）。
  - 預期的變化 17 張：character-select-1280、-390（分頁的號碼）、cross-section-1280、-390（StatGrid）、era-map-puzzle-1280、-390（分頁的號碼）、geo-bloom-1280、-390、loading-maker-1280、-390、
    magic-circle-1280、-390（頁首的「匯出」；390 寬在第二行的按鈕列、頁首高度不變）、obs-tachie-1280、-390、plot-deck-1280（Stepper 的號碼圓；plot-deck-390 的 Stepper 在窄畫面藏起來，不變）、
    vhs-frame-1280、-390（四個區塊的「關閉」）。逐張放大看過前後。
  - 雜訊 21 張：頁首「已自動儲存（時:分）」的時間（bg-remover、card-print、char-cutin、fantasy-gen、map-fx、token-maker 的 1280）、bg-motion 的動態縮圖（1280、390）、反鋸齒與捲軸
    （ambience-mixer、ccfolia-cropper-face-390、char-chart、character-editor-390、coc-sheet、color-palette-shelf 1280／390、floor-plan-390、floor-plan-tpl-wild、log-converter、range-ruler、
    scenario-timeline、scratch-card-390；最多 84 px、差 ≤ 16，只有 character-editor-390 一個像素差 47）。其中 13 張改版前的建置再重產一次（base3）也和 base2 有同樣的差，其餘 8 張都是 ≤ 84 px、差 ≤ 16 的反鋸齒。
    **預期以外的變化：0 張**。
  - 只用 `--update-snapshots=all` 跑那 17 張的截圖測試（`plot-deck` 只跑 1280 的那一個）與 ui-polish-4 的截圖測試，重產 17 張、新增 4 張（`gallery-polish4-dark/light`、
    `gallery-template-start-dark/light`）；其他基準圖沒動（git 只有這 21 張）。
  - 重產後不加旗標跑全部 194 個截圖測試：見下面「其他」。
- **整份 e2e**：試用的工具與 Stepper 的兩個工具（vhs-frame ×4、character-select、era-map-puzzle、magic-circle、geo-bloom、loading-maker、world-map、cross-section、cross-section-train、obs-tachie、
  plot-deck，14 份）205 項：204 passed、1 failed——obs-tachie「② 指定範圍裁切」拖把手後的框差 8 px（共用的裁切對話框，這一批沒改；機器負載高時），單獨重跑 `--repeat-each=3` 3 passed。
  ui-polish-4、ui-polish、ui-polish-2、group-tabs、gallery（含 g1、g2、g3、obs）146 項：145 passed、1 failed（元件展示頁的通知文字找到兩個元素，改測試後 `--repeat-each=3` 6 passed）。
- **相似度**（`impl-ui4/scripts/similar.py`）：新增與改的程式 48 個檔、116,626 字，和 KIIN 的 19 個 HTML／JS／CSS／TXT 比 30 字以上相同的片段：每個檔 ≤ 9.0%（元件測試裡 lucide 圖示的 SVG 標記），
  最長 70 字（同一段 SVG），其餘都是一般的 JSX、`matchMedia('(prefers-reduced-motion: reduce)')` 這類寫法；新的名稱（StatGrid、TemplateStart、StepNumber、createStartScreen、
  revealExportPanel、fitExportShortcut、headerShortcut、`data-*` 屬性、`trpg-toolkit:start:`）在原作都沒有（Section 的 `summaryTitle` 和 Handout Studio 的文字鍵同名，改叫 `summaryText`）。
  開頁畫面的文字（問句、步驟、按鈕）是本站自己寫的，不用 KIIN 範本卡的文案。
- **其他**：`npm run lint`、`npm run typecheck`（兩個 tsconfig）、`npm run build`、`npm run smoke:pages`（105 頁，SMOKE_PORT=9047）、根目錄的 `npm test` 通過。
  vitest 全部：616 個檔（615 passed、1 skipped）、12,175 項通過（11 項本來就 skip）。有 `toHaveScreenshot` 的 194 個測試（第四批多 4 個）重產之後不加旗標：194 passed（2.7 分鐘），沒有寫出新的圖。

**修正輪（2026-12-13，驗證者 L1～L5）**

- **L1 平滑捲動**：改成先捲動、再把焦點放在選項組裡選中的那一項（3.4 節）。元件測試鎖住順序（`scrollIntoView` 在前、`focus` 帶 `preventScroll`、焦點在選中的 radio）與 `entryItem`；
  e2e 加 loading-maker、geo-bloom × 平滑／減少動態 4 項：平滑時按下去的同一個時間點還沒到、捲動中取樣得到介於開頭與最後的位置，減少動態時按下去的同一個時間點就到位，
  兩種的焦點都在「格式」選中的那一項。實測（每一格取樣預覽欄的捲動位置）：geo-bloom 0 → 315 px 分 17 格、magic-circle 0 → 604 px 分 24 格、loading-maker 0 → 637 px 分 25 格；
  減少動態時三個都是一格到位。頁首高度的掃描重跑（magic-circle、geo-bloom、loading-maker、元件展示頁 × 72 個寬度，對 `69aa1f7`）：288 次差 0、沒有新的橫向捲動，捷徑的樣子和第一輪相同。
- **L2**：character-select 的分頁名稱以前是「01角色」…「04匯出」，現在是「角色」…「匯出」（號碼是 `aria-hidden` 的步驟號碼）；主控同意，寫進 D41 與規格 F05、D23。
- **L3 相似度**：不變的鎖（`ui-polish-4-defaults.test.tsx`）的快照把 lucide 圖示的 `<svg …>…</svg>` 換成只有 class 的佔位（圖示名稱與尺寸照樣比），在改版前（`69aa1f7`）的 `web/src` 上重錄，
  改版後照樣通過。重跑相似度：新增的程式 50 個檔、119,285 字（修正輪全部做完之後 120,800 字），每個檔 ≤ 7.3%、最長 57 字。
- **L4**：開頁畫面的步驟路徑換行時，第二行開頭掛一個「›」（geo-bloom、magic-circle 的 320 px）：「›」改成畫在每一項左邊的間隔裡、清單裁掉左邊外面，行首那一項的「›」看不到。
  390／360／320 × 深淺色看過：geo-bloom 三種寬度都是第 3 步換行、magic-circle 390 是第 3 步、360／320 是第 2 步換行，行首的「›」都被裁掉；一行放得下時位置和以前一樣
  （間隔 26 px＝以前「6＋箭頭 14＋6」）。e2e 的窄畫面 6 項加這個檢查：行首那一項的「›」在清單左邊外面、同一行的在前一項與這一項之間；
  第一次造訪的 magic-circle、geo-bloom 一定要有開頁畫面。對照：注入 CSS 把「›」排回以前的樣子（li 裡的子元素、間隔 6 px），六種寬度都抓得到。
- **L5**：D43、本節的斷點寫成實測的兩種情況，註明擴大時每個工具要重新掃描。D45 補 geo-bloom 的「產生」在開頁畫面時看不到。
- **跑過的**：`npm run lint`、`npm run typecheck`；vitest 的 ui-polish-4（元件、單元、不變的鎖）、ExportPanel、ProjectMenu、ui-polish-selection、ui-entries、build-chunks、tokens 9 個檔 143 項；
  e2e 的 ui-polish-4、gallery（含 g1、g2、g3、obs）、geo-bloom、magic-circle、loading-maker、character-select 158 項全過；
  有 `toHaveScreenshot` 的 188 個測試不加旗標 195 passed（2.9 分鐘）。另外把 ui-polish-4 的截圖測試重產來比：`gallery-template-start-dark`、`-light` 因為 L4 有 75 個像素差 1
  （箭頭改成絕對定位後的次像素位置，同一個建置重產兩次相同，看不出差別），重產這 2 張；`gallery-polish4-*` 逐像素相同、其他基準圖沒動。根目錄的 `npm test` 通過。

### 4.5 第五批（工作台推廣）

- **元件**（`tests/components/desk-surface.test.tsx`，6 → 8 項）：以前「不給時和以前相同」的斷言改給 `surface: 'plain'`（舞台區域的 class 字串 `… overflow-auto p-3 checker`、內容沒有陰影與新屬性），
  新增「不給時和 `surface="desk"` 一樣」與「`plain` 的黑色背景鋪滿舞台區域、`backgroundArea="content"` 時四周 `bg-surface-2`、內容 `checker`」。
  **把這份測試放到改版前（`d1fa8d9`）的程式上跑**：只有「不給時是工作台」那一項失敗（預期），其他 7 項（含 `plain` 的 2 項）都通過——`plain` 和改版前不給時一字不差。
- **e2e**（`tests/e2e/ui-polish-5.spec.ts`，新，14 項）：
  - 深淺色各 1 項：25 個工具（27 個裡開頁就有舞台的；pair-maker 用 `?t=duo-sheet`）1280 寬——每一個舞台都是工作台（`tk-desk`、四周 24 px）、作品有 `data-stage-sheet`、陰影兩層、
    作品在舞台區域裡、沒有橫向捲動、沒有錯誤。
  - 明寫素色的 16 頁（疊在畫面上的 13 個、bg-remover、ccfolia-cropper、元件展示頁；開頁就有舞台的）：不是工作台、沒有作品的標記、內容沒有陰影、`p-3`。
  - 窄畫面 390／360／320 × 深淺色 6 項：27 個工具沒有橫向捲動，舞台是工作台（四周 16 px）、舞台區域在畫面裡、作品沒有被裁掉。
  - lock-screen：1280／1024／800／700／640／390／360／320 px 頁首和沒有捷徑時一樣高、頁首的按鈕都在畫面裡，1280 是「圖示＋匯出」；按了（平滑捲動、減少動態）焦點在「格式」選中的那一項、匯出區的開頭在畫面裡。
  - token-maker × 深淺色：三個區塊收起來時寫「未調整」「關閉」「沒有」（描述也念得到），展開時不寫；亮度 +2、色相 −1 → 「亮度 102%・色相 -1°」；頭肩＋中心十字 →「頭肩・中心十字」；按鈕的名稱照舊是標題。
  - 第一版的錯：lock-screen 的匯出區有兩個分段選擇，「選中的那一項」找到兩個，改成在「格式」的選項組裡找。
- **改到的 e2e**：`ui-polish-3`（元件展示頁的選項改名「素色（原本）」）、icon-maker（先回到 100% 再縮小 5 次，3.5 節）、lock-screen「裁切：兩指捏合…（F14）」
  ——27 個工具的第一輪 e2e 這一項失敗 1 次（中點偏 0.012），單獨重跑兩版各 6 次都通過；原因和主控在完整檢查修的 image-frame-pinch 相同（對話框的進場動畫中量了檢視區的位置），
  照同樣的方法等動畫跑完再量。
- **27 個工具與 lock-screen、token-maker 的整份 e2e**（36 份 spec，550 項）：
  - 第一輪（基準圖重產前）：537 passed、13 failed——10 項是截圖（預覽換成工作台，超過 2% 的容許）；icon-maker 的倍率（改了測試）；lock-screen 的捏合（上一點）；
    color-palette-shelf「角色的編輯視窗…」通知蓋住「完成」鈕（滑鼠停在通知上時計時暫停，和 world-map 那一項同類，色票櫃分頁沒有 Stage），單獨重跑 3 次通過。
  - 第二輪（重產、改完測試後）：**550 passed**。
- **用到共用層的 e2e**：ui-polish-3、ui-polish-4、ui-polish-5、元件展示頁 5 份（gallery、g1、g2、g3、obs）、`ImageFxPreview` 的 map-fx（2 份）與 screenshot-fx、明寫 `desk` 的 handout-maker、Stage 有特別選項的 scene-transition（`backgroundArea`）與 ccfolia-cropper（`dragPan`、`zoomBase`）：14 份 229 項全過。
- **座標**（scratchpad 的 `impl-ui5a/pw/coords.cjs`）：同一串操作（位置用作品〔Stage 的內容〕的相對位置換成螢幕座標）在兩版跑，比每一步之後的狀態，1280 × 800 與 390 × 844 深色：
  range-ruler 點 6 格（編輯的格子 (0, 0)、(−2, 0)、(1, −2)、(0, −4)、(−1, 3)、(4, 0)）、review-grid 點 4 格、character-select 點 3 個角色、icon-maker 拖 3 次版面物件＋方向鍵、
  clue-map 畫一個矩形熱點再拖曳、captcha-card 點 4 格，**每一步兩版相同**（存的狀態、`data-layout`、選取的格子）；再按「100%」、Ctrl＋滾輪三格：8 個工具兩版都是 100 → 110。
  開頁的「符合畫面」倍率不同（3.5 節的表），按到的是作品上的同一點。
- **明寫素色的工具不變**（scratchpad 的 `impl-ui5a/pw/plainstyle.cjs`）：預覽區的四層（舞台外框、舞台區域、內容、內容的第一個子元素）的背景色、背景圖、背景大小與位置、內距、框、圓角、陰影、
  外框線、捲動、class、位置與大小，1280 深色與 390 淺色 × 21 頁（疊在畫面上的 14 個：lyric-fx、text-fx、typewriter、apng-wipe、bg-motion、char-cutin、loading-maker、scene-transition、
  ui-frame、foreground-frame、gif-combiner、music-frame、vhs-frame、geo-bloom；逐個看的 6 個：anime-rig、bg-remover、ccfolia-cropper、map-fx〔範例地圖〕、screenshot-fx〔範例圖〕、
  table-buttons〔按鈕圖〕；元件展示頁）：3,024 個值兩版逐一相同。
- **27 個工具 × 1280／390／360／320 × 深淺色**（scratchpad 的 `impl-ui5a/pw/survey.cjs`，216 次開頁）：沒有橫向捲動、作品都在舞台區域裡、舞台區域都在畫面裡、沒有錯誤；
  Stage 外面以舞台定位、疊在舞台上的元素：沒有（`pw/floats.cjs`，1280／390）。1280／390 × 深淺色的預覽欄和改版前並排看過（截圖用完刪掉）。
- **視覺基準圖**：
  - 只用 `--update-snapshots=all` 跑 27 個工具的 42 個截圖測試（61 張），寫出來和原本不同的 60 張；color-palette-shelf-1280 只差 30 個像素（色票櫃分頁沒有 Stage，頭像的反鋸齒），
    放回原本的；color-palette-shelf-390 逐位元組相同。所以重產 **59 張**（git 只有這 59 張）。
  - 逐張和原本的並排看過（差異的範圍都在預覽欄的舞台裡）：舞台的棋盤格鋪滿 → 工作台＋點格、作品帶陰影、棋盤格與工具的預覽背景只在作品裡、作品小一點（倍率小 1～4 個百分點）；另外：
    lock-screen-1280、-390 頁首多「匯出」（390 在第二行的按鈕列）；token-maker-1280、-390 設定欄收起來的「色彩調整」「參考輪廓」寫「未調整」「關閉」；
    captcha-card-390-touch（格子的元素截圖）326 × 483 → 320 × 475（倍率小一點）；card-print-1280、token-maker-1280 的頁首「已自動儲存（時:分）」是重產當下的時間（這兩個截圖測試沒有固定時間，以前就是雜訊）。
  - 其他基準圖：有 `toHaveScreenshot` 的 188 處（195 個測試）重產後不加旗標全過（2.8 分鐘），沒有寫出新的圖——明寫素色的工具（含 OBS 類、逐個看的 anime-rig、元件展示頁 9 張）都沒變。
- **頁首高度的掃描**（scratchpad 的 `impl-ui5a/pw/headerscan.cjs`，同第四批，對 `d1fa8d9`）：lock-screen × 72 個寬度，頁首高度差 0、沒有新的橫向捲動（捷徑的樣子見 D66）。
- **其他**：`npm run lint`、`npm run typecheck`（兩個 tsconfig）、`npm run build`、根目錄的 `npm test` 通過；vitest 全部 617 個檔（616 passed、1 skipped）、12,192 項通過（11 項本來就 skip）；
  `npm run smoke:pages`（`SMOKE_PORT=9031`）105 頁全過。
- **相似度**（`impl-ui4/scripts/similar.py`，`python3 -I`）：新增與改的程式 45 個檔、21,770 字，和 `kiin-ref/`、`upload/` 的 19 個檔比 30 字以上相同的片段：最高的 `ui-polish-5.spec.ts` 1.5%
  （`.getBoundingClientRect();` 這類 DOM 寫法、照抄第四批 e2e 的模擬樣式），最長 33 字；`web/src` 的檔都是 0%。新的名稱（`StageSurface`、`adjustSummary`、`refSummary`、`summaryCustom`、
  `summaryNoAdjust`、`surface="plain"`、素色、未調整）在原作都沒有；只有字串 `'plain'` 在 dual-atlas.html 出現（一般的英文字）。
- **修正輪（2026-12-14，驗證者低 1、低 2，合併第六批）**：
  - 低 1：27 份規格統一成「預覽的 F 項加註＋自己的 D 項」——collage-letter、icon-maker 補 D 項區塊（D1），captcha-card、social-post 沒有預覽的 F 項，補登記 F57、F146。
  - 低 2：「符合畫面」的倍率重量 27 個（`impl-ui5a/pw/fitall.cjs`，3.5 節的表補上 pair-maker、scenario-text、image-split），寫成實測的範圍；用到 Stage 的工具是 53 個（2.5 節）。
  - 合併工作分支（第六批，`03b3a9d`）：衝突只在文件（PLAN、TODO、這份紀錄）。合併後 lint、typecheck、build、根目錄 `npm test`、smoke（105 頁）通過；vitest 618 個檔（617 passed、1 skipped）、12,197 項通過；e2e ui-polish-3～6、scene-transition、vhs-frame（4 份）、bg-motion、map-fx（2 份）、screenshot-fx、prose-card、floria-veins、lock-screen、token-maker（4 份）、gallery（5 份）25 份 419 項：418 passed、1 failed——vhs-frame-ntsc「390／360／320 寬沒有橫向捲動（新的區塊都打開）」：
    改成 320 寬之後立刻量，頁首的按鈕列還是「圖示＋匯出」、凸出 10 px（每一格取樣：第 0、1 次 330，之後 320）；共用的 `useShortcutFit` 在 resize 之後的下一格才重新量，畫面畫出來之前就換成圖示。工作分支 `03b3a9d` 同樣 8 次失敗 4 次，`d1fa8d9`（vhs-frame 還沒有捷徑）8 次都過——第六批起才有，不是合併造成的。產品不改，這一項與 vhs-frame-ntscrt2 同樣的迴圈改成等兩格再量（兩項各 10 次 20 passed，兩份整份 19 passed）。有 `toHaveScreenshot` 的 195 個測試不加旗標全過，基準圖沒有再變。

### 4.6 第六批

- **頁首的掃描**（scratchpad 的 `impl-ui5b/pw/headerscan6.cjs`，從第四批的 `headerscan.cjs` 改：改版前 `d1fa8d9` 與改版後的建置，深色、減少動態）：
  - 開頁後**先改設定**（設定欄第一個沒選的選項；bg-motion 跳過模式），有膠囊的工具等到「已自動儲存（時:分）」才量；prose-card 另外量窄畫面切到「預覽」的、bg-motion 另外量「圖片切換」。
  - 7 個工具、9 種情況 × 600～1280 每 10 px＋390／360／320（72 個寬度）＝648 次：**頁首高度差 0**、沒有新的橫向捲動、頁首的 `scrollWidth` 沒有比改版前寬、頁首的按鈕沒有跑出畫面。
    每格多記頁首的 `scrollWidth－clientWidth` 與跑出畫面的按鈕數（第四批 loading-maker 320 px 凸出的那種）。
  - 捷徑的樣子：完整 553 次、只有圖示 30 次、不顯示 19 次、沒有捷徑（prose-card 窄畫面的「編輯」）46 次；每個工具的寬度見 3.6 節的表。
  - 另外量了「改了視窗大小、還沒到下一格就同步量」（`impl-ui5b/pw/transient.cjs`，360 → 320 px）：floria-veins、vhs-frame、map-fx、screenshot-fx 和第四批的 geo-bloom、loading-maker 一樣，
    那一刻凸出 10 px，等兩格之後 0（D80）。
- **其他工具的匯出區**（建議用；`impl-ui5b/pw/survey.cjs`＝第四批的 `survey.cjs` 多記頁首有沒有捷徑；改版後的建置、深色、開頁 0.8 秒，匯出區的標題離畫面上緣幾 px，1280 × 800／390 × 844）：
  還沒有捷徑的工具裡，era-map-puzzle（741／837：390 寬只露出 7 px）、captcha-card（688／828：只露出 16 px）最遠；其次 id-ticket（678／800）、handout-maker（666／783）、social-post（678／764），
  1280 寬只露出 100 px 上下的還有 text-fx（703）、gif-combiner（690）、rpg-screenshot（676）、acrylic-goods（675）；lock-screen（760／744）歸第五批。其他工具的匯出區開頁時就在畫面裡（271～625），
  或不在開頁的畫面（別的分頁、對話框、要先放素材、開頁的範本畫面）。
- **e2e**（新的 `tests/e2e/ui-polish-6.spec.ts`，31 項）：
  - 頁首的捷徑 × 8 種情況（7 個工具、bg-motion 兩種模式）：改過設定之後 1280／1024／800／700／640／390／360／320 px 頁首＝改版前的高度（注入樣式模擬改版前，同第四批）、沒有橫向捲動、
    頁首的按鈕都在畫面裡，1280 是完整的；prose-card 窄於 1024 px 時（「編輯」）沒有捷徑。
  - 按了捷徑 × 8 種情況（1280 × 720、減少動態）：名稱「前往匯出區」、字「匯出」、不是實心主色；匯出區的開頭在畫面裡、焦點在匯出區裡（是選項時是選中的那一項）。
  - prose-card 窄畫面：「編輯」時沒有捷徑、「預覽」時有，按了捲到「下載」、焦點在裡面、「匯出 PNG」在底部切換列的上面；回到「編輯」拿掉，寬畫面又出現。
  - map-fx：「進階 3D」分頁時焦點進到 3D 的匯出區；回到「地圖」分頁時進到 2D 的匯出區（看得到的那一個）。
  - 區塊標題的值：map-editor（六角格的地圖；「陰影」收起來「關閉」→ 打開加上陰影 → 「模糊 8・偏移…」→ 模糊改 12 跟著變；`aria-hidden`、描述、名稱 `exact` 找得到；展開時沒有；
    「這張地圖」＝「六角格・平頂」；320 px 標題不截斷、標題列和拿掉 summary 時一樣高）、scenario-timeline（「一張（不分頁）」→ 選 A4 →「A4 自動分頁・N 頁」，N 和說明的頁數相同；格式換 SVG →「A4 自動分頁（SVG 不分頁）」、換回 PNG 又是 N 頁〔修正輪 L2〕；320 px 同上）。
  - StatGrid：room-zip（`room-stats` 是 `dl`、6 格的標籤與數字、1280 一排、390 兩排、範例專案之後數字跟著變）、session-log × 平常／減少動態（`dl` 在「統計」區塊裡、標籤、
    `dd` 的字「40天」「7部」「100h」「4人」、`data-value`；平常時每一格記下的字從 0 往上跑到 40、中間有介於之間的值，減少動態時一開始就是 40；1280 一排、390 兩排）。
  - 改到的 11 個工具 × 1280／390／360／320 × 深淺色：沒有橫向捲動、頁首＝改版前的高度、頁首的按鈕都在畫面裡（prose-card 窄畫面另外切到「預覽」再量一次）；map-editor 先關掉自動打開的「新增地圖」。
  - 第一版的 e2e 抓到兩個測試自己的問題，修了：map-editor 沒有地圖時「新增地圖」對話框一開頁就打開，頁首與標題不在無障礙樹裡（`includeHidden`、先關對話框）；同團玩家的期望值算錯（4 人）。
- **元件**（新的 `tests/components/ui-polish-6.test.tsx`，5 項）：StatGrid、`ImageFxExportArea` 不給新 prop 時的標記（在改版前的程式上錄的快照，改版後逐字相同）；StatGrid 的 `testId`；
  `ImageFxExportArea` 的 `headerShortcut`（頁首出現「前往匯出區」、匯出區 `scroll-mt-16`、標題 `tabindex=-1`）；`headerShortcut={false}` 和不給一樣。
- **改到的 e2e**：floria-veins「390／360／320 沒有橫向捲動」改成每次改寬度之後等兩格再量（D80：捷徑在那一格重新量；改版前不用等，因為頁首沒有要量的東西）。其他工具的 e2e 沒改。
- **找到的問題**：prose-card 窄畫面「預覽」時按捷徑，下載區比畫面矮、底對齊畫面底，「匯出 PNG」躲在底部固定的切換列底下（量到按鈕 791～831、切換列從 779 開始）——下載區加捲動留白（3.6 節），e2e 鎖住。
- **整份 e2e**（改到的 11 個工具的 20 份＋ui-polish-6、ui-polish-4、gallery〔含 g1、g2、g3、obs〕、group-tabs，28 份、508 項）：
  - main 493 項：491 passed、2 failed——session-log 的兩張基準圖（統計區變矮，整頁的高度不同；重產，下一點）。其他工具的截圖在 2% 容許內通過（照派工一樣重產）。
  - serial 15 項（`@serial`，一個一個跑）：15 passed。
  - 之後改了 prose-card 的捲動留白與 ui-polish-6 的兩處（窄畫面的切換列、型別），重建後重跑 ui-polish-6、prose-card、floria-veins 68 項：68 passed。
- **視覺基準圖**（第四批的做法）：
  - 改版前（`d1fa8d9`）的建置與改版後的建置各用 `--update-snapshots=all` 跑全部 195 個截圖測試、逐張比（scratchpad 的 `impl-ui4/scripts/cmp.py`）：232 張裡 192 張逐像素相同。
  - 預期的變化 14 張：prose-card-1280、scene-transition-1280／390、floria-veins-1280／390、vhs-frame-1280／390、map-fx-1280／390、bg-motion-1280、bg-motion-deck-1280／390
    （頁首多「匯出」；差異都在頁首那一列：按鈕與群組分頁列變窄後露出的分頁）、session-log-1280／390（統計區，整頁矮 16／33 px）。floria-veins-390 在改版後那一次因為上面的同步量法失敗沒寫出
    （232 張的比較裡算成相同的那 192 張之一），改測試後重產。逐張放大看過前後。
  - 沒變的：prose-card-390（窄畫面在「編輯」，沒有捷徑）、bg-motion-390（390 px 捷徑不顯示）、map-editor 3 張（收合的區塊不在截圖的畫面裡）、scenario-timeline 2 張（匯出分頁不在畫面裡）、
    room-zip 2 張（場景頁）。
  - 雜訊 27 張：頁首「已自動儲存（時:分）」的時間 5 張（bg-remover、card-print、char-cutin、fantasy-gen、token-maker 的 1280）、bg-motion-390 的動態縮圖（bg-motion-1280 的縮圖也有，另外是頁首）、
    首頁 2 張的字（反鋸齒，最多 74）、捲軸與反鋸齒 19 張（character-editor-1280／390、coc-sheet、color-palette-card、color-palette-shelf-390、family-tree、floor-plan-390、floor-plan-tpl-wild、
    gif-combiner、id-ticket、loading-maker、scenario-cards-390、scenario-timeline-1280、scratch-card-390、speech-bubble、status-bar、text-fx、ui-frame、variant-manager；差 ≤ 5，
    character-editor-390 一個像素差 47）。改版前的建置重產一次和提交的基準圖比，也有同一類的差（28 張）。**預期以外的變化：0 張**。
  - 只用 `--update-snapshots=all` 跑那 14 張的 12 個截圖測試，重產 14 張（git 只有這 14 張；和提交的比，差異都在頁首那一列，session-log 是整頁高度）；不加旗標跑全部 195 個截圖測試：195 passed。
- **相似度**（`impl-ui4/scripts/similar.py`）：新增與改的程式 23 個檔、31,807 字，和 KIIN 的 19 個 HTML／JS／CSS／TXT／SVG（`up-1213/kiin-ref/`、`up-1213/upload/`）比 30 字以上相同的片段：
  每個檔 ≤ 0.9%（e2e 注入的 CSS 與 `document.createElement('style')` 這類寫法），最長 35 字；工具的程式、共用層、元件測試都是 0。新的字串（「模糊 N・偏移 X, Y」「A4 自動分頁・N 頁」）是本站自己寫的。
- **其他**：`npm run lint`、`npm run typecheck`（兩個 tsconfig）、`npm run build`、`npm run smoke:pages`（105 頁，SMOKE_PORT=9045）、根目錄的 `npm test` 通過。vitest 全部：618 個檔（617 passed、1 skipped）、12,206 項（12,195 passed、11 項本來就 skip）。

**修正輪（2026-12-14，驗證者 L2、L3）**

- **L2**：scenario-timeline 的「分頁（PNG）」在 A4＋格式 SVG 時收起來寫「A4 自動分頁・N 頁」，展開時的說明卻是「SVG 不分頁。」——SVG 時改寫「A4 自動分頁（SVG 不分頁）」
  （`S.exPagingSummary` 多一個 SVG 的參數，看 `ex.format`，和說明同一個條件）。ui-polish-6 的 scenario-timeline 那一項加：換 SVG 時是這句、展開時說明有「SVG 不分頁。」、換回 PNG 又是 N 頁。
  規格 D70、D82、3.6 節跟著改。
- **L3**：頁首捷徑的斷點會依「改了哪個設定」差幾十 px（膠囊的寬度跟著變；驗證者在 floria-veins 改最後一個選項時，不顯示 780～800 px、只有圖示 810～840 px）。3.6 節的表、D80、
  6 份規格的 D 項（prose-card D27、floria-veins D17、vhs-frame D60、map-fx D32、screenshot-fx D33、bg-motion D12）註明數字是「開頁後改第一個設定」時量的；DESIGN.md 的 ToolHeader 一列也寫。
  頁首高度差 0 不變。
- **跑過的**：`npm run lint`、`npm run typecheck`；scenario-timeline 的 vitest 7 個檔 196 項；e2e 的 scenario-timeline 5 份＋ui-polish-6：main 82 passed、serial 1 passed；
  scenario-timeline 的基準圖沒變（收合的區塊不在截圖的畫面裡，git 沒有改到基準圖）；根目錄的 `npm test` 通過。

### 4.7 第七批（逐個看的 4 個改成工作台）

- **e2e**（`tests/e2e/ui-polish-7.spec.ts`，新，17 項）：
  - 深淺色 × 5 個案例（bg-remover、line-boil、variant-manager、ccfolia-cropper 依角色高度、臉部對齊；放了圖之後）1280 × 800：舞台區域是工作台（`tk-desk`）、作品有 `data-stage-sheet` 與兩層陰影、
    四周 24 px（ccfolia-cropper 上下 12 px）、作品在舞台區域裡、疊在作品上的元素（畫布、筆刷層、固定範圍、`<img>`、裁切框的那一層、導引、操作層）都在作品的範圍裡、
    預覽背景鋪在作品上（`checker`），換黑之後只有作品變黑、舞台區域照舊是工作台；沒有橫向捲動、沒有錯誤。
  - 390／360／320 × 深淺色：5 個案例沒有橫向捲動、工作台四周 16 px、舞台區域在畫面裡、作品沒被裁掉、疊在作品上的元素在作品裡、沒有錯誤。
  - 維持素色的 anime-rig、table-buttons（按鈕圖）、map-fx（範例地圖）、screenshot-fx（範例圖）：不是工作台、`p-3`、內容沒有陰影。
  - 改版前的建置上跑（`E2E_PORT` 指到 `35cd124` 的建置）深色的 9 項：查工作台的 8 項都失敗、素色那一項通過——這份測試抓得到這一批的改變。
  - 第一版的錯：line-boil 的範例圖要等作業圖分析完才有預覽，機器忙時超過 5 秒（和 bg-remover 的整份 e2e 一起跑時 2 項逾時）；改成等 30 秒（line-boil 自己的 e2e 也是等 30 秒）。
- **改到的 e2e**（3.7 第 5 點）：bg-remover「F41」（查背景圖的元素改成作品）、ui-polish-5（素色清單拿掉 2 個）。
- **4 個工具的整份 e2e＋ui-polish-3、5、7**（bg-remover、line-boil、variant-manager、ccfolia-cropper、ccfolia-cropper-face 與 3 份，160 項）：
  - 第一輪：155 passed、3 failed、2 skipped（真模型的兩項，沒設 `BG_REMOVER_MODEL` 本來就略過）——bg-remover「F41」（上一點，改了測試）、ui-polish-7 的 line-boil 兩項（上上一點）。
  - 改完重跑（ui-polish-7 整份 17 項＋F41）：18 passed。
  - 最後一輪（全部改完、重新建置）：158 passed、2 skipped（同上的真模型兩項），沒有失敗、沒有重跑。
- **元件展示頁**（gallery、g1、g2、g3、obs，5 份）：41 passed。
- **視覺基準圖**：
  - 只用 `--update-snapshots=all` 跑 5 份 spec 的「視覺回歸」（10 項），10 張都寫出新的圖。逐張和原本的並排看，用瀏覽器逐像素比（scratchpad 的 `impl-ui7/pw/snapdiff.cjs`）：
    變化都在預覽那一塊（1280 寬從 x = 433 的預覽欄起；390 寬只有預覽那一段），棋盤格鋪滿 → 工作台＋點格、作品帶陰影、棋盤格只在作品裡：

| 基準圖 | 不同的像素 | 範圍（x0, y0 – x1, y1） | 變了什麼 |
|---|---|---|---|
| bg-remover-1280 | 11.61% | 433, 72 – 1263, 806＋頁首 201 px | 預覽；範例圖小一點（97.9% → 92.9% 的同類）；頁首「已自動儲存（時:分）」是重產當下的時間（這個截圖測試沒有固定時間，以前就是雜訊）；右欄縮圖 17 px 差 ≤ 2（反鋸齒） |
| bg-remover-390 | 7.54% | 13, 550 – 376, 1034 | 預覽；範例圖小一點 |
| line-boil-1280 | 8.44% | 433, 82 – 1262, 648 | 預覽（這個工具的預覽欄寬到 1262）；作品小一點 |
| line-boil-390 | 2.63% | 13, 142 – 376, 532 | 預覽 |
| variant-manager-1280 | 25.48% | 433, 293 – 1262, 706 | 預覽；160 × 260 的圖照舊 100%，四周從棋盤格變成桌面（佔的面積大，比例高） |
| variant-manager-390 | 14.14% | 13, 349 – 376, 737 | 預覽 |
| ccfolia-cropper-1280 | 10.53% | 433, 109 – 926, 836 | 預覽；倍率不變（上下 12 px），裁切框、標籤、框外變暗的位置不變，圖外從棋盤格變成桌面 |
| ccfolia-cropper-390 | 12.38% | 13, 327 – 376, 833 | 預覽；作品小一點 |
| ccfolia-cropper-face-1280 | 5.30% | 433, 109 – 926, 602 | 預覽；倍率不變（100%），框、導引、字的位置不變，留白外從棋盤格變成桌面 |
| ccfolia-cropper-face-390 | 3.12% | 13, 327 – 376, 690 | 預覽；作品小一點 |

  - 其他基準圖：有 `toHaveScreenshot` 的 188 處（195 個測試）不加旗標全過（2.9 分鐘），沒有寫出新的圖（git 只有這 10 張）——維持素色的工具（含 anime-rig、table-buttons、OBS 類、元件展示頁）都沒變。
- **座標與輸出**（scratchpad 的 `impl-ui7/pw/seq.cjs`）：5.7 節。
- **維持素色的工具不變**（scratchpad 的 `impl-ui7/pw/plaincmp.cjs`）：anime-rig、table-buttons（按鈕圖）、map-fx（範例地圖）、screenshot-fx（範例圖）、vhs-frame、loading-maker 6 個工具
  （另外 cutin，開頁沒有舞台），1280 深色與 390 淺色：**整頁每一個元素**的 26 個計算樣式（背景、內距、框、圓角、陰影、外框線、捲動、顏色、字、透明度、transform、寬高…）、class 與位置大小，
  和 `35cd124` 逐元素比：14 個情況、共 9,580 個元素、277,820 個值，全部相同（自動儲存的膠囊不比、blob 網址只比前綴）。
- **4 個工具 × 1280／390／360／320 × 深淺色**：ui-polish-7（上面）；1280／390 × 深淺色的預覽和改版前並排看過（3.7 節）。
- **其他**：`npm run lint`、`npm run typecheck`（兩個 tsconfig）、`npm run build`、根目錄的 `npm test` 通過；vitest 全部 618 個檔（617 passed、1 skipped）、12,197 項通過（11 項本來就 skip）；`npm run smoke:pages`（`SMOKE_PORT=9030`）105 頁全過。
- **相似度**（`impl-ui4/scripts/similar.py`，`python3 -I`）：新增與改的程式 4 個檔、10,797 字，和 `kiin-ref/`、`upload/` 的 19 個檔比 30 字以上相同的片段：最高 `ui-polish-7.spec.ts` 1.6%
  （`for (let x = 0; x < w; x++) {`、`overlays: [` 前後的縮排這類一般寫法），最長 40 字；`web/src` 的檔是 0%。新的名稱（`stageOf`、`figurePng`、`xl:py-3`）在原作都沒有。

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

### 5.2 第二批

改的都是介面（token、class、元件的標記、頁首的捲動），store、專案檔格式、localStorage 的鍵與值、匯出的程式都沒動。改版前（`3b2bd91`）與改版後的建置各開一次，預設內容、按同一個按鈕：

| 工具 | 輸出 | 深色 | 第一次造訪淺色 |
|---|---|---|---|
| id-ticket（分段選擇 19 處） | PNG（184,944 bytes） | 逐位元組相同 | 逐位元組相同 |
| vhs-frame（分段選擇 17 處） | PNG（2,070,548 bytes） | 逐位元組相同 | 逐位元組相同 |
| coc-sheet（ItemListEditor 的「編輯中」） | PNG（505,473 bytes） | 逐位元組相同 | 逐位元組相同 |
| 元件展示頁的示範動畫（ExportPanel 的標題與「格式」） | APNG（1,070,192 bytes） | 逐位元組相同 | — |
| 元件展示頁（ProjectMenu 的膠囊） | 專案檔 JSON | 拿掉 `savedAt` 類時間後相同 | — |
| id-ticket、vhs-frame | 專案檔 ZIP | 解開後 `project.json` 拿掉時間相同（ZIP 本身只差時間） | — |

建置產物會變的：共用的 CSS（新 token、新 class、`tk-bold-reserve`）、`@/ui` 的區塊（Segmented、Section、AnchorPicker、AnchorGrid、Button、ItemListEditor、ExportPanel、TextOutputPanel、PostEditor、
ProjectMenu、GroupTabs、Eyebrow）、元件展示頁、height-board。

**主控追加：工具自己寫的切換鈕**——改之前（`5d6ca40`）與改之後的建置，預設內容：house-rules 的 PNG（394,515 bytes）、vhs-frame、room-layout、id-ticket 的 PNG 逐位元組相同
（後三個也和 `3b2bd91` 相同）；house-rules 的專案檔 JSON、captcha-card 的專案檔 ZIP 拿掉時間後相同。改的都是按鈕的 class 與 `aria-pressed`，store、匯出的程式沒動。

### 5.3 第三批

工作台與陰影只在介面上（CSS 的 class 與一個不接指標的元素）；store、專案檔格式、匯出的程式都沒動。room-layout 的畫面設定多了一個值 `'ui'`，
只存在 `…:preview`（不列入專案檔、不影響匯出）。改版前（`41dd3c0`，`git archive` 解到 scratchpad 建置）與改版後的建置各開一次，預設內容、照同樣的步驟下載
（scratchpad 的 `impl-ui3/pw/exports.cjs`：固定 `Date` 與 `Math.random`）：

| 工具 | 輸出 | 改版前深色 vs 改版後深色 | 改版前深色 vs 改版後第一次造訪淺色 |
|---|---|---|---|
| handout-maker | PNG（匯出區，88,481 bytes） | 逐位元組相同 | 逐位元組相同 |
| handout-maker | 專案檔 ZIP（819 bytes） | 逐位元組相同 | 逐位元組相同 |
| room-layout | PNG（360,204 bytes） | 逐位元組相同 | 逐位元組相同 |
| room-layout | 專案檔 ZIP（5,373 bytes） | 逐位元組相同 | 逐位元組相同 |
| room-layout | 房間 ZIP（約 108 KB，14 個檔） | 解開後 13 個檔逐位元組相同，只差 `.token`（照本站慣例是亂數，`zipExport.ts` 的說明） | 同左 |
| world-map | 公開用 PNG、GM 用 PNG（各 770,229 bytes） | 逐位元組相同 | 逐位元組相同 |
| world-map | 專案檔 JSON（28,628 bytes） | 只差 19 個 id（`crypto` 產生的，不是 `Math.random`）與引用它們的地方 | 同左 |

改版前的建置自己跑兩次，差異也是同樣的 `.token` 與 id。

建置產物會變的：共用的 CSS（3 個 token、`tk-desk`、`tk-sheet`、高對比與強制色彩的規則）、`@/ui` 的 Stage、`PanZoomViewport` 的區塊、handout-maker、room-layout、world-map、元件展示頁。

### 5.4 第四批

改的是介面（元件、頁首的按鈕、開頁畫面），store、專案檔格式、匯出的程式沒動；era 多一個匯出格式（同一份 GM 台本）。改版前（`41dd3c0`）與改版後的建置各開一次（深色、減少動態、開頁畫面先記成已經開始），
預設內容、按同一個按鈕下載（scratchpad 的 `impl-ui4/pw/exports.cjs`）：

| 工具 | 輸出 | 結果 |
|---|---|---|
| vhs-frame | PNG（2,070,548 bytes） | 逐位元組相同 |
| character-select | APNG 50%（3,454,715 bytes） | 逐位元組相同 |
| era-map-puzzle | A、B 的地圖 PNG（373,285、366,556 bytes）、GM 台本 TXT（「GM 台本」區塊，2,430 bytes） | 逐位元組相同；匯出區的「GM 台本（TXT）」和區塊下載的逐位元組相同（e2e） |
| era-map-puzzle | GM 整組 ZIP（11 個檔） | 4 張 PNG、GM 台本、說明.txt 逐位元組相同；ZIP 的檔案時間、玩家 HTML 與 CCFOLIA 房間 ZIP 裡每次匯出都不同的 id 與時間（同一個建置匯出兩次也不同）；對照頁拿掉那個 id 後只差 1 個區域變數的名字（下面） |
| magic-circle | PNG（521,440 bytes） | 逐位元組相同 |
| magic-circle | 專案檔 JSON | 拿掉 `savedAt` 與元素的 `id`（範本每次產生新的亂數 id，同一個建置也不同）後相同 |
| geo-bloom | PNG、SVG（種子都換成 `ui4`） | 逐位元組相同 |
| geo-bloom | 專案檔 JSON | 拿掉 `savedAt` 後相同 |
| loading-maker | APNG（2,148,238 bytes） | 逐位元組相同 |
| cross-section、world-map | PNG（1,256,151、770,229 bytes） | 逐位元組相同 |
| obs-tachie | 專案檔 JSON | 拿掉 `savedAt` 後相同 |
| plot-deck | 專案檔 JSON | 拿掉 `savedAt` 與劇本的 `id`、`created`、`updated`（同一個建置也不同）後相同 |

- **era 的 HTML 裡的程式**：玩家 HTML、對照頁把函式的原文放進去（`fn.toString()`，`playerHtml.ts`），放的是建置壓縮過的程式；era 的程式改了（加 `exportScript`、分頁拿掉圖示），
  壓縮器替這一個區塊的區域變數取的短名字就跟著換（`So` → `vo` 這類，一對一的改名）。程式的內容相同；這是任何改到 era 的版本都會有的（和這一批的元件無關）。
- **localStorage 的鍵**：10 個工具做完上面的步驟後的鍵和改版前相同；新的只有用到開頁畫面的 `trpg-toolkit:start:magic-circle`、`trpg-toolkit:start:geo-bloom`（D45；上面的比較兩邊都先寫了它）。
  era 的 `…:view` 只有選了「GM 台本（TXT）」才會存 `exportFormat: "script"`。
- 元件展示頁的「匯出」示範、world-map 的統計小格：畫面相同（4.4 節的基準圖）。

建置產物會變的：共用的 CSS（新的 class）、`@/ui` 的區塊（Section、Tabs、Stepper、ExportPanel、ToolHeader、UiProvider、ProjectMenu，新的 StepNumber、StatGrid、TemplateStart、exportShortcut）、
`@/core/storage`（startScreen）、試用的 8 個工具、元件展示頁。

### 5.5 第五批（工作台推廣）

改的是介面（Stage 的預設、明寫 `plain`、card-print 的畫布 class、頁首的捷徑、區塊標題的值）；store、專案檔格式、localStorage 的鍵與值、匯出的程式都沒動。
改版前（`d1fa8d9`，`git archive` 解到 scratchpad 建置）與改版後的建置各開一次，深色、減少動態、固定 `Date` 與 `Math.random`，預設內容、按同一個按鈕下載
（scratchpad 的 `impl-ui5a/pw/exports.cjs`）：

| 工具 | 輸出 | 結果 |
|---|---|---|
| lock-screen | PNG（手機畫面，886,123 bytes）、專案檔 ZIP（627 bytes） | 逐位元組相同 |
| qr-maker | PNG（3,970 bytes） | 逐位元組相同 |
| skill-card | PNG（489,531 bytes） | 逐位元組相同 |
| social-post | PNG（1,348,148 bytes） | 逐位元組相同 |
| captcha-card | GIF（預設格式，189,372 bytes） | 逐位元組相同 |
| id-ticket | PNG（184,944 bytes） | 逐位元組相同 |
| character-select | APNG 50%（3,454,715 bytes） | 逐位元組相同 |
| review-grid | PNG（112,195 bytes） | 逐位元組相同 |
| char-chart | PNG（四象限，41,563 bytes） | 逐位元組相同 |
| polaroid | PNG（114,872 bytes） | 逐位元組相同 |
| icon-maker | PNG（65,809 bytes） | 逐位元組相同 |
| crossword | PNG（題目，317,558 bytes） | 逐位元組相同 |
| battlemap | PNG（356,233 bytes） | 逐位元組相同 |
| grid-maker | PNG（61,492 bytes）、專案檔 JSON（1,130 bytes） | 逐位元組相同 |
| range-ruler | PNG（39,582 bytes） | 逐位元組相同 |
| collage-letter | PNG（230,355 bytes） | 逐位元組相同 |

16 個工具 18 個檔都逐位元組相同；做完這些步驟後的 localStorage 的鍵 16 個工具都和改版前相同（token-maker 的區塊標題的值、lock-screen 的捷徑沒有新的鍵）。
ai-fail、rank-chart、token-maker 開頁沒有可以匯出的內容（要先放照片、圖），沒有比；card-print 的 PDF 有建立時間。

建置產物會變的：`@/ui` 的 Stage、ImageFxPreview、`@/ui/imagefx` 的區塊，27 個工具（預覽的 class）、明寫 `plain` 的工具（多一個屬性）、lock-screen、token-maker、元件展示頁。

### 5.6 第六批

改的是介面（頁首的按鈕、區塊標題的字、統計小格的樣子），store、專案檔格式、匯出的程式沒動。改版前（`d1fa8d9`）與改版後的建置各開一次（深色、減少動態、固定時區、`Math.random` 固定成同一個序列），
同樣的步驟下載（scratchpad 的 `impl-ui5b/pw/exports6.cjs`，比對 `impl-ui5b/cmp_exports.py`）：

| 工具 | 輸出 | 結果 |
|---|---|---|
| prose-card | PNG（預設的範例，1,227,472 bytes）、專案檔 ZIP | PNG 逐位元組相同；ZIP 裡的 `project.json` 拿掉存檔時間後相同（ZIP 的檔案時間不同） |
| scene-transition | APNG（88,588 bytes） | 逐位元組相同 |
| floria-veins | PNG（27,717 bytes）、專案檔 JSON | PNG 逐位元組相同；JSON 拿掉存檔時間後相同 |
| vhs-frame | PNG（2,070,548 bytes）、專案檔 ZIP | PNG 逐位元組相同；`project.json` 拿掉存檔時間後相同 |
| map-fx、screenshot-fx | 示範演出的專案檔 ZIP、PNG | ZIP 裡的圖逐位元組相同；`project.json` 拿掉存檔時間、把演出框的 id（跟著時間，`fmxn1…`）換成依序的代號後相同。示範演出的 PNG 不同：迷霧與毛邊依框的 id 決定（同一個建置做兩次也不同，e2e 的基準圖也因此固定 id）；兩邊**開同一個專案檔**（改版前存的）再匯出的 PNG 逐位元組相同（453,139、414,985 bytes） |
| bg-motion「動態效果」 | 放同一張圖（320 × 180）、APNG（39,298 bytes） | 逐位元組相同 |
| bg-motion「圖片切換」 | 專案檔 ZIP | `project.json` 拿掉存檔時間後相同 |
| scenario-timeline | 範例的 PNG（88,274 bytes）、專案檔 JSON | PNG 逐位元組相同；JSON 拿掉存檔時間後相同 |
| room-zip | 範例專案的房間 ZIP（8 個檔） | 6 張圖逐位元組相同；`__data.json` 把 id（跟著時間）換成依序的代號後相同；`.token` 每次匯出都不同（同一個建置也不同） |
| session-log | 放 12 筆紀錄，四種文字輸出、統計的終值（`data-value`） | 逐字相同 |
| map-editor | 新的地圖、打開作圖的陰影、畫一個矩形、存檔後的地圖資料（`engine.serialize()`） | 逐位元組相同 |

- **localStorage 的鍵**：14 個情況（上表，加上兩邊開同一個專案檔的 map-fx、screenshot-fx）做完之後的鍵都和改版前相同，沒有新的鍵（prose-card、vhs-frame 沒改過作業，沒有寫進去）。
  內容：map-fx、screenshot-fx、room-zip（示範與範例）拿掉存檔時間、把跟著時間的 id 換成代號後相同，其他逐字相同。
  map-editor 的區塊開合（`trpg-toolkit:section:map-editor:shadow`）照舊。
- 頁首的捷徑、區塊標題的值、統計小格不存任何東西。

建置產物會變的：共用的 CSS（`max-lg:scroll-mb-20`）、`@/ui` 的 `ImageFxExport`、`StatGrid`，改到的 11 個工具。

### 5.7 第七批

改的是介面（4 個工具的 Stage 用預設的工作台、ccfolia-cropper 的舞台內距）；store、專案檔格式、localStorage 的鍵與值、匯出的程式都沒動。
改版前（`35cd124` 的建置）與改版後的建置各開一次，深色、減少動態、固定 `Date` 與 `Math.random`，1280 × 800 與 390 × 844，同一串操作——位置都用作品（畫布、筆刷層、裁切框、操作層）的
比例座標換成螢幕座標，每一點先確定最上層的元素在作品上（scratchpad 的 `impl-ui7/pw/seq.cjs`，結果 `impl-ui7/seq3.json`）：

| 工具 | 操作 | 結果 |
|---|---|---|
| bg-remover | 純色背景＋範例圖；擦掉 1 筆（3 點）、補回 1 筆、同色擦掉停在作品上一點（「會擦掉 34,040 個像素」）再點一下、滾輪放大兩格（121%）、移動畫面拖 (40, 30) 之後再擦 1 筆；匯出遮罩與去背圖 | 遮罩 PNG（15,345 bytes）、去背圖 PNG（24,970 bytes）逐位元組相同；localStorage（4 筆的點、設定）逐字相同 |
| ccfolia-cropper（依角色高度） | 600 × 900 的立繪；拖框（作品寬的 10%，同時往下 5%）、滾輪兩格、在舞台的 (12, 12) 拖曳平移 (50, 30)、再拖框（−5%）、Shift＋→、←、R；下載這張 | 框的位置 117 → 177 → 147 → 156、倍率 121%、平移 (50, 30) 兩版相同；下載的 PNG（10,019 bytes）逐位元組相同；localStorage 相同 |
| ccfolia-cropper（臉部對齊） | 頭像；拖圖、以游標為中心滾一格、C、關掉「以游標為中心」再滾三格、再拖、Ctrl＋滾輪、Shift＋←、↓、＋、標出臉的位置（點頭頂、下巴）、下載；再 C、Shift＋←、Shift＋↑、＋ ×2、]、下載 | 1280 × 800（兩版倍率都是 100%）：每一步的位置（`data-view`，完整精度）與兩個下載（11,320、10,583 bytes）逐位元組相同。390 × 844（倍率 82.9% → 81.0%）：只用鍵盤的那個下載逐位元組相同；用指標的步驟位置差 ≤ 3 × 10⁻⁵ 原圖 px（瀏覽器的指標座標是單精度，作品在兩版的螢幕位置不同、捨入不同；換成螢幕約 10⁻⁵ px），之後的下載因此不同（11,304 → 11,309 bytes）。以游標為中心的滾輪：滾輪事件的座標是整數 px（Chromium），兩版的游標換成比例座標差不到 1 px，所以查的是「游標下的那一點（原圖座標）滾動前後不動」，兩版都成立 |
| line-boil | 範例圖；在預覽上塗 1 筆、擦 1 筆；第 2 張、.、, ×2、洋蔥皮；匯出 GIF、APNG | 存的筆畫、遮罩與每一張的雜湊、畫布的像素（第 1、2、3 張、洋蔥皮）兩版相同；GIF（67,113 bytes）、APNG（266,170 bytes）逐位元組相同；localStorage 相同。播放（不減少動態）：1.5 秒內三張輪流、暫停停在那一張、. , 逐張，兩版相同（`pw/play.cjs`） |
| variant-manager | 3 張圖、主名稱與 3 個差分名；點第 2 列、↓、拖曳排序（第 3 張到第 1 張前）、預覽背景換黑白透明；匯出 ZIP | 選取的圖、差分名、輸出檔名、清單的順序、聊天面板兩版相同；ZIP（47,133 bytes）逐位元組相同。預覽背景：素色時鋪在舞台區域，工作台時鋪在作品上（`data-stage-background`，預期的差異） |

- 每一個操作點兩版都在作品上（`elementFromPoint` 落在畫布、筆刷層、裁切框、操作層），主控台沒有錯誤。
- 只有跟著工作台變的值不同：「符合畫面」的倍率（3.7 第 4 點）、variant-manager 的 `data-zoom`。

建置產物會變的：4 個工具（Stage 少一個屬性；ccfolia-cropper 多一個 class）、共用的 CSS（多一條 `xl:py-3`）。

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

### 6.2 第二批（2026-12-13）

獨立驗證者，兩輪：
- **第一輪**：受測 `6ecf72b`，對照 `3b2bd91`。沒有高，中 1、低 2。
- **第二輪**：修正輪 `722181d`（程式與測試）、`5e96d9b`（基準圖）、`addaac5`（文件）的針對性重查，全部通過，沒有新的中度以上問題。

腳本在 `up-1213/verify-ui2/`。

| 項目 | 結果 | 方法與證據 | 備註 |
|---|---|---|---|
| 視覺基準圖一次重產 | ✅ 通過 | 驗證者用 `3b2bd91` 重產兩份（量雜訊，兩份之間 29 張不同：動態縮圖、頁首時間、捲軸）、受測建置重產一份，逐張分類 224 張：5 張和改版前逐像素相同，219 張有變。154 張變高 1～37 px（區塊標題每個約 +2 px），沒有變矮，寬度都一樣。1,532 個真正不同的區域都歸到頁首、選取樣子、區塊標題這幾類，**預期以外的 0 個**。另外用計算樣式逐元素比對 311 個狀態，變了屬性的元素都在預期的類別。不加旗標 190 項全過。修正輪只更新 scenario-cards-1280、-390 兩張（只有類型切換與「全部」的樣子），其餘 222 張 git 內容相同。 | 修正輪 `5e96d9b` |
| 1 分段選擇與九宮格的選取中 | ✅ 通過 | 主色字對 `--surface-raised`：深色 5.63、淺色 6.72；框對軌道 6.53／5.75；沒選的灰字對軌道 6.35／6.14；焦點框 2 px 外推 2 px，和 1 px 的選取框分得出來。第一輪 AnchorGrid 沒有在瀏覽器量到，第二輪補量：obs-tachie 的 AnchorGrid 點對底 5.63／6.72，方向鍵移動正確。軌道寬 0.2～2.34 px、換選取時選項最多移 0.27 px（粗體佔位，L2），說明已改成實際的情形。 | 修正輪 `addaac5` |
| 2 切換鈕（`pressed`、`pressedLook`、`PRESSED_CLASS`） | ✅ 通過 | 全站 `aria-pressed=true` 卻是實心主色的：改版前 55 個，改版後 0 個；分段選擇是實心主色的從 1,134 個降到 368 個（剩下的全是開關與勾選框，不改）。34 個工具實際點 `aria-pressed` 與 `aria-expanded`，都正確切換。淡主色底上的字深色 ≥ 4.85、淺色 ≥ 5.01。第二輪補量 relation-chart 連線總表的排序鍵、map-editor 光源模式的燈色、room-zip 篩選，都正確。維持實心的主要動作，驗證者逐一讀過理由，都合理。 | map-editor「選到已放的光源再改顏色」沒有操作，面板的同一組按鈕有量到 |
| 3 有顏色意思的選取（D21） | ✅ 通過 | house-rules ○×※：深色綠 7.19、灰 5.47、主色 5.63；淺色 5.87、7.17、6.72。scenario-cards 第一輪用類型色的淡底，淺色探索地點 4.33、HO2 4.24（L1）；修正後改成浮起的按鈕，12 個類型的字對底深色 5.44～8.14、淺色 5.29～6.74，框對面板 ≥ 5.29。卡片上的類型切換是新增卡片後實際量的，數字相同。 | 修正輪 `722181d` |
| 4 區塊標題與小標 | ✅ 通過 | 90 頁的 Section 標題、54 頁的 ExportPanel 與 TextOutputPanel 標題都是 14 px、700；欄位標籤 13 px、500。`Eyebrow` 只放在元件展示頁（12 px、600、字距 0.96 px、主色）。 | |
| 5 群組分頁開頁的對齊 | ✅ 通過 | 103 個有分頁的工具頁：左端淡出範圍裡露出半個字的，改版前在 1280／390／1024 寬分別是 50／75／70 頁，改版後都是 0（驗證者自己寫的探測）。修正輪的量測會暫時改變頁首寬度，捲動位置要放回去：開頁後 resize 9 次，34 個工具的 306 次探測都沒有半個字；使用者自己捲過之後，20 個工具都沒有被捲回去。 | 例外：floria-veins 在 1024 寬時目前的分頁比可見寬度還寬（D18 已說明） |
| 6 自動儲存的膠囊與頁首高度 | ✅ 通過 | 第一輪 640～720 px 時頁首多一行（M1：640 寬 40 個工具、680 寬 3 個、720 寬 1 個，83 → 113 px）。修正後改成量過頁首再決定用膠囊或一行字。重查時 78 個有膠囊的工具，600→1280→600 連續 resize 各 194 步，每一步的頁首高度都和改版前相同（差異 0），沒有錯誤。連續拖動停下後不會來回切換；狀態文字變長或變短時會重選。四種點的顏色都在瀏覽器觸發過：琥珀是讓 `setItem` 丟出錯誤、主色是讀取專案檔中。 | 修正輪 `722181d`；極快速 resize（每 16 ms）時 status-bar 約 1% 的格可能多一格較高的頁首，是取樣的近似，沒有肉眼可見的閃爍 |
| 輸出不變 | ✅ 通過 | 凍結 `Date` 與 `Math.random`。status-bar、message-box、polaroid、icon-maker、color-palette 的匯出逐位元組相同；house-rules、scenario-cards、status-bar、handout-maker、coc-sheet 的專案檔正規化後相同；localStorage 的鍵不變，沒選過主題時不寫。 | |
| 全站 | ✅ 通過 | 105 頁 × 1280／390／360／320 × 深淺，840 次載入沒有橫向捲動、沒有錯誤；分段選擇的 7,652 個選項都在軌道內；被截斷的元素改版前後都是 434 個；smoke 104 頁。 | |
| 測試 | ✅ 通過 | vitest 全部 607 檔 12,023 項；改到的 31 份 e2e 657 項通過；修正輪的 ui-polish-2（加 12 項頁首高度的檢查）、group-tabs、scenario-cards 與 5 份工具 e2e 147 項通過；lint、typecheck、根目錄 `npm test`。 | 負載下不穩的兩項見 7.2 |
| 授權 | ✅ 通過 | 新增的程式約 21.8 KB，和 KIIN 的 19 個檔比，30 字以上相同的片段最長 47 字，都是一般的 CSS 與 JS 寫法；新的名稱在原作都沒有。 | |

### 6.3 第三批（2026-12-14）

獨立驗證者，兩輪：
- **第一輪**：受測 `fd985bd`（程式 `d96fe65`、基準圖 `bba2a90`、文件 `fd985bd`），對照 `41dd3c0`。高 0、中 0、低 4。
- **第二輪**：修正輪 `bdf8650` 的針對性重查，通過，沒有新問題。

腳本在 `up-1213/verify-ui3/`。

| 項目 | 結果 | 方法與證據 | 備註 |
|---|---|---|---|
| 沒給 `surface` 的工具不變 | ✅ 通過 | 193 個截圖測試不加旗標全過。git 上只動了 6 張基準圖：handout-maker、world-map 各重產 2 張，元件展示頁新增 2 張。另外比了 32 個沒試用的工具 × 深淺，預覽區與上下 6 層元素的背景、框、陰影、內距、尺寸、位置都沒有差異。這 32 個包含 PanZoomViewport 的 era-map-puzzle、floria-veins、magic-circle、tile-map、height-board，OBS 類 7 個，以及有透明背景的工具。 | |
| token 與對比 | ✅ 通過 | 點格對桌面：深色 1.37、淺色 1.39，像素實測相同。深色的作品邊靠貼近的外圈（對桌面 1.37），大陰影只有約 1.1。桌上的字 15.55／14.09、灰字 7.57／5.88。高對比時點格透明，作品邊改用 `--border-strong`（3.96／3.04）；強制色彩時沒有點也沒有陰影，作品是 1 px 外框；減少動態時沒有動畫。tokens 測試補了 7 項。 | |
| Stage `surface="desk"` | ✅ 通過 | 棋盤格與五種背景都只鋪在作品上；作品沒有框線，只有陰影。放大後可以捲動，留白 24／16 px；「符合畫面」時作品在預覽區內。390／360／320 寬沒有橫向捲動。 | |
| room-layout | ✅ 通過 | 5 種舊的工作台底色 × 深淺：存好的設定在兩版的畫布逐像素相同。11 步操作（選取、拖曳吸附、復原、縮放、平移、框選、方向鍵）在三種狀態下座標逐步相同。舊專案檔開起來相同。從別的底色換回「跟著介面」時陰影貼齊，修正輪加了 e2e。 | 低 4 見 7.3 |
| handout-maker | ✅ 通過 | 15 張範例卡 × 1280／390／320 × 深淺，共 126 筆：留白 ≥ 8 px、沒有框、有陰影、沒有橫向捲動。倍率從 98% 變 93%，是工作台留白的代價。 | |
| world-map | ✅ 通過 | 外框用 `tk-desk`、作品底下放 `tk-sheet`，套用完整。畫、縮放、平移、小地圖的同一個序列，兩版的視角與地形 hash 相同；陰影對畫布 ≤ 0.7 px。修正輪重查 17 步 × DPR 1／2（同倍率改地圖大小、復原重做、新的空白、resize、切分頁回來、載入範本），陰影對預期座標 ≤ 0.01 px。 | 修正輪 `bdf8650` |
| 效能 | ✅ 通過 | 第一輪在 4 倍 CPU 節流時，world-map 每格多 12～15%（低 2）：陰影元素和點格在同一層，平移時每格都要重畫。修正後陰影自成一層、位置與寬高沒變就不寫：trace 顯示平移時的 Paint、Raster 和改版前相同。每格時間：只平移 18.95 → 20.28 ms（雜訊邊緣，不節流時約 0.4 ms）、平移加縮放 22.11 → 21.56 ms。room-layout 在雜訊內。不節流時都是 60 fps。 | 修正輪 `bdf8650` |
| 輸出不變 | ✅ 通過 | 三個工具的 PNG 和改版前 sha1 相同。專案檔與房間 ZIP 在 id 與亂數正規化後相同。localStorage 的鍵不變；room-layout 的 `desk` 多了一個值 `"ui"`。 | |
| 視覺基準圖 | ✅ 通過 | 重產 4 張、新增 2 張，逐張看過。修正輪讓陰影自成一層後，模糊邊緣的取整不同：world-map 與 gallery-desk 最多差 6～9 階，在容許內。主控合併時重產這幾張（7.3）。 | |
| 全站 | ✅ 通過 | 107 頁 × 4 種寬度 × 深淺，856 次載入，沒有橫向捲動、沒有錯誤；smoke 105 頁。 | |
| 測試 | ✅ 通過 | lint、typecheck；vitest 全部 613 檔、12,158 項；三個工具與共用層的 e2e；根目錄 `npm test`。 | world-map 一項 e2e 偶爾失敗，改版前也會（低 1） |
| 相似度 | ✅ 通過 | 新增 35,158 字，30 字以上相同的片段佔 0.99%、最長 40 字，都是 canvas 與 CSS 的慣用寫法。KIIN 的桌面色、點的大小與間距、綠色調的陰影都沒有用。同名只有 `--desk`（D23）。 | |

### 6.4 第四批（2026-12-14）

獨立驗證者，兩輪：
- **第一輪**：受測 `873d7a7`，對照 `69aa1f7`。
  - `873d7a7` 是實作者的 `41d7406`（程式與測試）、`8d40adb`（基準圖）、`9cf7222`（文件），加上主控合進來的第三批。
  - 結果：高 0、中 0、低 5。
- **第二輪**：修正輪 `fdea4e7`、`0bc3ff5`、`88811d7`、`ec3a8c7` 的針對性重查，全部通過，沒有新問題。

腳本在 `up-1213/verify-ui4/`。

| 項目 | 結果 | 方法與證據 | 備註 |
|---|---|---|---|
| 不給新 prop 的工具不變 | ✅ 通過 | 107 頁的 DOM、計算樣式、元素矩形，在 1280 深色、390 淺色和 `69aa1f7` 逐項比。有差的 15 頁裡，9 頁是試用的工具，6 頁是隨機 id 或時間戳。world-map 只差標籤名（`dl`／`dt`／`dd`），3 組截圖逐像素相同。195 個截圖測試不加旗標全過。基準圖只有 17 張重產、4 張新增；修正輪另外重產 `gallery-template-start` 兩張（每張 75 個像素差 1）。 | Stepper 的兩個工具改了預設 |
| 頁首的「匯出」捷徑 | ✅ 通過 | 107 頁 × 15 個寬度（深色）＋ 4 個寬度（淺色），共 2,700 格；三個試用工具與元件展示頁 600～1280 每 10 px，加 390／360／320。頁首高度都和改版前一樣，沒有橫向凸出。按鈕名稱是「前往匯出區」，不是實心主色。第一輪的平滑捲動其實沒發生（L1，Radix 的 RovingFocus 先把焦點放到選中的 radio，畫面就跳過去了）；修正後先捲動再聚焦，沒減少動態時捲動中取得到 19～26 個位置，減少動態時一格到位。焦點在格式選中的那一項，方向鍵、Tab 接著操作正常；匯出區已經在畫面上時按了不亂捲；控制項都停用時焦點落在標題。 | 修正輪 `fdea4e7` |
| Section 的 summary | ✅ 通過 | vhs-frame、character-select：只在收起來時出現，值改了會跟著變。按鈕名稱照舊，`aria-describedby` 念得到值。1280／360／320 的標題列高度和改版前相同；長的 summary 會被截斷，`title` 裡有全文。 | |
| 步驟號碼與 Stepper | ✅ 通過 | 字對底 ≥ 5.31、細框對底 ≥ 3.38（深淺色）；目前、完成（綠勾）、還沒到分得出來，沒有實心的圓。era-map-puzzle、obs-tachie、plot-deck 的名稱不變。character-select 的分頁名稱從「01 角色」改成「角色」（L2）。 | L2 主控同意 |
| StatGrid | ✅ 通過 | world-map 逐像素相同；cross-section 的樣子和 world-map 一致，用 `dl` 的語意正確。 | |
| 開頁的範本畫面 | ✅ 通過 | 第一次造訪時出現在預覽區，不彈對話框。已經在用的人（用 `69aa1f7` 做出自動儲存再搬過來）不會看到，存的內容沒變。清空之後出現「回到上次的作業」，換回來後可以復原。選範本、空白開始、開檔都會關掉並記住。無痕模式（`setItem` 丟錯）時也能用。magic-circle 的「古典魔法陣」、geo-bloom 的「基本」範本就是以前第一次造訪時的預設作品。窄畫面步驟路徑換行時，行首多出來的「›」已修好（L4），步驟清單裡沒有可以聚焦的東西，不會被裁掉。 | 修正輪 `0bc3ff5` |
| 匯出面板的 `sized: false` | ✅ 通過 | era 的 GM 台本（TXT）結果卡顯示大小、不顯示尺寸。TXT 和「GM 台本」區塊下載的、改版前 GM ZIP 裡的逐位元組相同。玩家 HTML 遮掉 salt 與 iv 之後，只差 69 個壓縮後的區域變數名。 | |
| 輸出不變 | ✅ 通過 | 固定亂數與時間，9 個工具的專案檔與 localStorage 逐位元組相同；7 個工具的匯出 PNG 逐位元組相同；localStorage 只多 `trpg-toolkit:start:*` 這個鍵。 | character-select、obs-tachie、plot-deck 預設沒有內容可匯出，只比了專案檔 |
| 全站 | ✅ 通過 | 2,700 格沒有新的橫向捲動、沒有主控台錯誤；smoke 105 頁。 | |
| 測試 | ✅ 通過 | lint、typecheck；vitest 616 檔、12,190 項；ui-polish 1～4、group-tabs、gallery 與試用工具的 e2e 350 項；根目錄 `npm test`。 | |
| 相似度 | ✅ 通過 | 修正後新增 107,157 字，30 字以上相同的片段佔 0.87%；最高的 `startScreen.ts` 4.2%、最長 51 字。第一輪的測試快照裡貼了 lucide 圖示的 SVG，最長 181 字（L3），已正規化。KIIN 開頁範本卡的文案沒有用。 | 修正輪 `88811d7` |

### 6.5 第五批（2026-12-14）

獨立驗證者，兩輪：
- **第一輪**：受測 `46fa4be`，對照 `d1fa8d9`。
  - `46fa4be` 是實作者的 `35ea743`（程式與測試）、`a799bce`（基準圖）、`46fa4be`（文件）。
  - 結果：高 0、中 0、低 5。
- **第二輪**：修正輪 `3e1b037`、`b6b631b`、`c7453ec` 與合併第六批 `8fb1702` 的針對性重查，六項都通過，沒有新問題。

腳本在 `up-1213/verify-ui5a/`。

| 項目 | 結果 | 方法與證據 | 備註 |
|---|---|---|---|
| 明寫素色的工具不變 | ✅ 通過 | 25 個工具與元件展示頁共 26 頁，在 1024 淺色、360 深色載圖、390 深色、1280 深色載圖（和實作者不同的組合）比舞台外框、區域、內容、第一個子元素各 21 個屬性與位置尺寸：和 `d1fa8d9` 全部相同，只差 blob 網址。`src/` 裡用 Stage 與 `ImageFxPreview` 的地方逐一盤點：明寫素色 26 處、handout-maker 明寫工作台、27 個工具用預設、元件展示頁的工作台示範與兩處版面用預設，紀錄 D63 都有決定，沒有漏網。 | |
| 基準圖 | ✅ 通過 | 只有實作者列的 59 張。逐張算變化範圍：1280 寬都從 x=433（預覽欄）起，設定欄不動；390 寬只有預覽那一條帶。例外只有 lock-screen 頁首的「匯出」、token-maker 區塊的值、頁首自動儲存的時間（L4）。 | |
| 27 個工具的工作台 | ✅ 通過 | 1280 都是工作台加兩層陰影，內距 24 px（390 寬 16 px）。12 個有背景選項的工具深淺色各切黑、白、透明：舞台區域一直是工作台，只有作品的背景變。27 個工具 × 1280／390／360／320 × 深淺色 216 組：沒有橫向捲動、作品沒被裁、沒有主控台錯誤。card-print 拿掉 `shadow-1` 後是單層陰影。 | |
| 縮放與座標 | ✅ 通過 | 100% 時 27 個工具的作品像素大小兩版相同；符合畫面的倍率變小（L2 的範圍）。兩版固定到同一倍率、用作品的比例座標做同一串操作：clue-map、token-maker、image-split、social-post 存下的狀態逐字相同，icon-maker 拖曳加方向鍵後匯出的 PNG 相同。修正輪的重查另外比了 range-ruler（在作品上依比例點 7 個位置，含範圍外與桌面留白）、battlemap、grid-maker、collage-letter（縮放序列後匯出）、card-print（預覽畫布的像素）：兩版的狀態與匯出相同。只有 range-ruler 的預覽有指標互動，其餘四個只有 Stage 的縮放。 | |
| 輸出不變 | ✅ 通過 | 淺色、UTC、1024 寬、固定時間與亂數、換過設定：clue-map、ai-fail、token-maker、color-palette、qr-maker、polaroid、crossword、pair-maker、rpg-screenshot、image-split 逐位元組相同。card-print 的 PDF、scenario-text 的 ZIP 在對照版連跑兩次也不同（壓縮串流與 `.token` 的隨機值），不是退步。29 頁的 localStorage 鍵相同。 | |
| lock-screen 頁首捷徑 | ✅ 通過 | 600～1280 每 10 px 加 390／360／320，開頁與改過設定、深淺色：頁首高度差 0、沒有橫向凸出。捷徑優先、膠囊先變一行字（D43）。名稱「前往匯出區」；滑鼠、Enter、Space 都能用，焦點落在匯出區的格式選項並捲進畫面，減少動態時也正常。 | |
| token-maker 區塊標題的值 | ✅ 通過 | 三個區塊只在收起來時顯示，每個至少改了兩種值都跟著變（例如「對比 103%・飽和度 98%」、「頭肩・三分線」、「外框・遮罩」）。360／320 長值被截斷、標題列 26.4 px 不變。`aria-describedby` 指得到，按鈕名稱照舊。 | |
| 改過的既有測試 | ✅ 通過 | icon-maker 改成先回到 100% 再縮 5 次，仍確認 25%。lock-screen 捏合：舊測試在對照版 `--repeat-each=24 --workers=8` 失敗 1 次（中心 y 偏），新測試 48 次全過，原因確實是對話框動畫還沒跑完就量。 | |
| 全站 | ✅ 通過 | 107 頁加首頁 × 1280／390 × 深淺色，432 次載入：沒有橫向捲動、沒有主控台錯誤；smoke 105 頁。元件展示頁「模組」分頁在 320 px 有 31 px 橫向捲動，對照版一樣（L3，不是這批造成）。 | |
| 測試 | ✅ 通過 | lint、typecheck；vitest 616 檔、12,192 項；27 個工具、lock-screen、token-maker、ui-polish 1～5、group-tabs、gallery 的 e2e 735 項；明寫素色的 25 個工具與 handout-maker 的 e2e 611 項（5 項本來就略過）；根目錄 `npm test`。 | 其餘截圖測試留給完整檢查 |
| 合併第六批 | ✅ 通過 | 合併後的程式改動（`03b3a9d`→`8fb1702`）和第五批自己的改動（`d1fa8d9`→`b6b631b`）逐行相同（104 檔 +557 −33）。scene-transition、vhs-frame、bg-motion（兩處）、map-fx、screenshot-fx 是素色而且有頁首捷徑。紀錄每一節第五批在前，6.6、7.6 和 `03b3a9d` 逐字相同。vhs-frame 的窄畫面 e2e 在 `03b3a9d` 重跑 16 次失敗 3 次（改寬度後馬上量，頁首捷徑下一格才換成圖示；在 resize 後的第一個 rAF 量已經沒有凸出），`c7453ec` 改成等兩格再量後 32 次通過。其他有頁首捷徑的工具，載入後才改寬度並馬上量的兩處（lock-screen、map-fx）重跑都過。 | 修正輪 `c7453ec` |
| 文件 | ✅ 通過 | 27 份規格都指得到紀錄、D 編號不重複；寫法不一致（L1）與倍率、工具數（L2）在修正輪改正。 | 修正輪 |
| 相似度 | ✅ 通過 | 新增 18,536 字，30 字以上相同的片段最多 0.72%，最長 35 字（`getBoundingClientRect` 這類慣用寫法）；沒有同名的函式或常數。 | |

### 6.6 第六批（2026-12-14）

獨立驗證者，兩輪：
- **第一輪**：受測 `ea3e210`，對照 `d1fa8d9`。
  - `ea3e210` 是實作者的 `d04f7c0`（程式與測試）、`6a09816`（基準圖）、`ea3e210`（文件）。
  - 結果：高 0、中 0、低 4。
- **第二輪**：修正輪 `fa8ac58` 的針對性重查，三項都通過，沒有新問題（SVG、一張與 A4 的 PNG 匯出和 `ea3e210` 逐位元組相同；scenario-timeline 與 ui-polish-6 的 e2e 83 項）。

腳本在 `up-1213/verify-ui5b/`。

| 項目 | 結果 | 方法與證據 | 備註 |
|---|---|---|---|
| 不給新 prop 的地方不變 | ✅ 通過 | 基準圖只有實作者列的 14 張，用瀏覽器 canvas 逐像素比：變化在頁首那一列（session-log 是統計區變矮 16／33 px）。其餘 171 個截圖測試不加旗標全過。world-map、cross-section、元件展示頁、geo-bloom、magic-circle、loading-maker 的 body outerHTML（id 以外）與逐元素計算樣式、方框和改版前全部相同。 | |
| 頁首的「匯出」捷徑 | ✅ 通過 | 7 個工具、bg-motion 兩種模式，600～1280 每 10 px 加 390／360／320，開頁與改過設定兩種狀態、深淺色，共 5,184 次：頁首高度差 0、沒有橫向凸出、按鈕沒有跑出畫面。Enter、Space 都能用；焦點落在匯出區第一個控制項並捲進畫面，減少動態時一格到位。捷徑顯示的寬度，自動儲存膠囊都縮成一行字（D43）。 | 斷點見 L3 |
| D81：匯出區藏起來時不登記 | ✅ 通過 | prose-card 窄畫面「編輯」↔「預覽」、寬窄切換（1023 沒有、1024 有）來回 3 次；map-fx 2D ↔「進階 3D」↔「演出框」來回 3 次：每次都指到看得到的匯出區。prose-card 窄畫面「預覽」按捷徑，「匯出 PNG」在 6 種視窗大小都不被底部切換列擋到。 | |
| floria-veins 改寬度的瞬間凸出 | ✅ 通過 | 改寬度後同步量 10 px，下一格畫出來時已是 0，使用者看不到。改版前的 loading-maker 也有同樣的 10 px（第四批就有）。測試改成等兩格再量合理。 | |
| 區塊標題的值 | ✅ 通過 | map-editor「陰影」5 處只在收起來時出現，值跟著變（「關閉」、「模糊 2・偏移 5, 0」等）；「這張地圖」寫網格種類。scenario-timeline 寬度 1200／3000／6000／12000 時，收合的值、展開的說明、實際匯出的 PNG 數都是 2／4／7／9 頁。320 寬不換行、標題列高度不變；`aria-describedby` 指得到。SVG 時寫頁數（L2）。 | 修正輪 `fa8ac58` |
| StatGrid | ✅ 通過 | room-zip `room-stats` 是 `dl`、6 格，1280 一排、窄畫面兩排，對比 ≥ 6.14。session-log 改版前沒有 `dl`，現在念成「跑團天數 18天」「總遊玩時間 30h」；數字照舊從 0 跑到終值，減少動態時直接是終值；testid 與 `data-value` 照舊。 | L4 已寫進規格 |
| 輸出不變 | ✅ 通過 | 和實作者不同的組合（淺色、1024 寬、紐約時區、改最後一個格式）：prose-card、scene-transition、floria-veins、vhs-frame、scenario-timeline 的輸出逐位元組相同；bg-motion 輸出 ZIP 61 個檔相同；session-log 四種文字、map-editor 的地圖資料相同；專案檔拿掉時間後相同；map-fx、screenshot-fx 開同一個專案檔再匯出的 PNG 相同。14 個情況的 localStorage 鍵相同。 | |
| 儲存 | ✅ 通過 | 改版前存的專案檔照讀；較新版本、壞 JSON 的提示兩版相同。 | |
| 全站 | ✅ 通過 | 108 頁 × 1280／390 × 深淺，加上 11 個工具與元件展示頁的 360／320，共 480 次開頁：沒有橫向捲動、沒有主控台錯誤；smoke 105 頁。 | |
| 測試 | ✅ 通過 | lint、typecheck；vitest 617 檔、12,195 項；11 個工具與 ui-polish 1～4、6、group-tabs、gallery 的 e2e 570 項，沒有失敗、沒有重跑；根目錄 `npm test`。 | |
| 相似度 | ✅ 通過 | 新增與改的程式 25,585 字，30 字以上相同的片段最多 0.71%，最長 43 字（e2e 注入樣式這類通用 DOM 寫法）；工具程式與共用層是 0。 | |

### 6.7 第七批（2026-12-14）

獨立驗證者，受測 `e33c82c`（實作者的 `8dd6302` 程式與測試、`f356107` 基準圖、`e33c82c` 文件），對照 `35cd124`。結果：高 0、中 0、低 6。
低的問題只有文件的措辭要改（L1），主控直接改了文件，沒有另外重查。腳本在 `up-1213/verify-ui7/`。

| 項目 | 結果 | 方法與證據 | 備註 |
|---|---|---|---|
| 維持素色的工具不變 | ✅ 通過 | anime-rig、table-buttons、map-fx、screenshot-fx、cutin、speech-bubble 在 1366 × 768 淺色與 360 × 740 深色，整頁每個元素的計算樣式和 `35cd124` 逐元素相同（12 組，0 差異；放 bg-remover 當對照組有 20 個差異，表示比法有效）。基準圖只有實作者列的 10 張，差異都在預覽欄，195 個截圖測試不加旗標全過。 | |
| 4 個工具的工作台 | ✅ 通過 | 1280／390／360／320 × 深淺色 40 組：沒有橫向捲動、作品在舞台內、疊在作品上的東西（筆刷游標、遮罩、裁切框、臉部導引與字）在作品內、主控台沒有錯誤。換預覽背景時桌面不變、只換作品。臉部對齊的焦點外框畫在作品外，沒有被裁。 | |
| ccfolia-cropper 的 `xl:py-3` | ✅ 通過 | 1440 × 900 維持 0.6233；直立的圖在 1280 × 720～900、1366、1536、1920、2560 都和以前相同；1280 以下照舊 24 px（640 以下 16 px）。方圖、橫圖與 1280 × 1024 小 1.5～3.4 個百分點，仍在 0.6 以上（L1，文件改了措辭）。 | |
| 深色的對比 | ✅ 通過（低） | 深色時框外變暗的部分對桌面約 1.02:1，圖的邊靠 1 px 的淡外框（對桌面 1.31:1），看得出來但很弱（L3）；淺色 3.4～3.9:1。 | 記 TODO |
| 座標與輸出 | ✅ 通過 | bg-remover 縮放平移後擦、補、復原重做，加上取色與同色擦掉：遮罩與去背圖逐位元組相同（1366、360、390）。line-boil 的 GIF、APNG，variant-manager 的 ZIP，ccfolia 依角色高度的下載都逐位元組相同。專案檔兩版相同。 | |
| 臉部對齊 390 寬用滑鼠 | ⚠️ 部分（接受） | 360 寬滑鼠拖曳後的下載差 8 個色階值（262,144 個裡）。改版前的建置自己在 340～400 寬之間做同一個拖曳，也有 10⁻⁶～10⁻⁴ px 的差與三種檔案大小；1366 寬作品位置相同時兩版逐位元組相同；用鍵盤時相同。是指標座標捨入，座標換算沒變（L2）。 | |
| 倍率 | ✅ 通過 | 重量 14 個值和 D92 的表相同：1280 × 800 少 0～5 個百分點、390 × 844 少 0.9～2.0。 | |
| 改了的 e2e | ✅ 通過 | F41 要查的事不變（只改查作品上的背景）；ui-polish-7 放到改版前的建置跑 16 項失敗、素色那項通過；line-boil 等 30 秒只是放寬（範例圖約 150 ms 出現，不比改版前慢）。 | |
| 測試 | ✅ 通過 | lint、typecheck；vitest 617 檔、12,197 項；根目錄 `npm test`；smoke 105 頁；4 個工具、ui-polish-3／5／7、gallery 的 e2e 211 項（2 項需要真模型本來就略過），截圖測試 195 項。 | |
| 相似度 | ✅ 通過 | 新增 286 行，30 字以上相同的片段 0.73%，最長 31 字（`getBoundingClientRect` 的通用寫法）；沒有同名的函式或常數。 | |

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

### 7.2 第二批（受測 6ecf72b、修正 722181d／5e96d9b／addaac5；lead 2026-12-13）

- **D12～D22**：同意。
  - D12：深色的浮起底不用 `--surface`，另開 `--surface-raised`。
  - D16：卡片標題也一起改成 14/700。
  - D18：分頁列尾端補空白，讓最後幾個分頁也對得齊。
  - D19：`statusText` 沒有給 `statusTone` 時當成失敗訊息；只有 height-board 給了 `statusTone`。
  - D20：34 個工具的切換鈕依主控追加一起改。
  - D21：house-rules、scenario-cards 都用浮起的按鈕並保留顏色。
  - D22：照 `aria-pressed` 的意思。
  - 不加第二強調色；群組分頁不搬位置。
- **第一輪的問題**：修正輪修完，重查通過。
  - M1：窄視窗的膠囊讓頁首多一行。不用固定斷點，改成量過再決定，同時修了量測時群組分頁的捲動位置被夾回的問題。
  - L1：scenario-cards 淺色的對比。「全部」也一起改成浮起的，同意。
  - L2：說明改成實際的數字。
- **知道即可，不處理**：
  - 淺色時 scenario-cards 選取中的浮起底和面板都是白，只靠色框、色字和粗體分辨。框的對比 ≥ 5.29，夠用。
  - 極快速 resize 時頁首可能有一格較高，是取樣的近似，沒有肉眼可見的閃爍。
  - floria-veins 在 1024 寬時目前的分頁比可見寬度寬。
- **e2e 在負載下不穩，記在 TODO**：
  - `scenario-editor.spec.ts:906`（F120 舊式彈出視窗的按鈕）：驗證者在改版前的 `3b2bd91` 也重現了失敗，不是這批造成的。
  - `plot-deck.spec.ts:109`、`floor-plan-kiin2.spec.ts`「下繪圖」：負載下失敗，安靜時連跑 3 次都通過，改版前後一樣。
- 併入主線。第三批（工作台與陰影）接著做。
- **合併時主控補做**（雙時代地圖謎題比第二批早一步合併進主線，沒有經過第二批的改動）：
  - era-map-puzzle 的「UV 燈」（Board）、「交換 A、B 的紙」（MapTab）只有 `aria-pressed`，畫面上看不出按下：改成 `Button` 的 `pressed`（D20）。
    試玩對話框「關閉」在完成時是實心，屬於「現在該按這個」的主要動作，不改。
  - 重產 `era-map-puzzle-1280.png`、`-390.png`（只跑那兩個截圖測試）：分段選擇浮起、區塊標題變粗、群組分頁左端不露半個字，其他不變。
  - `group-tabs.spec.ts`：
    - card-print 不再是 G6 的最後一個（雙時代地圖謎題排在後面），「右端不淡出」只在目前的分頁是最後一個時檢查，後面還有分頁時檢查右端淡出。
    - 加 era-map-puzzle（G6 的最後一個）× 4 個寬度。
    - 合併後在 4 核的機器、3 個 worker 下約 2% 失敗：
      - 用程式設定捲動位置的兩個測試，被晚一格的對齊拉回去：設定前先送一個 `wheel` 事件，當成使用者自己捲。
      - `expectAligned` 偶爾取樣到版面還沒穩定的那一格：改用 `toPass`（3 秒）。
        獨立腳本開 80 次頁面（8 頁同時開），開頁當下與 1.5 秒後都沒有停在露出半個字的狀態，所以是取樣時機，不是產品的問題。
    - 修改後連跑 420 次（`--repeat-each 5` × 4 輪）全過；ui-polish-2 168 次全過。

### 7.3 第三批（受測 fd985bd、修正 bdf8650；lead 2026-12-14）

- **D23～D30**：同意。
  - D23：`--desk` 和 KIIN 的 CSS 變數同名。這是一般的英文字，值與用法都不同。
  - D25：room-layout 的「跟著介面」當新預設。派工的「不改成預設」指的是全站的 Stage，不是這三個試用的工具。
  - D27：點格不跟著平移、縮放。
  - D28：淺色高對比的作品邊 3.04，剛好過 3，驗證者實測相同。
- **第一輪的問題**：
  - 低 2（world-map 的效能）、低 3（world-map 規格撞號，改成 F83）：修正輪修完，重查通過。
  - 低 2 剩下的每格樣式重算，4 倍節流下約 1.5 ms、實際約 0.4 ms，接受。
  - 低 1：world-map「自動產生世界、範本、小地圖」的 e2e 偶爾失敗，改版前也會。原因是通知蓋住「放大」鈕，滑鼠停在通知上時計時會暫停。記在 TODO。
  - 低 4：動過畫面設定的老使用者看不到 room-layout 的新預設。這是裁定過的做法，知道即可；以後推廣時說明要寫。
- **基準圖**：驗證者建議修正輪的取整差不用重產。主控合併時仍重產 world-map 與 gallery-desk 這 4 張，讓基準圖等於現在的畫面（第一批 M1 的原則）。
  - 合併時已重產（只跑那 3 個截圖測試），ui-polish-3、world-map、room-layout、handout-maker、gallery 的 e2e 76 項通過。
- **要不要改成預設**（D29）：交給使用者決定。驗證者同意實作者的分類：
  - 紙、卡、圖檔類 27 個工具適合；
  - 疊在畫面上的 17 個先不改；
  - 看去背、裁切的逐個看；
  - PanZoomViewport 的工具要各自給 `sheet`。
- 併入主線。

### 7.4 第四批（受測 873d7a7、修正 fdea4e7／0bc3ff5／88811d7／ec3a8c7；lead 2026-12-14）

- **D40～D49**：同意。
  - D40：summary 只在收起來時顯示，用 `aria-describedby`，按鈕名稱不變。
  - D42：Stepper 改了預設（沒有實心的圓，完成也不是實心綠），派工要求和步驟號碼一起看。
  - D43：頁首捷徑量過頁首再決定。捷徑優先於膠囊，放不下時先只剩圖示、再不顯示。
  - D45：開頁的範本畫面只在第一次造訪或清空之後出現，已經在用的人看不到，以前的預設作品是範本之一。
  - D46：era 的 GM 台本放進匯出區。玩家 HTML 因壓縮器重新命名不能逐位元組比，但只差區域變數名，接受。
- **第一輪的問題**：修正輪修完，重查通過。
  - L1：平滑捲動沒發生。
  - L2：character-select 分頁名稱少了「01～04」，同意新名稱並寫進規格。
  - L3：測試快照的 SVG。
  - L4：步驟路徑行首的「›」。
  - L5：文件的斷點和實測不同。
- **知道即可**：
  - 開頁畫面開著時，geo-bloom 的「產生」看不到（D45 已寫）。
  - magic-circle 規格的 D2、D5、D9、D10 本來就各出現兩次，不是這批造成的，記在 TODO。
- **要不要擴大或改成預設**（D48）：交給使用者決定。驗證者同意實作者的分類：
  - summary、步驟號碼、開頁畫面不改成預設；
  - 頁首捷徑擴大到匯出區在畫面外的工具，每個工具要重新掃描頁首；
  - StatGrid 逐步換。
- **完整檢查時主控補修**（2026-12-14，合併 `eb20f52` 之後；完整 e2e 2,664 項裡 4 項失敗，逐版二分找來源）：
  - coc-sheet D40「寬畫面的輸出區不用捲」（2 項，從第二批 `41dd3c0` 起每次都失敗）：收起來的「使用方式」標題改成 14/700 後高 2.4 px，開頁時輸出區底部超出畫面 0.58 px。
    固定欄的高度再少 0.25 rem，量測寫在 coc-sheet 規格 D40；`coc-sheet-1280.png` 重新產生。
  - image-frame-pinch「蓋滿模式的上下限」（從第一批 `3b2bd91` 起每次都失敗）：對話框的進場動畫中就量了檢視區的位置，捏的中心偏了 0.04。
    測試改成等動畫跑完再量；真人不會在對話框打開的 160 ms 內開始捏，產品不改。
  - scenario-editor F120（偶爾失敗，改版前也會）：書式按鈕後的選取改在微任務裡設回（scenario-editor 規格 7.8）。
  - 修正後這三份 e2e 整份 42 項通過，三項各連跑 10 次共 40 次通過。
- 併入主線。四批都完成。

### 7.5 第五批（受測 46fa4be、修正 3e1b037／b6b631b／8fb1702／c7453ec；lead 2026-12-14）

- **D60～D68**：同意。
  - D60：Stage 的預設改成工作台，`plain` 是以前「不給」的樣子，判斷式沒動（26 頁的計算樣式相同）。`ImageFxPreview` 多一個選填的 `surface`。
  - D61：疊在畫面上的 17 個工具明寫素色。
  - D62：逐個看的 8 個這一批都維持素色。實作者與驗證者都建議 bg-remover、line-boil、variant-manager 改成工作台，ccfolia-cropper 也適合但臉部對齊模式要先看過；anime-rig、table-buttons、map-fx、screenshot-fx 維持素色。交給使用者決定（記在 TODO）。
  - D63：3.3 節沒列到的用法：handout-maker 照舊明寫工作台、map-fx 的移動路線平面圖跟著 map-fx、元件展示頁的示範動畫與裁切框素色、頭像版面與貼紙操作層工作台。
  - D64：27 個工具用預設；card-print 的紙拿掉自己的 `shadow-1`。「符合畫面」的倍率 1280 寬少 0～6 個百分點、390 寬少 0～2 個（修正輪實測），100% 時作品的大小不變。
  - D65：PanZoomViewport 的預設不改（era-map-puzzle、floria-veins、magic-circle、tile-map 記在 TODO）。
  - D66：lock-screen 的頁首「匯出」捷徑。
  - D67：token-maker 只在預設收起來的三個區塊寫值。
  - D68：「素色」登記到 DESIGN 第 5 節。
- **改過的既有測試**：icon-maker（符合畫面變小，改成先回到 100% 再縮）、lock-screen 捏合（等對話框動畫跑完再量；舊測試在改版前也會失敗）。同意。
- **第一輪的問題**：
  - L1（修）：規格註記統一成「預覽的 F 項加註＋自己的 D 項」；captcha-card F57、social-post F146 補登記，對等驗證寫在兩份規格第 6 節。
  - L2（修）：倍率的範圍改成實測；用到 Stage 的工具是 53 個（直接呼叫的 52 個＋只經 `ImageFxPreview` 的 screenshot-fx）。
  - L3（記 TODO）：元件展示頁「模組」分頁在 320 px 有 31 px 橫向捲動，改版前就有。
  - L4、L5（接受）：基準圖頁首的自動儲存時間是重產當下的時間；captcha-card 觸控的元素截圖跟著倍率變小約 2%。
- **合併第六批**（`8fb1702`）：文件衝突照「第五批在前」解。vhs-frame 兩份窄畫面 e2e 改成改寬度後等兩格再量（`c7453ec`）：這是第六批的頁首捷徑帶進來的測試時序問題，使用者看不到凸出；第六批的 7.6 不改，記在這裡。
- **驗證者的程序疏失**：第一輪用了 `pgrep` 當等待條件（違反共同說明，沒有造成影響）；複查時沒有再用。
- **完整檢查**（2026-12-14，兩批合併後的 `ddf780a`）：lint、typecheck、vitest 618 檔 12,197 項、build、smoke 105 頁、根目錄 `npm test` 通過；e2e main 2,640 項通過（5 項本來就略過），serial 64 項裡 acrylic-goods「搖搖樂」一項失敗（模擬手機傾斜後 5 秒內重力沒有變）。單獨重跑 5 次、整組 serial 重跑 64 項都通過；acrylic-goods 的程式與它用到的元件這兩批都沒改，記在 TODO 的不穩清單。
- 併入主線。介面質感的推廣兩批都完成。

### 7.6 第六批（受測 ea3e210、修正 fa8ac58；lead 2026-12-14）

- **D80～D85**：同意。
  - D80：頁首捷徑加到 7 個工具，每個工具都重新掃描頁首，高度差 0。
  - D81：匯出區藏起來時不登記，由工具自己傳 `headerShortcut`，比在共用層觀察大小簡單。
  - D82：區塊標題的值只加在一個值說得清楚的區塊；「圖樣細節」「圖面的樣式」不加。
  - D83：StatGrid 取代 room-zip、session-log 自己的統計（使用者選了「取代」）。session-log 多了 `dl` 的語意，單位念得到；「小時」拿掉，總遊玩時間照 F12 寫「Nh」。數字變小（20→14 px），之後要調就在共用的 StatGrid 一起調。
  - D84：兩個選填 prop，不給時標記逐字相同。
  - D85：之後再加捷徑的工具（era-map-puzzle、captcha-card，其次 id-ticket、handout-maker、social-post）記在 TODO；加之前要預期有些工具在 390 放不下。
- **派工以外的修正**：prose-card 下載區的捲動留白（`max-lg:scroll-mb-20`），e2e 鎖住。同意。
- **第一輪的問題**：
  - L2（修）：scenario-timeline「分頁（PNG）」選 SVG 時仍寫頁數。改成「A4 自動分頁（SVG 不分頁）」，和展開時的說明一致。
  - L3（修）：頁首捷徑的斷點會依改了哪個設定（自動儲存膠囊的寬度）差幾十 px。紀錄 3.6 節、6 份規格、DESIGN 註明量的條件。
  - L1（不改）：bg-motion「動態效果」在 390 沒有捷徑。那個寬度放進捷徑頁首會變高，D12 已寫明。
  - L4（不改）：room-zip 的數字也從 20 px 變 14 px，規格 D40 已寫明。
  - 「X, Y」用半形逗號：是座標的寫法，不改。
- 併入主線。

### 7.7 第七批（受測 e33c82c；lead 2026-12-14）

- **D90～D94**：同意。
  - D90：bg-remover、line-boil、variant-manager 改成工作台，程式只拿掉 `surface="plain"`。
  - D91：ccfolia-cropper 看過臉部對齊模式後兩種模式都改；≥ 1280 px 上下只留 12 px，讓規格 7.2 核准的 1440 × 900 顯示比例 0.62 不退步。
  - D92：「符合畫面」的倍率在第五批 D64 的範圍內。
  - D93：e2e 的 F41 改查作品上的背景、ui-polish-5 的素色清單拿掉兩個、新增 ui-polish-7。
  - D94：anime-rig、table-buttons、map-fx、screenshot-fx 維持素色（使用者 2026-12-14）。
- **問題**：
  - L1（主控改文件）：「顯示比例和以前相同」只在直立的圖成立，DESIGN、PLAN、TODO 與 D91 補了條件。
  - L2（接受）：臉部對齊 390 寬用滑鼠時的下載差，是指標座標的捨入，改版前的建置換寬度也一樣。
  - L3（記 TODO）：深色時 ccfolia-cropper 框外變暗的部分和桌面很接近，圖的邊只靠工作台的淡外框。可以只在這個工具加強，這一批不改。
  - L4（記 TODO）：bg-remover「從圖上取色」的提示蓋到工具列，改版前就有。
  - L5（接受）：e2e 標題的「・」和本站其他地方一樣。
  - L6（接受）：bg-remover-1280 基準圖頁首的自動儲存時間是重產當下的時間。
- 併入主線。逐個看的 8 個都決定了：4 個改成工作台、4 個維持素色。
- **完整檢查**（2026-12-14，合併後的 `6377569`）：lint、typecheck、vitest 618 檔 12,197 項、build、smoke 105 頁、根目錄 `npm test` 通過；e2e serial 64 項通過，main 2,657 項裡 2 項失敗，都和這一批改的 4 個工具無關，查到原因後只改測試：
  - image-frame-pinch「一般模式」：和 7.4 修過的「蓋滿模式」同一個原因（對話框的進場動畫中就量框的位置，捏的中點偏了），改成先等動畫跑完。修正前 6 次失敗 2 次，修正後 16 次通過。
  - rank-chart「裁切」：換照片之後的「套用」要先做好裁切圖（PNG 編碼＋寫進資產庫），負載高時超過預設的 5 秒；前面兩次套用早就等 20 秒（`ee67d00`），這一處漏了，補上同樣的等待。
  - 兩份 spec 一起 `--repeat-each=8 --workers=6`：32 項通過。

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

### 8.2 第二批

- **D12 分段選擇的選取中是浮起的按鈕**：軌道（`--surface-2`）上浮起一顆按鈕——`--surface-raised` 底、1 px 主色框、主色粗體字、`shadow-1`；不再是實心主色，
  畫面上的實心色塊只剩主要按鈕。**深色的浮起底不是 `--surface`**：深色的 `--surface`（`#1b1a20`）比軌道（`#25232b`）暗，放上去像凹下去，所以新 token
  `--surface-raised` 深色往亮一階（`#302e37`）、淺色是白（＝`--surface`，照派工的「表面色底」）。沒選的選項有 1 px 透明框、左右內距少 1 px，框和內距加起來和以前一樣；
  文字選項另外用粗體的寬度佔位（Noto Sans TC 的英數字 700 比 500 寬），所以**軌道可能比以前寬 0.2～2.3 px**（驗證者量到 26 頁），
  **換選取時選項最多移 0.17～0.27 px**（次像素的取整）；沒有佔位時，選取中的字變粗會讓選項跟著左右跳（修正輪 2026-12-13 改寫這一段的說明，程式不變）。
- **D13 九宮格位置也是浮起的格子**：AnchorPicker、AnchorGrid 的選取中用同一組（`RAISED_SELECTED`），格子裡的點改主色（以前是實心主色格子上的對比色點）。
- **D14 切換鈕用淡主色底，不用實心主色**：`ItemListEditor` 的「選取／編輯中」改用 `Button` 的新 prop `pressed`（和 IconButton 的 `pressed` 一樣是淡主色底＋主色框與字）。
  切換鈕、卡片、清單這類「內容選擇」照舊是淡主色底＋主色框（Chips、IconButton、清單、卡片）；「模式切換」的分段選擇是浮起的按鈕。
  **不改的實心主色**：勾選框與開關的「開」（控制項本身的狀態標記）、進度條與滑桿的已填部分、播放列的把手與進度、範本卡與效果卡角落的小勾、Stepper 的號碼圓（第四批一起看）、狀態徽章。
  **工具自己寫的**：第一輪只改共用層；主控追加後這一批一起改（D20）。
- **D15 焦點框和選取框靠粗細與間隔分開**：焦點框照舊是全站的 2 px、外推 2 px；選取框是貼著選項的 1 px。淺色的焦點色和主色同色（`#6a4c9c`），
  不另外換顏色（不加第二強調色，D11）；焦點在選取中的選項上時看得到「1 px 框＋2 px 間隔＋2 px 焦點框」兩圈。
- **D16 區塊標題 14 px、700**：`SECTION_TITLE_CLASS`。Section 的標題，加上和 Section 同一層的卡片標題（ExportPanel、TextOutputPanel、PostEditor：同樣是 `rounded-lg border bg-surface p-3`
  的卡片，放在 Section 旁邊，不一起改會比 Section 低一層）。區塊裡面的清單標題、對話框標題不改。欄位標籤 13 px、500 照舊。每個區塊的標題列高約 2 px。
- **D17 小標**：`Eyebrow`／`EYEBROW_CLASS`（12 px、600、字距 0.08 em、主色，繁中不轉大寫）。字重 600：網站載入的 Noto Sans TC 只有 400／500／700，600 顯示成 700。
  這一批只放在元件展示頁（對話框沒有麵包屑）；工具逐步採用，分頁的步驟號碼是第四批。
- **D18 群組分頁開頁時左端對齊到完整的分頁**：淡出範圍裡只剩分頁之間的空白，不露出前一個分頁的半個字；目前的分頁在最後幾個時，分頁列尾端補空白讓它捲得到
  （捲到最右時，目前的分頁後面是一段空白）。左端因此不再有「半個字」的捲動提示；還可以捲的提示是左右兩端的淡出（左端淡出的是空白）與捲軸，右端還有分頁時照舊看得到被淡出的分頁。
  字型載入、頁首寬度改變時，使用者沒有自己捲過就再對一次；捲過之後不動。群組分頁的位置不變（主控裁定不搬）。
- **D19 自動儲存是「點＋短字」的膠囊**：字照舊；點的顏色是狀態（處理中主色、存好了綠、還沒存灰、存不了琥珀）。`statusText` 不給 `statusTone` 時當成失敗訊息（琥珀）：
  給 `statusText` 的 37 個工具與 `ImageFxApp` 除了 height-board 都是失敗訊息；height-board 跟著給 `statusTone`（工具程式只改這一處）。
  **顯示的規則**（修正輪 2026-12-13，驗證者 M1：第一版的膠囊比一行字寬約 30 px，640～720 px 時 40 個工具的頁首多一行、83 → 113 px）：
  窄於 640 px 照舊不顯示；640 px 以上先量頁首在「膠囊」與「一行字」（`data-compact`：沒有框、內距、點，和改版前的字一樣大）兩種樣子的高度，
  **膠囊會讓頁首變高就用一行字**。開頁、字變了、視窗或頁首的大小變了（字型載入、按鈕增減）時重量，同一個時間點量完、畫面不閃。
  不用固定的斷點：放不放得下看的是工具名的長短與頁首按鈕的多少，名稱長的工具、以後新加的工具也一樣只在放得下時才是膠囊——任何寬度的頁首都和改版前一樣高。
- **D20 工具自己寫的切換鈕也不用實心主色**（主控 2026-12-13 追加）：「選取中／開著」的意思一律是按下的樣子（`Button`／`IconButton` 的 `pressed`、自己寫的按鈕用 `PRESSED_CLASS`），
  `aria-pressed` 照舊（原本沒有的切換鈕補上）；開合面板（`aria-expanded`）、循環切換、選單觸發鈕只要樣子（`pressedLook`），不加 `aria-pressed`。
  「現在該按這個」的主要動作（還沒去背時的 AI 去背、只有一個檔時的下載、建議的判定…）維持實心——一個畫面的實心色塊只剩主要動作。逐處的判斷在 2.2 節。
- **D21 有顏色意思的選取用浮起的按鈕、保留顏色**：house-rules 的選項（F28：○ 綠、× 灰、※ 橘、其他主色）改成浮起的底＋那個顏色的框與字，不是實心；
  淡底（success-soft）上的綠字在淺色、偶數列的底上只有 4.4，浮起的白底才 ≥ 4.5。
  scenario-cards 的類型篩選與卡片上的類型切換**也是浮起的按鈕**（`--surface-raised` 底＋`shadow-1`＋類型色的框與字，篩選另加 600；修正輪 2026-12-13，驗證者 L1）：
  第一輪用類型色的淡底（`color-mix` 16%），淺色時探索地點 4.33、HO2 4.24，技能成功、規則、道具、NPC 貼著 4.5。浮起的底上 12 色都 ≥ 4.5（淺色的浮起底是白，
  類型色本來就照「在 surface 上 ≥ 4.5」選的，不必再加深），單元測試多一項（類型色對 `--surface-raised` ≥ 4.5、框對 `--surface`／`--surface-2` ≥ 3）。
  「全部」也改成浮起的（主色的框與字）：同一排篩選按下的樣子一致，比用 `PRESSED_CLASS` 好分辨哪一顆是選取中。
  淺色時浮起的底和面板都是白，選取中靠色框、色字與粗體分辨（框對面板 ≥ 5.29；驗證者第二輪記為資訊，主控接受）。

  | 類型（篩選，實測：按下、滑鼠移開） | 深色 字／底 | 深色 框／面板 | 淺色 字／底 | 淺色 框／面板 |
  |---|---|---|---|---|
  | 全部（主色） | 5.63 | 7.28 | 6.72 | 6.72 |
  | ◆ 場景 | 5.85 | 7.57 | 6.62 | 6.62 |
  | ▼ 探索地點 | 7.27 | 9.40 | 5.39 | 5.39 |
  | ■ 資料 | 7.73 | 10.00 | 6.11 | 6.11 |
  | ◇ NPC 資訊 | 6.36 | 8.23 | 5.83 | 5.83 |
  | ● 技能成功 | 5.44 | 7.03 | 5.90 | 5.90 |
  | ・ 備忘 | 6.43 | 8.31 | 6.05 | 6.05 |
  | ◈ 道具 | 7.33 | 9.48 | 5.82 | 5.82 |
  | ※ 規則 | 8.14 | 10.52 | 5.66 | 5.66 |
  | ◎ HO1 | 6.13 | 7.92 | 6.29 | 6.29 |
  | 〓 HO2 | 7.49 | 9.69 | 5.29 | 5.29 |
  | △ HO3 | 6.27 | 8.10 | 6.07 | 6.07 |
  | ❖ HO4 | 6.34 | 8.20 | 6.74 | 6.74 |

  卡片上的類型切換用同一組底色與類型色（字、框的對比和上表相同）。面板是 `--surface`（深色 `#1b1a20`、淺色白），浮起的底深色 `#302e37`、淺色白。
- **D22 階段開放鈕照 `aria-pressed` 的意思**：scenario-timeline 的「開放／關閉」以前實心的是還沒開放的那一邊（動作的強調），但按鈕的 `aria-pressed` 是「開放中」；
  改成開放中是按下的樣子，還沒開放的是一般按鈕（一列裡不再每一個都是實心）。

### 8.3 第三批

- **D23 工作台與作品陰影的 token**：`--desk`（比面板深一階；深色 `#141318`、淺色暖灰白 `#ece8e1`）、`--desk-dot`（點格，對工作台深色 1.37、淺色 1.39）、
  `--sheet-shadow`（兩層，都帶主色的色調：深色是比桌面亮的淡主色外圈 1 px＋深紫的大陰影，淺色是深紫的貼近陰影＋大陰影）。
  **點的對比 1.25～1.6 的理由**：點是裝飾、不傳達資訊（WCAG 1.4.11 的 3:1 不適用），但要看得到——1.25 以下在很多螢幕（尤其深色、便宜的面板）上看不出來；
  1.6 以上在 18 px 的格子裡變成一張網，和作品、工具自己的格線搶。深色的大陰影在暗的桌面上只有 1.03～1.06，所以深色用比桌面亮的外圈畫出作品的邊（1.37，實際 1.28～1.31）。
  `--desk` 和 KIIN 的 CSS 變數同名：是派工指定的名字（一般的英文字）；值、點的間距與大小、陰影的參數都不同（3.3 節）。
- **D24 Stage 的 `surface="desk"`**：舞台區域是工作台（點格固定），內容是作品（沒有外框線、只有陰影），背景（棋盤格與黑、白、色、圖、景）只鋪在內容的範圍裡；
  四周 16 px（640 px 以上 24 px）的桌面——`p-3` 的 12 px 太窄，陰影與點格出不來；「符合畫面」照實際的內距算，所以倍率比以前小一點（handout-maker 1280 寬：98% → 93%）。
  自訂色的 inset 陰影和作品的陰影寫在同一個 `box-shadow`。不給時 class、背景、DOM 和以前完全一樣。handout-maker 試用（規格 F25、D57）。
- **D25 PanZoomViewport 的 `surface="desk"`＋`sheet`、room-layout 的「跟著介面」**：盤面的底是工作台；`sheet` 底下的陰影是 DOM 元素，作畫時和畫布同一格搬過去。
  room-layout 的工作台五種底色是原作的、房間預覽的一部分（F76、D22），照舊保留；另外加「跟著介面」排第一個、當新的預設——只影響沒存過畫面設定的人：
  `…:preview` 是整個物件一起存，動過任何畫面設定的人 `desk` 都存著，意思不變（`dark` 照舊是深色，認不得的值照舊退回深色）。
  這個模式的格線只畫在房間上（工作台有自己的點格，兩種紋路疊在一起會亂），顏色看房間的底色。規格 F76、D41。
- **D26 world-map 自己的畫布也用同一組**：外框 `tk-desk`，地圖底下一個 `tk-sheet` 的元素，controller 每次重畫時搬到地圖的位置；畫布改成 `relative`。
  陰影的元素是自己的一層（`will-change: transform`），平移只改 `transform`、寬高只在縮放與改地圖尺寸時才改，沒變就不寫（修正輪，驗證者低 2；PanZoomViewport 同樣）。
  畫布是自己寫的（不是 `PanZoomViewport`），用不到共用的 `sheet`，但 token 與 class 一樣；沒有改不動的地方。規格 F83、D22。
- **D27 點格不跟著平移、縮放**：點固定在預覽區上，作品在上面移動、放大縮小。
  - 好不好看：像在桌上移動、拿近一張紙（KIIN 也是固定的）。只跟著平移、不跟著縮放的話，以游標為中心縮放時點會整片滑動（點的相位跟著原點變）；
    連縮放也跟著，點就變成量東西的格子，縮小時密成一片、放大時太疏，要分層顯示，而且和 room-layout、world-map 自己會跟著縮放的格線搶。
  - 效能：純 CSS、畫在不捲動的那一層，平移時不用重畫點，也不用每格寫 `background-position`；畫在畫布上的工具（room-layout、world-map）的畫布在 requestAnimationFrame 裡重畫，
    跟著原生捲動走的背景會比畫布早一格到，固定的就沒有這個問題。
- **D28 高對比與強制色彩**：`prefers-contrast: more` 時不畫點格（裝飾，少一層紋路），作品貼近的那一圈改成 `--border-strong`（對工作台深色 3.96、淺色 3.04，和輸入框邊框同一個顏色），
  大陰影照舊；只改這兩個 token，文字與控制項的顏色都不動（token 測試鎖住「高對比的區塊只有這兩個」，e2e 檢查標籤與分段選擇的顏色不變）。
  `forced-colors: active` 時 `tk-desk` 不畫點、`tk-sheet` 畫 1 px 的 `CanvasText` 外框（瀏覽器會拿掉陰影）。
- **D29 這一批不改成預設**：派工指定。建議（3.3 節最後的表）：紙、卡、圖檔類的 27 個 Stage 工具適合一次改成預設（基準圖約 61 張）；
  疊在畫面上的透明動畫與整個畫面（G1、G2、G4、G8 的 17 個）先不改；工具自己控制背景、看邊緣的逐個看；PanZoomViewport 的工具要各自給 `sheet`、改 `draw`。
  **兩個張數各指什麼**（修正輪 2026-12-13 補，驗證者建議）：都是 `web/tests/__screenshots__` 裡檔名以那些工具的 id 開頭的基準圖，照目前的張數算：
  - **約 61 張**：只改建議的 27 個工具（紙、卡、圖檔類，不含已經試用的 handout-maker）時要重產的。多半每個工具 1280、390 兩張；
    captcha-card 3 張、char-chart 4 張（含關係圖）、color-palette 6 張（含色卡、色票架）。
  - **約 117 張**：直接用 Stage 的 52 個工具**全部**改成工作台時的合計（含 handout-maker 已經重產的 2 張，所以實際要再重產約 115 張；元件展示頁的「示範動畫」另外 2 張不在內）。
  - 兩個都是上限：有幾張截的畫面裡沒有舞台（例如 color-palette 的色卡、色票架分頁），那幾張實際不會變。
  **以後改成預設時**：把 Stage 的預設改成工作台的同時，「不給（原本）」的樣子要改成明確的值（例如 `surface="plain"`），不適合的工具寫出來——
  不寫的話，讀程式的人看不出哪些工具是刻意保留舊樣子、哪些只是還沒改。PanZoomViewport 同理。
- **D30 用詞**：工作台（預覽裡作品四周的底；room-layout 本來就叫工作台）、作品（說明裡「作品的陰影」）、「跟著介面」（room-layout 工作台的選項）；
  不用「桌面」（handout-maker 的「現場桌面」是資料的一部分）、Desk、Sheet、跟隨主題。DESIGN.md 第 5 節。

### 8.4 第四批

（第三批用 D23～D30；第四批從 D40 起，中間留空。）

- **D40 區塊標題的目前的值（Section 的 `summary`）只在收起來時顯示**：收起來的區塊才需要它——展開時值就在下面的控制項裡，同一個值寫兩次是雜訊；標題列右邊還要留給 `actions`
  （重設、加入這類按鈕），展開時多一段字會擠它們。值改變時標題列的長度不跟著跳（收起來時才出現）。
  **螢幕閱讀器用 `aria-describedby`**，不放進按鈕的名稱：名稱照舊是標題，值改了名稱不變（語音操作說「按 數位攝影」、e2e 用名稱找都照舊；名稱一直變的按鈕聽起來像不同的按鈕），
  描述在名稱之後念（「數位攝影，按鈕，已收合，關閉」）。summary 本身 `aria-hidden`（不然按鈕的名稱會把它算進去）。
  **標題優先**：寬度不夠時先截斷 summary（「…」，全文在滑鼠提示與描述），標題只有自己放不下時才截斷（和改版前一樣），不換行、標題列不變高。
- **D41 分頁的步驟號碼（Tabs 的 `steps`）**：1、2、3…放在名稱前面、取代圖示（號碼和圖示並排太擠，窄畫面的分頁列也會變寬；照順序做的分頁，順序比圖示重要）。
  號碼 `aria-hidden`：分頁在清單裡的位置螢幕閱讀器會念（「第 2 個，共 4 個」），名稱照舊。樣子是第二批的小標層次：目前的分頁主色字、主色細框、粗體，其他灰字、灰框，**不是實心主色**；
  沒有「完成」（分頁可以隨意切換，沒有做完的意思）。
  名稱因此不含號碼：character-select 的分頁以前的名稱是「01角色」…「04匯出」（工具自己的號碼是普通文字），現在是「角色」…「匯出」；號碼念出來沒有幫助，主控同意（修正輪 L2）。
- **D42 Stepper 的號碼圓不再實心，完成的實心綠也拿掉**：目前＝主色字、主色細框（卡片照舊淡主色底），完成＝綠色的勾、綠框，還沒到＝灰字、灰框；三種靠顏色＋形狀（勾）分得出來，
  字與勾對底 ≥ 4.5、框 ≥ 3（`tests/unit/ui-polish-4.test.ts`）。實心綠不留：目前的步驟改成細框之後，實心的完成步驟會比目前的步驟還搶眼（第二批沒改的原因），
  而且實心色塊只留給主要按鈕（StepNav 的「下一步」）。號碼圓沒有底色：第一版用 `--surface-raised`（和分段選擇的浮起一樣），深色時灰框對它只有 2.86，拿掉底色後灰框疊在卡片
  （`--surface`、滑鼠移上去 `--surface-2`）上 ≥ 3。用到的 obs-tachie、plot-deck 跟著變（共用元件的預設，派工指定一起看）。
- **D43 頁首的「匯出」捷徑**：
  - **選填、由匯出區登記**（`ExportPanel` 的 `headerShortcut`）：匯出區掛上去才有按鈕（開頁畫面、匯出區在別的分頁時沒有），不必在 ToolShell 另外設定、也不會指到不存在的匯出區。
  - **不是實心主色**：主要動作是匯出區裡的「匯出」與結果卡的「下載」；頁首這顆只是捷徑，和「專案」同一種一般按鈕。字是「匯出」（用詞表），名稱「前往匯出區」（包含看得到的字），
    按了不會直接匯出。位置在工具自己的按鈕後面、說明前面。
  - **放不下時只有圖示，還是放不下就不顯示**（派工的兩種都用）：先「圖示＋匯出」、再「只有圖示」（名稱照舊、有滑鼠提示），都會讓頁首變高或橫向凸出去時不顯示——不顯示時匯出區照舊在原來的地方，
    少的只是捷徑。量法同第二批的膠囊（D19），比的是「沒有這顆、膠囊是一行字」＝改版前的頁首，所以任何寬度都不比改版前高。**捷徑比膠囊優先**：兩個都放不下時捷徑保留、膠囊變一行字
    （膠囊和一行字的內容一樣，只差樣子；捷徑少了就少一個功能）。實測 600～1280 每 10 px 與 390／360／320（4.4 節）：開頁還沒改過設定時，magic-circle 全部是完整的，geo-bloom、loading-maker 在 640 px 不顯示、
    650～680 px 與 320 px 只有圖示；改過設定之後膠囊的字比較寬（「已自動儲存（時:分）」），magic-circle 的膠囊在 640、650 px 變一行字，geo-bloom、loading-maker 的捷徑在 650／660／670 px
    不顯示（驗證者量的）。**斷點會跟著膠囊的字與工具自己的按鈕變**，所以擴大到別的工具時每個工具都要重新掃描（頁首高度與橫向寬度，像 4.4 節那樣）。
  - **焦點放在第一個控制項**（格式），不是標題：按這顆就是要匯出，鍵盤再按 Tab 就到下一個設定與「匯出」；控制項都停用時（例：era 檢算有錯誤）放在標題，螢幕閱讀器念「匯出」。
  - **捲動**（修正輪 L1：先捲動、再 `preventScroll` 給焦點，焦點放在選項組裡選中的那一項，平滑捲動才不會被焦點打斷）：`block: 'nearest'`——匯出區比畫面矮時捲到剛好整個看得到（不會把它頂到最上面、蓋在固定的頁首底下），比畫面高時對齊開頭（`scroll-mt-16` 讓開頭不在頁首底下）；
    減少動態時直接跳過去。
- **D44 StatGrid 的樣子照 world-map**：淡底、置中、標籤 12 px 灰字、數字 600，`<dl>`。world-map 換成它之後畫面逐像素相同；cross-section 試用、跟著共用的樣子
  （拿掉自己的框、靠左與 700）。單位是數字後面的小字（例：「8.2 秒」）。
- **D45 開頁的範本畫面**：
  - **放在預覽區、不自動彈出對話框**：作業是新的時預覽本來就沒有東西要看（或只是預設的作品），範本卡放在那裡「先給成品」；設定欄照舊可以用，改了任何東西就回到平常的預覽。
    原本的範本對話框、設定欄的範本區、整頁的範本一覽（cutin、pair-maker、speech-bubble…）都不改，對話框照舊從原本的按鈕打開。
  - **只在作業是新的時出現**：第一次造訪（沒有自動儲存）與清空之後。開過的人（有自動儲存）開頁照舊回到上次的作業，不顯示——**沒有這個鍵就看自動儲存**，所以改版前就在用的人不會突然看到。
  - **「上次的作業」＝最近一次清空之前的作業**：自動儲存的那一份開頁就已經載入了，開頁畫面能給的「上次」只有清空前的那一份；以前清空就沒了（magic-circle 的「新的空白魔法陣」連復原紀錄也清掉），
    現在在開頁畫面上多一段可以反悔的時間，重新整理也還在。**不和自動儲存打架**：它存在另一個鍵（`trpg-toolkit:start:<工具 id>`），自動儲存照舊存目前的作業；只在使用者按
    「回到上次的作業」時才換回來（可以復原），開始了別的就丟掉，不會自動蓋掉任何東西。清空之後又沒開始、再清空時留著原本的（不會被空白蓋掉）。
  - **新的 localStorage 鍵**：`trpg-toolkit:start:magic-circle`、`trpg-toolkit:start:geo-bloom`（只有試用的兩個工具；用到開頁畫面的工具才有）。工具的自動儲存、專案檔的格式不變。
  - **有圖片的作業先不要用「上次的作業」**：清空前的作業如果引用 IndexedDB 裡的圖，清空後可能被整理掉（`createStartScreen` 的說明寫了）；試用的兩個工具沒有圖。
  - magic-circle 的「空白的畫布」＝畫布分頁的「空白作品」（保留畫布設定、只清空元素），開頁畫面的範本卡不重複放「空白作品」；geo-bloom 沒有空白的花紋，「用預設值開始」＝關掉開頁畫面、用預設值。
  - 開頁畫面開著時預覽區是範本畫面，所以預覽區的東西看不到：例如 geo-bloom 的「產生」（與種子、固定種子）在預覽區，要先選範本、用預設值開始或改設定才出現。這是預期的（作業還沒開始）。
- **D46 匯出面板可以放沒有像素尺寸的檔**：格式給 `sized: false`；結果卡不顯示尺寸（不是寫 0 × 0）、照舊顯示大小，預覽格放檔案類型的圖示；「尺寸」（倍率）欄藏起來。
  `ExportOutput` 的寬高改成選填（給文字檔的工具不用填假的 0）。**era-map-puzzle 改用**（規格 D12 修訂）：D12 不放的理由只有「0 × 0」，現在沒有了；放進匯出區後所有的檔都在同一個地方
  （同一種結果卡、資訊列有 FILE 代碼，頁首的捷徑以後也指得到）。「GM 台本」區塊照舊有下載、複製、預覽（讀、複製到聊天室是它的主要用法，下載多一個入口不衝突），GM 整組 ZIP 照舊；
  兩個地方下載的 TXT 逐位元組相同（e2e）。
- **D47 試用的工具**：summary＝vhs-frame、character-select；步驟號碼＝era-map-puzzle、character-select（Stepper 的 obs-tachie、plot-deck 跟著共用元件）；頁首的捷徑＝magic-circle、geo-bloom、
  loading-maker（匯出區在畫面外最遠、設定欄長；不挑 handout-maker）；StatGrid＝world-map（換掉原本的）、cross-section；開頁畫面＝magic-circle、geo-bloom（範本是整份作品、沒有圖片）。
  第三批改過的檔都沒動（world-map 只改 `editor/Inspector.tsx`）。
- **D48 要不要改成全站預設**（建議，主控與使用者決定）：
  - summary：**不改成預設**（要每個工具自己寫「值」）；建議在預設收合、內容是一個開關或一個數的區塊逐步加（token-maker、map-editor、scenario-timeline 這類）。
  - 步驟號碼：**不改成預設**（大部分的分頁是分類不是步驟）；照順序做的再加（目前看到的只有這兩個）。Stepper 已經是共用元件的預設。
  - 頁首的捷徑：**建議擴大**到 2.4 節表裡匯出區在畫面外的工具（prose-card、scene-transition、floria-veins、vhs-frame、map-fx、screenshot-fx、lock-screen、bg-motion…），
    做法是在那些工具的 ExportPanel 加 `headerShortcut`，每個工具的基準圖 2 張；不建議在 ExportPanel 改成預設（一頁有好幾個匯出區、匯出區本來就在畫面裡的工具不需要）。
  - StatGrid：**有「標籤＋數字」小格的工具逐步換**（room-zip 首頁、session-log 的統計）。
  - 開頁畫面：**不改成預設**；建議只給「範本是整份作品、沒有圖片」的工具（text-fx、table-buttons、qr-maker 的外觀範本是部分設定，不適合）。
  - 沒有像素尺寸的檔：是 API，沒有預設可改；以後有 TXT、JSON 輸出的工具直接用。
- **D49 用詞**（DESIGN.md 第 5 節）：目前的值（區塊標題的 summary；說明裡）、步驟號碼、開頁的範本畫面（開頁畫面）、空白開始、用預設值開始、開啟專案檔…、上次的作業、回到上次的作業、
  「（M/D HH:MM 重設之前）」、前往匯出區（頁首「匯出」捷徑的名稱）、摘要小格（StatGrid）。

### 8.5 第五批（工作台推廣）

（第四批用 D40～D49；第五批從 D60 起，第六批從 D80 起。）

- **D60 Stage 的預設改成工作台，`surface="plain"` 是以前的樣子**：使用者 2026-12-14「推廣到建議的 27 個」。照 D29 的做法：預設 `'desk'`，「不給」的舊樣子改名 `'plain'`（素色），
  不適合的工具明寫並寫理由——讀程式的人看得出哪些是刻意保留、哪些是用預設。`plain` 的程式路徑和以前不給時是同一條（只改了預設值），所以明寫 `plain` 的工具畫面一個像素都不變
  （21 頁計算樣式逐元素相同、195 個截圖測試不加旗標全過，4.5 節）。新的 Stage 呼叫不寫 `surface` 就是工作台；要素色的工具自己寫。
  `ImageFxPreview` 加 `surface`（轉給它的 Stage），讓 map-fx、screenshot-fx 在呼叫的地方明寫。元件展示頁的工作台示範的選項改叫「素色（原本）」。
- **D61 疊在畫面上的 17 個明寫素色**：cutin、lyric-fx、text-fx、typewriter、speech-bubble、apng-wipe、bg-motion、char-cutin、loading-maker、scene-transition、ui-frame、foreground-frame、
  geo-bloom、gif-combiner、music-frame、vhs-frame、video-anim。理由同 3.3 節：預覽的 16:9 是整個畫面（OBS、CCFOLIA 的疊加、轉場），不是一張紙；常切到示意場景、背景圖看疊在真實背景上的樣子，
  四周多一圈有點格、有陰影的桌面會影響判斷字與邊的對比；scene-transition 本來就是「背景只在內容裡」。
- **D62 逐個看的 8 個：這一批明寫素色，建議**（主控與使用者決定；暫時的建置把它們換成工作台〔看完還原、重新建置〕，1280／390 × 深淺色和素色並排看過，scratchpad 的 `impl-ui5a/pw/look8.cjs`；截圖看完刪掉）：
  - **建議改成工作台**：bg-remover（去背後的透明範圍和圖的邊界分得清楚：素色時棋盤格鋪滿整個舞台，看不出圖到哪裡為止；放大、平移時照常）、
    line-boil（一張插畫，和 G3 的頭像、棋子同類）、variant-manager（差分圖的邊界清楚，背景選項只有透明、黑、白）、
    ccfolia-cropper（圖的範圍清楚，裁切框與框外變暗的部分照舊在圖上；**臉部對齊模式**〔`FacePreview`，舞台的大小是臉部版面〕要另外看過再改）。
  - **建議不改**：anime-rig（背景由工具控制：透明、綠幕給 OBS 去背、深色；預覽是要被擷取的畫面，桌面與陰影會進到擷取裡；這一次沒有 PSD 沒看到預覽）、
    table-buttons（預設的深灰底是 CCFOLIA 的盤面，改成工作台後只剩按鈕四角一點深灰，看不出放在盤面上的樣子）、
    map-fx、screenshot-fx（輸出是整個畫面的影片，和轉場類一樣；編輯時常放大到框裡，桌面也看不到；`ImageFxPreview` 自己有底色選項）。
- **D63 3.3 節沒有列到的 Stage**：
  - handout-maker：照舊明寫 `surface="desk"`（第三批試用時寫的，和預設相同，不動）。
  - map-fx 的「移動路線」平面圖（`WalkPlan.tsx`，第二批的 3D 走廊的平面圖）：素色，和同一個工具的舞台一樣，跟著 D62 的決定一起改。
  - 元件展示頁：示範動畫（預設分頁；骰子落下的透明動畫，同 OBS 類；實作者照這個組合寫動畫工具）、G1「文字演出」、G2「轉場與動態」三處（轉場、圖片動態、版面吸附）、
    G3 的裁切框（同 ccfolia-cropper）是素色；G3 的頭像版面（同 icon-maker）、「圖片」分頁的貼紙操作層（同 social-post）用預設的工作台；工作台示範可以切換。
    所以元件展示頁現有的 3 張基準圖（預設分頁、控制項分頁）不變。
  - `ui/CropFrame.tsx`、`LayoutCanvas.tsx`、`LayoutEditor.tsx` 說明裡的 `<Stage …>` 只是用法範例，不動。
- **D64 27 個工具**：都用預設，不用改程式；只有 card-print 的紙拿掉畫布的 `shadow-1`（工作台給紙的陰影，兩層疊在一起邊比別的工具重）。
  「符合畫面」的倍率小一點（1280 寬少 0～6 個百分點、放不下時 1～6，390 寬少 0～2；3.5 節的表），是工作台留白的代價（同 handout-maker 的 98% → 93%）；作品放得下時照舊 100%（qr-maker、scratch-card 的 1280）。
  工具自己的預覽背景（clue-map 的黑白透明、scratch-card 的白黑透明、rpg-screenshot 的預設黑、scenario-text 的示意場景…）只鋪在作品上；scratch-card 的作品是卡片加 2 px 的框，
  圓角外露出預覽背景。疊在作品上的控點、熱點、選取框都在 Stage 的內容裡，點選、拖曳、縮放的座標換算沒有變（4.5 節：6 個工具的操作序列兩版逐步相同）。
- **D65 PanZoomViewport 的預設不改**（派工）：era-map-puzzle（A／B 兩張紙，`sheet` 要先能給兩個範圍）、floria-veins、magic-circle、tile-map 要各自給 `sheet` 並把 `draw` 改成只畫作品，
  寫在 TODO 第三批「還沒做的」；height-board 不適合（盤面永遠填滿畫面）。
- **D66 lock-screen 頁首的「匯出」捷徑**：匯出區在預覽欄的下面（1280 × 800 開頁只露出標題，第四批 2.4 節的表），照第四批 D43 給 `headerShortcut`。
  600～1280 每 10 px 與 390／360／320（72 個寬度）頁首高度和改版前差 0、沒有新的橫向捲動；完整 63、只有圖示 6（600、680～710、320 px）、不顯示 3（650～670 px）；
  680～740 px 有 6 個寬度膠囊因為捷徑變成一行字（捷徑優先，D43）。開頁還沒改設定時量的；斷點會跟著膠囊的字變（D43）。匯出區裡有兩個分段選擇，焦點在第一個（格式）。
- **D67 token-maker 區塊標題的值**：預設收起來的三個區塊（色彩調整、參考輪廓、自訂外框與遮罩）都加——收起來時才看得到值，預設收起來的區塊是最需要的；
  值短（改過的項目、種類與輔助線、讀入了什麼），都沒有時寫「未調整」「關閉」「沒有」，一眼看得出有沒有動過。其他 21 個區塊預設展開（使用者自己收起來才看得到），
  多半是好幾個控制項（外框樣式、名字、徽章、光照…），要寫值得先決定寫哪一個，這一批不加。派工舉的「邊框、陰影」這類設定在 token-maker 是「外框樣式」區塊與「出框」區塊裡的「陰影」滑桿，都在預設展開的區塊裡。
- **D68 用詞**：素色（Stage 的 `surface="plain"`；程式的說明、元件展示頁的選項「素色（原本）」；DESIGN.md 第 5 節）。token-maker 的值「未調整」「關閉」「沒有」、「・」分開，
  照 vhs-frame（第四批）的「關閉」。

### 8.6 第六批

（第五批用 D60 起；第六批從 D80 起。）

- **D80 頁首的「匯出」捷徑擴大到 7 個工具**：prose-card、scene-transition、floria-veins、vhs-frame、map-fx、screenshot-fx、bg-motion（兩種模式）——2.4 節的表裡匯出區在
  1280 × 800 開頁時在畫面外或只露出標題的工具（lock-screen 也是，歸第五批；使用者說「約 8 個」）。做法照第四批（ExportPanel 的 `headerShortcut`，D43），沒改共用的量法：
  頁首放不下時只有圖示、還是放不下就不顯示，捷徑比膠囊優先。斷點跟著膠囊的字與工具自己的按鈕變（第四批 L5；改了哪個設定也會讓膠囊的寬度不同、差幾十 px，修正輪 L3），每個工具都重新掃描、記在 3.6 節的表（開頁後改第一個設定時量的）：
  600～1280 每 10 px 與 390／360／320，對 `d1fa8d9` 頁首高度差 0、頁首沒有橫向凸出、按鈕都在畫面裡。
  - 視窗變窄時，捷徑在那一格的動畫時間（`requestAnimationFrame`）重新量（第四批的做法），在畫出來之前就換好；只有「改了視窗大小、還沒到下一格就同步量」的腳本會看到一格之前的樣子
    （320 px 時凸出 10 px；第四批的 geo-bloom、loading-maker 也一樣）。floria-veins 的 e2e「390／360／320 沒有橫向捲動」就是這樣量的，改成等兩格再量（4.6 節）。
- **D81 匯出區看不到時不登記捷徑**：捷徑按了要捲得到、焦點要給得進去，所以「掛著但藏起來」的匯出區不登記——prose-card 窄畫面的「編輯」（下載區 `display: none`；
  底部切換列的「儲存」照舊）、map-fx 離開「進階 3D」分頁後藏起來的 3D 匯出區。沒有改共用的登記（不在 `exportShortcut.tsx` 自動判斷看不看得到）：
  藏起來的方式各工具不同（`max-lg:hidden`、`hidden` 屬性、分頁），工具知道什麼時候看得到；共用層要判斷的話得一直觀察大小，第四批的工具也用不到。
- **D82 區塊標題的值加在哪些區塊**（照派工「預設收合、內容是一個開關、一個選項或一個數字」）：
  - map-editor「陰影」（一個開關＋細節，同 vhs-frame 的效果區塊：關著寫「關閉」，開著寫細節「模糊 N・偏移 X, Y」——顏色寫不成短字，不寫）、
    「這張地圖」（網格的種類是一個選項；建地圖時選的，以後在別的地方看不到，收起來時一眼看得到最有用；格子大小每張都是 72 px，不寫）；
  - scenario-timeline「分頁（PNG）」（一個選項，A4 時加頁數，和展開時的說明同一個數；格式是 SVG 時 SVG 不分頁，寫「A4 自動分頁（SVG 不分頁）」不寫頁數——修正輪 L2）；
  - **不加**：map-editor「圖樣細節」（偏移 X、Y、旋轉、縮放四個數，都寫太長、截斷後看不到後面的；只寫一部分會讓人以為其他的沒調）、
    scenario-timeline「圖面的樣式」（十多個獨立的設定，不是一個值）。要加的話建議另外定「和預設不同的才寫」的規則，這一批不做。
- **D83 StatGrid 換掉 room-zip、session-log 自己寫的**：樣子照共用的（D44：淡底、置中、14 px 600、單位小字接在數字後面），版面的變化見 3.6 節的表（數字 20 → 14 px、
  一格矮 14～16 px）；一排的格數、格子的順序、標籤照舊。session-log：
  - 數字照舊從 0 跑到終值（規格 F14），減少動態時直接顯示；testid 與 `data-value` 照舊在數字上（StatGrid 的值裡放一個 `span`，不用 StatGrid 的 `testId`——它放在 `dd` 上，
    `dd` 裡還有單位，終值的屬性也放不進去）。
  - 單位以前在右下角而且螢幕閱讀器不念，現在接在數字後面、照念（「跑團天數 40 天」）。總遊玩時間照 F12 寫「Nh」，不再另外寫「小時」：「3.5h 小時」重複，「h」本來就是單位。
  - 外面照舊是「統計」區塊（`section`，地標的名稱不變）。
- **D84 共用層多兩個選填的 prop**：`ImageFxExportArea` 的 `headerShortcut`（截圖演出、地圖演出的匯出區是它包的 ExportPanel，工具碰不到 ExportPanel；不另做一套，只轉過去）、
  `StatGrid` 的 `testId`（整組的 data-testid；room-zip 的 `room-stats` 要照舊找得到，不在工具裡多包一層）。不給時標記和改版前逐字相同（元件測試鎖住）。
- **D85 建議還可以加頁首捷徑的工具**（這一批沒改，主控與使用者決定；4.6 節「其他工具的匯出區」）：先 era-map-puzzle（1280 × 800 只露出 59 px、390 寬 7 px）、captcha-card（390 寬只露出 16 px），
  其次 id-ticket、handout-maker、social-post（390 寬露出 44～80 px）。做法同 D80：加 `headerShortcut`、每個工具重新掃描頁首、基準圖各 2 張；匯出區會藏起來的照 D81。
  id-ticket 在第五批的 27 個工具裡，要做時和第五批協調。

### 8.7 第七批

（第六批用 D80～D85；第七批從 D90 起。）

- **D90 bg-remover、line-boil、variant-manager 改成工作台**：使用者 2026-12-14「改建議的 4 個」（D62 的建議）。拿掉 `surface="plain"` 和理由，用 Stage 的預設；程式只少這兩行。
  三個都是「一張圖」的預覽，工作台讓透明的範圍與圖的邊界分得開（素色時棋盤格鋪滿整個舞台，看不出圖到哪裡為止）；預覽背景只鋪在圖上（第三批 D24）。
  疊在作品上的東西（bg-remover 的筆刷游標與同色的範圍、line-boil 的固定範圍與筆刷）在 Stage 的內容裡，跟著作品；座標用自己的位置換算，兩版同一串筆畫存的點與匯出逐位元組相同（5.7 節）。
  bg-remover 疊在舞台上的提示（讀取中、處理中、取色、同色的像素數）以預覽欄定位，不是疊在作品上的，沒動。
- **D91 ccfolia-cropper 兩種模式都改成工作台；≥ 1280 px 上下的桌面 12 px**：
  - 看過臉部對齊模式再改（派工）：作品是框加四周 30% 的留白，輸出的框、導引與字都在框裡，位置和大小不變；工作台讓「輸出、框外的留白（變暗）、預覽外面（桌面）」三層分得開
    （素色時留白外面是沒變暗的棋盤格，比留白還亮）。依角色高度：框外變暗到圖的邊為止，圖外是桌面。深色時變暗的部分和桌面接近，作品的邊靠工作台的外圈（對桌面 1.30，同其他工具）；淺色時清楚。
    兩種模式沒有要修的地方，都改。
  - 規格 7.1「預覽區的大小」（1440 × 900 不小於 0.6，7.2 核准 0.62）：四周 24 px 時 0.603，貼著下限、比核准的值退步，所以這個工具 ≥ 1280 px 時上下只留 12 px（`viewportClassName="xl:py-3"`），
    直立的圖（高度先碰到上限）時顯示比例和以前相同（0.623；1280 × 800、1920 × 1080、1366 × 768 也相同）；方圖、橫圖與 1280 × 1024 這類視窗小 1.5～3.4 個百分點，仍在 0.6 以上（驗證者 6.7）。只改這個工具、只在兩欄的版面；共用的 Stage 沒動（`viewportClassName` 本來就可以給）。
    要全站一致（四周都 24 px、0.603）的話拿掉這一行就好，主控決定。
- **D92 「符合畫面」的倍率**（3.7 第 4 點的表）：1280 × 800 少 0～5 個百分點、390 × 844 少 0.8～1.9 個百分點，在第五批 D64 的範圍裡；ccfolia-cropper 1280 寬的直立繪照舊（D91）。
  量法同第五批（開頁或放了內容之後、滑鼠移開、等兩格），但量實際的顯示倍率（`--stage-scale`）：bg-remover、ccfolia-cropper 的 `data-zoom` 以符合畫面為 100%，看不出變化。
- **D93 e2e**：
  - bg-remover「F41」查背景圖的元素改成作品（`[data-stage-background]`）：工作台時預覽背景鋪在作品上，舞台區域是桌面，要查的事不變。
  - ui-polish-5 的「明寫素色」清單拿掉 bg-remover、ccfolia-cropper。
  - 新增 ui-polish-7：4 個工具（ccfolia-cropper 兩種模式）放了圖之後是工作台、作品兩層陰影、疊在作品上的元素在作品裡、預覽背景只換作品（1280 × 深淺色）；
    390／360／320 × 深淺色沒有橫向捲動、作品沒被裁、四周 16 px；ccfolia-cropper ≥ 1280 px 上下 12 px；維持素色的 4 個照舊。這份在改版前的建置上跑深色的 9 項：查工作台的 8 項（1280 的 5 個案例、390／360／320）都失敗、素色那項通過（預期）。
  - 其他寫死的倍率與座標都以符合畫面為準或用元素的位置換算，沒改（2.7 節逐處列）。
- **D94 維持素色的 4 個**：anime-rig、table-buttons、map-fx、screenshot-fx 照 D62，程式沒動（6 個素色的工具逐元素的計算樣式和 `35cd124` 相同，4.7 節）。DESIGN.md 寫「明寫素色」的理由跟著改：
  拿掉「主要在看去背的邊與裁切範圍的」（那幾個現在是工作台），改成「工具自己控制背景、或預覽就是要擷取的畫面」（anime-rig 的綠幕、table-buttons 的盤面、map-fx／screenshot-fx 整個畫面的影片）。
