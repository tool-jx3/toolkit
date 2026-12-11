# 套用後馬上匯出的同類問題（內部改善，代號 applysave；2026-12-09）

分支 `wip/apply-save`（從 `0af2eee`）。使用者 2026-12-09 選的第二批內部改善之一（TODO「內部改善」：pair-maker 2026-12-09 修掉的錯〔規格 D26、7.4〕，
obs-tachie、coc-sheet、height-board 也是同樣的寫法、還沒查）。

## 1. 問題

裁切、加圖的對話框按「套用」就關，存圖、解碼、寫進內容這一段在背景跑（`onConfirm={(r) => void apply(r)}`）。
畫面上已經沒有對話框、看起來套用好了，這時馬上按下載、存專案檔、列印，拿到的是套用前的內容。

## 2. 盤點

`web/src` 全部的 `ImageFrameDialog`（13 處）、`CropDialog`（8 處，含 id-ticket 的 `SfCropDialog`）、onConfirm／onApply 是 async 或 `void …` 的對話框
（`grep` `void apply`、`onConfirm={(… ) => void`、`onConfirm={async`、`onApply={async`、各工具自己的加圖對話框），2026-12-09。
「重現」欄：暫時的測試（`zz-applysave-repro`，不提交）在套用後**不等**就做那個輸出，和等一下再做的結果比。CPU 降速 6 倍（`Emulation.setCPUThrottlingRate`，按套用前才開）、
測試圖放大 4 倍並加雜訊（照片那樣壓不小），同時有其他工作樹在跑（負載 15～50），每項 10 次。

### 2.1 對話框關了、圖還在背景存的（會壞，這次修）

| # | 工具 | 位置 | 對話框 | 按下之後背景在做什麼 | 之後會讀到它的輸出 | 改版前重現 | 改版後 | 處理 |
|---|---|---|---|---|---|---|---|---|
| 1 | pair-maker | `SlotField.tsx`、`StickerPanel.tsx` | `ImageFrameDialog`（格子、背景）；加入貼紙 | 存成 PNG、存進圖片庫、解碼、寫進內容 | 下載 PNG／PDF（D26 已修）、**存專案檔、存檔槽** | （D26：負載約 30 時 16 次 7 次）；存專案檔見 e2e | — | D26 改用共用的 `createPendingWork`；專案選單 `pending`、存檔槽的快照前也等 |
| 2 | obs-tachie | `ImageSection.tsx` | `CropDialog`「指定範圍裁切」；面板內「修掉透明留白」的確認 | 裁好（PNG → data URI）、存進 IndexedDB、換上預設集 | 存專案檔（頁首，任何一步）；第 3 步的 CSS 複製、儲存（組合、席位） | 修邊 → 存專案檔 **7/10**；範圍裁切 → 存專案檔 0/10；範圍裁切 → 第 3 步儲存 .css **2/10** | 0/10、0/10、0/10 | `imageSaves` 登記；專案選單 `pending`；第 3 步的輸出在處理中停用（「圖片處理中…」）；規格 D20 |
| 3 | coc-sheet | `InfoTab.tsx`（新頭像） | `CropDialog` | 存進資產庫（SHA-256＋IndexedDB）、寫進角色卡；之後**預覽的頭像圖**（依範圍畫成 PNG 的物件網址）非同步重畫 | 匯出 PNG、列印（按鈕、Ctrl＋P）——兩個都畫**預覽的頁面**；存專案檔 | 選圖 → 匯出 PNG **10/10**；選圖 → 存專案檔 0/10 | 0/10、0/10 | `imageSaves` 登記；列印、PNG 先等它、再等預覽換上新頭像（`previewPortraitReady`）；專案選單 `pending`；規格 D43 |
| 3' | coc-sheet | `InfoTab.tsx`（調整裁切） | `CropDialog` | 範圍**同步**寫進角色卡，但預覽的頭像圖晚一步換 | 匯出 PNG、列印 | 調整裁切 → 匯出 PNG **4/10**（列印拿到已收回的舊網址，印不出頭像） | 0/10 | 同上（`previewPortraitReady`） |
| 4 | height-board | `App.tsx` 的 `commitAdd` | 自己的「加入角色」「加入 n 張圖片」 | 存進資產庫、解碼、找透明留白、放上盤面 | 匯出 PNG；存專案檔（選單、自動保存失敗時提示上的按鈕） | 加兩張 → 匯出 PNG **10/10**；加一張 → 存專案檔 0/10 | 0/10、0/10 | `imageSaves` 登記；匯出前等（按鈕「處理中…」）；專案選單 `pending`、`saveProjectNow` 也等；規格 D17 |
| 5 | relation-chart | `editor/dialogs/AvatarCropDialog.tsx` | `ImageFrameDialog`（頭像的調整範圍） | 依位置重做 256 × 256 的頭像（PNG）、存進資產庫、寫進角色 | Ctrl＋S、專案選單；每一種匯出（圖片、SVG、互動網頁、GIF、影片、再次匯出）；手動快照 | 範圍 → Ctrl＋S **10/10** | 0/10 | `imageSaves` 登記；`collectProjectFiles`、`exportRun.ts` 的 `prepare`、`takeSnapshotNow` 先等；規格 D85 |
| 6 | rank-chart | `PoolTab.tsx` 的 `CropEditor` | `CropDialog` | 畫裁切圖、存進資產庫、解碼、寫進名單 | 存專案檔（下載 PNG／WebP 要玩完一局，局開始後名單鎖住，碰不到） | 調整裁切 → 存專案檔 **3/10** | 0/10 | `imageSaves` 登記；專案選單 `pending`；規格 D19 |
| 7 | map-editor | `panels/VttPanel.tsx` | `CalibrateDialog`（地圖圖片對齊格線） | 從 data URL 讀圖、放上地圖（Fabric） | 「自動牆（黑白地圖）」、存檔、匯出（選範圍、`.dd2vtt`） | 「放進地圖」→ 自動牆 0/9（另外降速 10 倍、6 倍大的圖 0/5：「自動牆」本身晚 30 ms 才跑，加負載重現不到；讀圖變慢時一定壞，見 e2e） | 0/10 | **放好才關對話框**（對話框本來就會等 `onConfirm`、「放進地圖」鈕轉圈；一覽的「從地圖圖片」本來就是這樣）；規格 D71 |

「存專案檔」要先開選單再點，平常比背景的工作慢，重現得少；修邊（面板內的確認，沒有關對話框的動畫）比較快所以重現得到。
結構上同一種空窗，所以同一個工具的輸出都一起等。

### 2.2 套用時同步寫進內容的（不會壞，不改）

這些工具的圖在**打開對話框之前**就存好（選檔、拖放、貼上之後存進圖片庫、解碼，再打開裁切），對話框的「套用」只把範圍或位置（和已經存好的圖的 id）
在按下的那一刻寫進內容（同步的 `edit`／`update`），之後的輸出都依當下的內容畫（`await assets.bitmap(id)` 或已經解碼的同一張圖）：

| 工具 | 位置 | 套用時做什麼 |
|---|---|---|
| skill-card | `CardTab.tsx` | `updateCard` 寫立繪的位置 |
| prose-card | `App.tsx` | `applyPlacement` 寫照片／背景的位置 |
| pl-profile | `AvatarField.tsx` | `setAvatarPlacement` |
| lock-screen | `App.tsx` | `applyPhoto`（圖在 `loadPhotoFiles` 存好才開裁切）／`setPlacement` |
| id-ticket | `App.tsx`、`SfPanel.tsx`（`SfCropDialog`） | `setPhotoPlace`；`applyLicenseCrop`、`applyElementCrop` |
| family-tree | `panels/PersonPanel.tsx` | `updatePeople` 寫頭像位置 |
| color-palette | `AddFlow.tsx` | 進到選色（`setStep`）、`setImage`、`setAvatar`（圖在 `loadFile` 存好） |
| char-chart | `Avatar.tsx` | `setAvatar` |
| captcha-card | `App.tsx` | `setAvatarPlace`、`setCellPlace` |
| social-post | `controls.tsx` | `FrameDialogHost`：`editPost`／`editStory` 寫位置；`UrlDialogHost`：讀網址的圖時對話框等它（按鈕轉圈）讀完才關 |
| video-anim | `panels.tsx` | `setCropPixels` |
| character-select | `CropEditor.tsx` | `applyCrop`（`edit`） |
| map-editor | `MapList.tsx`（一覽的「從地圖圖片」） | 建立地圖、記下圖才關，編輯畫面在放好圖之後才可以操作 |

畫預覽頁面的匯出（`core/paged` 的 `rasterizeElement`）只有 coc-sheet 與 yuyake-sheet 用；yuyake-sheet 沒有圖片。這幾個工具都沒有「複製圖片」或「送到別的工具」。

### 2.3 沒有對話框的加圖（這次不做，留在 TODO；2026-12-10 第二批做了，見第 8 節）

選檔、拖放、貼上之後直接存進圖片庫再寫進內容（很多工具的 `ImageDrop`／`WindowDrop`，obs-tachie 的上傳與網址，relation-chart 的上傳頭像…）：
存的期間原處顯示處理中、沒有「已經套用了」的樣子，結構上一樣有空窗，但不是這次的範圍（pair-maker 的「加入貼紙」D26 已經登記）。

## 3. 做法

### 3.1 共用層（DESIGN.md 4.1、4.2 已登記）

- **`@/core/storage` 的 `createPendingWork()`**（`core/storage/pending.ts`）→ `{ track(promise), settled(), busy(), subscribe() }`；`usePendingBusy(work)`。
  - 工具在 store 建一個 `imageSaves`，對話框的套用寫成 `void imageSaves.track(apply(r))`，匯出前 `await imageSaves.settled()`，**等完才讀內容**。
  - 沒有登記中的工作時 `settled()` 在同一輪的微任務就結束：輸出和以前相同；剪貼簿這類要使用者手勢的動作也不受影響。
  - 工作失敗也算結束（不卡住匯出）；等的期間又登記的也一起等。
  - **上限（驗證後追加）**：每段工作從登記起最多等 30 秒（`timeoutMs`），過了就不再等它：`settled()` 回傳 false、`status()` 是 `'stalled'`、
    `busy()` 變 false；呼叫的人照常輸出並提示 `PENDING_STALLED_NOTICE`（「有圖片還沒存好」）。驗證者把 `SubtleCrypto.digest` 換成永不回傳時，
    以前匯出與專案選單會一直停用。各工具的處理：專案選單（obs-tachie、coc-sheet、height-board、rank-chart、pair-maker、relation-chart）跳提示後照存；
    height-board 的匯出 PNG 與提示上的存檔、pair-maker 的下載與存檔槽、relation-chart 的 Ctrl＋S／匯出／快照、coc-sheet 的列印與 PNG 都提示後照常輸出；
    obs-tachie 第 3 步的輸出解除停用、改成提醒（`usePendingStatus`）。
  - pair-maker 原本在工具裡的 `trackImageSave`／`imagesSaved` 改成呼叫它（名稱不變；`imagesSaved()` 回傳 true／false）。
  - 入口只多了 re-export，`pending.ts` 只有宣告（建置的 import 時不做事的檢查通過）。
- **`ProjectMenu` 的 `pending`**（選填）：有還沒結束的工作時，存專案檔前先等（旁邊顯示「準備專案檔中…」、選單鈕停用），再做 `beforeSave`、`getFiles`、`getData`；
  不給、或沒有工作時和以前一樣。

### 3.2 各工具

見 2.1 的「處理」欄與各規格的 D 項。coc-sheet 另外：

- `portrait.ts` 的 `usePortraitUrl` 改成自己讀圖（以前用 `useAssetBitmap`，看不出「還在讀」和「讀不到」），預覽那一份在畫面換好之後（同一次 commit 的 layout effect）
  記下目前顯示的頭像（資產 id＋範圍；讀不到、畫不出來也算換好）；`previewPortraitReady(portrait)` 等它變成這張角色卡的頭像（沒有預覽時不等，最多 10 秒）。
- 列印與匯出 PNG 都經過 `sheetForOutput()`：等 `imageSaves`、等預覽的頭像，再讀目前的角色卡（PNG 嵌入的角色卡也是新的）。`runPrint` 不再收角色卡參數。
- 要等的時候（驗證後追加）那個按鈕停用、文字換成「準備列印中…」「準備匯出中…」，等完恢復（Ctrl＋P 在等的期間再按不會印兩次）；
  預覽的頭像等了 10 秒還沒換上時照常輸出、提示「頭像還沒換好」。

map-editor 另外（驗證後順手）：「放進地圖」放不進去（重取樣後的圖讀不出來）時對話框留著、提示讀不到（`CalibrateDialog` 的 `onConfirm` 回傳 false；以前對話框照樣關）。
- 預覽的顯示不變：換一張還沒讀進來的圖時先不顯示（同以前）、改範圍時舊的圖留到新的做好。

## 4. 測試

- 單元：`tests/unit/storage-pending.test.ts`（7 項：不等、等完、一起等與失敗、通知、hook；驗證後加上限的 2 項）；`tests/components/ProjectMenu.test.tsx` 加兩項（`pending`：等的時候顯示準備中、等完才讀 getData、沒有工作時不等、失敗照存；等到上限照存並提示）。
- e2e：`tests/e2e/apply-save.spec.ts`（8 項；`tests/helpers/slowSave.ts` 讓 canvas 轉成檔案、雜湊、data URL 的圖片各多等 1.5 秒）。
  **改版前的建置跑 8 項全部失敗**（每一項都拿到套用前的內容），改版後全過。驗證後加第 9 項（map-editor 放不進去時對話框留著），
  coc-sheet 兩項加上「準備匯出中…」「準備列印中…」的檢查。上限（30 秒）用單元測試與 ProjectMenu 的元件測試驗（timeoutMs 調小）。
- 輸出不變：見 5。

## 5. 沒有在存的圖時輸出不變

改版前（`0af2eee` 的建置）與改版後各做一次同樣的操作、等存好再輸出，逐位元組比（暫時的 `zz-applysave-dump`，不提交）：
coc-sheet 的 PNG（沒有頭像、有頭像、調整裁切後）、列印頁面的頭像數、專案檔的頭像檔；height-board 的 PNG、專案檔（角色 id 含時間，拿掉 id 比）與圖；
rank-chart、pair-maker、relation-chart 的專案檔（`savedAt` 以外）與圖、pair-maker 的 PNG；obs-tachie 的 CSS 與專案檔的圖。
21 個檔案裡 **19 個逐位元組相同**；另外 2 個（coc-sheet、rank-chart 的 `project.json`）只差每次開頁新產生的 id（角色卡、技能、角色的 id，與武器指到的技能 id），其他欄位相同。

## 6. 驗證紀錄（驗證者填）

獨立驗證者 2026-12-10：受測 `e4a0758`（`e7302af` 共用層之後），對照 `0af2eee` 的建置；修正輪 `27c55a9` 由同一位驗證者複查通過。腳本在 scratchpad 的 `up-1209b/verify-applysave/`（`repro`、`scen`、`fail`、`nochg`、`rt`、`slot`、`layout`、`pm`、`stall`、`cocwait`、`mapfail2`）。沒有高、中；低 2、資訊 1。

| 項目 | 結果 | 證據 |
|---|---|---|
| 盤點有沒有漏 | ✅ | 自己 grep `ImageFrameDialog`、`CropDialog`、`SfCropDialog`、`onConfirm=`、`onApply=`、`void apply`、`void save`，盤點表的 20 處都對得上，沒有漏；「不會壞」的 skill-card 動態驗證（套用後立刻與等 2.5 秒匯出，6 次位元組相同），char-chart、character-select、social-post 讀程式確認是同步寫入 |
| 重現（自己的流程，延遲 `digest`／`toBlob`／`convertToBlob`／data URL 讀圖 0.45～0.9 秒＋CPU 降速 3 倍，各 10 次） | ✅ | 改版前 10 項裡 9 項拿到套用前的內容（coc-sheet 列印 10/10、存專案檔 8/10；height-board 9～10/10；rank-chart 10/10；obs-tachie 存專案檔 10/10、第 3 步 CSS 4/10；pair-maker 存專案檔與存檔槽 10/10；relation-chart 手動快照 10/10；map-editor 放進地圖 10/10），改版後全部 0/10 |
| 不多等、不卡住 | ✅（修正後） | 沒有在存的圖時匯出、存檔的時間和改版前差不多；存圖失敗時 5 個工具都照常輸出並提示；第一輪背景工作永遠不結束時輸出會一直停住（低，修：上限 30 秒，照常輸出並提示「有圖片還沒存好」，實測 coc-sheet PNG、rank-chart 專案選單、relation-chart Ctrl＋S、obs-tachie 第 3 步） |
| coc-sheet 列印等頭像（D43） | ✅（修正後） | 讀不到時最多等 10 秒照印；第一輪等的期間沒有提示（資訊，修：「準備列印中…」「準備匯出中…」，等待中重按不會印兩次） |
| `ProjectMenu` 的 `pending` | ✅ | 沒給的工具（qr-maker、status-bar、skill-card、color-palette、handout-maker）存專案檔和改版前相同；1280 寬顯示「準備專案檔中…」，寬 640 以下只有按鈕停用（和既有的「讀取專案檔中…」一樣，低，不改） |
| map-editor 放進地圖遇到壞圖 | ✅（修正後） | 改版前後都是對話框關掉、沒有提示；修正後對話框留著並說明，好圖照舊放進去 |
| 沒有退步 | ✅ | 等存好再輸出時，coc-sheet、height-board、pair-maker、obs-tachie、rank-chart、relation-chart 的輸出和改版前逐位元組相同（project.json 只差隨機 id、座標、`savedAt`）；map-editor 自動牆都是 5 段；復原／重做／自動儲存相同；舊的專案檔照讀、壞檔與較新版本照舊有提示 |
| 範圍 | ✅ | relation-chart 的改動只在它自己的目錄與規格；`core/storage/pending.ts` 是本站自己的程式（從 pair-maker 的 `trackImageSave` 搬出來） |
| 測試 | ✅ | e2e（apply-save、coc-sheet、map-editor、obs-tachie、height-board、pair-maker、relation-chart）247 項；單元 683 項。relation-chart `:2383`（拖曳計時）在負載下偶爾超過 100 ms，改版前也一樣、這次沒碰到它；ProjectMenu 的上限測試並行跑時偶發「找到多個元素」——Radix 的通知另外放一份給螢幕閱讀器，部分比對同時對到兩個，主控改成整句比對（連跑 3 次通過） |
| D 項 | ✅ 同意 | 見 7 |

### 6.1 第二批：沒有對話框的加圖（2026-12-10；驗證者填）

獨立驗證者 2026-12-10：受測 `9d7e891`（合併主線 `697778b` 之後），對照 `697778b` 的建置；修正輪 `1d7a55b` 由同一位驗證者複查通過。
腳本在 scratchpad 的 `up-1210/verify-dropwait/`（`h.cjs`、`cases.cjs`、`run.cjs`、`nochange.cjs`、`fail.cjs`、`dj.cjs`、`layout.cjs`、`audio.cjs`）。
延遲用自己的一套（攔 `Blob.arrayBuffer`、`FileReader`、`createImageBitmap`、`decode`、`digest`），和實作者的 `slowRead` 不同。沒有高；中 1（修）、低 2（不修，記在 8.4）。

| 項目 | 結果 | 證據 |
|---|---|---|
| 重現與修好（自選 16 個入口，和 e2e 的 6 個不重複） | ✅ | 改版前 16 個全部漏圖（加圖後馬上輸出和等存好再輸出不同），改版後 16 個都和存好之後的輸出逐位元組相同。入口：選檔（clue-map 總覽 PNG、card-print／pl-profile／vhs-frame／music-frame 封面／table-buttons 底圖的專案檔、qr-maker／icon-maker 複製圖片、review-grid 下載 PNG、gif-combiner 匯出面板 GIF）、視窗拖放（social-post 匯出面板、handout-maker 專案檔、review-grid 下載 PNG）、貼上（review-grid 專案檔、clue-map 總覽 PNG、social-post 專案檔） |
| 改版前本來就不漏的 | — | map-fx 視窗拖放（匯出本來就等到載入完）、token-maker 選檔與 ccfolia-cropper 貼上（下載、複製鈕在載入好之前停用）：改版後也沒有問題。rpg-screenshot、foreground-frame 在驗證者的設定下找不到匯出鈕，沒有結論、不拿來判定 |
| 沒有加圖時不變 | ✅ | 抽 16 個輸出，15 個逐位元組相同；card-print、gif-combiner 的專案檔只差隨機 id（改版前跑兩次也不同）。下載鈕的 `anchor.click` 改版前後都在下一輪，複製圖片的 `clipboard.write` 改版前後都在同一輪（按鍵的手勢沒丟），lyric-fx 存專案檔前後都在同一輪 |
| 不會卡住 | ✅ | 壞圖 192 ms 存好並提示「無法讀取 bad.png」；一次 20 張超過上限 309 ms 完成（加 17 張、3 張沒加，提示正確）；IndexedDB 開不了 470 ms 完成並提示「存不進這個瀏覽器」；卡住時等 29.8 秒照常輸出並跳 `PENDING_STALLED_NOTICE`（「…剛加入或剛套用的圖」），之後第二次存 150 ms 不再等 |
| 匯出面板的取消 | ⚠️ → ✅（修正後） | 中 1：social-post 存圖拉長時，在「圖片處理中」按取消要約 15 秒（等圖存完）才回到「匯出 PNG」；`await saves.settled()` 沒有跟取消競賽。修正後見下 |
| D-a：回呼回傳的 promise 等使用者回答或等自己 | ✅ | grep 所有傳給 `FileDrop`／`ImageDrop`／`WindowDrop` 的回呼與 `settled()`／`imageSavesToWait` 的呼叫點：等使用者回答的只有 relation-chart 頭像框上傳、token-maker 讀嵌了設定的 PNG（D-j 的設計）；table-buttons「接到房間 ZIP」、room-zip 開 ZIP 不回傳；height-board、relation-chart 開專案檔是 `void`。實測 relation-chart 上傳 1.4 MB 的 PNG：確認對話框開著時專案選單點不到，放 32 秒後按確定，之後存專案檔 157 ms 完成、回到 idle。token-maker 那條沒有另外實測 |
| D-c：專案選單等完用新資料 | ✅ | card-print、pl-profile、table-buttons、qr-maker 加圖後立刻存，專案檔有那張圖 |
| 低 1：不影響輸出的檔案也等 | 低，不修 | music-frame 加音訊檔（拉長）後馬上存專案檔：內容和改版前相同（音訊本來就不在專案檔），多等讀檔的時間（8.4 的限制） |
| 第一批沒退步 | ✅ | `apply-save` e2e 全過（coc-sheet、height-board、relation-chart、rank-chart、obs-tachie、pair-maker、map-editor） |
| 版面 | ✅ | icon-maker、social-post、pl-profile 的等待中狀態 × 1280／390／360／320 × 淺深：沒有橫向捲動、按鈕沒被擋；「圖片處理中」「準備專案檔中…」正常 |
| 測試 | ✅ | drop-wait＋apply-save e2e 16/16；改到的 28 個工具 spec 檔 711/711（19.3 分鐘，沒有要重跑的）；vitest storage-pending、image-saves-wait、ProjectMenu、ExportPanel 37/37；主控台錯誤全部 0 |
| 範圍、用詞 | ✅ | 沒有動 `UPSTREAM_LICENSE` 或 THIRD_PARTY_NOTICES；新增的字串是繁中 |
| D 項 | ✅ 同意 | D-h、D-i 沒有實測；建議把 D-a 的規則與 D-l 的差異寫進 DESIGN.md（已補） |

修正輪 `1d7a55b` 複查：a～g 全部通過。social-post 等圖時取消：改版前 15,069 ms、改版後 53 ms 回到「匯出 PNG」；取消後馬上再匯出只有 1 張結果卡，PNG 和存好後匯出的逐位元組相同，沒有提示、主控台 0 錯誤、0 個未處理的 rejection。card-print 卡片 PDF 與 char-cutin「匯出選取的一人」取消 31／37 ms，事後 25 秒沒有下載、再匯出只下載一份（這兩個改版前取消就已立刻生效，這次只是寫法和匯出面板一致）。clue-map 互動 HTML 存圖時關掉：產生次數改版前 1、改版後 0；開著時改版前產生 2 次、改版後 1 次。沒有在存的圖時，social-post PNG、map-fx PNG、gif-combiner GIF、char-cutin 單人匯出和 `9d7e891` 逐位元組相同，card-print PDF 只差 PDF 的隨機識別碼 4 位元組（改版前跑兩次也是）；卡住 30 秒、存圖失敗、壞圖、超過上限照舊；DESIGN.md 新增的文字和程式一致；e2e drop-wait、apply-save、card-print、char-cutin 42/42，vitest image-saves-wait、storage-pending 21/21。

### 6.2 第三批：自動取色、範例圖按鈕、提示字照種類、pickFiles 讀檔、字型工具（2026-12-10；驗證者填）

獨立驗證者 2026-12-10：受測 `b90714c`，對照 `45f2025`。腳本在 scratchpad 的 `up-1210b/verify-dropwait2/`（`cp*.cjs`、`bgm.cjs`、`nohang.cjs` 等）。沒有高、中；低 3（資訊與邊界，不修）。

| 項目 | 結果 | 證據 |
|---|---|---|
| 重現與修好（自選 20 個入口，除 loading-maker 外和 e2e 不重複） | ✅ | 改版前馬上輸出都不含新內容，改版後和等好之後的輸出相同：配色卡換角色、加一張再換角色、貼上換照片（PNG 不同 → 逐位元組相同）；範例圖 bg-motion 兩個（專案檔 0／4 → 4／4、靜態 PNG 1,754 B 單色 → 118,210 B）、bg-remover、screenshot-fx 兩個、rpg-screenshot、room-zip（素材 0／7 → 7／7）；`pickFiles` 讀檔 id-ticket、polaroid、captcha-card；字型 relation-chart 大檔、scenario-editor TTC、loading-maker、foreground-frame、prose-card |
| 防抖手感（D-m） | ✅ | 滾輪停下到取色 156～159 → 157～170 ms，拖曳中不變色、放開後 165～192 → 167～212 ms；沒換照片時整櫃與配色卡的 PNG、GIF、專案檔附的 7 個檔和改版前相同 |
| 提示字照種類（D-o～D-q） | ✅ | 只有圖片時和改版前一字不差；只有字型「有字型還沒處理好」、只有音檔「有音檔還沒處理好」、混在一起「有檔案還沒處理好」；匯出面板「字型處理中」，按取消立刻回到可匯出、之後不輸出 |
| 不會卡住 | ✅ | 壞字型、取消選檔、讀檔被拒絕、存圖失敗：存檔都在 1 秒內完成，沒有未處理的錯誤 |
| 自己等自己 | ✅ | grep 新登記的範圍與 `imageSavesToWait`、`settled()` 的呼叫端，沒有在登記的工作裡等或輸出；會問使用者的兩條（relation-chart 5.7 MB 字型、scenario-editor TTC）詢問開著時擋住輸出，回答後存到含字型的檔；room-zip 的確認對話框開著時 Ctrl＋S 不被擋 |
| `pickFiles` 的副作用（D-t） | ✅ | ai-fail、id-ticket、polaroid 開專案檔並把讀檔拉長：停用的按鈕、「處理中」、`aria-busy` 每 100 ms 的序列和改版前完全相同 |
| Worker 產物（D-u） | ✅ | 17 個 Worker 檔和 `45f2025` 逐位元組相同，沒有帶 React |
| 測試 | ✅ | e2e 18 組 545 項：543 通過、2 略過（bg-remover 要真的模型或 WebGPU）；vitest 全部 11,814 項通過、11 項略過；建置後的 THIRD_PARTY_NOTICES 相同 |
| 版面、用詞 | ✅ | 等待中的匯出面板與 30 秒的提示 × 1280／390／360／320 × 淺深沒有橫向捲動、主控台沒有錯誤；「音檔」已登記在 DESIGN.md 第 5 節 |
| 低（不修） | — | L1：不少 `pickFiles` 的呼叫端拿到檔案之後自己處理（例如 emotion-maker 的 `addImages` 自己解碼）沒有登記，這一段和改版前一樣不等，記在 TODO。L2：提示字取自「最近一次等到上限」的種類，字型卡死之後別的圖片也到上限時寫「檔案」，可以接受。L3：開專案檔後立刻存 PNG 兩邊都提示「還沒有顏色」（專案還在載入，不在範圍） |
| D 項 | ✅ 同意 | D-m～D-v；建議 DESIGN 寫明 `PENDING_STALLED_NOTICE` 要在 `settled()` 回傳 false 之後讀（已補） |

## 7. 主控裁定

- **來源**：使用者 2026-12-09 從內部改善的候選選了「套用後馬上匯出的同類問題」（pair-maker 的 D26 之後，obs-tachie、coc-sheet、height-board 還沒查）。
- **做法同意**：共用的 `createPendingWork`（`track`、`settled`、`busy`、`subscribe`、`usePendingBusy`、`usePendingStatus`）登記背景存圖，匯出、存檔、列印、快照前先等；`ProjectMenu` 的選填 `pending`；map-editor 等圖放好才關對話框；obs-tachie 第 3 步要使用者手勢，改成處理中停用。
- **低**：等待加上限 30 秒（`PENDING_STALLED_NOTICE`），到了照常輸出並提示；coc-sheet 列印與 PNG 等待時換字；map-editor 放不進地圖時留在對話框。寬 640 以下看不到「準備專案檔中…」不改。
- **D 項**：obs-tachie D20、coc-sheet D43（列印與 PNG 會等頭像，最多 10 秒）、height-board D17、relation-chart D85、rank-chart D19、map-editor D71、pair-maker D26 補的那句同意。
- **還沒做的**：沒有對話框的加圖（選檔、拖放、貼上後直接存再寫進內容）留在 TODO。
- PLAN 6.1 改 ✅，併入主線。

### 7.1 第二批：沒有對話框的加圖（2026-12-10；主控填）

- **來源**：使用者 2026-12-10 選的第三批內部改善之一（第 2.3 節留下的「沒有對話框的加圖」）。
- **做法同意**：
  - 共用拖放區（`FileDrop`／`ImageDrop`／`WindowDrop`）自動登記回呼回傳的 promise。
  - 專案選單、匯出面板一律先等這一頁的加圖，等完用下一次畫面更新的資料（D-a～D-c）。
  - 第一批的 `imageSaves` 合併成 `pageImageSaves()`（D-d）。
  - 各工具自己的輸出在讀之前等（`imageSavesToWait`、`useAfterImageSaves`、`useNextCommit`）。
- **中 1，修**（`1d7a55b`，8.9）：匯出面板等圖時按取消要立刻回到原狀，之後那次等待結束時不輸出、不提示；card-print 的兩種 PDF、char-cutin 的 `withExport` 照同樣寫法改，`InteractiveHtmlDialog` 等的時候關掉就不產生。
- **低，不修**（記在 8.4）：
  - 字型、音訊的拖放也算進等待，等到上限時提示字寫「圖片」。實際只多等讀檔的時間。
  - color-palette 自動取色晚 0.15 秒（D-g）。
  - 範例圖按鈕沒有一一盤點，放進 TODO 的候選。
- **D 項**：D-a～D-l 同意。各工具的規格項：ai-fail D16、bg-motion D11、color-palette D33、polaroid D23、table-buttons D25、token-maker D68、icon-maker 第 14 項。
  D-a 的規則（回呼回傳的 promise 不可以等 `pageImageSaves()`；不是加圖的動作不回傳）與 D-l 的差異寫進 DESIGN.md。
- PLAN 的這一列改 ✅，併入主線。

### 7.2 第三批：自動取色、範例圖按鈕、提示字照種類、pickFiles 讀檔、字型工具（2026-12-10；主控填）

- **來源**：使用者 2026-12-10 要把 TODO「內部改善」能做的全部做完，這是第 8.4 節留下的三點。
- **做法同意**：
  - color-palette 換照片時在同一次畫面更新裡取色（D-m）；
  - 範例圖按鈕整段登記（D-n）；
  - 登記的工作帶種類，提示字照種類寫，`PENDING_STALLED_NOTICE` 改成 getter（D-o～D-q）。
- **主控追加，同意**：
  - 全站的 `pickFiles` 登記讀檔（D-r、D-t）；
  - `usePendingBusy`／`usePendingStatus` 搬到 `pendingHooks.ts`，Worker 不帶 React（D-u）；
  - 用 `pickFiles` 上傳字型的 5 個工具整段登記（D-v）；
  - 「音檔」登記在用詞表。
- **低，不修**：
  - `pickFiles` 的呼叫端自己處理的那段沒有登記的，記在 TODO（L1）；
  - 提示字取最近一次的種類（L2）。
- obs-tachie 開專案檔時第 3 步短暫「處理中」：主控接受（9.3.4），驗證者量到看得到的序列和改版前相同。
- PLAN 的這一列改 ✅，併入主線。

## 8. 第二批：沒有對話框的加圖（2026-12-10）

分支 `wip/drop-wait`（從 `8c08ecc`）。使用者 2026-12-10 選的第三批內部改善之一（TODO「內部改善」：2.3 留下的「沒有對話框的加圖」）。

### 8.1 問題

選檔、拖放、貼上之後，讀檔、解碼、存進圖片庫（雜湊、IndexedDB）、寫進內容這一段在背景跑；原處顯示處理中，沒有「已經套用」的樣子，
但這時按匯出、下載、存專案檔、Ctrl＋S、複製，輸出拿到的是加圖前的內容（加圖時少那張，換圖時是舊的那張）。

### 8.2 盤點

範圍：`web/src` 的 `ImageDrop`（23 個檔）、`FileDrop`（54）、`WindowDrop`（42）、`<input type="file">`（5 個檔）、工具自己接的 `paste`（9 個工具）、
`pickFiles`（110 處，收圖片的約 60 處）、網址讀圖（obs-tachie、relation-chart；social-post 的網址對話框讀完才關）。

重現（不提交的 `up-1210/impl-dropwait/scan/scan.cjs`）：每個有專案選單的工具，對每個收圖片的 `<input type=file>`（另跑視窗拖放、貼上），
把雜湊、解碼（`createImageBitmap`、`img.decode`）、`Blob.arrayBuffer`、canvas 轉檔各拉長 0.9 秒，加圖後**馬上**存專案檔，
和等 8 秒再存的比（`savedAt` 以外）。表裡「改版前」是這個結果（漏＝馬上存的少那張圖；—＝沒有專案選單或不是那種輸出，看程式與 e2e）。
匯出、下載、複製這些輸出的重現與驗證見 8.6 的 e2e。

#### 8.2.1 會漏圖（這次修）

| 工具 | 入口 | 存到哪 | 之後的輸出 | 改版前（存專案檔） | 處理 |
|---|---|---|---|---|---|
| acrylic-goods | 圖片欄 FileDrop（正面、背面、底座…；onFiles 本來就是 async） | 資產庫 → 設定 | 專案選單、匯出面板（`whenBuilt`）、GLB | 漏（3/3 個欄） | 共用拖放區自動登記；GLB 先等 |
| ai-fail | 照片 FileDrop、視窗拖放、預覽空白處 pickFiles | 資產庫 add → 解碼 → 換上 | 專案選單、下載 PNG（用畫面上讀好的照片） | 漏；拖放也漏 | 回呼回傳 promise、pickFiles 登記；下載等完用新照片（`useAfterImageSaves`） |
| bg-motion | 主模式 FileDrop、Ctrl＋Shift＋O；圖片切換 FileDrop、視窗拖放、Ctrl＋Shift＋O、範例圖 | 主模式：記憶體（解碼）；切換：資產庫 | 匯出面板、只套濾鏡的靜態 PNG、圖片切換的專案選單 | （主模式沒有專案選單） | `loadFiles`、`addDeckImages` 自己登記；靜態 PNG 等完用新畫面 |
| bg-remover | FileDrop（多張）、示範圖 | 資產庫＋清單 | 專案選單、匯出面板 | 漏 | `addFiles` 那段登記（之後的自動 AI 去背不算） |
| captcha-card | 代表圖 FileDrop、視窗拖放（格子、代表圖）、自己接的貼上、「填入」與點空格 pickFiles | 資產庫 → 格子／代表圖 | 專案選單、匯出面板 | 漏；貼上也漏 | `placeFiles` 自己登記 |
| card-print | 卡片 FileDrop＋視窗拖放、每張卡的背面 pickFiles、共用背面 FileDrop；小冊子 PDF | 資產庫（圖）、PDF 庫 | 專案選單（有附檔才給 getFiles）、卡片 PDF、小冊子 PDF | 漏（2/2）；拖放也漏 | `addCardFiles`、`loadBackFile`、`loadPdfFile` 自己登記；兩個 PDF 先等 |
| ccfolia-batch | 圖片庫 FileDrop、棋子圖片格的拖放（自己的 onDrop）、圖片選單「加圖片」pickFiles | 圖片庫 → 棋子 | 專案選單、房間 ZIP、素材 ZIP | （輸入不在預設畫面） | `addShelfFiles` 自己登記；格子拖放與「加圖片」**連放上棋子**一起登記（`pickOneImage(area, apply)`）；兩個 ZIP 先等 |
| ccfolia-cropper | FileDrop（多張）、自己接的貼上 | 記憶體（換掉整份清單） | 下載這張（Ctrl＋S）、下載並到下一張、全部下載 | — | `load` 登記；三種下載等完用新清單 |
| char-chart | 「從圖片加入角色」FileDrop＋視窗拖放、選取角色的換圖 | 資產庫 → 加角色 | 專案選單、下載 PNG | 漏；拖放也漏 | 回呼回傳 promise；下載先等 |
| char-cutin | 名單 FileDrop、預覽的拖放（自己的 onDrop）、每人「換圖」pickFiles | 資產庫 → 加人 | 專案選單、匯出選取的人、全員 ZIP、房間 ZIP | 漏 | `addFiles`、`replaceImage` 自己登記；三種匯出（`withExport`）先等 |
| character-select | 角色 FileDrop、每列「替換圖片」、背景 pickFiles | 資產庫 → 設定 | 專案選單、匯出面板、目前畫面 PNG、互動 HTML | 漏 | `addFiles`、`replaceImage`、`setBackgroundFile` 自己登記；PNG、互動 HTML 先等 |
| clue-map | 場景圖 FileDrop、自己接的貼上（場景圖）、熱點圖片 FileDrop | 資產庫 → 內容 | 專案選單、總覽 PNG、互動 HTML | 漏；貼上也漏 | 回呼回傳 promise、貼上整段登記；總覽 PNG 先等；互動 HTML 由共用對話框等 |
| color-palette | 視窗拖放、自己接的貼上（配色卡畫面：直接放進空欄）、配色卡「選擇照片」pickFiles | 資產庫 → 配色卡 | 專案選單、配色卡 PNG／GIF | （輸入不在預設畫面） | 拖放與貼上的 `take` 登記、選照片登記；PNG／GIF 等完用新畫面（自動取色見 8.5 D-g） |
| family-tree | 人物頭像 ImageDrop | 資產庫 → 人物 | 專案選單、「只存這張盤」、匯出面板 | （輸入在人物面板） | 回呼回傳 promise；只存這張盤先等 |
| foreground-frame | 視窗拖放、自己接的貼上（字型、圖片）、圖層／差分圖示／預覽背景 pickFiles | 資產庫 → 圖層、差分、預覽背景 | 專案選單、PNG、ZIP | 拖放、貼上漏 | 四個加入函式自己登記、讀檔登記（開專案檔不算）；PNG／ZIP 先等 |
| gif-combiner | FileDrop、Ctrl＋Shift＋O | 資產庫 → 畫布 | 專案選單、匯出面板 | 漏 | `addFiles` 自己登記 |
| handout-maker | 附圖、背景 ImageDrop、QR 碼圖示、視窗拖放 | 資產庫 → 這一張 | 專案選單、匯出面板、複製圖片 | 漏（2/2）；拖放也漏 | `loadImageFiles` 自己登記；複製在交給剪貼簿的 promise 裡等 |
| id-ticket | 照片 FileDrop＋視窗拖放＋pickFiles；SF 的元素、浮水印、執照圖示 | 資產庫 → 內容 | 專案選單、匯出面板、複製圖片（SF） | 漏；拖放也漏 | 四個載入函式自己登記；複製在 promise 裡等 |
| image-split | FileDrop、視窗拖放 | 資產庫 → 原圖 | 專案選單（分割結果的下載見 8.2.2） | 漏；拖放也漏 | `loadImageFile` 自己登記 |
| loading-maker | 角色上傳、起點／終點的換圖 FileDrop | 資產庫＋解碼好的圖 | 專案選單、匯出面板 | 漏 | 三個回呼回傳 promise |
| lock-screen | QR 碼圖示（桌布、外框照片走裁切對話框＝不會壞） | 資產庫 | 專案選單、匯出面板 | （照片：讀好才開裁切） | `loadQrIcon` 自己登記 |
| log-converter | 頭像、插圖、EPUB 封面 pickFiles | data URL | 「轉換」（之後的下載是那份結果） | — | 三個上傳函式自己登記；轉換前先等 |
| lyric-fx | 背景圖 FileDrop、視窗拖放 | 資產庫 → 設定；畫面用的背景圖以前等 effect 才換 | 專案選單、匯出面板 | 拖放漏 | `addBackground` 自己登記，寫進設定前先換好畫面用的背景圖（8.5 D-h） |
| map-editor | 編輯畫面的視窗拖放、「圖片」pickFiles | data URL → Fabric 物件 | 存檔（Ctrl＋S）、匯出圖片（選範圍後的對話框） | — | `addImageFile` 自己登記、拖放回傳整批；存檔與匯出對話框的下載先等 |
| map-fx、screenshot-fx | FileDrop、視窗拖放、貼上（共用 `core/imagefx` 的 `loadImageFiles`） | 資產庫 → 換上 | 匯出面板（ImageFxExport） | — | 共用的 `loadImageFiles` 自己登記 |
| music-frame | 封面 FileDrop、視窗拖放 | 資產庫 → 設定 | 專案選單、匯出面板 | 漏；拖放也漏 | `addCover` 自己登記 |
| obs-tachie | 立繪、嘴型的 ImageDrop 與網址 | IndexedDB（data URI）→ 預設集 | 專案選單、第 3 步 CSS（停用＝第一批的做法） | — | 兩個 `run` 登記在 `imageSaves`（＝pageImageSaves）；規格 D21 |
| pl-profile | 頭像 ImageDrop、pickFiles | 資產庫 → 頭像 | 專案選單、Ctrl＋S、圖片下載、全部下載、複製圖片 | 漏 | 載入函式登記；Ctrl＋S 先等；下載與複製等完用新內容 |
| polaroid | 照片 FileDrop（貼上）＋預覽 pickFiles＋視窗拖放；貼紙 FileDrop、拖到預覽、視窗拖放 | 資產庫 → 內容 | 專案選單、下載 PNG（用畫面讀好的圖） | 漏；拖放也漏 | `loadPhotoFiles`、`addStickerFiles` 自己登記；下載等完用新圖 |
| portrait-size | FileDrop | 記憶體（只讀檔頭就放進清單） | 處理後的下載（加圖會把結果作廢） | — | 回呼回傳 promise |
| prose-card | 照片、背景 FileDrop、視窗拖放 | 資產庫 → 內容 | 專案選單、匯出面板、單頁下載、分享 | 拖放漏 | `loadImageFiles` 自己登記；單頁下載與分享先等 |
| psd-studio | 載入區的 `<input type=file>`（檔案、資料夾）、視窗拖放 | 記憶體（工作區）＋自動保存 | 專案選單、匯出 ZIP、單張下載（讀取中全頁「處理中」） | 漏讀檔那段 | `handleFiles` 整段登記 |
| qr-maker | 中間圖片 ImageDrop、視窗拖放 | 資產庫 → 內容 | 專案選單（有圖才給 getFiles）、匯出面板、Ctrl＋S、複製圖片 | 漏；拖放也漏 | `setImageFile` 自己登記；`exportCurrent`（三種輸出都經過）先等 |
| rank-chart | 名單 FileDrop＋視窗拖放、排名者照片 pickFiles | 資產庫 → 名單 | 專案選單 | 拖放漏（名單在別的分頁，選檔沒掃到） | `addPhotos`、`setPortrait` 自己登記 |
| relation-chart | 頭像上傳、角色欄的貼上、網址；背景圖、頭像框 pickFiles；格式化文字插圖（pickFiles、貼上） | 資產庫 → 專案 | Ctrl＋S、專案選單、各種匯出、快照（等 imageSaves＝第一批） | — | `setAvatarFromBlob` 自己登記、網址整段登記；背景、頭像框、插圖選好之後登記 |
| review-grid | 頭像、格子 FileDrop、預覽的視窗拖放、自己接的貼上 | 資產庫 → 內容 | 專案選單、下載 PNG | 漏（3/3）；拖放也漏 | `place` 自己登記；下載先等 |
| room-zip | 素材 FileDrop、視窗拖放（圖片） | 資產庫＋素材清單 | 房間 ZIP、專案檔（存、另存、下載） | — | `importFiles` 自己登記；視窗拖放的圖片那段回傳（開 ZIP 不算）；房間 ZIP 與存專案先等 |
| rpg-screenshot | 背景、臉圖 FileDrop、視窗拖放 | 資產庫 → 內容 | 專案選單、匯出面板、複製圖片（用畫面讀好的圖） | 漏（2/2）；拖放也漏 | `loadBackgroundFiles`、`loadFaceFiles` 自己登記；複製在 promise 裡等完、等畫面拿到新圖再畫 |
| scenario-editor | 圖片段落、表格內圖片、換圖、頁面圖片、NPC 立繪 pickFiles（`pickImage`） | 文件內容（data URL） | 存成檔案（Ctrl＋S） | — | `pickImage` 登記到下一輪（8.5 D-i）；存成檔案先等 |
| scenario-text | 圖片庫 FileDrop、條目圖片格的拖放、圖片選單「＋圖片」 | 圖片庫 → 條目 | 專案選單、房間 ZIP、圖片包 | （輸入不在預設畫面） | 同 ccfolia-batch |
| scene-transition | 效果圖片、立繪的 `<input type=file>` | 資產庫 → 設定 | 匯出面板（讀 store） | — | 兩個 `pick` 登記 |
| scratch-card | 圖片 FileDrop（多張、貼上）、背景 FileDrop | 資產庫 → 內容 | 專案選單、互動 HTML | （預設沒有效果） | 兩個回呼回傳 promise |
| session-calendar | 外觀的背景圖 ImageDrop | 資產庫 → 外觀 | 專案選單、月／年 PNG | （輸入不在預設畫面） | 回呼回傳 promise；PNG 先等 |
| skill-card | 立繪、上傳圖示 ImageDrop（onFiles 本來就是 async） | 資產庫 → 卡片 | 專案選單、匯出面板 | 漏 | 共用 ImageDrop 自動登記，不用改 |
| social-post | 視窗拖放、自己接的貼上、頭像／貼文／格子 FileDrop、預覽與限動 pickFiles | 資產庫 → 內容 | 專案選單、匯出面板 | 漏；拖放也漏 | `addImageFiles` 自己登記；貼上的讀檔也登記 |
| speech-bubble | 卡片圖片 ImageDrop | 資產庫 → 設定 | 專案選單、匯出面板、複製 PNG | （輸入不在預設畫面） | 回呼回傳 promise；複製在 promise 裡等 |
| table-buttons | 按鈕底圖 ImageDrop（onFiles 是 async） | 資產庫 → 樣式 | 專案選單、單表 PNG、全部 ZIP、房間 ZIP、接到房間 ZIP | （輸入不在預設畫面） | PNG／ZIP 等完用新內容；房間 ZIP 與接上去先等；「接到房間 ZIP」的 FileDrop 不回傳 promise（8.5 D-a） |
| token-maker | 圖片 ImageDrop、視窗拖放、讀圖 pickFiles；換圖、遮罩、自訂外框、自訂遮罩 | 資產庫 → 名單、外觀 | 專案選單、下載、複製、Ctrl＋S、全部／一組 ZIP | 漏；拖放也漏 | 五個讀圖函式自己登記；下載等完用新棋子、複製在 promise 裡等、Ctrl＋S 與 ZIP 先等 |
| ui-frame | 試看的背景圖、角色圖 pickFiles（只用在預覽與畫面截圖） | 資產庫 → 偏好 | 畫面截圖 PNG | — | 選好之後那段登記；畫面截圖等完用新畫面 |
| vhs-frame | 照片 ImageDrop、視窗拖放 | 資產庫 → 換上 | 專案選單、匯出面板 | 漏；拖放也漏 | `loadPhotoFiles` 自己登記 |
| icon-maker | 圖片 FileDrop | 記憶體（解碼後換上） | 下載 PNG、複製圖片 | — | 回呼回傳 promise；下載等完用新圖、複製在 promise 裡等 |
| 第一批的 6 個 | coc-sheet、height-board（換圖 pickFiles）、pair-maker、rank-chart、relation-chart、obs-tachie | — | — | — | 各自的 `imageSaves` 改成 `= pageImageSaves()`（共用拖放區登記的也一起等）；height-board 的「換圖」登記 |

掃描的結果：改版前 **29 個工具的 67 個入口**（選檔 33、視窗拖放 19、工具或共用拖放區接的貼上 15）馬上存專案檔少那張圖，改版後全部和等 8 秒再存的相同
（psd-studio 的專案檔有 `session.savedAt`，兩次一定不同，看其他欄位相同）。

#### 8.2.2 不會漏、或不影響輸出（不改）

| 工具 | 入口 | 理由 |
|---|---|---|
| coc-sheet、lock-screen（照片）、height-board（加入）、pair-maker（格子）、rank-chart（每人的照片）、tile-map、color-palette（新增角色、換立繪）、relation-chart（用圖片批次建立角色）、social-post（網址） | 選檔、拖放之後開對話框 | 對話框按套用才寫進內容（第一批 2.1、2.2 已處理或同步寫入）；拖放區解碼的那段也登記了 |
| image-split | 分割結果的 ZIP、房間 ZIP、單格下載 | 下載的是畫面上那份結果；換圖之後結果標成過期，不會拿到半套 |
| portrait-size、variant-manager | 結果、清單的下載 | 加圖同步放進清單（物件網址），處理是另一步 |
| loading-maker | 「目前畫面 PNG」 | 擷取畫面上的畫布（看到什麼存什麼） |
| scenario-editor | PDF、列印、閱覽 HTML | 要先開輸出對話框選範圍，依排好的頁；加圖那段在開對話框之前就做完 |
| floor-plan | 描圖用的底圖 | 只在畫面上，不存、不匯出 |
| message-box | 自訂立繪 | 只用在預覽，不寫進 CSS 與專案檔 |
| status-bar | 預覽用頭像 | 物件網址、同步，只在預覽 |
| geo-bloom | 讀種子 | 開「讀種子」對話框，不寫進內容 |
| emotion-maker | 自訂部件 | 加進部件庫，選用之後才進表情 |
| ui-frame | 我的樣式（JSON） | 不是圖 |

#### 8.2.3 不是加圖（不改）

拖放、選檔的是專案檔、JSON、文字、表格、PDF、音訊、影片、字型：anime-rig、ambience-mixer、cross-section、world-map、scenario-timeline、session-log、
text-fx、crossword、explore-turns、house-rules、combat-tracker、magic-circle、yuyake-sheet、scenario-cards、pdf-compress、video-anim、character-editor、floria-veins，
各工具的「開啟專案檔」拖放。共用拖放區照樣登記讀檔那段（很短）；回呼不回傳 promise，所以處理本身不登記。

### 8.3 做法

#### 8.3.1 共用層（DESIGN.md 4.1、4.2 已登記）

- **`pageImageSaves()`**（`core/storage/pending.ts`）：這一頁共用的一份 `PendingWork`（第一次呼叫時建立，入口在 import 時不做事）。
  第一批各工具的 `imageSaves` 改成 `= pageImageSaves()`，所以只有一份、只等一次。
- **`imageSavesToWait()`**：有還在存的圖時回傳 `settled()` 的 promise，沒有時 **null**——工具自己的輸出寫成
  `const wait = imageSavesToWait(); if (wait && !(await wait)) toast(PENDING_STALLED_NOTICE…)`，沒有在存的圖時整段照舊同步（不多等一輪）。
- **共用拖放區自動登記**：`FileDrop`（含 `ImageDrop`）、`WindowDrop` 把讀檔（`readNow`）、解碼（ImageDrop），和回呼**回傳的 promise**
  （`isPromiseLike`）一起登記；回呼型別改成 `(…) => unknown`。回呼沒有回傳 promise 時只登記讀檔與解碼，`readNow={false}` 又同步處理時不登記、同一輪交出。
  登記用 `trackDropWork`：失敗時照舊成為未處理的錯誤（主控台看得到），不因為登記就被吞掉。
- **共用的輸出自動等**：
  - `ProjectMenu`：不必給 `pending`，一律先等（給了就兩個都等），等完**用下一次畫面更新的** `getData`、`getFiles`、`beforeSave`、檔名
    （card-print、qr-maker、table-buttons、pl-profile 有圖時才給 `getFiles`：按下時那一份是 undefined，加圖後要存成 ZIP）。
  - `ExportPanel`：按匯出（含 `exportNow`、快捷鍵）先等（進度「圖片處理中」，可以取消：見 8.9），等完用下一次畫面更新的 `onExport`；
    等到上限照常匯出、跳 `PENDING_STALLED_NOTICE`（`useToastIfProvided`：沒有 UiProvider 時不跳）。
  - `InteractiveHtmlDialog`：打開時先等再 `build`（內容一變 build 也變，本來就會再產生一次；等的時候關掉或內容又變了，那一次不產生）。
  - 新的 `useNextCommit()`：等這個元件的下一次畫面更新（在那次的 useEffect 裡結束，別的元件依新內容開始的 effect——例如 acrylic-goods 開始重組場景——都跑過）。
  - 新的 `useAfterImageSaves(handler)` → `[run, waiting]`：工具自己的輸出鈕；有在存的圖時先等、再等一次畫面更新，用最新的 handler 跑（`waiting` 讓按鈕轉圈）。
- `core/imagefx` 的 `loadImageFiles` 自己登記（map-fx、screenshot-fx）。
- `PENDING_STALLED_NOTICE` 的說明改成「…可能不含剛加入或剛套用的圖」。

#### 8.3.2 各工具（登記的工作要包含寫進內容那一步）

- **加圖函式自己登記**（大部分）：`export function addFiles(f) { return pageImageSaves().track(addFilesNow(f)); }`，選檔、拖放、貼上、範例都經過它。
- **拖放區的回呼回傳 promise**：`onFiles={(f) => load(f)}`（不要 `void`）。
- **pickFiles**：選檔視窗開著的時間不登記，選好之後那段（含寫進內容）才登記；回傳 id 給呼叫的人寫進內容的改成把「寫進去」也放進登記的那段
  （ccfolia-batch、scenario-text 的 `pickOneImage(area, apply)`）。
- **工具自己的輸出**：讀 store 的在讀之前 `imageSavesToWait()`；讀畫面上的值（閉包、hook 讀好的圖）的用 `useAfterImageSaves`；
  複製圖片（剪貼簿收 `Promise<Blob>`）在交出去的 promise 裡等（等的期間不會失去按鍵的手勢），要讀畫面上的值時再 `useNextCommit`。

### 8.4 沒修的與限制

- 8.2.2、8.2.3 的入口。
- 工具的「範例圖」按鈕沒有一一盤點：和選檔共用加圖函式的（bg-motion 的圖片切換、bg-remover、card-print…）跟著登記，其他的沒有。
- 字型、音訊的拖放區也經過共用拖放區（只登記讀檔，FontPicker、AudioFile 的回呼本來就回傳 promise 的會登記），等到上限的提示字是「圖片」。
- color-palette 配色卡的自動取色在照片換上之後 0.15 秒才算（防抖），等完存的 PNG／GIF 照片是新的、顏色可能還是舊的；和以前「換上之後馬上存」一樣，這次沒改。

### 8.5 D 項（需主控確認）

| D | 項目 | 做法 |
|---|---|---|
| D-a | 共用拖放區自動登記回呼回傳的 promise | 不另外加 prop：回呼回傳 promise 就登記（本來就是 async 的 acrylic-goods、skill-card、table-buttons 的底圖、id-ticket 的 SF、message-box、FontPicker 不用改就會等）。代價：回傳的 promise 不可以包含等使用者回答、或自己會等 `pageImageSaves` 的輸出——table-buttons「接到房間 ZIP」的 FileDrop（拖的是要接上去的 ZIP，處理本身是輸出）改成不回傳，不然自己等自己到上限；room-zip 的視窗拖放開 ZIP 的那條不回傳。 |
| D-b | 共用的專案選單、匯出面板一律等這一頁的加圖 | 不必每個工具給 `pending`；沒有在存的圖時和以前一樣同一輪就輸出。 |
| D-c | 等過之後用下一次畫面更新的 props | ProjectMenu 的 getData／getFiles／beforeSave／檔名、ExportPanel 的 onExport 換成等完那次畫面更新的一份；沒有等的時候就是按下時那一份（和以前相同）。 |
| D-d | 第一批的 `imageSaves` 合併 | coc-sheet、obs-tachie、height-board、rank-chart、relation-chart、pair-maker 的 `imageSaves` 就是 `pageImageSaves()`：obs-tachie 第 3 步的停用也涵蓋上傳與網址（規格 D21，提醒的字改成也適用加圖）。 |
| D-e | 等待時的樣子 | 匯出面板的進度「圖片處理中」；專案選單照舊「準備專案檔中…」；工具自己的下載鈕在按下之後等的期間轉圈（規格各加一項：ai-fail D16、bg-motion D11、color-palette D33、polaroid D23、table-buttons D25、token-maker D68、icon-maker 第 14 項）；沒有轉圈的輸出只是晚一點才下載。 |
| D-f | `PENDING_STALLED_NOTICE` 的說明 | 「等了 30 秒還沒存好，這次輸出的內容可能不含剛加入或剛套用的圖。」（以前是「剛套用的圖」）。 |
| D-g | color-palette 的自動取色 | 不等防抖（見 8.4）。要等的話得把取色移出 effect，留給主控決定。 |
| D-h | lyric-fx 背景圖的換上 | 以前寫進設定之後，畫面用的背景圖由 effect 換（`syncBackground`）；等完匯出時可能還是舊圖。改成加入時先換好畫面用的背景圖（同 music-frame 的封面）再寫進設定，同一張 `syncBackground` 不重做。 |
| D-i | scenario-editor 的 `pickImage` | 呼叫的地方（7 處）拿到圖之後同步寫進文件：登記到下一輪（`setTimeout` 0）才結束，存檔不會插在讀好與寫進去之間，不用改 7 個呼叫的地方。 |
| D-j | 會問使用者的加圖 | relation-chart 的頭像框上傳（大檔會問）、token-maker 讀圖（嵌了設定的 PNG 會問）整段登記：問的對話框開著時擋住畫面不能輸出；超過 30 秒才回答時狀態是 stalled，回答完做完就回到 idle。 |
| D-k | `useAfterImageSaves`、`useNextCommit` 放總入口 | 新元件一律放總入口（DESIGN 4.0）。 |
| D-l | 工具的加圖函式自己登記時的錯誤 | `track` 回傳原本的 promise，同第一批；呼叫的人 `void` 它時，登記用的 `then` 已經接住失敗，沒料到的例外不再是主控台的「未處理的錯誤」（加圖函式本來都自己接住、通知）。共用拖放區那條路照舊丟出（`trackDropWork`）。 |

### 8.6 測試

- 單元：`tests/unit/storage-pending.test.ts` 加 3 項（`pageImageSaves` 同一份、`imageSavesToWait` 沒事時 null、等到上限回傳 false 之後回到 idle、`isPromiseLike`）。
- 元件：`tests/components/image-saves-wait.test.tsx`（11 項：8.9 的 3 項，和以下 8 項：FileDrop 回呼回傳 promise 時等到結束、同步回呼只登記讀檔、`readNow={false}` 同步時不登記；ImageDrop、WindowDrop；
  ProjectMenu 不給 pending 也等、等完用新的 getFiles 存成 ZIP；ExportPanel「圖片處理中」、等完用新的 onExport；`useAfterImageSaves`；InteractiveHtmlDialog）。
- e2e：`tests/e2e/drop-wait.spec.ts`（8 項，第 8 項見 8.9；`tests/helpers/slowSave.ts` 加 `installSlowRead`／`slowRead`：讀檔、解碼多等 0.5 秒）。
  ai-fail 選照片 → 存專案檔、id-ticket 選照片 → 匯出面板 PNG、polaroid 換照片 → 下載 PNG、char-chart 視窗拖放 → 下載 PNG、captcha-card 貼上 → 存專案檔、
  qr-maker 換圖 → Ctrl＋S：**改版前的建置 6 項全部失敗**（拿到加圖前的內容），改版後全過；第 7 項（讀不了的檔馬上存專案檔不會卡住、不提示）改版前後都過。
- 上限（30 秒）用單元測試驗（假的計時器）。
- 回歸（2026-12-10，`3aaf1fb` 的建置）：vitest 全部（unit＋components）11,634 項通過，2 項在負載下撞逾時（char-cutin-render 的 APNG 降級、screenshot-fx-golden），
  單獨重跑通過；改到的 52 個工具＋展示頁的 e2e（80 個檔）1,402 項通過、2 項略過，rank-chart `:457`（套用裁切後 5 秒內等裁切圖）負載下失敗一次，
  單獨重跑 3/3 通過（這次沒有改那條路）；drop-wait＋apply-save 16 項通過；`smoke:pages` 101 頁通過；lint、typecheck、根目錄 `npm test` 通過。
- 合併主線 `697778b`（滾輪的 `repeatStep`、共用層小修）之後（`1f119bd` 的建置）：lint、typecheck、根目錄 `npm test` 通過；vitest 全部 11,801 項通過、11 項略過，
  1 項失敗是主線本身的（`tests/components/obs.test.tsx` 的裁切確認仍寫 1024 進位的「9.1 KB → 6.4 KB」，主線把 `formatEmbedBytes` 改成 1000 進位後顯示「9.3 KB → 6.6 KB」；
  `697778b` 原樣也失敗）；drop-wait＋apply-save 16 項、和主線重疊的 13 個工具（26 個檔）434 項、兩邊都改到的另外 8 個（12 個檔）221 項通過；`smoke:pages` 102 頁通過。

### 8.7 沒有在存的圖時輸出不變

改版前（`8c08ecc` 的建置）與改版後各做一次同樣的操作（選一張圖、等存好再輸出），逐位元組比（不提交的 `up-1210/impl-dropwait/scan/dump.cjs`）：
ai-fail、polaroid、char-chart、qr-maker、id-ticket、review-grid、handout-maker、token-maker、clue-map、card-print、gif-combiner、social-post、vhs-frame、
character-select、pl-profile 的專案檔（`savedAt` 以外），ai-fail、polaroid、char-chart、review-grid 的下載 PNG，qr-maker 的 Ctrl＋S，id-ticket、handout-maker、vhs-frame
的匯出面板 PNG。23 個檔案裡 **18 個逐位元組相同**；card-print、character-select、gif-combiner、handout-maker 的 `project.json` 只差每次新產生的卡片、角色、圖層的 id；
vhs-frame 的 PNG 同一份建置跑兩次也不同（畫面上的時間），不比。共用拖放區、專案選單、匯出面板在沒有工作時走的是和以前相同的同步路徑
（元件測試：沒有在存的圖時同一輪就存、就呼叫 `onExport`；`useAfterImageSaves` 同步回傳）。

### 8.8 驗證重點（給驗證者）

- 改版前後：存圖拉長時每一處馬上輸出有沒有那張圖（掃描與 e2e 的做法見 8.2、8.6）。
- 沒有在存的圖時輸出逐位元組相同、不多等（8.7）。
- 存圖失敗、壞圖不卡（e2e 第 7 項）；永遠不結束時 30 秒照常輸出並提示（單元測試）。
- 共用拖放區自動登記回呼回傳的 promise（D-a）有沒有把等使用者回答、或輸出本身也算進去。

### 8.9 驗證後的修正（2026-12-10）

- **匯出面板等圖時的「取消」**：以前取消要等圖存完（或 30 秒上限）才生效（social-post 存圖每步多等 3 秒時約 15 秒才回到「匯出 PNG」）。
  `ExportPanel` 等 `pageImageSaves().settled()` 與下一次畫面更新時都和取消競賽（`@/core/encode/cancel` 的 `abortable`，結束時移除 listener）：
  按下取消立刻回到可以匯出；存圖照樣在背景做完，那一次之後不跳 `PENDING_STALLED_NOTICE`、不呼叫 `onExport`、不改狀態（取消後又開始的那一次不受影響）；
  沒有在存的圖時不經過這段，和以前相同。
- 同樣有取消鈕、等的期間就看得到的工具自己的匯出也一起改：card-print 的卡片 PDF、小冊子 PDF，char-cutin 的三種匯出（`withExport`）。
  ProjectMenu、`useAfterImageSaves`、其他工具自己的輸出等的期間沒有取消鈕，不動；`InteractiveHtmlDialog` 等的時候關掉對話框就不產生。
- 測試：元件 3 項（等圖時取消立刻回到可以匯出、之後存好不輸出、取消後重新匯出的那一次照常；取消之後到 30 秒上限也不提示、不輸出、不改狀態〔假的計時器〕；
  InteractiveHtmlDialog 等的時候關掉不產生），改版前的 ExportPanel 前 2 項失敗；e2e 1 項（social-post：存圖每步多等 3 秒，「圖片處理中」時取消
  1 秒內回到「匯出 PNG」、存好之後沒有結果卡也沒有提示、之後照常匯出），改版前的建置失敗。
  card-print 的卡片 PDF 用不提交的腳本確認（雜湊多等 8 秒時加第二張、馬上下載 PDF 再取消）：0.1 秒內回到「下載 PDF」、提示「已取消匯出。」，存好之後沒有下載、沒有「有圖片還沒存好」。

## 9. 第三批：自動取色、範例圖按鈕、字型與音檔的提示字（2026-12-10）

分支 `wip/drop-wait-2`（從 `45f2025`）。使用者 2026-12-10「內部功能修理、調整還有哪些項目？把那些都處理完」的一件（TODO「內部改善」：8.4、7.1 留下的三點）。

### 9.1 問題

1. **color-palette 配色卡的自動取色**（8.5 D-g）：照片換上之後也和拖曳、滾輪一樣等 0.15 秒（防抖、在 effect 裡）才取色。加圖之後馬上存 PNG／GIF，
   等照片存好、換上再畫的那張是新照片、**舊顏色**（第一次放照片時是沒有色票）。
2. **範例圖按鈕**（8.4）：和選檔共用加圖函式的已經會等，但不少範例圖在呼叫加圖函式**之前**先畫圖、轉成檔案（canvas 轉 PNG／JPEG），這段沒有登記；
   按下範例圖之後馬上存專案檔、匯出，拿到的是按之前的內容。
3. **字型、音檔的提示字**（8.4）：拖放區也收字型、音檔、專案檔，讀檔與回呼回傳的工作一樣登記在 `pageImageSaves()`；等到 30 秒上限時提示一律寫「有圖片還沒存好…剛加入或剛套用的圖」，
   匯出面板等的時候寫「圖片處理中」。

### 9.2 盤點

#### 9.2.1 範例圖按鈕

範圍：`web/src/tools` 裡「範例、示範、sample、demo、example」的按鈕與函式（字串表的 `sample*`、`demo*`、`example*`，和 `loadSample`、`addDeckSamples`、`demoFiles` 這類函式），
看它載入的是不是圖、怎麼寫進內容、之後有哪些輸出。

重現（不提交的 `up-1210b/impl-dropwait2/scan/scan-samples.cjs`）：canvas 轉檔、雜湊各多等 1.5 秒，讀檔、解碼多等 0.5 秒，按下範例圖之後**馬上**存專案檔
（bg-motion 主模式：「只套濾鏡」的靜態 PNG；room-zip：Ctrl＋S），和等存好再存的比（id、`savedAt` 以外）。

**會漏（這次修）**

| 工具 | 按鈕 | 怎麼載入 | 之後的輸出 | 改版前（馬上輸出） | 處理 |
|---|---|---|---|---|---|
| bg-motion | 主模式「範例圖」 | 畫 2048 × 1536 的夜景 → 轉 JPEG → `loadFiles`（從這裡才登記） | 匯出面板、「只套濾鏡」的靜態 PNG | 漏：靜態 PNG 是按之前的圖（868 B 的單色圖；等好之後 118,210 B） | `loadSample` 整段登記 |
| bg-motion | 圖片切換「範例圖」 | 畫 4 張 800 × 450 → 轉 PNG → `addDeckImages` | 專案選單、匯出面板 | 漏（專案檔 0／4 張） | `addDeckSamples` 整段登記 |
| bg-remover | 「放入範例圖」 | 畫 2 張 → 轉 PNG（`toBlob`）→ `addAndReport`（加進清單那段才登記） | 專案選單、匯出面板 | 漏（0／2） | 畫圖、轉檔登記；畫好之後 `addAndReport` 在同一輪接著登記加進清單（之後的自動 AI 去背照舊不算） |
| map-fx | 「範例地圖」「示範演出」 | 畫範例地圖 → 轉 PNG → `storeImage` → 換上（示範演出另放框、出處、3D） | 專案選單、匯出面板 | 漏（0／1；示範演出的框也沒有） | `loadSample` 整段登記 |
| screenshot-fx | 「範例圖」「示範演出」 | 同 map-fx | 專案選單、匯出面板 | 漏（0／1） | `loadSample` 整段登記 |
| rpg-screenshot | 「用範例圖試試」（設定欄、預覽） | 示意場景的 SVG → 960 × 540 PNG → `storeImage` → 當背景圖 | 專案選單、匯出面板、複製圖片 | 漏（0／1） | `loadSampleBackground` 整段登記 |
| color-palette | 色票櫃「載入範例」 | 畫 6 張範例立繪 → 轉 PNG → 存進資產庫 → 加角色 | 專案選單、整櫃 PNG、配色條、配色卡 | 漏（專案檔 0／6 張，存成沒有附檔的 JSON） | 整段登記 |
| room-zip | 首頁「載入範例專案」 | 畫 12 張素材（忙碌遮罩「準備範例中」）→ 整個專案換掉 | 儲存（Ctrl＋S）、另存、匯出房間 ZIP | 遮罩擋住滑鼠，但**快捷鍵按得到**：Ctrl＋S 存到按之前的專案（0／7 個素材檔） | `loadSample` 整段登記（之前的確認對話框不算） |

改版後 10 個入口（map-fx、screenshot-fx 各兩個鈕）馬上輸出的和等好再輸出的相同，也和改版前等好再輸出的相同（id、`savedAt` 以外的內容雜湊一樣）。

**不會漏、或不影響輸出（不改）**

| 工具 | 按鈕、範例 | 理由 |
|---|---|---|
| clue-map | 「載入範例」 | 範例場景是內建的代號（畫的時候才畫），同步換掉整份 |
| character-select | 「還原成內建角色」 | 內建圖是 `demo:N` 代號，同步寫進內容；匯出時自己讀圖（`demoBitmap`） |
| acrylic-goods、captcha-card、social-post | 示範圖、範例圖（開頁與重設的內容） | 內建圖是代號（`demo:`、`sample`），同步寫進內容，畫的時候才畫 |
| music-frame | 示範封面（「換回示範封面」） | 程式畫的畫布，同步換上 |
| foreground-frame | 預覽背景「範例風景」 | 只在預覽，同步畫 |
| status-bar、ui-frame、message-box | 範例頭像、範例立繪、送出範例訊息 | 只在預覽（8.2.2） |
| height-board | 操作導覽的範例角色 | 記憶體裡的練習盤面，不寫進盤面、不存 |
| ccfolia-batch、scenario-text、id-ticket | 「填入範例」、SF 的範例 | 文字；SF 的範例留著目前的圖 |
| handout-maker | 「套用範例…」 | 文字與版面，留著目前的圖 |
| table-buttons、tile-map、family-tree、rank-chart、relation-chart | 載入範例、回到範例地圖、加入範例圖板、換成範例名單、開啟範例 | 資料（tile-map 用內建圖塊；rank-chart 只有名字） |
| yuyake-sheet、coc-typesetter、floria-veins、coc-chase、mystery-cast、explore-turns、scenario-timeline、session-log、session-calendar、cross-section、world-map、skill-card、discord-color、5e-calc、collage-letter、geo-bloom、session-report | 各種「範例」 | 資料、文字，沒有圖 |
| video-anim | 「產生範例影片」 | 影片，不是圖（8.2.3） |

**另外發現**：color-palette 配色卡的「選擇照片」用 `pickFiles`，`pickFiles` 預設在交出檔案**之前**讀進記憶體（`readNow`），這段讀檔不在登記裡
（8.3.2 的「選好之後那段才登記」從 `pickFiles` 回傳之後才開始）。讀檔多等 0.5 秒時，選好照片馬上存 PNG 拿到的是換之前的卡（9.3.1 的 e2e 因此一開始過不了）。
一開始只改配色卡的「選擇照片」（D-r）；主控 2026-12-10 裁定全站補：改共用的 `pickFiles`（9.3.4、D-t），配色卡改回一般的寫法。

#### 9.2.2 字型、音檔與其他檔案

登記在 `pageImageSaves()`、但不是圖片的工作：
- **共用拖放區**（讀檔，和回呼回傳的 promise）：FontPicker「上傳字型」（canvas 模式的 12 個工具：ai-fail、char-cutin、character-select、crossword、foreground-frame、loading-maker、
  lyric-fx、pair-maker、speech-bubble、table-buttons、text-fx、token-maker；回呼本來就回傳 promise，整段登記）、`AudioDrop`（lyric-fx、typewriter；typewriter 的回呼回傳 promise）、
  music-frame 的音樂、ambience-mixer 的音檔、各工具「開啟專案檔」、JSON、PDF、影片的拖放區（只登記讀檔）。
- **工具自己登記**：foreground-frame 的拖放、貼上（字型與圖片一起處理，讀檔也登記）、card-print 的小冊子 PDF。

### 9.3 做法

#### 9.3.1 color-palette 的自動取色（規格 D34、D33 修訂）

- `useAutoColors` 分兩種變化：**照片換了**（每一欄用哪張照片、照片讀好了沒有、加減欄）時在同一次畫面更新裡算好
  （React 的「依 props 調整 state」：render 裡發現照片變了就算、`setState`，React 馬上用新的 state 重畫一次，不會先畫出舊的）；
  只改了位置、張數、比例、色票來源時照舊在 effect 裡防抖 0.15 秒，拖曳中不算。
- 所以「等照片存好、換上」（`useAfterImageSaves` 等完 `pageImageSaves()` 再等一次畫面更新）的那次畫面已經是新照片的顏色，存 PNG／GIF 用的就是它。
- 取色的算法、數值、輸入不變；防抖的那條路只差在「結果相同時不再重算」（拖曳放開但沒移動、以前會多算一次同樣的結果）。開頁、開專案檔、照片從瀏覽器讀好時也是馬上算（以前晚 0.15 秒）。
- 「選擇照片」選好之後的讀檔：一開始在配色卡自己補（`pickFiles({ readNow: false })`＋登記的那段裡 `filesInMemory`，D-r），
  共用的 `pickFiles` 補上之後（9.3.4）改回一般的寫法（`const [f] = await pickFiles(…)`，拿到檔案的同一輪登記存圖那段）。
- 色票櫃的「載入範例」整段登記（9.3.2）。

#### 9.3.2 範例圖按鈕

照 8.3.2 的寫法，把**畫圖、轉檔、存圖、寫進內容**整段登記：`export function loadSample() { return pageImageSaves().track(loadSampleNow()); }`
（bg-motion 兩個、map-fx、screenshot-fx、rpg-screenshot、room-zip；裡面再呼叫的加圖函式自己也登記，同一份只多一筆，不影響）。
color-palette 的「載入範例」在元件裡整段包起來；bg-remover 的「放入範例圖」只把畫圖、轉檔登記（`addAndReport` 裡有自動 AI 去背，不能整段算），
畫好之後 `addAndReport` 在同一輪的微任務裡接著登記加進清單那段：`settled()` 要多等兩三個微任務才回頭檢查，那時新的已經登記，中間不會空出來。
room-zip 的確認對話框在登記之前（不算等使用者回答的時間）。

#### 9.3.3 字型、音檔的提示字（共用層；DESIGN.md 4.1、4.2、第 5 節已登記）

- **工作帶種類**：`PendingKind`＝`'image' | 'font' | 'audio' | 'file'`。`PendingWork.track(work, kind?)`（不給是 `'image'`，一段裡有好幾種給陣列）、
  `busyKinds()`（還在等的）、`stalledKinds()`（最近一次 `settled()` 回傳 false 時超過上限、還沒結束的）。
- **共用拖放區自己判斷**：`fileKinds(files, accept?)`——看 MIME（`image/*`、`font/*`、`application/font*`、`application/x-font*`、`application/vnd.ms-opentype`、`audio/*`），
  沒有時看副檔名（圖片 16 種、字型 5 種、音檔 9 種）；**沒有 MIME 也沒有副檔名**時看拖放區的 accept（只收一種時算那一種：ImageDrop 的 `image/*` 收到沒有副檔名的圖也算圖片），
  其他（有 MIME 或副檔名、只是不是這三種：JSON、ZIP、PDF、影片…）算「檔案」。`FileDrop`（含 `ImageDrop`）、`WindowDrop` 登記時帶上（`trackDropWork(work, kinds)`）。
- **工具自己登記的**：不給時是圖片；foreground-frame 的拖放、貼上（讀檔照檔案、加入照這一批有的字型與圖片）、card-print 的小冊子 PDF（`'file'`）給種類。
- **提示字**（`stalledNotice(kinds)`）：沒有或只有圖片時「有圖片還沒存好／等了 30 秒還沒存好，這次輸出的內容可能不含剛加入或剛套用的圖。」（和以前完全相同）；
  只有字型「有字型還沒處理好／等了 30 秒還沒處理好，這次輸出的內容可能不含剛加入的字型。」；只有音檔寫「音檔」；其他檔案或混在一起寫「檔案」。
  匯出面板等的時候的字（`pendingWaitLabel`）：「圖片處理中」（只有圖片，不變）、「字型處理中」、「音檔處理中」、「檔案處理中」。
- **`PENDING_STALLED_NOTICE` 讀的當下才決定字**（`title`、`description` 是 getter，照 `pageImageSaves().stalledKinds()`）：各工具的輸出（39 個檔、約 45 處）都寫成
  `settled()` 回傳 false 之後展開或讀 `.description`，不必一處一處改；共用的專案選單、匯出面板、`useAfterImageSaves` 也是。
  不要在模組載入時、或等到上限之前就把它展開或存起來（拿到的是當時的字；全站沒有這種寫法，DESIGN.md 4.2 寫明）。
- 用詞照 DESIGN.md 第 5 節：字型、檔案；「音檔」照各工具的寫法，第 5 節登記一筆（音檔＝聲音的檔案；「音訊」只用在訊號、軌道的說法）。

#### 9.3.4 共用的 `pickFiles` 也登記讀檔（主控 2026-12-10 裁定；DESIGN.md 4.2 已登記）

- `pickFiles`（`@/core/files`）預設在交出檔案之前讀進記憶體（`readNow`，Android 的相片挑選器）；這段讀檔現在登記在 `pageImageSaves()`，種類照 `fileKinds(檔案, accept)`
  （做法同 D-a：共用拖放區自動登記讀檔）。**只登記讀檔**：選檔視窗開著的時間、交出之後工具的處理（回呼、存圖、寫進內容）都不算，所以不會自己等自己；
  `readNow: false`（skill-card 的素材包 ZIP）、取消、沒有選檔案時不登記。
- 讀完才交出，而且登記（`track` 的 `then`）排在交出（`read.then(done)`）之前：工具拿到檔案的那一輪，讀檔那段已經結束；工具在同一輪登記存圖那段時，
  正在等的 `settled()` 回頭檢查之前就看得到（和 9.3.2 bg-remover 同樣的微任務順序），中間不會空出來。
- 盤點（112 處呼叫）：沒有工具在 `pickFiles` 回傳之前就等 `pageImageSaves`、或在讀檔那段裡呼叫輸出（`pickFiles` 回傳之後才登記或輸出的都在外面：
  ai-fail、ccfolia-batch、scenario-text、height-board、map-editor、pl-profile、rank-chart、relation-chart〔頭像框、背景、插圖、快照 ZIP〕、scenario-editor、token-maker、ui-frame、
  foreground-frame、color-palette、專案選單的開啟專案檔）。專案選單的「開啟專案檔」也經過 `pickFiles`：讀專案檔的那一下這一頁算 busy（種類「檔案」），訂閱 `usePendingStatus` 的 obs-tachie 第 3 步在那一下顯示處理中（以前沒有；讀完就回來）。
- `pending.ts` 原本 import React（`usePendingBusy`、`usePendingStatus`）；`@/core/files` import 它之後，有 7 個 Worker（連帶載到 `@/core/files`）被打包進一小段 React（約 1.2 kB）。
  兩個 hook 搬到 `pendingHooks.ts`（`@/core/storage` 照樣匯出，用法不變），`pending.ts` 不 import React：17 個 Worker 的建置產物和改之前逐位元組相同（檔名的雜湊相同）。

#### 9.3.5 用 `pickFiles` 上傳字型的 5 個工具（主控 2026-12-10 裁定）

9.3.4 之後讀檔會等，但之後存進字型庫、註冊字型、寫進設定那段沒有登記：剛選好字型馬上輸出，拿到的是換之前的字型（重現見 9.6）。照第 8 節「登記的工作要包含寫進內容那一步」，
選好之後的整段登記成 `'font'`：

| 工具 | 入口 | 選好之後做什麼 | 之後的輸出 | 處理 | 拖放的入口 |
|---|---|---|---|---|---|
| loading-maker | 文字分頁「上傳字型檔」 | 存進字型庫、註冊 → 上下兩段文字改用它 | 專案選單、匯出面板 | `applyFontFile` 整段登記 | FontPicker 的「上傳字型」（共用拖放區，回呼整段登記）：一致 |
| relation-chart | 設定的「匯入字型」 | 讀檔、存進資產庫、大於 5 MB 先問、加進專案 | Ctrl＋S、專案選單、各種匯出 | 選好之後整段登記（`importFontFiles`）；問的對話框開著時擋住輸出（D-j） | 沒有拖放字型的入口 |
| scenario-editor | 文件分頁「從檔案新增」、電腦字型 | 讀檔（TTC 先問用哪一個字體）、寫進文件（沒有內文字型時設成內文字型） | 存成檔案、Ctrl＋S | 整段登記（`addFontFileNow`、`addLocalFontNow`；TTC 的選擇對話框照 D-j）；**加進文件之後的授權提醒不算**（內容已經寫進去，提醒開著時不擋存檔） | 沒有拖放字型的入口 |
| foreground-frame | 專案分頁「加入字型」 | 存進字型庫、註冊（不寫進圖層，選用之後才用） | 專案選單、PNG、ZIP | `addFontFiles` 整段登記 | 拖放、貼上（`addDroppedFiles`，種類照這一批）已經登記：一致 |
| prose-card | 「我的字型」的加入 | 存進字型庫、註冊、更新清單（不寫進文件，選用之後才用） | 專案選單、匯出面板 | 選好之後的迴圈整段登記 | 沒有拖放字型的入口（視窗拖放只收圖） |

foreground-frame、prose-card 加字型不會改輸出（選用之後才用），照同一個原則也登記，存專案檔、匯出時字型清單與選單是完整的。

### 9.4 沒修的與限制

- scenario-editor 加字型之後的授權提醒不在登記裡（9.3.5）：提醒開著時按 Ctrl＋S 存的已經有那個字型。
- `pickFiles` 回傳之後、工具登記存圖之前又 `await` 別的東西的入口，那一下仍可能空出來（工具自己的寫法；第 8 節盤點過的加圖入口都是拿到檔案的同一輪就登記）。
- 匯出面板等的時候的字在開始等的時候決定；等的期間又登記了別種的不會改字。
- 提示字照「最近一次等到上限」的種類：`settled()` 回傳 false 之後到讀字之前（同一輪的微任務），那段工作剛好做完也照它寫；還沒等到上限過時是圖片的字。
- color-palette 的「複製 HEX」是文字、要使用者手勢，換照片還在存的時候不等（以前也不等）。

### 9.5 D 項（需主控確認）

| D | 項目 | 做法 |
|---|---|---|
| D-m | color-palette 自動取色的時間（規格 D34、D33 修訂） | 照片換了在同一次畫面更新裡算好；位置、張數、比例、色票來源照舊防抖 0.15 秒。開頁、開專案檔、照片讀好時也馬上算（以前晚 0.15 秒）。 |
| D-n | 範例圖按鈕整段登記（bg-motion D11 修訂、color-palette D33 修訂） | 畫圖、轉檔、存圖、寫進內容都算；確認對話框不算。room-zip 的忙碌遮罩擋不住快捷鍵，Ctrl＋S、匯出房間 ZIP 改成等範例做完。 |
| D-o | 工作的種類與提示字 | 登記時帶種類，共用拖放區看 MIME、副檔名、accept 自己判斷；提示字照最近一次等到上限的種類，只有圖片時和以前完全相同；音訊用「音檔」（各工具介面的寫法；主控裁定後 DESIGN.md 第 5 節登記一筆）。 |
| D-p | 匯出面板等的時候的字 | 「圖片處理中」以外多「字型處理中」「音檔處理中」「檔案處理中」（只有圖片時不變）。 |
| D-q | `PENDING_STALLED_NOTICE` 改成讀的時候決定字 | getter，不改 39 個檔的呼叫；常數的形狀（`title`、`description`）與用法不變。另給 `stalledNotice(kinds)` 讓要自己決定種類的地方用。 |
| D-r | color-palette「選擇照片」的讀檔也登記 | 一開始在工具裡補（`readNow: false`＋登記的那段裡 `filesInMemory`）；D-t 之後改回一般的寫法，由共用的 `pickFiles` 登記。 |
| D-s | card-print 的小冊子 PDF、foreground-frame 的字型給種類 | 等到上限時寫「有檔案還沒處理好」「有字型還沒處理好」（混著圖片時「檔案」）。 |
| D-t | 共用的 `pickFiles` 登記讀檔（主控 2026-12-10 裁定） | 只登記讀檔（種類照 `fileKinds`），不登記之後的處理；`readNow: false`、取消時不登記。112 處呼叫不用改；沒有在讀檔時和以前相同。 |
| D-u | `usePendingBusy`、`usePendingStatus` 搬到 `pendingHooks.ts` | 讓 `pending.ts` 不 import React（Worker 連帶載到 `@/core/files`）；`@/core/storage` 照樣匯出，Worker 的建置產物不變。 |
| D-v | 用 `pickFiles` 上傳字型的 5 個工具整段登記成「字型」（主控 2026-12-10 裁定） | 存進字型庫、註冊、寫進設定都算；會問的（relation-chart 的大檔、scenario-editor 的 TTC）整段登記、對話框擋住輸出；scenario-editor 寫進文件之後的授權提醒不算。等的時候匯出面板寫「字型處理中」、卡到上限寫「有字型還沒處理好」。 |

### 9.6 測試

- 單元：`tests/unit/storage-pending.test.ts` 加 4 項（`stalledNotice`／`pendingWaitLabel` 只有圖片時和以前相同、各種類的字；`fileKinds` 看 MIME、副檔名、accept；
  `track` 帶種類、`busyKinds`、`stalledKinds`；`PENDING_STALLED_NOTICE` 照最近一次等到上限的種類〔假的計時器〕）。
- 元件：`tests/components/image-saves-wait.test.tsx` 加 2 項（FileDrop 收字型：匯出面板「字型處理中」、30 秒時「有字型還沒處理好」後照常匯出、沒有「有圖片還沒存好」；
  WindowDrop 收音檔：專案選單 30 秒時「有音檔還沒處理好」，之後只有圖片等到上限時字和以前完全相同）。
- e2e：`tests/e2e/drop-wait.spec.ts` 加 3 項：
  - color-palette 配色卡換照片（存圖、讀檔拉長）之後馬上存 PNG，和存好之後存的逐位元組相同；
  - color-palette「載入範例」之後馬上存專案檔，有 6 張立繪；
  - map-fx「範例地圖」之後馬上存專案檔，有範例地圖。
  **改版前的建置（`45f2025`）3 項全部失敗**（拿到換之前的卡、沒有附檔的 JSON、0 張圖），改版後全過。
  第 1 項另外確認：只補「選擇照片」的讀檔、自動取色照舊防抖時也失敗（照片新、顏色舊），兩個都改才過。
- 範例圖按鈕的重現（9.2.1 的不提交腳本）：改版前 10 個入口全部漏，改版後馬上輸出的和等好再輸出的相同
  （room-zip 每步多等 1.5 秒時 12 張素材超過 30 秒上限、照常存並提示，所以這一項用 0.3 秒；它的 project.json 每次都有新的 id，比素材檔與 id 以外的內容）。
- 回歸（`wip/drop-wait-2` 的建置）：lint、typecheck、根目錄 `npm test` 通過；vitest 全部 11,806 項通過、11 項略過，5 項在負載下撞 20 秒逾時
  （char-cutin-render、floor-plan-pl-cat、geo-bloom-code、token-maker-frame、ui-frame-render），單獨重跑 58／58 通過；
  動到的 14 個測試檔（拖放區、匯出面板、字型、音檔、pending）改完之後重跑 156／156 通過；
  e2e 20 個檔（drop-wait、apply-save、color-palette 4 個、bg-motion、bg-remover、map-fx、map-fx-handoff、screenshot-fx、rpg-screenshot、room-zip、card-print、
  foreground-frame，和收字型、音檔的 music-frame、ambience-mixer、lyric-fx、typewriter、元件展示頁 G1）381 項通過、2 項略過（bg-remover 要真模型或 WebGPU 的）；
  `smoke:pages` 102 頁通過。
- **共用 `pickFiles` 的讀檔（9.3.4，主控裁定後追加）**：
  - 元件 3 項（`image-saves-wait.test.tsx`）：讀的期間 busy、種類照檔案，讀完才交出，交出那一輪已經是 idle；讀不了的檔照原樣交出、回到 idle，字型的種類是字型，取消時不登記；
    `readNow: false` 不讀、不登記、同一輪交出。
  - e2e 3 項（`drop-wait.spec.ts`；讀檔多等 0.5 秒、存圖多等 1.5 秒）：ai-fail 點空白預覽、token-maker 點空白預覽、pl-profile「換一張」選圖之後馬上存專案檔。
    **改版前（`543d9b4`）的建置 3 項全部失敗**（專案檔裡沒有那張圖，或是選之前的頭像），改版後通過。color-palette 配色卡換照片那一項在改回一般寫法之後照樣通過（drop-wait 14 項）。
  - 回歸（`160bd4c` 的建置）：lint、typecheck、根目錄 `npm test` 通過；用到 `@/core/files`、`@/core/storage`、拖放區、匯出面板的 69 個 vitest 檔 1,235 項通過；
    vitest 全部 11,813 項通過、11 項略過，1 項在負載下撞 20 秒逾時（char-cutin-render 的 APNG 降級），單獨重跑 10／10 通過；
    用 `pickFiles` 的工具的代表性 e2e 30 個檔（drop-wait、apply-save、color-palette-card、ai-fail、token-maker、pl-profile、polaroid、char-cutin、character-select、height-board、map-editor、
    rank-chart、scenario-editor、ccfolia-batch、scenario-text、ui-frame、obs-tachie、prose-card、loading-maker、skill-card、coc-sheet、pair-maker、social-post、captcha-card、tile-map、
    session-log、variant-manager、gif-combiner、id-ticket、table-buttons）531 項全部通過，另外 card-print、foreground-frame、room-zip、color-palette-shelf、元件展示頁、bg-motion
    146 項通過；`smoke:pages` 102 頁通過。
- **用 `pickFiles` 上傳字型（9.3.5，主控裁定後追加）**：e2e 2 項（`drop-wait.spec.ts`；讀檔多等 0.5 秒、存圖與雜湊多等 1.5 秒）：
  loading-maker「上傳字型檔」之後馬上存專案檔，上下兩段文字的字型是上傳的；relation-chart「匯入字型」之後馬上 Ctrl＋S，專案檔裡有那套字型。
  **改版前（`1b628f1`）的建置 2 項都失敗**（loading-maker 還是 Google 字型、relation-chart 的字型清單是空的），改版後通過（drop-wait 16 項）。
  回歸：lint、typecheck、根目錄 `npm test` 通過；5 個工具與 pending、拖放區的 vitest 47 個檔 876 項通過；5 個工具的既有 e2e 9 個檔（prose-card、foreground-frame、
  scenario-editor 5 個檔、loading-maker、relation-chart）198 項全部通過；`smoke:pages` 102 頁通過。

### 9.7 沒有在換照片、沒有在存的圖時輸出不變

- **color-palette**（不提交的 `up-1210b/impl-dropwait2/scan/dump-palette.cjs`，改版前 `45f2025` 與改版後的建置各跑一次）：載入範例 → 配色卡第 1 張選角色、第 2 張選照片，
  等好之後存 PNG、GIF、專案檔，再滾輪放大第 2 張照片（防抖的那條路），停 1.5 秒後再存 PNG。PNG（660,625 B）、GIF（77,222 B）、放大後的 PNG（642,615 B）、
  專案檔附的 7 張圖**逐位元組相同**，放大後取的色相同；project.json 只差每次新產生的角色、色段、欄的 id（與 `savedAt`）。
- **範例圖按鈕**：等好再存的專案檔，改版前後內容雜湊相同（id、`savedAt` 以外；color-palette、bg-remover、map-fx 兩個、screenshot-fx 兩個、rpg-screenshot、bg-motion 圖片切換），
  bg-motion 主模式的靜態 PNG（118,210 B）逐位元組相同；room-zip 的 7 個素材檔逐位元組相同（project.json 每次都有新的 id）。
- **字型、音檔**：只多帶種類、改提示字；共用拖放區登記的時間點與等的對象不變。只有圖片時的提示字、「圖片處理中」和以前完全相同（單元、元件測試）。
- **`pickFiles`**：沒有在讀檔時走的路和以前相同（讀完才交出，交出的檔案不變）。改版前（`543d9b4`）與改版後各跑一次（不提交的 `scan/dump-pick.cjs`）：ai-fail、token-maker
  點空白預覽選一張圖、等好之後存專案檔，project.json（`savedAt` 以外）與附的圖逐位元組相同。17 個 Worker 的建置產物和改之前逐位元組相同（9.3.4）。
- **用 `pickFiles` 上傳字型**：改版前（`1b628f1`）與改版後各跑一次（不提交的 `scan/dump-font.cjs`）：loading-maker 上傳 Loma.otf、等「已套用」之後存專案檔，
  relation-chart 匯入 LiberationSerif、等「已匯入」之後 Ctrl＋S，兩個的 project.json（`savedAt` 以外）與附的字型檔逐位元組相同。

### 9.8 驗證重點（給驗證者）

- 配色卡：換照片、在空的欄放照片（拖放、貼上、選擇照片）、換角色之後馬上存 PNG／GIF，顏色是新照片的；拖曳、滾輪、兩指縮放的防抖照舊（拖曳中不取色、放開或停 0.15 秒後才取）；
  沒換照片時輸出逐位元組相同。
- 範例圖按鈕：9.2.1 的表有沒有漏掉會載入圖的；每一個按下之後馬上輸出都有範例圖；room-zip 的確認對話框開著的時間不算等待。
- 提示字：只有圖片時完全相同；FontPicker 上傳字型、AudioDrop／music-frame／ambience-mixer 的音檔卡住 30 秒時的字；混在一起時「檔案」。
- `pickFiles`：用它加圖的入口選好之後馬上輸出，有那張圖；沒有在讀檔時行為不變；專案選單「開啟專案檔」、`readNow: false`（skill-card 的素材包）、取消選檔不卡住。
- 字型（9.3.5）：5 個工具選好字型馬上輸出，用的是新字型（或字型清單完整）；relation-chart 大檔的詢問、scenario-editor 的 TTC 選擇開著時擋住輸出；scenario-editor 的授權提醒不擋存檔。
