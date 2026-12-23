# TRPG Toolkit — 給 Claude 的工作守則

這個 repo 正在把所有工具重構到同一套框架（`web/`）。開始任何工作前先讀：

- `docs/refactor/PLAN.md`：目標、群組、架構
- `docs/refactor/PROCESS.md`：重寫流程（參考原作程式改寫）、規格寫法、對等驗證、上線清單、新工具引入流程
- `docs/refactor/DESIGN.md`：設計原則、token、共用元件與模組的索引

用到時才讀（DESIGN.md 的索引會指到哪一份）：

- `docs/refactor/reference/`：每個元件與模組的用法（依主題分檔）、用詞表（`glossary.md`，寫介面文字前先查）
- `docs/refactor/TODO.md`：待做與候選清單（上游更新、新工具、可以併進現有工具的功能）。要找新工具、跟進上游時讀；
  做完的項目從清單刪掉，每次上游檢查或搜尋新工具之後更新它
- `docs/refactor/archive/`：進度表、上游檢查紀錄、不收的清單等舊紀錄。查歷史才讀，新的紀錄加在這裡，不要寫回上面三份

## 不可違反的規則

1. **所有工具都參考原作的程式改寫**：閱讀 `tools/<id>/` 的舊檔、`vendor/`、上游原作，理解功能、演算法與數值後，
   改寫成 `web/` 的共用元件與模組——用本專案的結構、元件與設計，不整段貼上、不逐行轉寫。
   素材與文字依原作授權（PLAN.md 第 2 節「原授權」欄）：
   - **MIT、CC0 等開放授權**：範本、預設集、範例可以沿用（翻成繁中）；原作的授權全文放在
     `web/src/tools/<id>/UPSTREAM_LICENSE`（建置時自動併入 `assets/build/THIRD_PARTY_NOTICES.md`）。
   - **未授權、作者條款限制**：圖片素材、範本文字、範例資料不沿用，自己做。
   - **例外：`relation-chart` 繼承原作的 CC BY-NC-SA 4.0**（使用者 2026-10-15 決定）：可以沿用原作的程式、文字與素材，
     但改編的東西只能放在 `web/src/tools/relation-chart/`（與它的測試），不可以搬進 `core/`、`ui/` 或其他工具（那些是 MIT）。
2. **重寫後的介面與素材以本專案的元件為準**：用 `web/` 的共用元件與設計，不沿用舊版的版面與樣式。
3. **功能對等才上線**：規格裡每個功能編號都要有對等驗證紀錄（PROCESS.md 第 4 節）。
4. **新框架只有繁體中文介面**；用詞照 `docs/refactor/reference/glossary.md`。
5. **頁尾只放「靈感來源」連結**，不放原作者的其他標示。
6. 程式相依從 npm 打包，不從 CDN 載入 JS（Google Fonts 字型除外）。

## 指令

- 舊版的靜態檢查：`npm test`（根目錄，`tests/smoke.mjs`）
- 文件的工具表：改了 `web/src/registry.ts` 或 `docs/tools.mjs` 之後在根目錄 `npm run sync-docs`（Node 22.18 以上；README、ATTRIBUTION、PLAN 標記之間的表；`npm test` 會檢查）
- 新框架：`cd web && npm ci && npm run dev | build | test | e2e | lint`
- 建置產物不提交：`web/dist/` 是整個網站，CI（`.github/workflows/deploy.yml`）建置後推到 `gh-pages` 分支
- 本機看整個網站：`cd web && npm run build && npm run preview`（http-server 開 `web/dist`，port 8123）
