# 圖片框的兩指縮放換成共用的手勢（內部改善，代號 pinch；2026-12-10）

分支 `wip/frame-pinch`（從 `8c08ecc`）。使用者 2026-12-10 選的第三批內部改善之一（TODO「內部改善」：共用的 `ImageFrameDialog` 的兩指縮放可以換成 `createPointerGesture`）。

## 1. 做了什麼

- `web/src/ui/ImageFrameDialog.tsx` 的一指拖曳與兩指捏合交給 `createPointerGesture`（`web/src/ui/pointerGesture.ts`），座標用檢視區座標；新的純計算 `applyGesture(start, sample)` 從 `@/ui` 匯出。算法與數值不變：以開始時的兩指中點縮放、跟著中點平移、放開一指時剩下的那指接著拖；縮放的上下限照舊由對話框夾（蓋滿模式 1～maxZoom，一般模式沒有上下限）。
- `createPointerGesture` 的 sample 多給 `originX／Y`（一指開始拖的位置）與 `x／y`（現在的位置，兩指時是中點），原本的欄位與數值不變；用照舊的加減順序算，存下的位置和改版前逐位元相同。其他使用者（color-palette、token-maker、ccfolia-cropper、scenario-timeline、`PanZoomViewport`）只讀原本的欄位。
- 三點行為差別（DESIGN.md 4.1 `ImageFrameDialog` 那一列）：第三指以後完全不理（以前放開第三指會結束捏合、改成第一指拖曳）；兩指碰在一起時距離算 1 px（以前倍率變成 0、再張開回不來）；按框的邊角（自由比例）時檢視區上的手勢停下（以前捏合中按邊角沒有反應），按檢視區時取消邊角拖曳（同以前）。
- 用到 `ImageFrameDialog` 的是 12 個工具與元件展示頁：skill-card、prose-card、lock-screen、char-chart、social-post、family-tree、captcha-card、pl-profile、relation-chart、pair-maker、color-palette、id-ticket。各工具規格不逐一記（三點都是邊緣情形）。
- 測試：`tests/unit/ui-pointer-gesture.test.ts`（中點下的點不動、等同 `zoomAt`、兩指一起移動、放開一指、第三指、距離下限）、`tests/components/g7-components.test.tsx`、e2e `tests/e2e/image-frame-pinch.spec.ts`（CDP `Input.dispatchTouchEvent`；同一份 spec 在改版前的建置上只有第三指那一步失敗）。
- 實作者自己的比對：pair-maker、lock-screen、pl-profile 用 8c08ecc 的對話框另建一份，滑鼠、滾輪、鍵盤與兩指操作每一步的 `data-placement`、存下的位置、匯出 PNG 的 sha256 都相同。

## 6. 驗證紀錄（驗證者填）

獨立驗證者 2026-12-10：受測 `b715079`（`41239b7` 之後），對照 `8c08ecc`。腳本在 scratchpad 的 `up-1210/verify-pinch/`（`touch.mjs`、`mouse.mjs`、`tools.mjs`、`corner2.mjs`、`layout.mjs`、`layout2.mjs`）。可以上線，沒有高、中；低 2（color-palette 規格的舊句子、`down` 對同一個 pointerId 不重新開始的觀察）。

| 項目 | 結果 | 方法與證據 | 備註 |
|---|---|---|---|
| 觸控 | ✅ 通過 | 自己寫的 CDP 情境：中點不在中心的捏合（一般與旋轉過）、兩指平移、扭轉與不等距、先放第一指或第二指接著拖、移出檢視區、`touchcancel`、蓋滿模式的上下限（lock-screen）、一般模式沒有上下限、自由比例——20 項比對中 15 項逐步與改前相同，不同的 5 項正好是三點行為差別 | |
| 行為差別 | ✅ 確認 | 第三指：改前放開第三指後變成拖曳（縮放 1.667）、改後捏合繼續（2.333）；兩指碰在一起：改前 0.000、改後 0.017，再張開改後回得來；邊角：捏合中按邊角改前照舊捏合、改後邊角生效 | 改前輸出大小對 0 倍有另外的處理，顯示 180×180 而不是 Infinity |
| 滑鼠、滾輪、鍵盤、按鈕、滑桿 | ✅ 通過 | 4 組約 90 步（pair 400×200、pair-tall 300×700、蓋滿、拖邊角）的 `data-placement`、輸出大小、縮放欄位相同；套用後輸出的 sha 相同 | |
| 輸出逐位元組 | ✅ 通過 | 和實作者不同的工具：pair-maker、skill-card、social-post、id-ticket 滑鼠與觸控各一，匯出 PNG 的 sha 相同、存下的資料（去掉隨機 id）相同 | family-tree、relation-chart、color-palette 沒有另外抽輸出，靠 e2e |
| 手勢的其他使用者 | ✅ 通過 | 5 個使用者只讀 `kind／scale／originX／originY／dx／dy`，沒有展開或整個比對 | |
| e2e | ✅ 通過 | 用到圖片框的 12 個工具＋`image-frame-pinch` 365 項、手勢與 `PanZoomViewport` 的其他使用者 188 項，0 失敗；vitest 6 檔 56 項 | |
| 版面 | ✅ 通過 | 1280／390／360／320 × 淺深 × 固定／自由比例 16 組沒有橫向捲動、按鈕不被擋、主控台沒有錯誤 | 3 組截圖 hash 不同，改前自己跑也會在兩個 hash 之間跳 |

## 7. 主控裁定

- 換用 `createPointerGesture` 與三點行為差別同意（兩指碰在一起的下限修好以前回不來的問題；不另外加最小倍率，一般模式本來就沒有下限）。
- 各工具規格不逐一記 D 項，記在 DESIGN.md 4.1 與這份紀錄；color-palette 規格 7.2 那句舊裁定後面補記一句（主控）。
- 低 2（`down` 對已在追蹤的 pointerId 回傳 false、不重新開始）：只有 pointerup 與 pointercancel 都沒送到時才碰得到，打開對話框時有 `reset()`，找不到重現的路徑，不改。
- 併入主線。
