# 介面檢查：會洩漏「AI 做的」與看不清楚的地方

改版面、加共用元件、做新工具的畫面時，上線前照這份看一次。整理自使用者 2026-12-23 貼的五個設計技能庫，
只留下適合這個網站（工具、不是宣傳頁）的部分，用自己的話寫；沒有把技能庫裝進 repo，也沒有複製程式。

## 1. 檢查程式

- **`web/tests/unit/tailwind-classes.test.ts`**（`npm test` 會跑）：className 的每個字都要產生樣式。`styles.css` 把 Tailwind 預設的
  顏色、字級、圓角、陰影、字型清空了，寫 `rounded-xl`、`shadow-md` 或打錯字都不會報錯，只是沒有樣式。
  可以用的：圓角 `rounded-sm／md／lg／full`、陰影 `shadow-1／2／lift`、字級 `text-xs`～`text-3xl`、字型 `font-ui／mono`。
- **Impeccable 的檢查程式**（不裝進專案，要看時才跑；不用 AI、不用金鑰）：先 `npm run build && npm run preview`，再到**別的資料夾**跑
  `npx impeccable detect http://localhost:8123/tools/<id>/`（手機加 `--viewport 390x844`）。它只看淺色。整站 228 頁約 4 分鐘，
  同時跑幾個要設 `IMPECCABLE_MAX_CONCURRENT_BROWSERS`。
- 它的規則是給宣傳網站的，這些在本站是**誤報或刻意的**，不用改：
  `flat-type-hierarchy`（工具介面的字級本來就密）、`hover-layout-shift`（「跳到預覽」連結）、
  `nested-cards`（預覽裡的作品）、`text-occlusion`（coc-typesetter 的上色層疊在輸入框下面）、
  作品本身的漸層、光暈、條紋、小字（角色卡、族譜、霓虹字），以及 Discord 自己的顏色。

## 2. 看畫面時的清單

**顏色與字**
- 疊在照片、影片、固定顏色上的字用不跟著深淺色的 `text-white`／`bg-black`，或 `readableTextColor(底色)`；`text-fg` 在淺色模式是黑字。
  **深淺兩種都要開來看**，玩家視窗也是。
- 介面的字 ≥ 11 px，對比 ≥ 4.5:1；預留字由 `styles.css` 統一成 `--text-muted`，不要再調淡。
- 一眼要看到的大字（倒數、機率、頁面標題）用 `text-2xl`／`text-3xl`；一個畫面最多一處。會跳動的數字加 `tabular-nums`。

**版面**
- 標題不跳級：ToolShell 已經有看不見的「設定」「預覽」兩個 h2，底下的區塊用 h3；用 `body` 自己排版的工具要自己放 h2。
- 卡片裡不要再放有框有底的卡片，用間距或分隔線。圓角的框不要只在一邊加粗色條。
- 不加裝飾：漸層字、光暈、毛玻璃、會跳的小圓點、標題上方的英文小標、每段前面的 01／02。

**動態**（多數已經在 token 與元件裡，新寫的才要注意）
- 一天會按上百次的（快捷鍵、切換分頁、選取）不加動畫；偶爾出現的（對話框、通知）才有進場。
- 只動 `transform`、`opacity`，寫明要動的屬性，不用 `transition: all`；進場 `ease-out`、不用 `ease-in`；300 ms 以內。
- 不從 `scale(0)` 出現，從 0.95 左右加淡入；從按鈕展開的東西，起點在那顆按鈕。
- 設定減少動態時拿掉移動，狀態的改變要照樣看得出來。

**內容**
- 用真的長內容試：很長的名字、沒有空白的英文、一個字、空的、表情符號；390 px 寬不可以橫向捲動。

## 3. 來源與沒有採用的

| 來源 | 授權 | 用了什麼 |
|---|---|---|
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | Apache-2.0 | 檢查程式（只執行）、第 2 節的顏色與版面 |
| [emilkowalski/skills](https://github.com/emilkowalski/skills) | MIT | 動態、長內容測試 |
| [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) | MIT | 不加裝飾的清單。其餘是宣傳頁的版面，不適用；它會在每次結束時自動執行程式，沒有裝 |
| [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | MIT | 沒有：配色與字型組合的資料表，本站的設計系統已經定好 |
| [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) | MIT | 沒有：各品牌網站的風格描述，照做會變成仿別人的品牌 |

主色與底色照建議換掉了紫色與米白：使用者 2026-12-23 從黑白、藍色、磚紅三種裡選了藍色。按鈕按下時縮小沒有照做（本站按下是底色深一階）。
