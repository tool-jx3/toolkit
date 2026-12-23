# 引用方式與打包（DESIGN.md 4.0）

從哪裡 import、每頁只載用到的元件、分開的入口。程式註解寫的「DESIGN.md 4.0」就是這一份。

- 路徑別名 `@` ＝ `web/src`。元件 `import { … } from '@/ui'`（總入口）；2026-10-30 分出去的元件照舊從各自的入口 import（`@/ui/<檔名>`、`@/ui/imagefx`；見下面「分開的入口」）；模組依資料夾 `import { … } from '@/core/<模組>'`。每頁只打包它用到的元件與模組，不管從總入口還是分開的入口 import（見下面「每頁只載用到的元件」）。
- 樣式入口：每個工具的 `main.tsx` 只寫一次 `import '@/ui/styles.css'`（含 Tailwind 與 token）。
- 元件都是受控元件（`value`＋`onChange`），放在 `Field` 裡會自動關聯標籤與說明；需要的 Provider（提示、通知、確認）由
  `ToolShell` 包好，單獨使用時包 `UiProvider`。
- 一個工具的最小骨架：

```tsx
// web/src/tools/<id>/main.tsx
import '@/ui/styles.css';
import { createRoot } from 'react-dom/client';
import { App } from './App';
createRoot(document.getElementById('root')!).render(<App />);

// web/src/tools/<id>/App.tsx
const useSettings = createToolStore('<id>', { size: 48, color: '#ffffff' });
export function App() {
  const s = useSettings((st) => st.data);
  const update = useSettings((st) => st.update);
  return (
    <ToolShell
      toolId="<id>"
      settings={
        <Section title="文字">
          <Field label="字級">
            <Slider value={s.size} onChange={(v) => update((d) => { d.size = v; })} min={8} max={200} unit="px" />
          </Field>
        </Section>
      }
      preview={<Stage width={512} height={512}><canvas … /></Stage>}
    />
  );
}
```

另外要：在 `web/src/registry.ts` 加一筆（id、名稱、說明、群組、`status: 'next'`、靈感來源），
複製 `web/src/tools/_gallery/index.html` 改 `<title>`，介面文字放 `strings.ts`。
上線時，文件才要的欄位（README 的說明、原作的授權、舊版的 commit）寫在 repo 的 `docs/tools.mjs`，在 repo 根目錄跑
`npm run sync-docs` 產生 README、ATTRIBUTION 的工具表（PROCESS.md 第 5 節）。這些不放進 registry：registry 會打包進每一頁，
`web/src` 底下的檔案也會被 Tailwind 掃描（`styles.css` 的 `@source`）。

#### 每頁只載用到的元件（2026-12）

打包器預設把每個模組都當成「import 時可能做事」（有副作用），所以經過總入口 import 一個元件，總入口連帶的每個元件、模組與套件
都會打包進那一頁。2026-12 起建置時把**模組的入口（`index.ts`）標成沒有副作用**，打包器直接連到真正用到的檔案：
`import { Button } from '@/ui'` 只打包 `Button` 和它用到的東西；沒有用到入口自己的任何名稱時，入口本身也不打包。
做法在 `web/build/chunks.ts`（`vite.config.ts` 用它）。

- **入口**＝`web/src/ui`、`web/src/core`、`web/src/ccfolia` 底下的每個 `index.ts`（目前 64 個：總入口 `@/ui`、`@/ccfolia`，
  只有 re-export 的 `@/core/encode`、`@/core/vtt` 等 22 個，有自己程式的 `@/core/files`、`@/core/storage`、`@/core/image` 等 42 個）。
  元件、CSS、其他模組照打包器自己的判斷。
- **入口在 import 時不可以做事**（建置時自動檢查，`importTimeWork`；不符合的不標，而且**建置失敗**並說明是哪個檔的哪一行）。
  頂層只能有：
  - re-export（`export … from`、`export * from`）、import（**不可以是副作用 import 與樣式的 import**：`import './x'`、
    `import './x.css'`、`import s from './x.css'`）、`export { 本地的名稱 }`；
  - 函式、型別（`interface`、`type`、`declare`）、類別的宣告——類別不可以有 `static { }` 區塊與裝飾器，靜態欄位的初值、
    計算的鍵、`extends` 的對象照下一條；不可以用 `enum`、`namespace`、解構；
  - `const`／`let`／`var` 宣告，初值只能是：字面值（字串、數字、布林、`null`、正規表示式、樣板字串、`String.raw` 的樣板字串）、
    箭頭函式與函式運算式、物件與陣列、讀變數與屬性，以及它們的運算（`24 * 60`、`a ?? b`、`x as T`）；
    `new Map()`、`new Set()`、`new RegExp()`，參數裡也只能是這些；
  - 從 zustand import 的 `create(初始化函式)`：建立 store 時就會呼叫初始化函式，所以它只能直接回傳初始狀態
    （`() => ({…})` 或 `{ return {…}; }`），初始狀態照上一條的規則（`create(() => ({ a: compute() }))` 算做事；動作是函式，不在這時執行）。
    `create(persist(…))`、`create(temporal(…))` 這類包了 middleware 的 store 不能放在入口，放在別的檔。
  - 其他的一律不行：頂層的呼叫與指派（`register()`、`window.x = …`、`addEventListener(…)`、`customElements.define(…)`）、
    初值裡的呼叫（`compute()`、`Object.freeze(…)`、`[…].map(…)`）、其他的 `new`、`await`、`if`／`for`。
- **入口連帶的模組也不可以在 import 時做事**：入口標成沒有副作用之後，沒有用到某個模組的頁不會經過入口執行它，所以
  入口 re-export 與 import 的 src 裡的檔（一路往下）在 import 時做「影響別人」的事——頂層的呼叫與指派、`if`／`for`／區塊、
  副作用與樣式的 import、`static { }` 區塊，以及初值裡的指派、`await`、改全域（`window`、`document`、`globalThis`…）或註冊
  （`register…`、`define…`、`addEventListener…`）的呼叫——**建置失敗**，訊息指出是哪個入口、經過哪些檔、第幾行（`moduleWork`）。
  元件常見的 `createContext()`、`forwardRef()`、`memo()` 只建立自己的值，不算。
  **會做事的模組（註冊、全域樣式、polyfill）必須由用到它的檔直接 import**，不能只靠入口 re-export 或連帶。
  這個檢查是啟發式的：初值裡的呼叫只認得名稱（`register…` 等）與改全域的寫法，`export const x = mutate()` 這種普通名稱的呼叫擋不住，
  所以寫會註冊或改別人狀態的模組時，自己照上面那條直接 import。
  只做純計算、結果只給自己用、沒用到時丟掉也無害的（例如查表），列在 `web/build/chunks.ts` 的 `IMPORT_TIME_WORK_ALLOWED`，
  每一項寫理由；目前只有 `core/qr/rs.ts`（Reed-Solomon 的查表，經過 `@/core/qr`）。
  ui、core、ccfolia 裡頂層會做事的非入口模組另有一份已知清單（`tests/unit/build-chunks.test.ts` 的 `KNOWN_MODULE_WORK`，
  2026-12：5 個 Worker 的入口與 `core/pdf/pdf.worker.ts`、`core/pdf/pdfjs.ts`、`core/pdf/content.ts`、`core/qr/rs.ts`）；
  新增這種模組時單元測試失敗，確認它由用到它的檔直接 import 之後再加進清單。
- 2026-12 把 `@/ccfolia` 的 index.ts 原本寫的 `OBS_SELECTORS` 搬到 `dom.ts`、`CcfoliaRoomZipEntry` 搬到 `roomZip.ts`，
  總入口只放 re-export（從 `@/ccfolia` import 的寫法不變）。總入口 `@/ui`、`@/ccfolia` 照舊只放 re-export。
- **新元件放總入口**（`web/src/ui/index.ts` 加一行 re-export），不必再看幾個工具用：沒用到的頁不會載入。2026-10-30 分出去的入口
  照舊能用（不必搬回，`tests/unit/ui-entries.test.ts` 檢查它們都在）；總入口的元件 import 分開的入口也可以，只影響用到那個元件的頁。
  只用到型別時照舊寫 `import type { … }`（`import { type X } from './Y'` 打包後會留下 `import './Y'`）。
- 樣式不受影響：Tailwind 掃描整個 `web/src`（`styles.css` 的 `@source`），每頁照樣只載入同一個 CSS（內容不變；檔名從 `ui-*.css`
  變成 `shared-*.css`，見下面的區塊）。
- **區塊的合併**（`pageChunkGroups`，rolldown 的 `output.codeSplitting.groups`）：只把入口標成沒有副作用時，每頁要載入平均 65 個檔
  （一半以上是 0.2～0.7 kB 的 lucide 圖示，用到同一組頁面的圖示才會在同一個檔）。所以把第一次載入的模組合成四類區塊，門檻是頁數的比例
  （頁數＝首頁、存檔與備份＋registry 的工具頁，工具增加時跟著變）：
  - `shared`：每一頁（最多缺一頁）都用的，再照是哪些頁分成幾個檔（`entriesAware`，2026-12-23；檔名都叫 `shared-*.js`）：全部的頁都用的
    （React、文字欄、主題、registry、樣式）一份，首頁沒有用到的（Radix 的對話框與提示、按鈕、通知）另一份，首頁不載後者。
    12 kB 以下的一份併進最接近的；門檻再高，首頁就會連不需要的一起載；
  - `icons-common`、`icons`：lucide 圖示，6 成以上的頁用的、15% 以上的頁用的各一個檔；
  - `common`：8 成以上的頁都用的小模組（10 kB 以下：外框、設定面板的控制項、自動儲存…），連同它們用到的套件。
  合併的代價是有些頁多載入一點用不到的程式（多半是幾 kB 的圖示）。只有動態載入的模組照預設切。
  2026-12-22：每個 HTML 都有的 modulepreload 補丁（0.7 kB）從 `shared` 分出來自己一個檔（`preload`），附加頁才不會連帶載入 `shared`。
- **附加頁**（2026-12-22，stream-pack）：工具資料夾裡不是 `index.html` 的頁，給 OBS 這類程式開、不是工具介面（例：`tools/stream-pack/scene.html`、`tools/countdown-clock/clock.html`）。
  列在 `vite.config.ts` 的 `EXTRA_PAGES`；和工具頁一起搬到 `next/<id>/`／`tools/<id>/`；`toolkitHtml` 只放 noindex（沒有深淺色、介面字型）；
  它的程式只 import 自己資料夾裡的檔（import `@/core/…`、`@/ui` 會連帶每頁共用的區塊與介面的樣式）。
- **建置時的檢查**（`bundleBudget`，CI 會建置）：每個入口在 import 時都不做事、入口連帶的模組在 import 時不做事（允許清單除外）、
  每個入口在打包設定裡都標成沒有副作用、首頁第一次載入的 JS 不超過 330 kB（2026-12-23 是 276 kB；不要只調高上限，先看首頁多載了什麼），附加頁不超過 80 kB 而且沒有介面的樣式（`lightPages`），
  不符就讓建置失敗並說明原因。判斷的規則有單元測試（`tests/unit/build-chunks.test.ts`：允許與不允許的寫法、入口加了會做事的程式時
  不標並指出哪一行、入口 re-export 改全域的檔時指出經過哪些檔、已知的會做事的模組清單）。

**載入量**（改版前 `bfc8fdd` 與改版後各 `npm run build` 一次；每頁第一次載入的 JS＝頁面的 script 加上它靜態 import 的全部區塊，
和頁面的 `modulepreload` 一致；gzip 是每個檔各自壓縮的和；1 kB＝1000 bytes。不含元件展示頁，96 頁；每頁的數字在
[internal/2026-12-bundle.md](../internal/2026-12-bundle.md)）：

| | 改版前 kB（gzip） | 改版後 kB（gzip） |
|---|---:|---:|
| 首頁 | 799.6（276.1） | 427.0（146.9） |
| 每頁平均 | 928.6（317.8） | 758.5（269.2） |
| 中位數 | 904.2（312.5） | 736.3（266.0） |
| 最大 | 1578.7（acrylic-goods；gzip 最大 511.4，floor-plan） | 1460.0（acrylic-goods；gzip 最大 460.3，relation-chart） |
| 最小 | 765.1（portrait-size；gzip 258.5） | 427.0（首頁；gzip 146.9） |
| 每頁的檔案數：平均（中位數、最多） | 25.3（24.5、67） | 39.0（37.5、85） |

- 每一頁都變小：少 52.0（speech-bubble）～372.6 kB（首頁）。gzip 只有 speech-bubble 多 20 bytes（檔案 43 → 73 個，
  gzip 不能跨檔案共用字典；raw 少 52.0 kB），其他頁 gzip 少 1.6～129.1 kB。元件展示頁 1563.0 → 1543.4 kB（gzip +20.2 kB，126 → 181 個檔：它用到全部元件）。
- 以前「共用 ui 區塊」（`ui-*.js`，641 kB）每頁都載入；現在每頁都載入的只有 `shared`（374 kB），其他照用到的載入。沒有匯出面板的頁
  不再載入 GIF／APNG 編碼器（以前 62 頁都載入，現在只有自己用到編碼器的 7 頁）。

#### 分開的入口（2026-10-30）

2026-12 以前，總入口 `@/ui`（`web/src/ui/index.ts`）連帶的每個元件——連同它用到的 `@/core` 模組與 npm 套件——都會打包進
每一頁都載入的共用 ui 區塊（`assets/build/ui-*.js`），不管那一頁有沒有用到。所以 2026-10-30 把只有少數工具用的元件搬出總入口，
**直接從元件的檔案 import**（檔案本身就是入口，匯出的名稱和以前總入口的相同）。2026-12 起每頁只打包用到的元件（見上面），
這些入口照舊能用，新元件不必再做成分開的入口。下面是 2026-10-30 的紀錄：

```ts
import { Button, Field, ToolShell } from '@/ui';
import { PostEditor, type PostEditorHandle } from '@/ui/PostEditor';
import { ImageFxPreview } from '@/ui/imagefx'; // 一組一起用的元件（4.1「圖片演出」）
```

- **哪些分開**：不算元件展示頁，用到的工具（直接，或經由其他元件）在 6 個以下的元件。很小的通用元件（打包後約 1.5 kB 以下）
  留在總入口：`AdvancedToggle`、`AnchorGrid`、`AnchorPicker`、`AudioDrop`／`AudioPlayer`、`ContextMenu`、`CopyDiagnostics`、
  `ErrorBoundary`、`IssueList`、`MenuButton`、`ProgressBar`、`createPointerGesture`、`useAudioPlayback`、`useConfirmedReset`、
  `useMediaQuery`、`useVirtualRows`。
- 新元件（2026-12 以前的規則）：只有一兩個工具用的先做成分開的入口，用到的工具多了再放進總入口。2026-12 起新元件放總入口。
- 總入口裡的元件不可以 import 分開的入口（2026-12 以前的規則；2026-12 拿掉這條與它的檢查）。分開的入口之間可以互相 import
  （`RichTextEditor` 用 `RichTextField`）。
- 樣式不受影響：Tailwind 掃描整個 `web/src`（`styles.css` 的 `@source`），每頁照樣只載入同一個 `ui-*.css`（2026-12 起叫 `shared-*.css`）。
- 元件展示頁照樣全部都有（它從各自的入口 import）。

分開的入口（2026-10-30 搬出總入口的 36 個檔案；用到同一組工具的會打包在同一個區塊，合成一列）。「打包後」是建置後那個區塊的大小
（壓縮〔minify〕後；含同一個區塊裡的其他模組），gzip 是 zlib 預設等級，1 kB＝1000 bytes：

| 入口（`@/ui/…`） | 元件與函式 | 用到的工具（不含展示頁） | 原始碼 kB | 打包後 kB | gzip kB | 同一個區塊裡的其他模組 |
|---|---|---|---:|---:|---:|---|
| `ColorPairList`、`FontPoolList` | `ColorPairList`、`FontPoolList` | collage-letter | 10.4 | 4.4 | 1.8 | — |
| `CropDialog` | `CROP_HOLD_TO_MOVE_MS`、`CropConfirmSummary`、`CropDialog`、`DEFAULT_ASPECTS` | character-select、coc-sheet、obs-tachie、rank-chart、video-anim | 21.7 | 8.2 | 3.9 | — |
| `CropFrame` | `CropFrame` | ccfolia-cropper、video-anim | 7.3 | 2.7 | 1.4 | — |
| `CssExport`、`CssPreviewFrame`、`ObsGuide` | `CssExportPanel`、`SourceUrlField`、`CssPreviewFrame`、`simulateHoverCss`、`ObsGuide` | chat-window、message-box、obs-tachie、status-bar | 34.9 | 42.2 | 16.7 | `@/ccfolia/mock`、`@/core/css` |
| `DirectionPad` | `clampToDisk`、`DirectionPad` | acrylic-goods | 5.7 | 2.4 | 1.3 | — |
| `EffectGrid` | `EffectGrid` | bg-motion、loading-maker、music-frame、token-maker | 11.0 | 4.1 | 1.9 | — |
| `GradientField` | `GradientField` | psd-studio、qr-maker、text-fx | 7.0 | 3.5 | 1.7 | — |
| `GuidedTour` | `GuidedTour`、`placeTourCard`、`TOUR_PAD` | height-board | 16.6 | 7.7 | 3.5 | `@/core/ruler` |
| `HighlightTextArea` | `HighlightTextArea` | coc-typesetter | 8.0 | 6.5 | 3.1 | `@/core/paged/flow` |
| `HsvPanel` | `HsvPanel`、`hsvToHex` | apng-wipe | 5.1 | 2.4 | 1.3 | — |
| `ImageSampler` | `ImageSampler` | color-palette | 11.6 | 6.5 | 3.0 | `@/core/image/vivid` |
| `InteractiveHtmlDialog` | `InteractiveHtmlDialog`、`ShareLinkDialog` | ambience-mixer、clue-map、pl-profile、scratch-card | 8.0 | 3.4 | 1.6 | `@/core/interactive` |
| `ItemListEditor` | `ItemListEditor` | coc-npc、coc-sheet、obs-tachie、status-bar、text-fx、ui-frame | 7.6 | 2.7 | 1.3 | — |
| `KeyframeTable` | `KeyframeTable` | loading-maker | 7.6 | 3.1 | 1.4 | — |
| `LayoutCanvas` | `createCanvasPicker`、`LayoutCanvas` | pair-maker、polaroid、rank-chart、review-grid、social-post | 28.1 | 11.9 | 4.4 | — |
| `LayoutEditor` | `LayoutEditor` | clue-map、gif-combiner、icon-maker、loading-maker、map-fx、screenshot-fx | 22.8 | 8.0 | 3.3 | — |
| `LyricStyleControls` | `LyricStyleControls` | lyric-fx | 15.1 | 42.5 | 17.4 | `@/core/lyricfx` |
| `MessageComposer` | `MessageComposer`、`parseComposerText` | chat-window、message-box | 5.0 | 1.9 | 1.1 | — |
| `ModelDownload` | `ModelDownloadPanel`、`useModelCache` | anime-rig、bg-remover | 9.7 | 9.0 | 4.1 | `@/core/models` |
| `OptionalNumberInput` | `OptionalNumberInput`、`parseOptionalNumber` | coc-sheet、pdf-compress、relation-chart、scenario-editor、speech-bubble、ccfolia-batch（2026-11-20 加） | 5.9 | 2.2 | 1.2 | — |
| `PagedViewport` | `PagedViewport` | coc-sheet、coc-typesetter、scenario-editor | 9.1 | 3.7 | 1.6 | — |
| `PanZoomViewport` | `PanZoomViewport` | height-board、magic-circle、tile-map、floria-veins（2026-11-10 加） | 28.8 | 10.5 | 4.1 | — |
| `PartPicker`、`SelectableCardList` | `PartPicker`、`SelectableCardList` | emotion-maker | 14.4 | 7.9 | 3.2 | `@/core/sheet` |
| `PathPad` | `PathPad` | text-path | 6.9 | 3.0 | 1.6 | — |
| `PostEditor` | `PostEditor` | session-report | 11.3 | 6.7 | 3.2 | `@/core/social` |
| `richDom`、`RichTextField` | `cssColorHex`、`isCanonicalRichDom`、`readRichDomFull`、`writeRichDomFull`、`domToOffset`、`offsetToDom`、`RichTextField`、`readRichDom`、`writeRichDom` | pair-maker、prose-card、speech-bubble | 29.0 | 13.1 | 5.1 | — |
| `RichTextEditor` | `caretAfterChange`、`insertedRange`、`RICH_EDITOR_TEXT`、`RichTextEditor` | prose-card、speech-bubble | 39.0 | 16.8 | 6.3 | lucide 圖示 |
| `Stepper` | `StepNav`、`Stepper` | obs-tachie、plot-deck（2026-11-15 加） | 5.4 | 2.4 | 1.2 | — |
| `TestValueRow` | `applyTestShortcut`、`TEST_SHORTCUTS`、`TestValueRow`、`TestValueShortcuts`、`testShortcutLabel` | status-bar | 4.9 | 2.0 | 1.1 | — |
| `useVideoPlayback` | `useVideoPlayback` | video-anim | 5.3 | 6.3 | 2.7 | `@/core/video` |
| `Viewport3D` | `Viewport3D` | acrylic-goods、map-fx | 8.4 | 3.1 | 1.5 | — |

**載入量（2026-10-30）**（搬家前後各 `npm run build` 一次；每頁第一次載入的 JS＝頁面的 script 加上它靜態 import 的全部區塊，含共用區塊，
和頁面的 `modulepreload` 一致；動態載入的不算）：

- 共用 ui 區塊：869.9 kB → 651.0 kB（−218.9 kB，−25%）；gzip 285.2 → 211.3 kB（−73.9 kB）。
- 首頁與 83 個工具頁：每頁少 189.6～270.9 kB（gzip 少 60.6～93.1 kB），沒有一頁變大；平均 1157.7 → 908.8 kB（−21%），
  gzip 393.4 → 309.6 kB。比共用 ui 區塊少的還多：只有搬走的元件用到的模組（`@/core/scene`、`@/core/richtext`、
  `@/core/image/filters`、`@/core/models`…，以及 `ObsGuide` 經由 `@/ccfolia` 的總入口連帶的房間 ZIP、日誌等）也不再是每頁都載入。
- 元件展示頁 +8.5 kB（gzip +24.6 kB）：它用到全部元件，搬家後分散在 119 個檔案（原本 69 個），每個檔案多了 import／export，
  gzip 也不能跨檔案共用字典。
- 檔案數：每頁平均 19.3 → 21.8 個（57 頁變多，最多 +15：prose-card 17 → 31、speech-bubble 25 → 40）。多出來的多半是
  0.2～0.7 kB 的 lucide 圖示：原本在共用區塊裡，現在只有幾個工具共用，打包時每一組共用的圖示切成一個小檔（全站的 JS 檔
  292 → 343 個）。都由頁面的 `modulepreload` 一起下載。
- CSS 沒變（每頁同一個 `ui-*.css`，116.4 kB）。

<details><summary>每頁第一次載入的 JS（全部頁面，kB）</summary>

| 頁面 | 搬家前 kB | 搬家後 kB | 差 | gzip 搬家前 | gzip 搬家後 | 差 | 檔案數 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 首頁 | 1053.9 | 784.6 | −269.4 | 360.7 | 268.7 | −92.0 | 41 → 43 |
| 元件展示頁（_gallery） | 1540.8 | 1549.3 | +8.5 | 552.1 | 576.7 | +24.6 | 69 → 119 |
| acrylic-goods | 1827.8 | 1569.4 | −258.4 | 562.6 | 475.8 | −86.8 | 20 → 23 |
| ai-fail | 1072.4 | 803.4 | −269.0 | 364.8 | 272.9 | −91.9 | 13 → 15 |
| ambience-mixer | 1163.4 | 934.0 | −229.5 | 398.3 | 322.5 | −75.8 | 23 → 28 |
| anime-rig | 1172.1 | 911.9 | −260.1 | 400.4 | 312.2 | −88.2 | 17 → 18 |
| apng-wipe | 1028.4 | 760.0 | −268.4 | 348.1 | 256.3 | −91.8 | 9 → 8 |
| battlemap | 1026.4 | 760.7 | −265.7 | 347.3 | 256.8 | −90.6 | 10 → 9 |
| bg-motion | 1142.1 | 899.2 | −242.8 | 389.9 | 308.8 | −81.1 | 19 → 22 |
| bg-remover | 1135.4 | 875.7 | −259.7 | 388.8 | 301.0 | −87.8 | 21 → 24 |
| captcha-card | 1121.0 | 856.0 | −265.0 | 383.4 | 293.3 | −90.1 | 21 → 21 |
| ccfolia-cropper | 1055.9 | 787.9 | −268.0 | 358.6 | 267.1 | −91.5 | 10 → 10 |
| char-chart | 1121.9 | 853.0 | −268.9 | 380.9 | 289.0 | −91.9 | 20 → 21 |
| character-editor | 1060.3 | 822.6 | −237.7 | 359.0 | 279.1 | −79.9 | 10 → 10 |
| character-select | 1200.7 | 945.3 | −255.4 | 408.5 | 322.9 | −85.6 | 21 → 25 |
| chat-window | 1137.0 | 918.2 | −218.9 | 386.1 | 314.3 | −71.8 | 13 → 17 |
| clue-map | 1138.3 | 929.4 | −208.9 | 387.8 | 320.2 | −67.7 | 19 → 29 |
| coc-dice | 1061.1 | 790.6 | −270.6 | 360.6 | 267.8 | −92.8 | 15 → 14 |
| coc-npc | 1069.2 | 834.3 | −234.9 | 364.2 | 285.7 | −78.6 | 16 → 17 |
| coc-sheet | 1141.0 | 921.9 | −219.1 | 387.5 | 316.4 | −71.1 | 22 → 28 |
| coc-typesetter | 1180.1 | 915.7 | −264.4 | 402.7 | 312.6 | −90.2 | 16 → 15 |
| collage-letter | 1066.3 | 805.3 | −261.0 | 364.1 | 275.5 | −88.6 | 17 → 18 |
| color-palette | 1174.3 | 912.4 | −261.9 | 399.6 | 311.1 | −88.5 | 21 → 24 |
| crossword | 1102.2 | 831.9 | −270.3 | 379.5 | 286.8 | −92.6 | 20 → 20 |
| cutin | 1112.8 | 883.9 | −228.9 | 380.4 | 304.9 | −75.5 | 21 → 25 |
| discord-color | 1062.8 | 792.0 | −270.9 | 360.9 | 267.8 | −93.1 | 11 → 9 |
| emotion-maker | 1096.2 | 833.8 | −262.4 | 374.6 | 285.2 | −89.5 | 17 → 18 |
| family-tree | 1186.8 | 917.3 | −269.5 | 402.1 | 310.0 | −92.1 | 17 → 18 |
| floor-plan | 1617.5 | 1350.9 | −266.6 | 543.3 | 452.7 | −90.5 | 28 → 32 |
| foreground-frame | 1177.8 | 946.5 | −231.3 | 400.9 | 324.3 | −76.6 | 18 → 21 |
| geo-bloom | 1126.6 | 859.4 | −267.1 | 384.5 | 293.2 | −91.2 | 13 → 13 |
| gif-combiner | 1083.6 | 827.6 | −255.9 | 370.6 | 284.4 | −86.2 | 18 → 20 |
| grid-maker | 1063.2 | 795.2 | −268.1 | 361.0 | 269.3 | −91.7 | 14 → 13 |
| handout-maker | 1117.3 | 897.2 | −220.1 | 382.4 | 309.7 | −72.7 | 18 → 21 |
| height-board | 1109.9 | 857.6 | −252.2 | 378.9 | 293.6 | −85.3 | 17 → 18 |
| house-rules | 1098.8 | 827.9 | −270.9 | 375.5 | 282.4 | −93.1 | 16 → 14 |
| icon-maker | 1064.9 | 802.1 | −262.8 | 363.6 | 273.9 | −89.7 | 15 → 14 |
| id-ticket | 1184.1 | 914.0 | −270.1 | 404.4 | 311.8 | −92.6 | 17 → 16 |
| loading-maker | 1170.3 | 920.7 | −249.5 | 398.9 | 315.5 | −83.4 | 23 → 26 |
| lock-screen | 1096.4 | 876.3 | −220.1 | 375.0 | 302.2 | −72.8 | 18 → 21 |
| log-converter | 1196.8 | 960.0 | −236.8 | 406.2 | 326.9 | −79.4 | 19 → 21 |
| lyric-fx | 1204.9 | 941.8 | −263.1 | 417.9 | 327.6 | −90.2 | 32 → 32 |
| magic-circle | 1168.5 | 915.3 | −253.1 | 395.9 | 310.8 | −85.1 | 28 → 31 |
| map-editor | 1626.2 | 1357.6 | −268.6 | 535.7 | 444.2 | −91.5 | 34 → 38 |
| map-fx | 1258.2 | 1046.4 | −211.8 | 438.2 | 368.7 | −69.4 | 37 → 41 |
| message-box | 1141.5 | 923.7 | −217.8 | 388.9 | 317.9 | −71.1 | 18 → 24 |
| music-frame | 1151.1 | 885.2 | −266.0 | 396.4 | 305.7 | −90.7 | 23 → 23 |
| npc-names | 1104.4 | 833.5 | −270.9 | 377.6 | 284.5 | −93.0 | 20 → 18 |
| obs-tachie | 1147.4 | 941.8 | −205.7 | 389.8 | 324.3 | −65.5 | 17 → 26 |
| pair-maker | 1147.3 | 949.5 | −197.8 | 389.6 | 325.3 | −64.3 | 21 → 30 |
| pdf-compress | 1074.9 | 806.4 | −268.5 | 365.5 | 273.8 | −91.7 | 13 → 13 |
| pl-profile | 1149.3 | 887.1 | −262.2 | 393.0 | 304.5 | −88.5 | 22 → 28 |
| polaroid | 1088.0 | 876.3 | −211.7 | 369.9 | 300.1 | −69.9 | 14 → 20 |
| portrait-size | 1026.7 | 755.8 | −270.9 | 347.4 | 254.3 | −93.1 | 9 → 7 |
| prose-card | 1093.2 | 903.6 | −189.6 | 372.4 | 311.8 | −60.6 | 17 → 31 |
| psd-studio | 1154.9 | 922.2 | −232.7 | 394.6 | 317.2 | −77.3 | 18 → 21 |
| qr-maker | 1128.8 | 863.8 | −265.1 | 385.1 | 295.1 | −90.0 | 14 → 16 |
| range-ruler | 1067.3 | 799.5 | −267.7 | 362.8 | 271.3 | −91.5 | 15 → 15 |
| rank-chart | 1118.8 | 915.5 | −203.3 | 381.8 | 315.6 | −66.2 | 20 → 26 |
| relation-chart | 1674.8 | 1415.0 | −259.8 | 566.2 | 479.3 | −86.9 | 52 → 61 |
| review-grid | 1103.9 | 892.5 | −211.3 | 377.4 | 307.6 | −69.8 | 17 → 22 |
| room-zip | 1393.4 | 1157.4 | −236.1 | 461.0 | 382.1 | −78.9 | 32 → 35 |
| rpg-screenshot | 1115.6 | 845.6 | −269.9 | 381.7 | 289.3 | −92.5 | 20 → 20 |
| scenario-cards | 1071.1 | 800.6 | −270.5 | 363.7 | 270.9 | −92.8 | 14 → 13 |
| scenario-editor | 1433.2 | 1168.5 | −264.7 | 485.9 | 395.9 | −90.1 | 22 → 23 |
| scenario-text | 1120.9 | 884.2 | −236.7 | 381.2 | 302.0 | −79.2 | 19 → 21 |
| scenario-timeline | 1236.1 | 966.5 | −269.6 | 419.3 | 327.1 | −92.1 | 23 → 24 |
| scene-transition | 1094.8 | 829.0 | −265.7 | 372.9 | 282.4 | −90.6 | 16 → 15 |
| scratch-card | 1109.2 | 851.6 | −257.6 | 378.9 | 292.6 | −86.3 | 21 → 27 |
| screenshot-fx | 1192.1 | 980.4 | −211.7 | 414.6 | 345.5 | −69.2 | 32 → 37 |
| session-calendar | 1181.0 | 959.1 | −221.9 | 399.2 | 326.1 | −73.1 | 15 → 23 |
| session-log | 1160.5 | 923.1 | −237.4 | 394.6 | 314.9 | −79.7 | 20 → 21 |
| session-report | 1080.6 | 817.4 | −263.2 | 366.2 | 276.9 | −89.4 | 12 → 13 |
| social-post | 1241.3 | 1034.6 | −206.7 | 418.8 | 351.5 | −67.3 | 18 → 27 |
| speech-bubble | 1212.9 | 995.2 | −217.6 | 414.7 | 344.5 | −70.3 | 25 → 40 |
| status-bar | 1188.4 | 972.1 | −216.3 | 403.3 | 332.7 | −70.7 | 21 → 25 |
| text-fx | 1224.2 | 966.7 | −257.5 | 421.4 | 334.9 | −86.5 | 23 → 26 |
| text-path | 1029.4 | 764.7 | −264.8 | 348.7 | 258.6 | −90.1 | 12 → 12 |
| textbox | 1045.5 | 774.7 | −270.9 | 354.4 | 261.3 | −93.1 | 10 → 8 |
| token-maker | 1220.4 | 955.9 | −264.5 | 414.4 | 324.7 | −89.7 | 22 → 25 |
| typewriter | 1113.5 | 850.9 | −262.6 | 381.6 | 292.4 | −89.2 | 23 → 23 |
| ui-frame | 1135.3 | 868.6 | −266.7 | 387.6 | 296.6 | −91.0 | 19 → 20 |
| variant-manager | 1035.1 | 765.2 | −269.9 | 350.4 | 257.9 | −92.5 | 9 → 8 |
| vhs-frame | 1087.8 | 867.7 | −220.1 | 371.5 | 298.7 | −72.8 | 16 → 19 |
| video-anim | 1076.0 | 824.2 | −251.8 | 366.4 | 282.2 | −84.1 | 18 → 21 |

</details>
