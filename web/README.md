# web/：TRPG Toolkit 新框架

所有工具重寫後都放在這個 Vite＋React＋TypeScript 專案裡，共用同一套元件、核心模組與設計 token。
整體計畫見 [`docs/refactor/PLAN.md`](../docs/refactor/PLAN.md)，元件與模組的索引見
[`docs/refactor/DESIGN.md`](../docs/refactor/DESIGN.md) 第 4 節（用法在 `docs/refactor/reference/`），實作流程見 [`docs/refactor/PROCESS.md`](../docs/refactor/PROCESS.md)。

## 需求

- Node.js 22.12 以上（Vite 8、Vitest 5、jsdom 30 的要求）
- 端對端測試用系統預裝的 Chromium（`/opt/pw-browsers` 的 1243 版）：`@playwright/test` 鎖在 1.63.0，它要的 Chromium 剛好是 1243 版，`playwright.config.ts` 沒有指定位置時自動用 `/opt/pw-browsers`（不必設 `PLAYWRIGHT_BROWSERS_PATH`、不必 symlink）；**不要**執行 `playwright install`。
  升級 Playwright 時選它的 `playwright-core/browsers.json` 裡 chromium 的 revision 和預裝的相同的版本；CI（Ubuntu 26.04）照 package-lock 的版本裝瀏覽器，1.61 以後才支援 26.04。

## 指令

```sh
cd web
npm ci              # 安裝相依（只裝在 web/，根目錄的 package.json 維持沒有相依）
npm run dev         # 開發伺服器：http://localhost:5173/ 列出所有工具，元件展示頁在 /tools/_gallery/
npm run build       # 建置整個網站到 web/dist/（見下方）
npm test            # Vitest：核心模組單元測試＋元件測試
npm run e2e         # 先 build，再用 Playwright 測建置產物（http-server 開 web/dist，port 8123）
npm run e2e:run -- tests/e2e/<檔名>.spec.ts   # 不重新 build；可以只跑某些檔案，或加 -g <測試名稱>
npm run e2e:update  # 同上，並重產視覺回歸基準圖（tests/__screenshots__/）
npm run smoke:pages # 開首頁、存檔與備份、每一個已上線的工具頁：沒有錯誤、標題與靈感來源和 registry 相同（先 build；CI 也跑）
npm run share-images # 分享連結的預覽圖：拍每一頁，寫到 dist/assets/share/（先 build；CI 在部署前跑，不提交）
npm run lint        # Biome（格式＋檢查）；npm run format 自動修正
npm run typecheck   # tsc（瀏覽器端與 Node 端兩份設定）
```

本機看建置結果：`npm run preview`（http-server 開 `web/dist`），開 `http://127.0.0.1:8123/`（首頁）或 `http://127.0.0.1:8123/next/_gallery/`。

## 建置輸出

`npm run build` 把**整個網站**建到 `web/dist/`（路徑和 GitHub Pages 上相同）。工具清單在 `src/registry.ts`，建置設定（`vite.config.ts`）依每個工具的 `status` 決定位置：

| status | 網站上的位置（`web/dist/`） | 說明 |
|---|---|---|
| （首頁） | `index.html` | `src/index.html`＋`src/home/`；卡片從 registry 產生，只列 `live` 的工具（開發伺服器也列 `next`） |
| （存檔與備份） | `saves/index.html` | `src/saves/`；每個工具存在瀏覽器裡的內容：備份、讀回、清掉（救援畫面與存不進去的提醒會連到這裡） |
| `next` | `next/<id>/index.html` | 重寫中，只供對等驗證，不連到首頁 |
| `live` | `tools/<id>/index.html` | 已上線，取代舊版 |
| （共用） | `assets/build/` | 所有工具共用的 JS、CSS、Worker，以及自動產生的 `THIRD_PARTY_NOTICES.md` |
| （轉址頁） | `tools/trpg-lab/`、`tools/jizura/` | 舊網址的轉址頁，從 repo 照原樣複製（`vite.config.ts` 的 `STATIC_PATHS`） |

流程：Vite 先建到 `web/dist/`（每次清空），**建置成功後**由 `build/plugins.ts` 的 `assembleSite` 把重寫中的工具搬到 `next/<id>/`、
產生 `THIRD_PARTY_NOTICES.md`、複製舊版檔案、寫入 `.nojekyll`，`web/dist/` 就是整個網站；不會寫入 repo 的其他地方。
頁面用相對路徑（`base: './'`）引用 `../../assets/build/…`，放在 GitHub Pages 的子路徑下也能運作。

**建置產物不提交進 repo。** GitHub Actions（`.github/workflows/deploy.yml`）在 pull request 與 main 上跑 repo 的靜態檢查（含文件的
工具表和 registry 一致）、lint、typecheck、單元測試、建置與開每一頁的 smoke（`npm run smoke:pages`，`scripts/page-smoke.mjs`）、產生分享預覽圖（`npm run share-images`）；
main 有新 commit 時把 `web/dist/` 強制推到 `gh-pages` 分支（orphan，只有最新一次部署的一個 commit），
GitHub Pages 從 `gh-pages` 的根目錄發布。端對端測試在本機跑（`npm run e2e`）。

`THIRD_PARTY_NOTICES.md` 由實際打包進去的模組產生（含 Worker），列出套件、版本、授權與授權全文。

## 目錄

```
web/
  build/plugins.ts        建置外掛：共用 <head>（字型、主題初始化）、第三方授權清單、搬到 repo 根目錄
  src/registry.ts         工具清單（建置與頁首、群組分頁、頁尾共用）
  src/ui/                 設計 token（tokens.css）、樣式入口（styles.css）、共用元件
  src/core/               storage、files、fonts、encode、timeline、typeset、image、color、gradient、worker、css（OBS 自訂 CSS 產生核心）、
                          textfx（整段文字的裝飾層、卡拉 OK）、fxlayers（循環特效）、path（軌跡）、audio（音效與 WAV）、share（網址分享）、html
                          assets（圖片資產庫）、layout（版面幾何）、ruler（尺規）、compose（圖層合成）、sheet（格狀合輯）
                          three（3D 檢視、逐格擷取、GLB；只有 3D 工具 import，three.js 不會進其他工具的檔案）、
                          models（大型模型檔的下載、驗證與快取）、onnx（ONNX 推論 Worker：onnxruntime-web 與它約 27 MB 的
                          WebAssembly 檔只有開了模型的工具才載入）
  src/ccfolia/            CCFOLIA／Discord Streamkit／OBS 的外部事實（網址、選擇器、擲骰分類、匯出用途的容量與格式）
  src/ccfolia/mock/       依外部事實自己寫的模擬頁（CssPreviewFrame 的預覽與測試用）
  src/tools/<id>/         各工具：index.html、main.tsx、App.tsx、strings.ts
  src/tools/_gallery/     元件展示頁（每個元件的各種狀態＋可匯出的示範動畫），實作者的參考
  src/index.html          首頁（建置到 repo 根目錄的 index.html）
  src/home/               首頁：工具清單（entries.ts：registry＋還沒重寫完的舊版＋其他網站）、卡片圖示（icons.tsx）、
                          搜尋的同義詞（keywords.ts）、釘選與分類收合（shelf.ts）
  src/saves/              「存檔與備份」頁
  tests/unit/             核心模組單元測試（Node 環境）
  tests/components/       元件測試（jsdom，檔頭寫 @vitest-environment jsdom）
  tests/e2e/              Playwright（測 web/dist 的建置產物）
  tests/__screenshots__/  視覺回歸基準圖
  tests/helpers/          測試用的 PNG／APNG／GIF 解析器與影格產生器
```

## 新增一個工具

1. `src/registry.ts` 加一筆：`{ id, name, group, status: 'next', inspiration: { name, url } }`（原創工具不填 inspiration；出處不明、沒有網址時只填 name，頁尾只顯示名稱）。
   一句話說明寫在 `src/summaries.ts`（只有首頁載入）。
2. 建 `src/tools/<id>/`：複製 `_gallery/index.html`（改 `<title>`）與 `main.tsx`，寫 `App.tsx` 與 `strings.ts`。
3. 用 `ToolShell` 當外框，設定面板用 `Tabs`／`Section`／`Field`＋控制項，預覽用 `Stage`（動畫加 `Transport`、`ExportPanel`）。
4. 設定要自動存檔就用 `createToolStore('<id>', 預設值)`；規格寫「不保留狀態」就加 `{ persist: false }`。
5. 在 `tests/e2e/` 加該工具的 Playwright 測試；`npm run build` 後產物在 `web/dist/next/<id>/`。
6. 在 `src/home/icons.tsx` 幫工具挑一個首頁卡片的圖示（單元測試會檢查每個工具都有），
   在 `src/home/keywords.ts` 寫一行搜尋的同義詞（也會檢查）。上線（`status: 'live'`）後首頁自動多一張卡片。
7. 上線時文件用的欄位（README 的說明、授權、舊版的 commit）寫在 repo 的 `docs/tools.mjs`，在 repo 根目錄跑 `npm run sync-docs`
   產生 README、ATTRIBUTION 的工具表（PROCESS.md 第 5 節）；這些不放進 registry（registry 會打包進每一頁，`src/` 底下的檔案也會被 Tailwind 掃描）。

缺少的元件先做成共用元件（`src/ui/` 或 `src/core/`），放進元件展示頁並登記在 `docs/refactor/reference/` 與 DESIGN.md 第 4 節的索引。

## 注意事項

- **無塵室**：實作者不得開啟舊版工具（`tools/<id>/` 舊檔、`vendor/`、上游原作）的程式碼，只看規格與本框架（見 PROCESS.md）。
- 所有程式相依都從 npm 打包，不從 CDN 載入 JS；只有 Google Fonts 的字型走 CDN。
- 介面只有台灣繁體中文，用詞照 `docs/refactor/reference/glossary.md`；文字放在各工具的 `strings.ts`。
- 測試環境沒有設定系統語系時，Chromium 會把中文下載檔名換成「download」，所以 `playwright.config.ts` 讓瀏覽器以 `LANG=C.UTF-8` 啟動。
- e2e 會把 Google Fonts 的請求換成空樣式（離線可跑、截圖穩定），所以截圖裡的中文是系統備用字型。
- 視覺回歸基準圖與執行環境（字型、Chromium 版本）有關；換環境後先用 `npm run e2e:update` 重產再比對。
- e2e 平行跑：同時跑的數量預設是 CPU 核心數的 75%，可以用 `E2E_WORKERS` 改。
  - 結果受機器忙碌程度影響的測試要標 `{ tag: '@serial' }`，例如量主執行緒長工作、每秒格數、即時播放的時間點、用 `Date.now()` 量耗時的測試，以及吃重的匯出。
  - `npm run e2e`／`e2e:run`（`tests/run-e2e.mjs`）會先平行跑其他測試，再一個一個跑標 `@serial` 的。失敗的截圖與紀錄在 `test-results/`（`@serial` 的在 `test-results/serial/`）。
  - 直接 `npx playwright test` 時兩組會一起跑。
- e2e 預設不錄 trace（每個測試都錄約慢 14%），失敗時只留截圖。要看 trace 時重跑那個測試：`npx playwright test <檔案> -g <名稱> --trace retain-on-failure`。
