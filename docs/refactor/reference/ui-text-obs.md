# 元件：文字演出、OBS 疊加、轉場、書頁、團報（DESIGN.md 4.1）

從 `@/ui` import（寫了別的入口的除外）。先看 DESIGN.md 第 4 節的索引，再來這裡查 props 與注意事項。

## 文字演出（G1：縮圖選項、檢查清單、文字結果、清單、軌跡、音訊）

元件展示頁的「文字演出」分頁示範這一節的元件與 G1 的模組（`web/src/tools/_gallery/sections/G1Demo.tsx`、`g1/`）；
預覽欄換成三種示範動畫：打字（影格表＋鎖定 FPS＋多檔）、循環加工（文字加工＋特效＋用途上限與自動縮小）、卡拉 OK。

| 元件 | 主要 props | 說明 |
|---|---|---|
| `Checkbox` | `checked`、`onCheckedChange`、`label?`（可以是元素）、`aria-label?`、`disabled?` | 清單裡的多選（Radix Checkbox）；單一開關仍用 `Toggle`。在 Field 裡會關聯標籤。 |
| `IssueList` | `items: { level: 'error' \| 'warning' \| 'info', message, id? }[]`、`notice?: { tone: 'error' \| 'info' \| 'success', message }`、`empty?`、`aria-label?`（預設「檢查結果」） | 多級檢查清單：錯誤（紅）→ 警告（琥珀）→ 資訊（灰）排序，每列有給螢幕閱讀器的等級文字；清單是 role=status，上方可放一則訊息（匯出失敗為 role=alert）。搭配 `@/ccfolia` 的 `checkTarget`。`ISSUE_LEVEL_LABELS`。 |
| `ThumbChoice` | `options: { value, label, description?, disabled? }[]`、`value`、`onValueChange`、`draw(ctx, value, t)`、`thumbWidth?`／`thumbHeight?`（畫布像素，預設 192）、`minItemWidth?`（預設 88）、`frames?`＋`fps?` 或 `period?`（一輪幾秒，預設 1）、`stillTime?`（預設 0.25）、`animate?`（預設 true；縮圖不會動的給 false，滑鼠移過去就不用一直重畫）、`renderMeta?` | 即時畫縮圖的單選格線（Radix RadioGroup：方向鍵、空白鍵）：每個選項的縮圖是「目前設定套上這個選項」；平常靜止在 `stillTime`，滑鼠停留或鍵盤聚焦的那一個才循環播放（`data-playing`）；目前選取的有醒目框線（焦點框只在鍵盤聚焦時出現，icon-maker 移植時修正：原本每個選項都一直有焦點框，看不出哪個被選取）。`draw` 換了就重畫，呼叫端用 `useCallback` 包好。靜態縮圖（例如配色卡片的色條）不給 `frames` 即可。 **2026-12-13**：選項用 `LIFT_ON_HOVER`（滑鼠移上去浮起 1 px 加陰影；停用的不浮起）。 |
| `ThumbToggles`（`@/ui/ThumbToggles`，2026-12-23） | `options: { value, label }[]`、`values`、`onToggle(value)`、`draw(ctx, value)`、`size?`（畫布邊長，預設 96）、`minItemWidth?`（預設 72）、`dim?`（預設 true：沒選的淡一點；點一下就選好的清單給 false） | 可以複選的縮圖格（按鈕 `aria-pressed`，選了右上角打勾）。單選用 `ThumbChoice`，只有文字的複選用 `Chips`。第一個使用者：witch-barrier 的「元素」。 **會動的縮圖**（image-motion 新增，不給時行為不變）：選項可以有 `group`（分組小標）；`animate?: 'none' \| 'hover' \| 'always'`（預設 none）、`period?`（一輪幾秒）、`fps?`、`stillTime?`；`draw` 多收到第三個參數 `t`（0～1）。 |
| `LoopThumb` | `width`、`height`、`draw(ctx, t)`、`playing`、`stillTime?`、`frames?`＋`fps?`（依格跳）或 `period?`（秒，連續） | 單張循環縮圖（ThumbChoice、TemplateGallery 的函式縮圖用）；requestAnimationFrame 只在 `playing` 時跑。 |
| `AdvancedToggle`、`useAdvancedMode(toolId)`、`getAdvancedMode`／`setAdvancedMode` | `toolId`、`label?`（預設「顯示進階設定」） | 「進階設定」開關，記在瀏覽器（localStorage `trpg-toolkit:<id>:advanced`），同一頁所有用到同一工具 id 的地方同步；存不進瀏覽器時只在這次開頁有效。搭配 `<Show when={advanced}>`。 |
| `TextOutputPanel` | `text`、`title?`（預設「輸出」，也是輸出欄的名稱）、`count?`（預設「共 N 行」；可給函式算字數，`null` 不顯示）、`hint?`、`copyLabel?`、`messages?: { copied, failed, failedHint, empty }`、`wrap?: 'soft' \| 'off'`、`font?: { family, size?, lineHeight? } \| 'mono'`、`placeholder?`、`actions?`、`messageDuration?` | 純文字結果面板（由文字方框產生器的輸出區提升而來，textbox 改用它、行為不變）：唯讀輸出欄＋「複製」（原封不動，含行尾空白、全形空白；複製後維持全選，**全選時輸出欄、外層捲動區與整頁都不捲動**——焦點 `focus({ preventScroll: true })`、選取後還原捲動位置，共用函式 `selectAllInPlace(textarea)` 也從 `@/ui` 匯出，工具自己的「擲骰並複製」這類按鈕用它〔coc-npc 對等驗證 F27、F28 後修正〕；成功／失敗用 Toast；空白時提示沒有內容）。高度跟著內容；`wrap="off"`＋`font="mono"` 是等寬、不折行、可橫向捲動（文字圖案）。`messageDuration`（毫秒，選填）統一複製通知的顯示時間（不給時照舊：成功與空白 2 秒、失敗依 Toast 預設；text-path 用 3000）。 **`onCopied?(ok)`**（discord-color 移植時新增，選填；不給時行為不變）：每次按「複製」（有內容時）寫完剪貼簿之後呼叫，`ok`＝是否成功——例如依連續複製的次數換下一次的 `messages.copied`（Discord 彩色文字產生器的「已複製！」「雙重複製！」…）。 |
| `ColorPairList`（`@/ui/ColorPairList`） | `items: { id, name, a, b, enabled, custom? }[]`、`onChange(items)`、`aria-label`、`labels?: { a, b }`（預設底色／字色）、`addDefaults?`、`customName?`（預設「自訂」）、`addLabel?`、`sampleText?`／`renderSwatch?`、`onAdded?`、`onRemoved?` | 可勾選＋新增／刪除的配色對清單：每列勾選框、小樣張（底色上寫字）、名稱；自訂的有刪除鈕（內建的不能刪）；下方兩個 ColorField＋「新增」（加在最後、預設勾選）；顯示「已勾選 n／N 組」。 |
| `ContextMenu` | `state: { x, y, items } \| null`（視窗座標；null＝關閉）、`onClose()`、`aria-label?`；`items: { label, icon?, onSelect(), danger?, disabled?, separatorBefore? }[]`；`contextMenuPoint(e)`（contextmenu 事件的位置：滑鼠是指標的位置，鍵盤觸發〔Shift＋F10／選單鍵，座標 0〕時用元素的左下角） | 右鍵選單：在指定的畫面位置打開一個選單（Radix DropdownMenu，外觀同 ProjectMenu；不綁在觸發元素上，由工具決定什麼時候開、有哪些項目，例如右鍵點到畫布上的物件才開）。打開時焦點在第一項，↑↓ 移動、Enter 選取、Esc 或點外面關閉；`danger` 的項目紅色、`separatorBefore` 在前面畫分隔線。`data-testid="context-menu"`。（地圖編輯器移植時新增：畫布上的物件與圖層清單的列共用） |
| `MenuButton` | `label`、`items: { label, description?, icon?, onSelect(), disabled?, shortcut?, 'data-testid'? }[]`、`icon?`、`variant?`（預設 secondary）、`size?`（預設 sm）、`title?`、`aria-*`（`aria-label`、`aria-describedby`…）、`menuLabel?`、`align?: 'start' \| 'end'`、`disabled?`、`data-testid?` | 按鈕＋下拉選單（Radix DropdownMenu，外觀同 ProjectMenu 的選單；按鈕上有 ▾）：每一項可以有第二行說明（小字）、右邊的快捷鍵提示（`comboText`，例 'mod+s' → Ctrl＋S）、停用。↑↓ 移動、Enter 選取、Esc 或點外面關閉。例：劇本排版台的「儲存 ▾」（存到瀏覽器／存成 JSON 檔）。（劇本排版台 2026-10 跟進時新增；其他工具自己用 Radix DropdownMenu 的選單之後可以改用） **2026-12 共用層小修**：`aria-*` 屬性都轉交給觸發鈕（以前只有 `aria-label`），例：skill-card 滿 30 張時「新增」選單鈕以 `aria-describedby` 連到「最多 30 張卡。」；`aria-haspopup`／`aria-expanded`／`aria-controls` 由 Radix 管，不要給。 |
| `FontPoolList`（`@/ui/FontPoolList`） | `items: { id, font: FontValue, label?, enabled, custom? }[]`、`onChange(items)`、`aria-label`、`previewText?`、`addLabel?`、`onAdded?`、`onDuplicate?` | 可複選的字型池：名稱用字型本身顯示（Google 字型只下載名稱用到的字）；下方 FontPicker（Google／電腦／上傳）＋「加入字型」；已在清單裡的不重複加入（改成勾選並呼叫 `onDuplicate`）。 |
| `PathPad`（`@/ui/PathPad`） | `width`、`height`（邏輯尺寸）、`points`、`onChange(points)`（一筆畫完）、`onDrawStart?`、`minDistance?`（預設 2）、`hint?`、`labels?: { x, y, text }[]`＋`labelSize?`／`labelFont?`（疊字）、`disabled?`、`aria-label` | 軌跡繪製區：以邏輯尺寸作畫、等比縮放顯示（不同螢幕結果相同）；滑鼠、觸控、筆（Pointer Events，`touch-action: none`，畫線時頁面不捲動）；按下開始新的一筆、離前一點不到 minDistance 不加點、放開或離開繪製區就結束；主色粗線＋紅色起點；沒有軌跡時中央顯示 hint（不給 hint 就不顯示，例如選了預設形狀時）；`data-points` 是目前的點數。`labelFont` 可以寫 CSS 變數（預設 `var(--font-ui)`，畫到 canvas 前換成實際的字型堆疊；text-path 實作時修正：canvas 的 font 不認 `var()`）。座標工具在 `@/core/path`。 |
| `AudioDrop` | `onFile(file)`、`status?: { tone, message }`、`label?`、`buttonLabel?`、`hint?`、`accept?`（預設 audio/* 與常見副檔名）、`onReject?` | 接受音訊檔的拖放區＋選檔，下方顯示狀態（解碼中、已載入、無法解碼）。解碼用 `@/core/audio` 的 `decodeAudio`。 |
| `AudioPlayer` | `blob: Blob \| null`、`fileName`、`downloadLabel?`（預設「下載 WAV」）、`aria-label?`（預設「試聽」）、`onDownload?`、`loop?` | 試聽播放器（瀏覽器內建控制列）＋下載按鈕；物件網址自動釋放。**`loop`**（ambience-mixer 新增，不給時不循環、行為不變）：試聽時循環播放（聽聽看循環的接縫）。 |
| `LyricStyleControls`（`@/ui/LyricStyleControls`） | `sections`（風格的 `controls`：`@/core/lyricfx` 的 `LyricControlSection[]`）、`settings`、`onChange(patch, kind)`（kind：`'live'` 滑桿／數字欄拖曳中、`'edit'` 顏色〔連續的變更合成一步〕、`'step'` 開關／選項／字型／預設）、`onCommit?()`、`renderRegion?(control)`、`context?`（`{ region }`：控制項的 `when`／`disabled` 的第二個參數）、`userPresets?`／`onUserPresetsChange?(list)`、`persistKey?`、`openSections?`（預設 2）、`disabled?` | 歌詞演出風格的設定面板（lyric-fx 移植時新增）：照風格的 `controls`（純資料）產生區塊（Section，前 `openSections` 個展開、`persistKey:<區塊 id>` 記住展開）與控制項——`slider`（Slider；有 `format` 時標籤右邊顯示換算後的值，例：透視 X 50 → 0.000050）、`number`（NumberInput）、`range`（最小、最大兩個數字欄）、`toggle`、`color`（ColorField）、`segmented`／`select`（選項的值可以是數字）、`font`（FontPicker；有 `nullLabel` 時多一個「同上／另選字型」，值 null＝同上）、`presets`（內建的配色按鈕＋使用者存的〔「存成預設」取名字、每個可以刪除，最多 24 個，由呼叫端保存〕，按一下一起換掉 `keys` 的欄位）、`region`（避開區域，由呼叫端的 `renderRegion` 畫，通常要在預覽上框選；值是呼叫端的共用設定、不在 `settings` 裡，沒有 `renderRegion` 時不顯示）。`when(settings, context)` 不成立的不顯示（值保留）；`disabled(settings, context)` 回傳字串時停用並把字串當成說明（`context` 預設 `{ region: null }`；lyric-fx 2026-10：例如有避開區域時停用出現範圍）。新增一個風格不必寫介面；music-frame 之後併入歌詞演出時用同一個元件。元件展示頁「模組」分頁的「歌詞演出」區塊有示範。 |

```tsx
const [advanced] = useAdvancedMode('cutin');
<ThumbChoice aria-label="文字樣式" value={s.style} onValueChange={setStyle} options={STYLES} draw={drawStyle} frames={15} fps={20} />
<IssueList items={checkTarget(EXPORT_TARGETS[s.target], { format, width, height, frames, lastBytes }).map((i) => ({ ...i, id: i.code }))} />
<TextOutputPanel text={result} font="mono" wrap="off" count={(t) => `${Array.from(t).length} 字`} messages={{ empty: '請先產生' }} />
<PathPad aria-label="繪製區" width={634} height={300} points={path} onChange={setPath} hint="請在這裡畫線" labels={overlay} />
<ExportPanel formats={…} fixedFps={s.fps} colorOptions={[0, 256, 128, 64, 32, 16]} limit={{ bytes: target.maxBytes }} autoShrink={shrinkOnce} onExport={…} />
```

## OBS 疊加（G4：CSS 預覽、輸出與小元件）

元件展示頁的「OBS 疊加」分頁有四個模擬頁（角色狀態頁、房間訊息框、聊天另開視窗、Streamkit）與示範 CSS
（`web/src/tools/_gallery/obs/demoCss.ts`：示範怎麼用 `@/core/css`＋`@/ccfolia` 組出能在真實頁面生效的 CSS，不是任何工具的正式輸出）。
網址加 `?pause=毫秒` 時預覽裡的動畫停在那個時間點（e2e 用）。

| 元件 | 主要 props | 說明 |
|---|---|---|
| `CssPreviewFrame`（`@/ui/CssPreviewFrame`） | `width`、`height`（來源原尺寸）、`css`、`scene?: MockScene`、`overlay?`、`maxScale?`（預設 1）、`maxHeight?`（預設 560）、`gutter?`（預設 32）、`background?`／`defaultBackground?`／`onBackgroundChange?`、`backgrounds?`（`'checker' \| 'dark' \| 'light' \| 'scene' \| 'color'`）、`showBefore?`／`onShowBeforeChange?`、`hover?`／`onHoverChange?`、`pointer?: 'none' \| 'hover'`、`replayKey?`、`pauseAt?`、`onMeasure?`、`measureViewport?`、`measureSelector?`、`sizeNote?`、`ref?: CssPreviewFrameHandle` | 用 iframe 以來源原尺寸排版模擬頁（`@/ccfolia/mock`）並套用 CSS，再等比縮放：倍率＝min(maxScale, (預覽區寬 − gutter) ÷ 來源寬, maxHeight ÷ 來源高)。粉紅虛線標出來源範圍、角落顯示倍率（套用前時加註）、下方顯示「來源大小 寬 W × 高 H」。工具的 CSS 是 iframe head 的第一個 `<style>`，模擬頁原本的樣式在它之後（與 OBS 相同：CCFOLIA 的樣式後插入）。改 CSS 或 `replayKey` 時所有 CSS 動畫從頭播放（先取消全部 CSS 動畫再重建，暫停中改 CSS 也不會留下舊的時長或關鍵影格）；`pauseAt` 讓所有動畫停在第 t 毫秒（測試、截圖）。`hover` 模擬滑鼠移到頁面上：CSS 的 `:hover` 也對 html／body／#root 的 `.tk-hover` 生效，所以「滑鼠移上才顯示」要寫成 `html:hover …` 這類頁面層級的選擇器；`pointer="hover"` 讓真的滑鼠移入也觸發（點擊、捲動、按鍵一律無效）。`onMeasure` 回報來源內容尺寸（場景的 `measure`，或 #root 右下角＋外距、無條件進位），頁面變動與字型載入後重量；`ref.measureWith(css)` 可暫時換一份 CSS 量（例如以 10 個字的名稱估算）。`overlay?`：疊在預覽區（棋盤格那一塊）上的內容，以預覽區為定位基準（`absolute inset-0` 就是整個預覽區），例如「點一下切換說話中」的透明按鈕與狀態標籤；iframe 本身仍然不能操作（obs-tachie 移植時新增）。 |
| `CssExportPanel`（`@/ui/CssExport`） | `css`、`fileName`（主體，會清理）、`fallbackFileName?`、`copiedMessage?`、`savedMessage?`、`onCopy?(ok)`、`onSave?(name)`、`disabledReason?`、`defaultViewerOpen?`、`status?`、`actions?` | 「複製 CSS」（剪貼簿不能用時退回舊式複製；仍失敗就顯示錯誤、展開「查看 CSS」並選取全文）、「儲存 .css」（UTF-8）、可收合的「查看 CSS」（唯讀、行數與大小）、狀態訊息。 |
| `SourceUrlField`（`@/ui/CssExport`） | `url: string \| null`、`placeholder?`、`missingWarning?`、`missingAction?`、`copiedMessage?`、`onCopy?` | 唯讀的瀏覽器來源網址欄＋「複製網址」；沒有網址時按鈕停用，可顯示警告與動作按鈕（例如「前往房間網址」）。放在 Field 裡會關聯標籤。 |
| `ObsGuide`（`@/ui/ObsGuide`） | `urlLabel`、`url?`、`size?`、`login?: 'interact' \| 'swap-url' \| 'none'`、`loginOnly?`、`audio?`、`obs?: { version?, features? }`、`multipleSources?`、`localFonts?`、`extraSteps?`、`disclaimer?`、`children?` | 共用的「在 OBS 裡設定」說明：新增瀏覽器來源、網址、寬高、清空自訂 CSS 再貼上；登入（「互動」，或先把網址換成 https://ccfolia.com/）；透過 OBS 控制音訊；需要 OBS 31 以上的效果；瀏覽器來源不能複製；電腦字型的注意事項；非官方聲明（可換成 Discord 的版本）。 |
| `Stepper`／`StepNav`（`@/ui/Stepper`） | `steps: { label, description? }[]`、`value`、`onValueChange`、`completed?`、`hideDescriptionOnNarrow?`；StepNav：`value`、`count`、`onValueChange` | 帶編號的步驟列（目前步驟醒目、之前的標示已完成、可直接點、方向鍵移動焦點）；上一步／下一步＋「步驟 n／N」（第一步時上一步隱藏但保留位置、最後一步時下一步停用）。 **2026-12-13 第四批**：號碼圓改用 `StepNumber`——目前的步驟是主色字、主色細框（以前實心主色），完成的是綠色的勾、綠框（以前實心綠），還沒到的是灰字、灰框；不再有實心的圓（實心只留給「下一步」這種主要按鈕），目前的步驟照舊有淡主色底的卡片。 |
| `AnchorGrid` | `value: Anchor`、`onValueChange`、`cellSize?`；`ANCHORS`、`ANCHOR_LABELS`、`anchorAxes(a)` | 3 × 3 錨點（左上、上中…右下）單選，方向鍵在兩個方向移動，每格有名稱提示。選取中的格子是浮起的格子（`RAISED_SELECTED`，點是主色；2026-12-13 第二批）。 |
| `ItemListEditor`（`@/ui/ItemListEditor`） | `items`、`getId`、`getName`、`aria-label`、`title?`、`placeholder?`、`getPlaceholder?(item)`（coc-sheet 加的：每一項自己的佔位，名稱空白時的灰字、改名欄與刪除鈕的名稱都用它，例如角色卡名稱空白時顯示調查員姓名；不給時用 `placeholder`）、`selectedId?`／`onSelect?`、`onAdd?`／`addLabel?`、`onRemove?`、`confirmRemove?(item)`、`onRename?`／`renameLabel?`、`renderLeading?`、`renderMeta?`、`renderActions?`、`renderDetails?`、`emptyText?` | 可增刪、選取、改名的清單（角色清單、使用者、預設集、已儲存組合）。標題附數量；新增後游標移到新項目的名稱欄；`confirmRemove` 回傳確認內容時先詢問（說明連帶刪除的資料）。`onRename` 與 `onSelect` 都給時每列的「選取／編輯中」是切換鈕（`Button` 的 `pressed`，選取中是淡主色底；2026-12-13 第二批，以前是實心的主要按鈕）。 |
| `TestValueRow`／`TestValueShortcuts`（`@/ui/TestValueRow`） | `label`、`onLabelChange?`、`value`、`max`、`onValueChange`、`onMaxChange`、`maxLimit?`；快捷鈕：`onApply(kind)`、`kinds?`、`step?`；`applyTestShortcut(kind, value, max, { step, threshold })` | 預覽用的數值測試列（名稱、0～最大值滑桿、最大值欄 1～9999）與 −3／＋3／減半／危急（⌈最大值 × 門檻 ÷ 100⌉ − 1）／歸零／全部回復。 |
| `MessageComposer`（`@/ui/MessageComposer`） | `speakers`、`speaker`／`onSpeakerChange`、`kinds: { value, label, needsResult? }[]`、`kind`／`onKindChange`、`onSend({ speaker, kind, command, result })`、`resultExample?`、`requireCommand?`；`parseComposerText(text)` | 自訂測試訊息：以第一個「\|」（或全形「｜」）分隔指令與結果；空白或缺結果時錯誤提示；`requireCommand` 時需要結果的種類「\|」前面也不能是空的；Enter 送出（輸入法選字中的 Enter 不算）；送出後清空。 |
| `GestureScope` | `gesture`（`historyGesture(store)` 的回傳值）、`children` | 「按下到放開算一步復原」的範圍：包住沒有 `onCommit` 的控制項（例如 `ColorField` 的調色盤），按下時開始手勢、放開（不論放在哪裡，含之後的 click）才結束，拖曳中的變更合成一步。React 事件會穿過 Portal，所以彈出的調色盤也算在裡面。（訊息框產生器移植時新增） |

```tsx
const scene = useMemo(() => createCharacterScene(), []);           // @/ccfolia/mock
useEffect(() => scene.update({ statuses: preview.statuses }), [scene, preview.statuses]);
const css = useMemo(() => buildCss(settings), [settings]);         // 用 @/core/css 組
<CssPreviewFrame width={size.width} height={size.height} css={css} scene={scene} maxScale={2}
  showBefore={preview.before} onShowBeforeChange={(before) => setPreview({ before })} onMeasure={setSize} />
<CssExportPanel css={css} fileName={settings.fileName} copiedMessage={`已複製，請貼到寬 ${size.width} × 高 ${size.height} 的瀏覽器來源`} />
<Field label="瀏覽器來源網址"><SourceUrlField url={characterUrlFrom(ch.id, settings.room)} missingWarning="請先填房間網址與角色 ID。" /></Field>
<UsageSection><ObsGuide urlLabel="角色狀態頁的網址" size={size} multipleSources obs={{ version: 31, features: ['危急演出'] }} localFonts={localFontNames(fonts)} /></UsageSection>
```

## 轉場與動態（G2：效果卡片、節點表）

展示頁「轉場與動態」分頁（`web/src/tools/_gallery/g2/`）：轉場形狀與曲線的效果卡片、節點表、濾鏡卡片（可取消選取）、圖片動態與結尾消失、動畫圖檔解碼＋縮圖清單；預覽欄有轉場（影格表、示意場景背景、預覽速度、預估列與處理量上限）、圖片動態、版面吸附三個畫面。

| 元件 | 主要 props | 說明 |
|---|---|---|
| `EffectGrid`（`@/ui/EffectGrid`） | `items: EffectGridItem<V>[]`（`{ value, label, description?, group?, disabled? }`）、`value: V \| null`、`onValueChange(v \| null)`、`aria-label`、`allowDeselect?`、`draw?(ctx, value, t)`（卡片示意動畫，`t` 0～1）、`thumbWidth?`／`thumbHeight?`（160 × 90）、`period?`（2 秒一輪）、`stillTime?`（0.5）、`animate?: 'hover' \| 'always' \| 'none'`、`columns?`、`minItemWidth?`（132）、`renderBadge?(item)`、`thumbFps?`（縮圖一秒最多畫幾張；一次很多張一直播放時給 12 左右） | 有縮圖的效果卡片（單選，`group` 分組顯示）。radiogroup＋roving tabindex：←→ 依序（跳過停用的）、↑↓ 依實際位置換列、Home／End；`allowDeselect` 時再點一次或空白鍵／Enter 取消（回傳 `null`）。示意動畫只在滑過、聚焦或選取時播放（`animate='hover'`），減少動態效果時停在 `stillTime`；`draw` 換了（例如圖片載入後）卡片重畫。 |
| `ErrorBoundary` | `children`、`fallback?(error, retry)`、`title?`（預設「這一塊沒辦法顯示」）、`description?`、`retryLabel?`（預設「重試」）、`onRetry?`、`onError?(error, info)`、`resetKey?`、`className?` | 錯誤邊界：裡面的元件丟出錯誤（包括 `React.lazy` 的區塊下載失敗）時只有這一塊換成說明框（role=alert、`data-testid="error-boundary"`）與「重試」，頁面其他部分照常；不顯示英文的錯誤訊息（錯誤用 `console.warn` 記下）。「重試」先呼叫 `onRetry`（例：換一個新的 `lazy()`；瀏覽器會記住下載失敗的網址，必要時在網址後加參數）再重畫；`resetKey` 改變時自動重來。map-fx 第二批驗證（N1）時新增；cutin 的 `Boundary` 是同樣的做法（整頁版）。 |
| `KeyframeTable`（`@/ui/KeyframeTable`） | `value: Keyframe[]`、`onChange(keys)`、`curves: { value, label }[]`、`aria-label`、`rules?: KeyframeRules`、`defaults?`＋`onReset?`、`timeUnit?`（秒）、`valueUnit?`（%）、`labels?: { time?, value?, curve? }`、`timeStep?`（0.05）、`valueStep?`（1）、`addLabel?`、`resetLabel?`、`disabled?` | 節點表（時間、數值、到這個節點的曲線）。打字時只改那一格，離開欄位才 `normalizeKeyframes`（排序、最小間隔、數值不倒退、首尾鎖定）；新增插在最大的間隔、刪除到最少個數為止；顯示「n／上限 個節點」與摘要（`keyframe-count`、`keyframe-summary`）。 |

```tsx
// 轉場：抵達時間圖建一次，每格只換查表；影格表＝每格 1 ÷ FPS 秒、停留加在最後一格
const map = useMemo(() => buildArrivalMap(s.shape, 480, 270, s.params), [s.shape, s.params]);  // 旋轉合攏每格重建
const frames = transitionFrames({ duration: s.duration, fps: s.fps, holdMs: s.hold * 1000, roundTrip: s.roundTrip });
const source = sequenceSource({ width: 480, height: 270, frames, renderFrame: (ctx, f) =>
  drawTransition(ctx, map, { progress: getCurve(s.curve)(f.progress), mode: 'cover', softness: s.softness, color: s.color }) });
const playback = usePlayback({ duration: source.duration, loopGap: s.loop ? 0 : 1.2 });
<Stage<StageAnyBackgroundKind> width={480} height={270} backgrounds={['scene', 'checker']} defaultBackground={{ kind: 'scene' }}>…</Stage>
<Transport {...playback} frames={frames} onRateChange={playback.setRate} />
<EffectGrid aria-label="轉場形狀" items={SHAPES} value={s.shape} onValueChange={(v) => v && set({ shape: v })} draw={drawShapeThumb} />
<EffectGrid aria-label="濾鏡" items={FILTERS} value={s.filter} onValueChange={(v) => set({ filter: v })} allowDeselect animate="none" draw={drawFilterThumb} />
<KeyframeTable aria-label="讀取進度" value={s.keys} onChange={(keys) => set({ keys })} curves={CURVE_OPTIONS} defaults={DEFAULT_KEYS} />
<ExportPanel formats={…} fixedFps={s.fps} maxPlays={MAX_PLAYS}
  estimate={{ width: 1280, height: 720, frames: frames.length, duration: source.duration }}
  pixelBudget={{ max: 220_000_000, message: '處理量超過上限，請縮短時間或降低 FPS。' }}
  onExport={(set, { signal, onProgress }) => exportAnimation(source, { …, webpPickSmaller: true, signal, onProgress })} />
```

## 書頁（G6：劇本排版）

展示頁「模組」分頁的「書頁」（`web/src/tools/_gallery/sections/PagedDemo.tsx`）：一串段落自動分頁後放進可縮放的檢視區。實際的用法見劇本排版台（`web/src/tools/scenario-editor/Paper.tsx`）。
分色文字欄與流動分頁見展示頁「模組」分頁的「分色文字欄＋流動分頁」（`web/src/tools/_gallery/sections/FlowDemo.tsx`），實際的用法見 CoC 劇本排版工具（`web/src/tools/coc-typesetter/Editor.tsx`、`book.ts`）。

| 元件 | 主要 props | 說明 |
|---|---|---|
| `PagedViewport`（`@/ui/PagedViewport`） | `zoom`、`onZoomChange?(zoom)`、`contentWidth`（倍率 1 時的內容寬，px）、`minZoom?`（0.15）、`maxZoom?`（3）、`wheelStep?`（每 100 px ×1.12）、`padding?`（16）、`className?`、`aria-label`、`ref?: PagedViewportHandle`（`scroller`、`content`、`fitWidthZoom(min?, max?)`、`revealRect(rect, ratio?)`、`scrollToContentY(y, ratio?)`） | 排好版的 DOM（例如一疊 A4 頁面）用的檢視區（劇本排版台移植時新增；PanZoomViewport 是畫布盤面，這個是 HTML）。內容以原尺寸排版、整個以 transform 縮放，所以分頁不受倍率影響；捲動範圍跟著縮放後的大小，內容比檢視區窄時置中。Ctrl（⌘）＋滾輪以指標位置為中心縮放（指標下的點不動）、Shift＋滾輪左右捲動、中鍵或按住空白鍵拖曳平移（焦點在輸入欄時空白鍵照常打字）。`revealRect` 只在元素看不到時捲動（捲到從上方 ratio 的位置）。外層是 `<section aria-label>`（region）。 |
| `HighlightTextArea`（`@/ui/HighlightTextArea`） | `value`、`onChange`（原生 textarea 的事件）、`lines: HighlightLine[]`（`{ className?, content? }`，每一行一項，行數與 `value.split('\n')` 相同）、`className?`（外框）、`textClassName?`（兩層共用的字型、字級、行高、內距；預設 14.5 px、行高 1.85、下方多留 40% 視窗高）、`highlightClassName?`、`children?`（疊在文字欄上，例如游標旁的選單）、其餘 textarea 的 props、`ref?: HighlightTextAreaHandle`（`textarea`、`wrapper`、`caretPoint(pos)` → `{ x, y, height }`（相對外框、已扣捲動）、`insertText(text, start, end)`、`lineElement(n)`、`scrollToLine(n, ratio?)`、`revealCaret(ratio?, margin?)`） | 分色文字欄（CoC 劇本排版工具移植時新增）：原生 textarea（輸入法、選取、瀏覽器的復原照常），字是透明的，後面墊一層逐行上色的「上色層」（`data-highlight-layer`、aria-hidden；`data-ln` 是行號）。兩層的排版完全相同、捲軸寬度都保留（`scrollbar-gutter: stable`，有實體捲軸的系統也不會錯位）、捲動同步；空行自動補換行。**上色只能改底色、字色、左側色條**，不可以改粗細、字級、字距。`insertText` 用 `execCommand('insertText')`（進入瀏覽器的復原紀錄、觸發 onChange），不支援時改 setRangeText＋input 事件；`caretPoint` 用同樣排版的隱藏鏡像量游標位置（放選單）。 |

```tsx
const vp = useRef<PagedViewportHandle>(null);
<PagedViewport ref={vp} zoom={zoom} onZoomChange={setZoom} contentWidth={mmToPx(210)} aria-label="紙面">
  <div ref={stage} />   {/* paginate() 排好的頁面搬進來 */}
</PagedViewport>
setZoom(vp.current?.fitWidthZoom(0.15, 2) ?? 1);          // 配合寬度
vp.current?.revealRect(el.getBoundingClientRect(), 0.3);  // 看不到時捲到從上方三成處
```

## 社群貼文（G6：團報）

展示頁「模組」分頁的「貼文編輯欄」（`web/src/tools/_gallery/sections/PostDemo.tsx`）。實際的用法見團報產生器（`web/src/tools/session-report/PreviewPanel.tsx`）。（團報產生器移植時新增）

| 元件 | 主要 props | 說明 |
|---|---|---|
| `PostEditor`（`@/ui/PostEditor`） | `value`、`onChange(value, reason: 'input' \| 'insert')`、`title?`（預設「貼文預覽」）、`label?`（文字欄的名稱，預設「貼文內容」）、`account?: { name, handle } \| null`（仿 X 的帳號列，純裝飾）、`toolbar?`（帳號列與文字欄之間）、`placeholder?`、`limit?`（280）、`count?(text)`（預設 `xPostLength`）、`withinLabel?`、`overLabel?(over)`、`copyLabel?`／`copyTitle?`、`postLabel?`（null 不顯示「貼到 X」）／`postTitle?`、`onPost?(trimmed)`（換掉開啟 X 的動作）、`messages?`（複製成功／失敗／空白、發文空白的通知文字）、`actions?`（字數列右邊的按鈕）、`hint?`、`rows?`（14）、`ref?: PostEditorHandle`（`textarea`、`focus({ atEnd? })`、`insert(text, { ownLine? })`、`wrap(open, close)`、`copy()`、`post()`） | 貼到社群的文字：可以直接編輯的文字欄（瀏覽器內建的上下拖曳調整高度，約 180～720 px）＋字數與上限（超過時「超過 N 字」、危險色、`data-over`）＋「複製」「貼到 X」。受控元件；`reason` 分使用者打字（`input`）與 `insert()`／`wrap()`（`insert`），工具可以在套用前記一步自己的復原紀錄。`insert(text)` 在游標位置插入（有選取時取代；欄位沒有焦點時用它最後的選取位置——值被程式換掉後是文字最後面），之後焦點回到欄位、游標在插入的文字後面；`{ ownLine: true }` 時插入的內容自成一行（前後不是換行時補換行，分隔線用）。`wrap(open, close)` 用括號包住選取的文字，之後選取範圍仍在原本的文字上；沒有選取時插入一對括號、游標在中間（團報產生器 P11 新增）。複製原封不動（不去空白），剪貼簿失敗時全選文字並提示手動複製；貼到 X 去頭尾空白後開新分頁（`noopener,noreferrer`），空白時提示、不開分頁。文字欄的底色 `bg-input`（2026-12-13，淺色白底）。 |

```tsx
const editor = useRef<PostEditorHandle>(null);
<PostEditor ref={editor} value={text} onChange={(v, reason) => { pushUndo(); setText(v); }}
  toolbar={<StyleButtons />} actions={<UndoButtons />} hint="字數是簡易計算。" />
<Chips aria-label="符號" items={['★', '━━━━']} onPick={(v) => editor.current?.insert(v)} />
<Chips aria-label="括號" items={['「」', '『』']} onPick={(v) => editor.current?.wrap(v[0], v[1])} />
```
