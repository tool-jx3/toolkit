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

### 2.3 沒有對話框的加圖（這次不做，留在 TODO）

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

## 7. 主控裁定

- **來源**：使用者 2026-12-09 從內部改善的候選選了「套用後馬上匯出的同類問題」（pair-maker 的 D26 之後，obs-tachie、coc-sheet、height-board 還沒查）。
- **做法同意**：共用的 `createPendingWork`（`track`、`settled`、`busy`、`subscribe`、`usePendingBusy`、`usePendingStatus`）登記背景存圖，匯出、存檔、列印、快照前先等；`ProjectMenu` 的選填 `pending`；map-editor 等圖放好才關對話框；obs-tachie 第 3 步要使用者手勢，改成處理中停用。
- **低**：等待加上限 30 秒（`PENDING_STALLED_NOTICE`），到了照常輸出並提示；coc-sheet 列印與 PNG 等待時換字；map-editor 放不進地圖時留在對話框。寬 640 以下看不到「準備專案檔中…」不改。
- **D 項**：obs-tachie D20、coc-sheet D43（列印與 PNG 會等頭像，最多 10 秒）、height-board D17、relation-chart D85、rank-chart D19、map-editor D71、pair-maker D26 補的那句同意。
- **還沒做的**：沒有對話框的加圖（選檔、拖放、貼上後直接存再寫進內容）留在 TODO。
- PLAN 6.1 改 ✅，併入主線。

