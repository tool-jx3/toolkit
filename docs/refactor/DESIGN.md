# 設計系統與共用元件

所有工具共用同一套外觀與操作方式。本文件隨元件庫的演進更新；新增共用元件時一併登記在第 4 節的索引與 `reference/`。

## 1. 設計原則

- **工具優先**：左側設定、右側大預覽（手機寬度改上下排列）；最常用的操作放在第一屏。
- **一致**：同一種控制項在每個工具長得一樣、行為一樣（例如色彩欄一定可以輸入色碼與調透明度）。
- **即時**：改設定立刻反映在預覽；耗時的匯出有進度與取消。
- **在地**：只有台灣繁體中文介面；用詞照第 5 節；字型預設用繁中字型。
- **無障礙**：鍵盤可操作、焦點清楚、對比足夠、圖示按鈕有文字標籤（Radix 元件為基礎）。
- **質感細節**（2026-12-13 起，紀錄 [internal/2026-12-ui-polish.md](internal/2026-12-ui-polish.md)）：一個主色（藍；2026-12-23 使用者選的，以前是紫色配米白的底）、深淺兩套，第一次造訪照系統的深淺色；
  回饋做得輕：可以點的卡片滑鼠移上去浮起 1 px、按鈕按下深一階、對話框與通知有短短的進場；動態一律用 `--duration` 類 token，設定減少動態時不動。
  不為了「細緻」降低對比（照第 2 節的 token 測試），不加第二強調色。
  **選取做得輕**（2026-12-13 第二批）：分段選擇、九宮格位置的選取中是軌道上「浮起的按鈕」（`--surface-raised` 底、1 px 主色框、主色粗體字、淡陰影），
  切換鈕、卡片、清單的選取中是淡主色底＋主色框；**實心主色只留給主要按鈕**（和勾選框、開關的「開」、進度條這類控制項本身的標記），一個畫面的實心色塊只剩主要動作。
  **層次**：區塊標題 14 px、700（`SECTION_TITLE_CLASS`），欄位標籤 13 px、500，標題上面需要分類或步驟時用小標（`Eyebrow`：12 px、600、字距 0.08 em、主色）。
  **工作台**（2026-12-13 第三批，選填）：預覽的作品像放在桌上的紙——作品外圍是比面板深一階的工作台（`--desk`）加很淡的點格（`--desk-dot`，每 18 px 一顆，固定不動），
  作品沒有外框線、只有兩層帶主色色調的陰影（`--sheet-shadow`），透明的棋盤格只在作品的範圍裡。用 Stage、PanZoomViewport 的 `surface="desk"`；
  自己寫畫布的工具用 `tk-desk`／`tk-sheet` 兩個 class。第三批在 handout-maker、room-layout（工作台「跟著介面」）、world-map 試用；
  **2026-12-14（第五批）起 Stage 的預設是工作台**：紙、卡、圖檔類的工具（G6、G7、G3 的頭像與棋子等 27 個）不用寫；
  不適合的明寫 `surface="plain"`（素色：以前的樣子）並在旁邊寫一句理由——疊在畫面上的透明動畫與整個畫面（OBS、CCFOLIA 的疊加、轉場；預覽是整個畫面，不是一張紙）、
  工具自己控制背景或預覽就是要擷取的畫面的（anime-rig、table-buttons、map-fx、screenshot-fx）。看去背的邊與裁切範圍的 bg-remover、ccfolia-cropper、line-boil、variant-manager
  2026-12-14 第七批起也是工作台；工作台的內距可以用 `viewportClassName` 調整（ccfolia-cropper ≥ 1280 px 上下只留 12 px，直立的圖高度先碰到上限時，預覽的顯示比例不變；方圖、橫圖與 1280 × 1024 這類視窗小 1.5～3.4 個百分點）。
  PanZoomViewport 的預設不變（工具要各自給 `sheet`、`draw` 只畫作品）。
  **選填的元件**（2026-12-13 第四批，工具逐步採用、不是全站的預設）：區塊收起來時標題列寫目前的值（Section 的 `summary`）、照順序做的分頁加步驟號碼（Tabs 的 `steps`；
  步驟號碼一律是細框，Stepper 也是）、匯出區在畫面外的工具在頁首放「匯出」捷徑（不讓頁首變高）、摘要小格（`StatGrid`）、作業是新的時預覽區先給範本（`TemplateStart`，不自動彈出對話框）。
  2026-12-14 第六批推廣到建議的工具：頁首的「匯出」捷徑 7 個（第五批另有 lock-screen）、區塊標題的值 map-editor 與 scenario-timeline（第五批另有 token-maker）、
  StatGrid 換掉 room-zip、session-log 自己寫的；開頁的範本畫面先不擴大（紀錄 internal/2026-12-ui-polish.md 第六批）。
- **說明的寫法**（2026-12-13）：
  - 控制項底下的說明（Field 的 `hint`、Section 的 `description`）**一行講完**：講這個控制項做什麼、會影響什麼，不講操作步驟。
  - 長的說明（步驟、注意事項、原理、例子）放進頁首的「使用方式」（ToolShell 的 `usage`／`UsageSection`）。
  - 操作提示（拖曳、滾輪縮放、快捷鍵）寫在預覽的狀態列（預覽下面的一行），不要寫在設定面板裡；快捷鍵另外放進 `shortcuts`（按 `?` 看得到）。
- **上線前的介面檢查**：[reference/ui-review.md](reference/ui-review.md)（清單、檢查程式怎麼跑、哪些是誤報）。

## 2. 設計 token（CSS 變數，定義在 `web/src/ui/tokens.css`）

| 類別 | token | 說明 |
|---|---|---|
| 色彩（深色為預設，另有淺色） | `--bg`、`--surface`、`--surface-2`、`--border`、`--text`、`--text-muted`、`--accent`、`--accent-contrast`、`--danger`、`--warning`、`--success` | 主色（accent）沿用首頁的強調色系，對比至少 4.5:1 |
| 字型 | `--font-ui`（Noto Sans TC 與系統字型堆疊）、`--font-mono` | |
| 字級 | `--text-xs`～`--text-xl`；`--text-2xl`、`--text-3xl` | 介面字級 12～20 px；24、30 px 只給倒數、機率、頁面標題這類大字 |
| 間距 | `--space-1`～`--space-8`（4 px 為單位） | |
| 圓角 | `--radius-sm`、`--radius`、`--radius-lg` | |
| 陰影 | `--shadow-1`、`--shadow-2`；`--shadow-lift`（可以點的卡片浮起時）、`--shadow-accent`（主要按鈕的主色陰影，只在淺色） | |
| 動態 | `--ease-out`、`--duration-fast`、`--duration` | 尊重 `prefers-reduced-motion`（減少動態時兩個都是 0）；進場動畫的時間從這兩個算（見下面「進場動畫」） |

另有補充 token：`--surface-3`（hover 底色）、`--surface-active`（按鈕按下的底色，比 hover 再一階）、`--surface-raised`（浮起的選取底：分段選擇、九宮格位置的選取中；
放在 `--surface-2` 的軌道上要「浮起來」，深色比軌道亮一階〔`#2d343e`，和 `--surface-3` 同值；`--surface` 比軌道暗，放上去像凹下去〕、淺色是白；2026-12-13 第二批）、`--input-bg`（輸入框、文字區、選單觸發鈕、數字欄的底色：
深色＝`--surface-2` 的值、淺色＝白；2026-12-13。工具自己寫的輸入欄也用 `bg-input`，不要用 `bg-surface-2`）、`--border-strong`（輸入框邊框，對比 ≥ 3:1）、`--accent-hover`、`--accent-active`（主要按鈕按下）、`--danger-active`（危險按鈕按下）、`--accent-soft`（選取底色）、
`--danger-contrast`／`--warning-contrast`／`--success-contrast`（實心底上的文字）、`--danger-soft`／`--warning-soft`／`--success-soft`（淡底）、
`--focus`（焦點框）、`--overlay`（對話框遮罩：偏冷的暗色）、`--checker-a`／`--checker-b`（透明棋盤格）、
`--desk`（工作台的底：比面板深一階，深色 `#12161b`、淺色冷灰 `#e6eaef`）／`--desk-dot`（工作台的點格：對桌面約 1.37～1.39:1，裝飾、看得到但不吵；高對比時透明）／
`--sheet-shadow`（放在工作台上的作品的陰影：一圈貼近的＋一片大而柔的，都帶主色的色調；深色的貼近那一圈比桌面亮，因為大陰影在暗的桌面上看不出來；高對比時貼近的那一圈改成 `--border-strong`；2026-12-13 第三批）、`--source-outline`（CSS 預覽裡標出來源範圍的粉紅虛線）、`--sticky-top`／`--sticky-bottom`（寬畫面固定欄的上下留白，`sticky-pane` 用；見第 3 節）。深色預設、淺色寫在 `:root[data-theme='light']`；
對比由 `web/tests/unit/tokens.test.ts` 自動檢查（文字 ≥ 4.5:1、輸入框邊框 ≥ 3:1；2026-12-13 起也檢查輸入框底色上的文字與預留字、邊框，按下的按鈕上的文字，
深色的 `--input-bg` 等於 `--surface-2`、按下比 hover 再一階、`--shadow-accent` 只在淺色有值；第二批起也檢查選取中的主色字對 `--surface-raised` ≥ 4.5、
主色框對軌道 `--surface-2` ≥ 3、深色的浮起底比軌道亮、淺色＝白，頁首自動儲存膠囊的點對膠囊底 ≥ 3；第三批起也檢查工作台比面板暗、點格對桌面 1.25～1.6:1、
桌面上的字 ≥ 4.5、作品的陰影兩層而且帶主色的色調、深色貼近的那一圈比桌面亮 ≥ 1.3:1，高對比時點格透明、貼近的一圈是 `--border-strong`〔對桌面 ≥ 3:1〕而且只改這兩個 token）。

**高對比**（2026-12-13 第三批）：`tokens.css` 的 `@media (prefers-contrast: more)` 只改工作台與作品的邊（`--desk-dot` 透明、`--sheet-shadow` 貼近的那一圈用 `--border-strong`），
文字與控制項的顏色不動。強制色彩模式（`forced-colors: active`）時 `tk-desk` 不畫點格、`tk-sheet` 改畫 1 px 的 `CanvasText` 外框（陰影會被拿掉）。

**按下的方向**：深色模式的 hover 往亮的方向（`--surface-2` → `--surface-3`、`--accent` → `--accent-hover`），按下往同一個方向再一階
（`--surface-active`、`--accent-active`、`--danger-active`）；淺色模式往暗的方向。所以「按下深一階」在深色模式是再亮一階，和 hover、原本的底色都分得出來。

**進場動畫**（2026-12-13）：關鍵影格在 `styles.css`（`tk-dialog-in` 淡入＋往上 6 px、`tk-toast-in` 從右邊滑入、`tk-fade-in` 淡入），時間從 token 算：
對話框與遮罩 `calc(var(--duration) * 0.8)`＝160 ms、通知 `var(--duration)`＝200 ms。元件一律用 `motion-safe:animate-*`，設定減少動態時根本不套用（不是 0.01 ms）。
只有進場、沒有退場：關閉時照舊馬上拿掉。視覺基準圖用 `animations: 'disabled'`，不受影響。

Tailwind v4 的主題直接對應這些變數（`web/src/ui/styles.css` 的 `@theme inline`）；元件只用 token，不寫死顏色。
Tailwind 預設的顏色、字級、圓角、陰影、字型都清空了，只能用下列類別（寫了別的沒有樣式也不會報錯，`tests/unit/tailwind-classes.test.ts` 會擋下）：

| 用途 | 類別 |
|---|---|
| 底色 | `bg-bg`、`bg-surface`、`bg-surface-2`、`bg-surface-3`、`bg-surface-active`、`bg-surface-raised`、`bg-input`、`bg-accent`、`bg-accent-active`、`bg-accent-soft`、`bg-danger-active`、`bg-danger-soft`… |
| 文字 | `text-fg`（＝`--text`）、`text-muted`（＝`--text-muted`）、`text-accent`、`text-accent-contrast`、`text-danger`… |
| 邊框 | `border-border`、`border-border-strong`、`border-accent` |
| 字級 | `text-xs`～`text-xl`（12、13、14、16、20 px）、`text-2xl`、`text-3xl`（24、30 px，大字） |
| 黑白 | `text-white`、`bg-black`、`border-white`…（可以加透明度）：不跟著深淺色，只用在照片、影片、紙張與玩家畫面上 |
| 圓角／陰影 | `rounded-sm`、`rounded-md`（＝`--radius`）、`rounded-lg`；`shadow-1`、`shadow-2`、`shadow-lift` |
| 動畫 | `animate-dialog-in`、`animate-overlay-in`、`animate-toast-in`（一律寫成 `motion-safe:animate-*`） |
| 其他 | `font-ui`、`font-mono`、`ease-out`、`checker`（棋盤格底）、`tk-desk`（工作台：`--desk` 底＋每 18 px 一顆 `--desk-dot` 的點，點固定在元素上；2026-12-13）、`tk-sheet`（工作台上的作品：`--sheet-shadow`，強制色彩模式改成 1 px 外框；2026-12-13）、`focus-ring`、`sticky-pane`（寬畫面的固定欄，見第 3 節）；深色變體 `dark:`；按下變體 `press:`（`:active` 而且沒有停用、沒有 `aria-disabled`）；`tk-accent-shadow`（主要按鈕的主色陰影，在 components 層，工具給的 `shadow-*` 優先）；`tk-bold-reserve`＋`data-tk-label`（選取時字變粗也不改變寬度：用粗體的寬度佔位，Segmented 的文字選項用；2026-12-13。屬性名不用 `data-label`：scenario-editor 用 `[data-label]` 找段落的標籤） |

可以點的卡片用 `LIFT_ON_HOVER`（`@/ui`，一串 class）：滑鼠移上去浮起 1 px 加 `--shadow-lift`，減少動態時只有陰影、不移動，停用的不浮起
（範本卡 `TemplateGallery`、`ThumbChoice`、首頁的工具卡；2026-12-13）。

選取與層次的共用 class（`@/ui`；2026-12-13 第二批）：
- `RAISED_SELECTED`：浮起的選取（`border-accent bg-surface-raised font-bold text-accent shadow-1`）。沒選的選項給 `border border-transparent`，選取時尺寸不變。
  AnchorPicker、AnchorGrid 用它，Segmented 用 `data-[state=on]:` 的同一組；工具自己寫的單選按鈕組也用它，不要用實心的 `bg-accent text-accent-contrast`。
  切換型按鈕用 `Button`／`IconButton` 的 `pressed`（淡主色底＋主色框與字），不要用 `variant={on ? 'primary' : 'secondary'}`；
  開合面板（`aria-expanded`）、循環切換、選單觸發鈕這類不是切換鈕、只要按下的樣子時用 `Button` 的 `pressedLook`（不加 `aria-pressed`）。
- `PRESSED_CLASS`：按下的樣子的顏色（`border-accent bg-accent-soft text-accent`，再加 `border`）。工具自己寫的切換鈕、篩選、選項小按鈕用它。
  有顏色意思的選取（例：house-rules 的 ○ 綠、× 灰、※ 橘、scenario-cards 的類型色）用浮起的底（`bg-surface-raised shadow-1`）＋那個顏色的框與字
  （淡底疊在面板上，有色的字常常不到 4.5；浮起的底在淺色是白，顏色只要在 `--surface` 上 ≥ 4.5 就夠）。
  實心主色只留給「現在該按這個」的主要動作（2026-12-13 起全站工具都照這個，紀錄 2.2 節）。
- `SECTION_TITLE_CLASS`：區塊標題（`text-base font-bold text-fg`＝14 px、700）。Section 的標題，和 Section 同一層的卡片標題（ExportPanel、TextOutputPanel、PostEditor）都用它；
  區塊裡面的小標題（ItemListEditor、PartPicker、SelectableCardList、ObsGuide 的清單標題）照舊 13 px、600，欄位標籤 13 px、500。
- `EYEBROW_CLASS`／`Eyebrow`：小標（12 px、600、字距 0.08 em、主色，繁中不轉大寫），放在標題上面的分類、步驟、麵包屑。

主題切換：`useTheme()`／`setTheme('light' | 'dark')`（記在 localStorage `trpg-toolkit:theme`，所有工具共用；頁首有切換按鈕）。
**第一次造訪照系統**（2026-12-13）：沒有存過時照 `prefers-color-scheme`（系統淺色 → `data-theme="light"`；深色 → 不設，深色是預設），在 `<head>` 裡同步決定（`build/plugins.ts` 的 `THEME_INIT`），
開頁不閃；系統的深淺色改了、使用者又沒選過時即時跟著（`THEME_INIT` 與 `useTheme` 都聽 `(prefers-color-scheme: light)`，規則是 `ui/theme.ts` 的 `preferredTheme`）。
按過一次頁首的切換就存起來，之後照存的、不再跟系統。e2e 的設定是 `colorScheme: 'dark'`，所以視覺基準圖照舊是深色。

## 3. 版面

- **ToolShell**：頁首（← TRPG Toolkit、工具名、群組分頁、快捷鍵與說明按鈕）＋主體（設定面板＋預覽區）＋頁尾（靈感來源）。
- 設定面板：分頁（Tabs）→ 區塊（Section，可收合）→ 欄位列（Field：標籤、控制項、說明）。
- 預覽區：預覽舞台（Stage）＋播放列（Transport，動畫工具才有）＋匯出區（ExportPanel）。
- 斷點：≥ 1024 px 左右排列；< 1024 px 上下排列，預覽在上；390 px 寬不得出現橫向捲動。
- 桌面版的預覽欄固定在畫面上（sticky），內容比畫面長時自己捲動。固定欄一律用共用的 **`lg:sticky-pane`**（`styles.css`）：
  `top: var(--sticky-top)`（4rem，頁首約 49 px 下方）、`max-height: calc(100dvh − var(--sticky-top) − var(--sticky-bottom))`（`--sticky-bottom` 4rem＝頁尾約 43 px＋主體下邊距 16 px）、`overflow-y: auto`；
  捲到頁尾時固定欄才不會被往上推到頁首底下、點不到（原本的 `top-16`＋`max-h-[calc(100dvh-5rem)]` 會被推上去約 43 px；coc-npc 對等驗證 F34）。
  ToolShell 的預覽欄、工具自己的固定欄（coc-npc 的清單與輸出、emotion-maker、session-report）都用它；固定欄下面還有別的內容（例如 session-report 的免責聲明）時，在同一個元素加大 `--sticky-bottom`（`lg:[--sticky-bottom:7rem]`）。
  Stage 的高度跟著內容比例，最高 60dvh／560 px（工具可以用 `maxViewportHeight` 或 CSS 變數 `--stage-max-h` 放寬，例如立繪裁切器 ≥ 1280 px 時把控制項排到右側一欄、預覽放到 `calc(100dvh - 8rem)`）。

## 4. 共用元件與模組

所有元件與模組的實際寫法都可以在**元件展示頁**看到：`npm run dev` 後開 `/tools/_gallery/`，或建置後的 `next/_gallery/`
（原始碼 `web/src/tools/_gallery/`）。新增共用元件時，一併放進展示頁並登記（見下）。

props、函式與注意事項在 `reference/`，**要用哪個才讀哪一份**（不用先全部讀完）；寫之前先在下面的索引找有沒有現成的，或直接 `grep -rn "名稱" docs/refactor/reference/`。
新增或改了共用元件、模組：在對應的那一份加一列，名稱加進這裡的索引。每一列只寫「怎麼用、要注意什麼」，做法的經過寫在程式註解或規格。

### 4.0 引用方式

- 元件 `import { … } from '@/ui'`（少數從各自的入口：`@/ui/<檔名>`、`@/ui/imagefx`）；模組依資料夾 `import { … } from '@/core/<模組>'`。`@` ＝ `web/src`。
- 每個工具的 `main.tsx` 只寫一次 `import '@/ui/styles.css'`；元件都是受控元件，放在 `Field` 裡會自動關聯標籤與說明。
- 入口（`index.ts`）在 import 時不可以做事，每頁才能只載用到的元件。細節與每個入口的清單：[reference/importing.md](reference/importing.md)。

### 4.1 元件與 4.2 模組的索引

#### 元件

| 查這一份 | 裡面有 |
|---|---|
| [外框、設定面板的結構與基本控制項](reference/ui-shell.md) | `ToolShell`、`ToolParts`（合併的工具）、`SaveAlerts`、`ToolHeader`、`GroupTabs`、`InspirationFooter`、`ThemeToggle`、`Tabs`、`Section`、`Field`、`Show`、`FieldRow`、`FieldScope`、`Button`、`IconButton`、`Toggle`、`Segmented`、`AnchorPicker`、`Select`、`TextInput`、`TextArea`、`NumberInput`、`OptionalNumberInput`、`@/ui/OptionalNumberInput`、`NativeNumberInput`、`Slider`、`Tooltip`、`Kbd`、`SizeBadge`、`Eyebrow`、`StepNumber`、`StatGrid`、`MyPicsButton`、`MyFilesButton`、`SoundLibraryButton`、`Notice`、`CopyDiagnostics`、`ColorField`、`ColorPicker`、`HsvPanel`、`@/ui/HsvPanel`、`GradientField`、`@/ui/GradientField`、`FontPicker`、`LocalFontDialog`、`ImageDrop`、`FileDrop`、`ArtLibraryButton`、`ArtGallery`、`MyPicsButton`、`ThumbnailList`、`CropDialog`、`@/ui/CropDialog`、`CropConfirmSummary`、`QrEmbedFields`、`QrEmbedCheck` |
| [預覽、播放、匯出、範本、專案、對話框](reference/ui-output.md) | `CharacterPickButton`、`SendCardsButton`、`EraCheckButton`、`PuzzleField`、`MagicPickButton`、`HeadPickButton`、`Stage`、`Transport`、`@/ui/clipMovie`、`SpriteSheetExport`、`@/ui/SpriteSheet`、`@/core/timeline/sheet`、`usePlayback`、`useVideoPlayback`、`@/ui/useVideoPlayback`、`useAudioPlayback`、`ExportPanel`、`useZipJob`、`TemplateGallery`、`TemplateStart`、`ProjectMenu`、`WorksDialog`、`Dialog`、`GuidedTour`、`@/ui/GuidedTour`、`ConfirmDialog`、`ChoiceDialog`、`InteractiveHtmlDialog`、`ShareLinkDialog`、`@/ui/InteractiveHtmlDialog`、`ShortcutHelp`、`UsageSection`、`DocToolShell`、`@/ui/DocToolShell`、`PictureStage`、`PictureExport`、`@/ui/docFields`、`createChibiFields`、`@/ui/ChibiFields`、`HandoffInbox`、`SendMapButton`、`useSendOver`、`SessionPickButton`、`MyTablesButton`、`SpinPageButton`、`LazyPick`、`CutoutButton`、`FaceButton`、`@/ui/HandoffInbox`、`@/ui/PoseThumbs`、`ImageChoice`、`@/ui/ImageChoice`、`PickList`、`@/ui/PickList`、`EmblemPicker`、`EmblemGlyph`、`@/ui/EmblemPicker`、`PictureMotionStage`、`PictureMotionExport`、`@/ui/PictureMotion`、`PlayerHtmlButton`、`MountedPlay`、`@/ui/PlayerHtml`、`PicturePdfButton`、`@/ui/PicturePdf`、`DocImage`、`useAssetCleanup`、`@/ui/DocImage`、`SecretFields`、`@/ui/SecretFields`、`PictureHandles`、`@/ui/PictureHandles`、`PictureToolShell`、`@/ui/PictureToolShell`、`AudioExport`、`@/ui/AudioExport`、`usePictureFonts`、`@/ui/usePictureFonts`、`createTextShelf`、`TextHero`、`TextCard`、`Pills`、`@/ui/TextShelf`、`PolishPanel`、`@/ui/Polish`、`PictureFonts`、`@/ui/usePictureFaces` |
| [文字演出、OBS 疊加、轉場、書頁、團報](reference/ui-text-obs.md) | `Checkbox`、`IssueList`、`ThumbChoice`、`@/ui/ThumbToggles`、`LoopThumb`、`AdvancedToggle`、`TextOutputPanel`、`ColorPairList`、`@/ui/ColorPairList`、`ContextMenu`、`MenuButton`、`FontPoolList`、`@/ui/FontPoolList`、`PathPad`、`@/ui/PathPad`、`AudioDrop`、`AudioPlayer`、`LyricStyleControls`、`@/ui/LyricStyleControls`、`CssPreviewFrame`、`@/ui/CssPreviewFrame`、`CssExportPanel`、`@/ui/CssExport`、`SourceUrlField`、`ObsGuide`、`@/ui/ObsGuide`、`Stepper`、`StepNav`、`@/ui/Stepper`、`AnchorGrid`、`ItemListEditor`、`@/ui/ItemListEditor`、`TestValueRow`、`TestValueShortcuts`、`@/ui/TestValueRow`、`MessageComposer`、`@/ui/MessageComposer`、`GestureScope`、`EffectGrid`、`@/ui/EffectGrid`、`ErrorBoundary`、`KeyframeTable`、`@/ui/KeyframeTable`、`PagedViewport`、`@/ui/PagedViewport`、`HighlightTextArea`、`@/ui/HighlightTextArea`、`PostEditor`、`@/ui/PostEditor` |
| [立繪工作台、版型畫布、3D、AI 模型、圖片演出](reference/ui-canvas.md) | `LayoutEditor`、`@/ui/LayoutEditor`、`PanZoomViewport`、`@/ui/PanZoomViewport`、`CropFrame`、`@/ui/CellPainter`、`@/ui/CropFrame`、`SortableList`、`LayerList`、`useSortable`、`ImageSampler`、`@/ui/ImageSampler`、`PartPicker`、`@/ui/PartPicker`、`SelectableCardList`、`@/ui/SelectableCardList`、`Chips`、`WindowDrop`、`LayoutCanvas`、`@/ui/LayoutCanvas`、`RichTextField`、`@/ui/RichTextField`、`RichTextEditor`、`@/ui/RichTextEditor`、`ImageFrameDialog`、`@/ui`、`@/ui/Viewport3D`、`DirectionPad`、`@/ui/DirectionPad`、`ModelCache`、`@/ui/ModelDownload`、`ModelDownloadPanel`、`ProgressBar`、`ImageFxPreview`、`ImageFxEditLayer`、`ImageFxExportArea`、`ImageFxImageSection`、`ImageFxCanvasSection`、`ImageFxShotSection`、`ImageFxCreditSection`、`ImageFxTimingSection`、`ImageFxFramesSection`、`ImageFxZoomControls`、`FxDocSlider`、`FxRangeSlider`、`ImageFxProjectMenu` |

#### 模組

| 查這一份 | 裡面有 |
|---|---|
| [儲存、檔案、素材與模型](reference/core-storage.md) | `@/core/storage`、`@/core/storage/dbSave`、`@/core/handoff`、`@/core/handoff/cards`、`@/core/characters`、`@/core/magic`、`@/core/flat/share`、`@/core/interactive/puzzleFrame`、`@/core/storage/backup`、`@/core/files`、`@/core/models`、`@/core/diagnostics`、`@/core/onnx`、`@/core/assets`、`@/core/mine`、`@/core/share`、`@/core/mirror`、`@/core/worker`、`@/core/peer`、`@/registry` |
| [圖片、顏色、向量圖](reference/core-image.md) | `@/core/vector`、`@/core/image/face`、`@/core/vector/kit`、`@/core/vector/bounds`、`@/core/chibi`、`@/core/flat`、`@/core/vector/pdf`、`@/core/vector/faces`、`@/core/vector/secret`、`@/core/vector/paper`、`@/core/vector/scenery`、`@/core/vector/post`、`@/core/artlib`、`@/core/vector/emblems`、`@/core/vector/papercutCatalog`、`@/core/vector/motifs`、`@/core/vector/charms`、`@/core/vector/heroine`、`@/core/vector/papercuts`、`@/core/vector/witchGlyphs`、`@/core/vector/magicItems`、`@/core/vector/stage`、`@/core/sakugafx`、`@/core/spellfx`、`@/core/handdrawn`、`@/core/pixelicon`、`@/core/y2k`、`@/core/path/clip`、`@/core/pixel`、`@/core/vector/silhouette`、`@/core/popfx`、`@/core/image`、`@/core/compose`、`@/core/sheet`、`@/core/color`、`@/core/colornames`、`@/core/gradient`、`@/core/fxlayers`、`@/core/path`、`@/core/path/rings`、`@/core/decode`、`@/core/shapes`、`@/core/paperWear`、`@/core/paperTexture`、`@/core/paperAging`、`@/core/uvLight`、`@/core/scene`、`@/core/barcode`、`@/core/polish` |
| [時間軸、動畫、影片與編碼](reference/core-motion.md) | `@/core/encode`、`@/core/spin/page`、`@/core/timeline`、`@/core/transition`、`@/core/motion`、`@/core/spinner`、`@/core/video`、`@/core/three`、`@/core/doll`、`@/core/cloth`、`@/core/sdf`、`@/core/audio`、`@/core/audio/ambience`、`@/core/audio/mp3`、`@/core/lyrics`、`@/core/lyricfx`、`@/core/imagefx`、`@/core/css` |
| [字型、排版、文件與互動網頁](reference/core-text.md) | `@/core/interactive/playerCss`、`@/core/interactive/playerKit`、`@/core/interactive`、`@/core/fonts`、`@/core/fonts/bundled`、`@/core/fonts/faces`、`@/core/fonts/site`、`@/core/fonts/outline`、`@/core/lettering`、`@/core/strokes`、`@/core/paged`、`@/core/typeset`、`@/core/qr`、`@/core/textfx`、`@/core/interactive/seal`、`@/core/html`、`@/core/textart`、`@/core/scenarioMarkdown`、`@/core/csv`、`@/core/pdf`、`@/core/pdf/reading`、`@/core/richtext`、`@/core/tiptap` |
| [地圖、方格、規則資料與團務](reference/core-board.md) | `@/core/weighted`、`@/core/rolltable`、`@/core/civilDate`、`@/core/coc`、`@/core/bcdice`、`@/core/wfc`、`@/core/layout`、`@/core/ruler`、`@/core/grid`、`@/core/vtt`、`@/core/sessions`、`@/core/holidays`、`@/core/names`、`@/core/names/corpus`、`@/core/srd5`、`@/core/combat`、`@/core/social` |
| [CCFOLIA 的資料與畫面](reference/ccfolia.md) | `@/ccfolia`、`@/ccfolia/mock`、`@/ccfolia/mock/roomUi`、`@/ccfolia/cutins` |

### 4.3 沒有做成共用的

各工具決定先放在自己目錄的東西與理由：[archive/not-shared.md](archive/not-shared.md)。

## 5. 用詞表

介面一律用台灣繁體中文，用詞照 [reference/glossary.md](reference/glossary.md)。寫介面文字之前先查；新名詞加在那裡。
