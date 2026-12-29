/**
 * 文件用的工具資料（不打包進網站）。
 *
 * README.md、ATTRIBUTION.md、docs/refactor/PLAN.md 裡 `<!-- tools:…:begin -->`／`<!-- tools:…:end -->` 之間的工具表與工具數
 * 由 `scripts/sync-docs.mjs` 產生：名稱、群組、上線狀態、一句話說明、頁尾的靈感來源從 `web/src/registry.ts` 讀，
 * 只有文件才要的欄位（README 的長說明、授權、舊版的 commit、作者的顯示名稱與順序…）放在這裡，以工具 id 對應。
 * registry 會打包進每一頁、`web/src` 底下的檔案也會被 Tailwind 掃描，所以這些不放進 `web/src`。
 *
 * 加工具、改名、改靈感來源：改 registry 與這個檔，在 repo 根目錄跑 `npm run sync-docs`。
 * `npm test`（CI 也跑）會跑 `node scripts/sync-docs.mjs --check`：文件和產生的內容不同時失敗，並印出差在哪裡。
 */

/** 網站的網址（README 的連結：`<SITE_URL>tools/<id>/`） */
export const SITE_URL = 'https://tool-jx3.github.io/toolkit/';

/** ATTRIBUTION「舊版所在的 commit」欄沒寫時用的文字 */
export const NO_LEGACY = '—（新收錄，沒有舊版）';

/**
 * 每個已上線的工具一筆（registry 裡 `status: 'live'` 的工具都要有；沒有時 sync-docs 失敗）。欄位都可以省略：
 * - `readme`：README 上半部工具表的說明。省略時用 registry 的 `summary`。
 * - `sources`：README「本站重寫的工具」表的靈感來源欄（Markdown）。省略時用 registry 的 `inspiration`
 *   （`[名稱](網址)`，沒有網址時只有名稱）；原創工具（registry 沒有 `inspiration`）一定要寫。
 * - `attribution`：ATTRIBUTION「本站重寫的工具（靈感來源）」表的靈感來源欄（Markdown，通常再加上原作的授權）。省略時同 `sources`。
 * - `legacy`：ATTRIBUTION 的「舊版所在的 commit」欄（Markdown）。省略時是 `NO_LEGACY`。
 * - `inspirationName`：`sources`／`attribution` 刻意不用 registry 的靈感來源名稱時（例如寫原作者網站的名稱），記下 registry 的名稱。
 * - `authorUnknown: true`：靈感來源的作者不明。不列進作者清單，算進「作者不明」的工具數（README、ATTRIBUTION 的開頭）。
 *   registry 的靈感來源沒有網址的工具一定要寫（否則 sync-docs 找不到作者而失敗）。
 *
 * 自己寫了 `sources`／`attribution` 的工具，registry 的靈感來源改了也不會自動跟著變，所以 sync-docs 檢查（`scripts/sync-docs-check.mjs`）：
 * 這兩欄要連到 registry 的靈感來源網址（GitHub Pages 的 `<帳號>.github.io/<repo>/` 也可以連那個 repo），也要寫到靈感來源的名稱
 * （不看最後的（…）、全形與半形的斜線、大小寫）；寫了 `inspirationName` 的工具改成檢查它和 registry 的名稱相同。
 * 對不上時 sync-docs 失敗，說是哪個工具、哪一欄。
 *
 * 合併的工具（registry 的 `parts`）：每個部分照自己的 id 各一筆（`sources`、`attribution`、`legacy`、`authorUnknown`），
 * 文件裡接成一列；`readme` 只寫在工具自己那一筆，寫整個工具。
 *
 * 順序不影響產生的表（見下面的 `ORDER`）；這裡照 registry 的順序排。
 */
export const TOOL_DOCS = {
  textbox: {
    readme: '用框線字元和全形空白排出可以直接貼進聊天欄的文字方框與表格，自動補正全形字寬',
    legacy: '`cb0c619`',
  },
  'portrait-size': {
    readme:
      '同一角色的差分立繪，圖放一次就能一路處理完：統一寬度（裁掉透明邊，切換時棋子不會忽大忽小），依 CCFOLIA 的版面或臉部位置批次裁切，再整理檔名打包成 ZIP，並產生 CCFOLIA 用的 @差分 聊天面板；也能以一張為準把其他差分裁成同一個位置、同樣大小',
    legacy: '`cb0c619`',
  },
  'apng-wipe': {
    authorUnknown: true,
    attribution: '出處不明的轉場 APNG 小工具（使用者提供的單檔 HTML，沒有可連結的網址）',
    legacy: '`cb0c619`',
  },
  battlemap: {
    readme:
      '一鍵程序生成戰鬥地圖 PNG：房間與走道、挖掘式、天然洞窟、迷宮等 6 種格局 × 石砌地城、洞穴、墓室三種外觀，10～60 格、每格 50／70／100 px，可選格線與火把光暈',
    sources:
      '[usagineko7865-debug/battlemap-generator](https://github.com/usagineko7865-debug/battlemap-generator)、[ondras/rot.js](https://github.com/ondras/rot.js)（格局的演算法）',
    attribution:
      '[usagineko7865-debug/battlemap-generator](https://github.com/usagineko7865-debug/battlemap-generator)、[ondras/rot.js](https://github.com/ondras/rot.js)（2026-10 加的格局，BSD-3-Clause）',
    legacy: '`cb0c619`',
  },
  'message-box': {
    readme:
      '做出自訂 CSS，把 CCFOLIA 發言時出現在畫面下方、附立繪的訊息框以喜歡的樣式顯示在 OBS 上；8 種範本可再細調，預覽中能送出範例訊息、一邊看一邊調整',
    legacy: '`b8a22a1`',
  },
  'chat-window': {
    readme:
      '做出自訂 CSS，把 CCFOLIA 的骰子結果與秘匿聊天以喜歡的樣式顯示在 OBS 上，可在預覽中一邊送訊息一邊調整；訊息消失後整個視窗也能跟著淡出、長訊息可以只捲本文，另有「隱藏介面」分頁產生直播用、隱藏 CCFOLIA 介面的房間 CSS',
    sources:
      '[shiki365/chat-window-maker](https://github.com/shiki365/chat-window-maker)、[yudukiak/ccfoliaCSS](https://github.com/yudukiak/ccfoliaCSS)（隱藏介面）',
    attribution:
      '[shiki365/chat-window-maker](https://github.com/shiki365/chat-window-maker)（2026-09-16 起 MIT）、[yudukiak/ccfoliaCSS](https://github.com/yudukiak/ccfoliaCSS)（MIT；「隱藏介面」分頁）',
    legacy: '`b8a22a1`',
  },
  'text-fx': {
    readme:
      '把文字做成透明背景的 APNG 動畫——「戰鬥開始」大字切入、逐字浮現的開場白、地點與時間字幕，二十多種登場與退場效果、停留效果、裝飾與範本，還有雷達、警報橫幅、指令視窗等 8 種 SF 風的 HUD 標題，支援直書，可輸出 APNG（含 256 色減色）、GIF、WebP、PNG 或連番 ZIP',
    sources:
      '[くま。／文字画像APNGメーカー](https://kumachansteps.github.io/trpg-web-tools/tools/text-apng-maker/)（無塵室開發）、[Mellow Noise／SF 타이틀 메이커](https://mellow-noise.naru.pub/#sf_title_maker)（SF 標題模式）',
    attribution:
      '[くま。／文字画像APNGメーカー](https://kumachansteps.github.io/trpg-web-tools/tools/text-apng-maker/)（無塵室開發，沒有使用原作的程式碼，見下節）、[Mellow Noise／SF 타이틀 메이커](https://mellow-noise.naru.pub/#sf_title_maker)（SF 標題模式，未授權）',
    legacy: '`cb0c619`',
  },
  'obs-tachie': {
    readme:
      '產生 OBS 瀏覽器來源用的 Discord Streamkit 自訂 CSS，把通話成員換成常駐顯示的立繪，說話時彈跳、發光、換成張嘴的圖，還能加上名字字幕條，或讓幾位候選人輪流出現在同一個席位',
    legacy: '`b8a22a1`',
  },
  'status-bar': {
    readme: '產生自訂 CSS，把 CCFOLIA 角色的 HP、MP、SAN 以喜歡的樣式顯示在 OBS 上',
    legacy: '`b8a22a1`',
  },
  'text-path': {
    readme: '讓文字沿著圓、螺旋、愛心或手繪的軌跡排列，輸出可以直接貼進聊天欄的純文字',
    legacy: '`b8a22a1`',
  },
  'variant-manager': {
    attribution:
      '[くま。／TRPG WEBツール観測所](https://kumachansteps.github.io/trpg-web-tools/)（`chara-sabun-kanri-tool`）；同位置裁切的功能參考 [みそシル／ぴたっとクロップ](https://misosiru714.github.io/pitatto-crop/)（未授權，只參考功能）',
    legacy: '`b8a22a1`',
  },
  'collage-letter': {
    readme: '把一段文字做成剪報拼貼的匿名信，可下載圖片或複製成 HTML、Roll20 格式',
    legacy: '`b8a22a1`',
  },
  typewriter: {
    readme: '輸入文字，產生逐字打出效果的 APNG／GIF／WebP 動畫圖',
    legacy: '`b8a22a1`',
  },
  cutin: {
    readme: '把文字做成集中線、描邊字與彩虹漸層的循環動畫，輸出為 APNG／GIF／PNG',
    legacy: '`b8a22a1`',
  },
  'discord-color': {
    readme:
      '選取文字套上粗體、底線、經典 8 色、自訂色或彩虹、漸層效果，預覽 Discord 四種主題，複製成 ANSI 程式碼區塊貼進 Discord 就是彩色訊息',
    attribution:
      '[rebane2001／Discord Colored Text Generator](https://gist.github.com/rebane2001/07f2d8e80df053c70a1576d27eabe97c)（公有領域，Unlicense）',
  },
  kaomoji: {
    readme:
      '選種類（兔子、貓、懷舊、只有五官的 °꒳°、兩個人、跑團等 13 種）與心情找一個顏文字，再換表情、動物、動作、裝飾，或一個一個挑眼睛、嘴巴、臉頰、耳朵；貼上別處看到的也能拆開來改，點一下複製到聊天欄，可以收藏、存成文字檔；跑團用的擲骰、施法、倒地、理智歸零都有',
    attribution:
      '[kanamori／かわいい顔文字メーカー（Kao Studio）](https://kawaii-moji.com/kao-studio/)（未授權，只參考功能）',
  },
  'text-deco': {
    readme:
      '選主題（愛心、月夜、四季與節日、跑團、恐怖、推理等 24 種）與種類，用符號排出分隔線、左右或上下包住的標題、名字旁的小裝飾、好幾行散落的星星；英文與數字可以換成花體、哥德體等 10 種，可以加表情符號，點一下複製，可以收藏、存成文字檔',
    attribution: '[kanamori／かわいい文字素材](https://kawaii-moji.com/)（未授權，只參考功能）',
  },
  'speech-bubble': {
    readme:
      '選一個範本改文字、造型與配色，做出依序彈出、逐字打出、漂浮後退場的對話泡泡與訊息框，匯出透明背景的 APNG／GIF／WebP；也能把整段對話貼上，做成有說話者、日期與卡片底的對話卡片長圖',
    sources:
      '[sotsotssi/TextBubbleMaker-preview](https://github.com/sotsotssi/TextBubbleMaker-preview)、[aokmri/dp-cardmaker](https://github.com/aokmri/dp-cardmaker)（對話卡片）',
    attribution:
      '[sotsotssi/TextBubbleMaker-preview](https://github.com/sotsotssi/TextBubbleMaker-preview)（未授權）、[aokmri/dp-cardmaker](https://github.com/aokmri/dp-cardmaker)（對話卡片，未授權）',
  },
  'lyric-fx': {
    readme:
      '放進音樂與有時間標記的歌詞（LRC／SRT，也能邊聽邊打點），讓歌詞散落在畫面上逐字出現、抖動、發光，唱完往上飄著淡出；可以框出要避開的區域、預先暗顯下一句，匯出有聲影片或透明背景的 WebM，疊在直播或遊戲畫面上',
    attribution:
      '[YouRanCoder/LimbusLyricSimulator](https://github.com/YouRanCoder/LimbusLyricSimulator)（GPL-3.0，只參考效果與數值）',
  },
  'rpg-screenshot': {
    readme:
      '把一張圖做成老式 RPG 遊戲的截圖：像素化、抖色與色調濾鏡、掃描線，加上訊息視窗、名字、選項、演出文字與地點，台詞可以分頁、換說話者、換顏色，用繁中像素字型匯出 PNG，或逐字打出的 GIF、APNG、WebP；放左右兩邊的立繪就變成對話演出，說話的人亮、其他人暗，劇本整段貼上一行變一頁',
    sources:
      '[dearmysn1p3r/DearMySn1p3r_43](https://github.com/dearmysn1p3r/DearMySn1p3r_43)（RPG Screenshot Maker）',
    attribution:
      '[dearmysn1p3r/DearMySn1p3r_43](https://github.com/dearmysn1p3r/DearMySn1p3r_43)（RPG Screenshot Maker，未授權）',
  },
  'ccfolia-cropper': {
    sources:
      '[kimtaehee2018-maker/ccfolia-cropper](https://github.com/kimtaehee2018-maker/ccfolia-cropper)、[retzrs-ops/portrait-cutter](https://github.com/retzrs-ops/portrait-cutter)（臉部對齊）',
    attribution:
      '[kimtaehee2018-maker/ccfolia-cropper](https://github.com/kimtaehee2018-maker/ccfolia-cropper)、[retzrs-ops/portrait-cutter](https://github.com/retzrs-ops/portrait-cutter)（MIT；2026-12 的臉部對齊）',
    legacy: '`b8a22a1`（portrait-cutter 沒有舊版，參考的原作 commit `c198848`）',
  },
  'icon-maker': {
    readme: '從 PNG 立繪做出 1:1 的 TRPG 角色頭像，可加外框、背景、名字（直書或橫書）與 HO 標籤',
    attribution:
      '[くま。／TRPG WEBツール観測所](https://kumachansteps.github.io/trpg-web-tools/)（`kantan-icon-maker`）',
    legacy: '`b8a22a1`',
  },
  'color-palette': {
    readme:
      '整理角色的配色：配色條（從立繪滴管或自動取色）、色票櫃（圓形頭像與髮色瞳色的一覽，依亮度或色系排序、點色塊複製色碼、個人色碼表）、配色卡（照片或立繪自動取 4～6 色、繁中色名、混色帶），輸出 PNG／GIF',
    sources:
      '[sotsotssi/CharColorPalette](https://github.com/sotsotssi/CharColorPalette)、[saturn97v/Color-shelf](https://github.com/saturn97v/Color-shelf)（色票櫃）、[dearmysn1p3r/Colorpalettecard_Maker](https://github.com/dearmysn1p3r/Colorpalettecard_Maker)（配色卡）',
    attribution:
      '[sotsotssi/CharColorPalette](https://github.com/sotsotssi/CharColorPalette)、[saturn97v/Color-shelf](https://github.com/saturn97v/Color-shelf)（캐릭터 컬러 정리함，色票櫃的功能參考；2026-11-15 加了 All rights reserved 的作者條款）、[dearmysn1p3r/Colorpalettecard_Maker](https://github.com/dearmysn1p3r/Colorpalettecard_Maker)（配色卡的功能參考，未授權）',
    legacy: '`b8a22a1`',
  },
  'height-board': {
    readme:
      '填上身高就自動統一縮尺，把立繪並排比較高矮；可調頭頂與腳底線（蹲姿、半身可以拖到圖外）、匯出高解析 PNG、存成專案檔，也能開啟原作的 .hboard 檔；手機與平板可以兩指縮放，第一次開有操作導覽',
    legacy: '`b8a22a1`',
  },
  'emotion-maker': {
    readme: '組合眼睛、眉毛、嘴巴與裝飾，製作表情差分與合本圖',
    legacy: '`b8a22a1`',
  },
  'bg-remover': {
    readme:
      '去掉立繪的背景：AI 模型（第一次使用時下載約 176 MB，之後存在瀏覽器）認得動漫角色，白底與單色底也能依顏色去掉；用筆刷修邊，可以批次處理，存成透明 PNG／WebP 或 ZIP',
    attribution:
      '[SkyTNT/anime-segmentation](https://github.com/SkyTNT/anime-segmentation)（Apache-2.0）',
  },
  'illust-touchup': {
    readme:
      '插圖的最後修飾：用綠色塗掉不要的東西（多畫的耳環、文字、對話框、浮水印），用動漫專用的 AI 模型（第一次使用時下載約 60 MB，之後存在瀏覽器）或不用下載的快速補圖補起來，顏色自動融進旁邊；選組合或自動補正（清晰、柔和），再用 14 個滑桿調明暗、質感與顏色，分成弱、中、強，可以存成自己的組合；加上文字或圖片簽名。拖分隔線比較前後，一次處理好幾張或整個資料夾，存成 PNG、JPG、WebP 或 ZIP。圖不會傳到網路上，原圖也不會被改到',
    sources:
      '[shin_no_kokera／AIイラストの調整屋さん](https://x.com/shin_no_kokera/status/2135058051510264109)（只參考功能）',
    attribution:
      '[shin_no_kokera／AIイラストの調整屋さん](https://x.com/shin_no_kokera/status/2135058051510264109)（Windows 軟體，未標示授權；只看過貼文的說明與示範，參考功能，沒有下載或使用它的程式、圖片與文字，程式與兩張範例圖都是自己做的）；AI 消除的模型見下方說明',
  },
  'anime-rig': {
    readme:
      '拖進分好部件的 PSD 就自動綁定、當場動起來：眨眼、嘴型、頭髮物理（直接接受 [see-through](https://github.com/shitagaki-lab/see-through) 從單張插圖拆出來的 PSD，連深度 PSD 一起給時轉頭更立體），可以用攝影機（臉部追蹤，模型第一次使用時下載約 3.8 MB）或麥克風帶動，匯出透明 PNG 或影片',
    sources:
      '[852wa/Anime2.5DRig](https://github.com/852wa/Anime2.5DRig)、[shinshin86/still2rig-psd](https://github.com/shinshin86/still2rig-psd)（手臂與表情圖層）',
    attribution:
      '[852wa/Anime2.5DRig](https://github.com/852wa/Anime2.5DRig)（MIT）；手臂與表情圖層參考 [shinshin86/still2rig-psd](https://github.com/shinshin86/still2rig-psd)（MIT）',
    legacy: '`6957b28`',
  },
  'scene-transition': {
    readme:
      '製作暗轉、抹除、光圈、故障風、花瓣、蝙蝠群等 57 種場景轉換動畫，輸出為透明背景的 WebP 或 APNG，可加字幕（字型可選 Google Fonts 或電腦上的字型）；也能做 15×15 px 起跳、只有幾 KB 的輕量小圖（淡入淡出或 8 個方向的抹除），顏色、方向與秒數兩邊共用',
    sources:
      '[shiki365/scene-transition-maker](https://github.com/shiki365/scene-transition-maker)、[くま。／演出APNGメーカー](https://github.com/KumachanSteps/trpg-web-tools)（剪影轉場、碎裂與燃燒、預覽的立繪）',
    attribution:
      '[shiki365/scene-transition-maker](https://github.com/shiki365/scene-transition-maker)、[くま。／演出APNGメーカー](https://github.com/KumachanSteps/trpg-web-tools)（`tools/effect-apng-maker/`，剪影轉場 4 種、碎裂與燃燒 7 種、預覽的立繪與效果用的圖的功能參考，未授權）',
    legacy: '`83fd605`',
  },
  'loading-maker': {
    readme:
      '把角色動畫、讀取條與上下文字合成一張畫布，輸出為 APNG／WebP／GIF；讀取動畫可以選 96 種載入圖示（骰子、魔法陣、圓環、圓點、骨架畫面等），也能只留圖示做成透明小圖',
    attribution:
      '[sotsotssi/loading-maker](https://github.com/sotsotssi/loading-maker)（未授權）；載入圖示與文字動態參考 [n3r4zzurr0/svg-spinners](https://github.com/n3r4zzurr0/svg-spinners)、[GriffinJohnston/ldrs](https://github.com/GriffinJohnston/ldrs)、[ConnorAtherton/loaders.css](https://github.com/ConnorAtherton/loaders.css)、[tobiasahlin/SpinKit](https://github.com/tobiasahlin/SpinKit)、[davidhu2000/react-spinners](https://github.com/davidhu2000/react-spinners)、[lukehaas/css-loaders](https://github.com/lukehaas/css-loaders)、[SamHerbert/SVG-Loaders](https://github.com/SamHerbert/SVG-Loaders)、[flohoeller/affectui](https://github.com/flohoeller/affectui)、[dvtng/react-loading-skeleton](https://github.com/dvtng/react-loading-skeleton)（都是 MIT）',
    legacy: '`83fd605`',
  },
  'rulebook-page': {
    readme:
      '把原創的職業、流派、種族排成規則書的一頁：立繪、直排的大字名字、介紹、能力值、技能表；18 套整套風格（黑白同人誌、古老典籍、終端機、雜誌、和風、歌德、藍曬圖、機密檔案、漫畫、水墨…），版面 8 種、名字 9 種、技能表 14 種、紙面 18 種可以混搭；技能的欄位照系統換，可以直接貼上試算表；立繪能轉灰階、加白邊與影子，在頁面上拖曳；技能太多會縮小或接到下一頁；存成文字可以搜尋、有出血的 PDF，或每頁一張圖',
    sources:
      '[redscardog／ネクロニカ同人誌的職業頁](https://x.com/red87505775/status/2135656451796603271)（只參考排版的樣子，圖、文字與程式都是自己做的）',
    attribution:
      '[redscardog／ネクロニカ同人誌的職業頁](https://x.com/red87505775/status/2135656451796603271)（作品圖，沒有授權；只參考排版的樣子，圖、文字與程式都是本站自己做的）',
  },
  'pose-doll': {
    readme:
      '立體人偶的姿勢庫：17 類、三百多個現成姿勢（站、坐、躺、刀劍槍弓、施法、調查、奔跑跳躍、運動與瑜伽、舞蹈、英雄與電影感、時尚、受傷倒地、情緒、日常、手勢、雙人、多人），預覽下面可以一起看正面、斜前、側面，直接在畫面上拖關節改，或一個一個角度調；23 種手的樣子、49 種手上的東西、18 種家具、11 種體型（含女性、男性、矮人、Q 版，也能存自己的）、最多 4 個人；木頭人偶可以換成人體，肌肉、脂肪、胸部用滑桿調；26 種現成的動作（走路、奔跑、跳舞、揮劍、呼吸等），也能把自己的姿勢接成動畫，存成動圖、影片或一格一張的 PNG；放一張照片或用鏡頭拍，照片裡的人是什麼姿勢人偶就擺成什麼姿勢（照片不會傳出去），還能疊著照片對照；從任何角度存成人偶圖、深度圖、OpenPose 骨架（含手指與 JSON）、線稿，可以一次存好幾個角度、左右相反的版本或排成一張，並照現在的姿勢與鏡頭寫好給 ChatGPT、Stable Diffusion 用的提示詞',
    sources:
      '[ギア／ポージングデータベース](https://x.com/giaaibusi/status/2135676901196972492)（未授權，只參考功能）',
    attribution:
      '[ギア／ポージングデータベース](https://x.com/giaaibusi/status/2135676901196972492)（未授權；只參考功能，人偶、姿勢、道具與提示詞都是本站自己做的）',
  },
  'motion-capture': {
    readme:
      '從影片抓出一個人的全身、手指、表情與頭的方向（放影片檔或用鏡頭錄，一次最多 60 秒；多人時可以選跟著誰），套到人偶或自己的 VRM 角色（VRM 0.x、1.0，頭髮和裙子會晃）身上；平滑、腳不滑、跳躍、換鏡頭都會處理，可以剪頭尾、改速度、左右相反、把頭尾接成循環；附 7 段現成動作（走路、揮手、站著、跳舞、跳起來、鞠躬、施法）；從任何角度存成透明的 WebP、APNG、GIF、WebM，或 MP4、連番 PNG，人偶也能存成深度圖、骨架、線稿的影片；動作另外存成 BVH、VRMA；影片在瀏覽器裡處理，不會傳出去',
    sources:
      '[Google／GNM](https://github.com/google/GNM)（Apache-2.0，只參考「影片裡的人變成 3D 人體」的示範）',
    attribution:
      '[Google／GNM](https://github.com/google/GNM)（Apache-2.0；只參考示範的用法，沒有用它的程式與模型）',
  },
  'chara-prompt': {
    readme:
      '從髮型、衣服、配件、姿勢各挑一個，拼成一個角色，馬上畫成設定圖（正面、側面、背面，頭部放大，每件衣服的正面背面與細節，配色），再拼成給 ChatGPT、Stable Diffusion 這類畫圖 AI 的中文、英文提示詞或標籤：164 個現成角色、13 類（1920 年代、日常穿搭、上班、街頭與運動、甜美與歌德、派對與禮服、奇幻、和風、古裝與民國、科幻、怪談等），可以依性別挑，也可以只拿某個人的頭髮、衣服或姿勢來混搭，39 種髮型、20 個種族、166 件衣服、99 個配件，顏色、花紋、布料都能改，也可以鎖住一部分再隨機搭；設定圖有服裝拆解、經典設定表、攝影棚四格、白底並排四種版型；自己的參考圖可以分成頭髮、服裝、鞋子、姿勢等存起來，加標籤、裁切，挑幾張混搭，提示詞會寫清楚每張圖負責什麼，也能拼成一張有編號的圖；立繪、三視圖、角色設定卡、服裝拆解、頭像、表情差分、場景、出場圖、照圖換姿勢、照圖換衣服 10 種寫法；和人物姿勢參考互相送姿勢',
    sources:
      '[POSE & CHARACTER Atlas](https://ai-pose-gallery.anhao.app/characters)（授權不明，只參考功能）',
    attribution:
      '[POSE & CHARACTER Atlas](https://ai-pose-gallery.anhao.app/characters)（授權不明；只參考「各挑一個、拼成提示詞」的做法，圖、選項與提示詞都是本站自己做的）',
  },
  'motion-layers': {
    readme:
      '文字、圖形、紋樣、流光、圖片、Lottie 動畫一層一層疊起來，做成透明的動圖：每一層各自設定登場與退場（21 種）、一直做的動作（13 種）、中途變化（換位置、大小、顏色，或把圖形變成另一個圖形；圖形 68 種），用可以拖的時間表排先後；流光有玻璃條、絲綢、極光等 6 種，可以只顯示在字或圖形裡；32 個現成範例（章節字卡、大成功、警告、雷達、魔法陣…），匯出 APNG、WebP、GIF、連番 PNG',
    sources:
      '[Alex／15 open-source repos for motion design](https://x.com/alexpursue/status/2135405099866522061)（清單裡動畫庫的功能，只參考做法）；播放 Lottie 用 [airbnb/lottie-web](https://github.com/airbnb/lottie-web)（MIT）',
    attribution:
      '[Alex／15 open-source repos for motion design](https://x.com/alexpursue/status/2135405099866522061)（一則介紹 15 個動畫開源庫的貼文；只參考這些庫有哪些功能，程式、圖形與範例都是本站自己做的）；播放 Lottie 檔用 [airbnb/lottie-web](https://github.com/airbnb/lottie-web)（MIT，從 npm 打包）',
  },
  'bg-motion': {
    readme:
      '讓背景圖搖晃、拉近拉遠、平移、淡入淡出或轉場，也能套上圖片處理，輸出成 CCFOLIA 可用的 WebP 動態背景；「圖片切換」模式把幾張圖接起來，每張各自設定顯示秒數與切到下一張的效果（約 25 種），匯出 WebP、APNG、GIF',
    sources:
      '[くま。／TRPG WEBツール観測所](https://kumachansteps.github.io/trpg-web-tools/)、[utiyoso/kirikae-maker](https://github.com/utiyoso/kirikae-maker)（圖片切換）',
    attribution:
      '[くま。／TRPG WEBツール観測所](https://kumachansteps.github.io/trpg-web-tools/)（`haikei-motion-maker`）、[utiyoso/kirikae-maker](https://github.com/utiyoso/kirikae-maker)（きりかえメーカー，圖片切換模式的功能參考，未授權）',
    legacy: '`83fd605`',
  },
  'screenshot-fx': {
    readme:
      '在截圖上畫放大框、螢光筆、塗黑：周圍變暗、框彈出放大、螢光筆畫出來、塗黑揭開或蓋上，背景可以模糊、單色或透明，加上出處，匯出 PNG、APNG 或影片',
    attribution:
      '[KIIN／スクショ演出スタジオ](https://screenshot-studio-8n8.pages.dev/)（BOOTH 販售的付費工具，條款禁止再散布程式與工具固有的意匠，視同未授權）',
  },
  'room-zip': {
    readme:
      '放入素材、排好場景、共用部件與棋子，直接產生 CCFOLIA 房間匯入用的 ZIP；也能讀入 CCFOLIA 匯出的房間 ZIP 再編輯；工作進度可存成 .rzproj 檔',
    legacy: '`83fd605`',
  },
  'character-editor': {
    readme:
      '在 CCFOLIA 外編輯角色的 JSON：狀態、參數、聊天面板都能改，也能直接讀編輯畫面貼上的文字',
    legacy: '`83fd605`',
  },
  'foreground-frame': {
    readme: '設計 CCFOLIA 前景用的外框，加上裝飾與天氣、時間帶差分，一次匯出',
    legacy: '`83fd605`',
  },
  'log-converter': {
    readme:
      '把 CCFOLIA 匯出的日誌 HTML 轉成小說、時間軸或 CCFOLIA 風格的網頁；可指定旁白、插入插圖、依則數分割檔案，或轉成部落格貼文用的格式；也能匯出 EPUB 電子書',
    sources:
      '[Eon-00/eon-ccfolia-log-converter](https://github.com/Eon-00/eon-ccfolia-log-converter)、[sotsotssi/CcfoliaLogConverter](https://github.com/sotsotssi/CcfoliaLogConverter)（EPUB 匯出）',
    attribution:
      '[Eon-00/eon-ccfolia-log-converter](https://github.com/Eon-00/eon-ccfolia-log-converter)；EPUB 匯出參考 [sotsotssi/CcfoliaLogConverter](https://github.com/sotsotssi/CcfoliaLogConverter)（未授權）',
    legacy: '`83fd605`',
  },
  'psd-studio': {
    readme:
      '把 CCFOLIA 房間 ZIP、PSD 或圖片一次統一調色（色相、曲線、漸層對應），APNG 自動壓到 5 MB 以下，再輸出成房間 ZIP；房間 ZIP 也能只壓小（刪掉沒用到的圖、大的靜態圖轉 WebP、可以讀 BOOTH 的雙層 ZIP）',
    sources:
      '[fyam-hamu/F_Ccfolia-PSD-Studio](https://github.com/fyam-hamu/F_Ccfolia-PSD-Studio)、[KIIN／Room Atelier](https://room-atelier.pages.dev/)（房間 ZIP 的壓小）',
    attribution:
      '[fyam-hamu/F_Ccfolia-PSD-Studio](https://github.com/fyam-hamu/F_Ccfolia-PSD-Studio)、[KIIN／Room Atelier](https://room-atelier.pages.dev/)（房間 ZIP 的壓小：雙層 ZIP、刪掉沒被引用的圖、靜態圖轉 WebP 的門檻與長邊上限的功能與數值參考；Web 體驗版 v1.0.0，使用者上傳，沒有授權條款，視同未授權）',
    legacy: '`83fd605`',
  },
  'scenario-cards': {
    attribution:
      '[くま。／TRPG WEBツール観測所](https://kumachansteps.github.io/trpg-web-tools/)（`scenario-snippet-builder`）',
    legacy: '`83fd605`',
  },
  'scenario-text': {
    readme:
      '貼上台本或描寫，切成一則一則的 CCFOLIA 劇本文字（シナリオテキスト），台詞帶說話者的立繪與差分，匯出成可以直接讀入房間的 ZIP',
    attribution:
      '[shiki365/scenario-text-maker](https://github.com/shiki365/scenario-text-maker)（MIT）',
  },
  'scenario-editor': {
    readme:
      '左邊寫稿、右邊即時排成 A4 書頁的 TRPG 劇本排版工具：標題、對話、檢定框、表格、流程圖、NPC 卡、目錄，可以印成 PDF 或匯出閱覽用 HTML；原稿存在瀏覽器裡，也能存成 JSON 檔',
    attribution:
      '[sedn14636361/trpg-scenario-editor](https://github.com/sedn14636361/trpg-scenario-editor)（CC0）',
    legacy: '`83fd605`',
  },
  'session-log': {
    readme:
      '記錄玩過的團，整理感想、團報與已通關劇本清單；可匯入試算表或團報文字，每一團都能直接送到團報產生器',
    attribution:
      '[くま。／TRPG WEBツール観測所](https://kumachansteps.github.io/trpg-web-tools/)（`session-log-tool`）',
    legacy: '`83fd605`',
  },
  'session-report': {
    readme: '填入劇本、KP／PL／PC 與結果，從 17 種範本產生可直接貼到 X 的團報文，能即時預覽、編輯',
    attribution:
      '[くま。／TRPG WEBツール観測所](https://kumachansteps.github.io/trpg-web-tools/)（`session-report-generator`）',
    legacy: '`83fd605`',
  },
  'coc-typesetter': {
    authorUnknown: true,
    readme:
      '把克蘇魯神話 TRPG 劇本貼進來，排成書本般的紙面：章節自動編號、自動目錄，描述、檢定、KP 資訊、理智檢定各有樣式，印成 A5／B5／A4 的 PDF',
    sources:
      '[scenario-tool-jade.vercel.app](https://scenario-tool-jade.vercel.app/coc-typesetter.html)（作者不明）、[G909G09/Cocofolia-Setter](https://github.com/G909G09/Cocofolia-Setter)（6 版 → 7 版的數值換算）',
    attribution:
      '[scenario-tool-jade.vercel.app](https://scenario-tool-jade.vercel.app/coc-typesetter.html)（作者不明）、[G909G09/Cocofolia-Setter](https://github.com/G909G09/Cocofolia-Setter)（未授權，只參考功能；6 版 → 7 版的數值換算）',
    legacy: '`83fd605`',
  },
  'review-grid': {
    readme:
      '把跑過的劇本做成心得卡片：每格放劇本圖、規則、名稱與作者，選幾個心得標籤，排成九宮格或清單存成 PNG，也能把多人的心得合成比較圖',
    sources:
      '[sotsotssi/scenario-review](https://github.com/sotsotssi/scenario-review)、[futakad/trpg-fullcourse](https://github.com/futakad/trpg-fullcourse)（「TRPG 人生全餐」的排列）',
    attribution:
      '[sotsotssi/scenario-review](https://github.com/sotsotssi/scenario-review)（未授權）、[futakad/trpg-fullcourse](https://github.com/futakad/trpg-fullcourse)（作者條款，只取點子；「TRPG 人生全餐」的排列）',
  },
  crossword: {
    readme:
      '從答案清單或一段文字自動排出填字遊戲，當作劇本的謎題道具；匯出題目與解答的 PNG、HTML，或印成一頁 A4',
    attribution: '[sotsotssi/text2crossword](https://github.com/sotsotssi/text2crossword)（MIT）',
  },
  'scratch-card': {
    readme:
      '做出可以用滑鼠或手指刮開的刮刮卡（隨機圖示、句子或圖片），當劇本的抽獎或謎題道具；輸出不連網也能用的互動網頁或分享連結',
    attribution: '[sotsotssi/Scratchcard](https://github.com/sotsotssi/Scratchcard)（未授權）',
  },
  'lock-screen': {
    readme:
      '做一張角色手機的鎖定畫面當 handout：換上桌布、寫下最多 4 則訊息，存成 PNG 或訊息一則一則跳出來的 GIF，也能把手機放在外框照片上',
    attribution: '[TEXTSCENE](https://textscene.netlify.app/)（未授權）',
  },
  'id-ticket': {
    readme:
      '做跑團用的證件與票券道具：員工證、學生證、記者證、刑警證、會員卡、偵探執照，SF 的活動證、公民 ID（含機讀區）、執照卡、操作員 ID、通行證，也可以自己排版面，電影票、登機證、車票、收據；正反面、照片（可加網點、抖色）、浮水印與裝飾圖、真的條碼與 QR code、八種只是好看的架空條碼（存 PNG、SVG 或直接放到卡片上）、離線的名字產生器、可以匯出的掛繩孔與掛繩，可匯出印刷尺寸（含出血、600 dpi）的 PNG、手機畫面用的數位證件或閃光 GIF',
    sources:
      '[dearmysn1p3r/DearMySn1p3r_20](https://github.com/dearmysn1p3r/DearMySn1p3r_20)（ID Studio）、[dearmysn1p3r/DearMySn1p3r_36](https://github.com/dearmysn1p3r/DearMySn1p3r_36)（Ticket Studio）、[CyberDelaai/sinforge-ui](https://github.com/CyberDelaai/sinforge-ui)（SF 證件）',
    attribution:
      '[dearmysn1p3r/DearMySn1p3r_20](https://github.com/dearmysn1p3r/DearMySn1p3r_20)（ID Studio，未授權）、[dearmysn1p3r/DearMySn1p3r_36](https://github.com/dearmysn1p3r/DearMySn1p3r_36)（Ticket Studio，未授權）、[CyberDelaai/sinforge-ui](https://github.com/CyberDelaai/sinforge-ui)（SF 證件，MIT，2026-10）',
  },
  'clue-map': {
    readme:
      '在場景圖上畫熱點，點開是線索卡（也能用 360 度全景圖，玩家轉頭看四周）：可以設「先找到某個線索才出現」與隱藏熱點，玩家有已找到清單與進度；存成離線也能玩的互動 HTML 或分享連結，另有攤開全部線索的總覽 PNG 給 KP',
    sources:
      '[momo102938/MUNgs_click](https://github.com/momo102938/MUNgs_click)（콕콕；本站自己的構想，只借「熱區＋解鎖」的想法）',
    attribution:
      '[momo102938/MUNgs_click](https://github.com/momo102938/MUNgs_click)（콕콕，未授權；只借想法）、360 度場景 [mpetroff/pannellum](https://github.com/mpetroff/pannellum)（MIT）',
  },
  'video-anim': {
    readme:
      '把影片選定的區間轉成無損 APNG、Animated WebP 或 256 色 GIF，可裁切範圍、調影格率與逐格檢視；貼上推特（X）貼文連結就能把裡面的 GIF 或影片讀進來存檔',
    legacy: '`83fd605`',
  },
  'flash-player': {
    readme:
      '打開以前的 Flash 動畫與小遊戲（.swf、包成 .exe 的、裝成 ZIP 的），在瀏覽器裡直接播放和操作；一格一格錄下一段（可放大到 4 倍、背景透明），或邊玩邊錄，剪頭尾、裁透明的邊之後存成 APNG、WebP、GIF、連番 PNG、MP4、透明 WebM 或 WAV；也能取出裡面的點陣圖和聲音。檔案不會上傳',
    sources:
      '播放用 [ruffle-rs/ruffle](https://github.com/ruffle-rs/ruffle)（MIT 或 Apache-2.0，從 npm 打包）；示範動畫是本站自己做的',
    attribution:
      '[ruffle-rs/ruffle](https://github.com/ruffle-rs/ruffle)（MIT 或 Apache-2.0；原封不動從 npm 打包，只在這個工具裡、打開動畫之後才下載）；示範動畫是本站自己做的，沒有收錄別人的 Flash',
  },
  'gif-combiner': {
    readme: '把多張 GIF 的影格對齊時間軸排進同一張畫面，拖曳排版後合成一張 GIF',
    legacy: '`83fd605`',
  },
  'music-frame': {
    readme:
      '放進封面與音樂，做出跑團 BGM、角色主題曲的「正在播放」畫面：三種版面、聲音視覺化、邊框與隨時間出現的歌詞（LRC／SRT），存成 1920 × 1080 的 PNG 或有聲音的影片',
    sources: '[zZnaptime／MVmaker](https://github.com/zZnaptime)（原作的 repo 2026-11 起不公開）',
    attribution:
      '[zZnaptime／MVmaker](https://github.com/zZnaptime)（未授權；原作的 repo 2026-11 起不公開，連到作者的 GitHub）',
  },
  'geo-bloom': {
    readme:
      '一鍵產生從中央的圓長出線條、圓、方形與三角形的幾何花紋，像星座圖、魔法陣或科幻介面：同一個種子畫出同一張，可以加摩斯電碼的環、把種子刻進圖裡再從圖片讀回；調數量、大小、重疊與配色，匯出 PNG 或 SVG',
    sources: '[al1scut/tkmizGeo](https://github.com/al1scut/tkmizGeo)',
    attribution: '[al1scut/tkmizGeo](https://github.com/al1scut/tkmizGeo)（未授權）',
  },
  'vhs-frame': {
    readme:
      '把照片做成 VHS 錄影帶或監視器畫面：磨損、掃描線、雜訊與偏色、色調與弧面，左上的 PLAY／REC、播放時間或日期時間碼、錄影機的日期戳記與頻道、兩行字幕（可以分成好幾個場景），映像管的螢光粉遮罩與光暈、更真實的 NTSC 訊號、網路攝影機、MiniDV 或早期 CD-ROM 影片轉錄的方塊雜訊、方塊色與 datamosh、攝影機拍電視的畫面隧道（Screen Loop），可以和原圖左右比較，存成 PNG，或字幕逐字打出、有開場雪花與關機的 GIF、APNG、WebP',
    sources:
      '[dearmysn1p3r/VHS_Maker](https://github.com/dearmysn1p3r/VHS_Maker)、[finnmckenty/NTSCRT](https://github.com/finnmckenty/NTSCRT)（映像管、數位攝影、Screen Loop、樣子）、[ntsc-rs](https://github.com/ntsc-rs/ntsc-rs)（NTSC 訊號）',
    attribution:
      '[dearmysn1p3r/VHS_Maker](https://github.com/dearmysn1p3r/VHS_Maker)（未授權）、[finnmckenty/NTSCRT](https://github.com/finnmckenty/NTSCRT)（2026-11-10 的 `2b41a5a` 起 MIT：2026-11-10 參考的 `2b3013d` 沒有授權檔，只參考了功能；2026-11-12 跟進 `352b4dc` 的方塊色、相機的新設定與樣子照 MIT 改寫；2026-12-19 起改 GPL-3.0，本站用的都是之前的 MIT 版本）、[ntsc-rs](https://github.com/ntsc-rs/ntsc-rs)（`crates/ntscrs`，NTSC 訊號模擬，MIT）',
  },
  'magic-circle': {
    readme: '繪製魔法陣與簽名動態，支援對稱、貝茲曲線、時間軸與 GIF／APNG 匯出',
    legacy: '`83fd605`',
  },
  'pair-maker': {
    readme:
      '挑一種版型，填上名字、標語與立繪，做出雙人或多人的角色介紹圖、橫幅與置頂推文圖；也有會自動分頁、能匯出 PDF 的文字記錄版型；可存到存檔槽或匯出成編輯檔',
    legacy: '`83fd605`',
  },
  'character-select': {
    readme: '做出格鬥遊戲那樣的選角畫面，1P～4P 游標依序挑角色，輸出成動畫或可互動的 HTML',
    legacy: '`83fd605`',
  },
  'acrylic-goods': {
    readme:
      '用立繪做出 3D 壓克力立牌、搖搖樂與立體透視，可轉動、打光、搖晃，匯出 APNG／GIF／WebP／PNG 或 .glb 模型',
    legacy: '`83fd605`',
  },
  'coc-dice': {
    readme:
      '三種擲骰放在一起，技能值與算式切過去還在。CoC 檢定與傷害：獎勵骰、懲罰骰、自動判定成功等級，貼上 BCDice 的結果扣護甲後加總成「:HP-」指令。各種系統：擲骰程式 BCDice 的 336 個規則系統，祕密擲骰、常用指令、連擲一萬次畫分布，也能做自己的表貼進 CCFOLIA。機率：精確算出骰子的機率分布，最多四個算式疊在一起比，另有 CoC 7 版的成功率與對抗檢定',
    attribution:
      '[ihoukentiku/ihoukentiku.github.io](https://github.com/ihoukentiku/ihoukentiku.github.io)（MIT；舊版 trpg-lab 的擲骰頁與 BCDice 傷害加總頁合併）',
    legacy: '`6957b28`',
  },
  'coc-npc': {
    readme:
      '一次管理多個 CoC 7 版／6 版的 NPC：擲屬性、自動算衍生值、加技能與攻擊指令、隨機取名，輸出可以直接貼進 CCFOLIA 的角色 JSON 與聊天面板',
    sources:
      '[ihoukentiku/ihoukentiku.github.io](https://github.com/ihoukentiku/ihoukentiku.github.io)、[65256619ko-sudo/TRPG_Char_Maker](https://github.com/65256619ko-sudo/TRPG_Char_Maker)（參照式聊天面板）',
    attribution:
      '[ihoukentiku/ihoukentiku.github.io](https://github.com/ihoukentiku/ihoukentiku.github.io)（MIT；舊版 trpg-lab 的 NPC 頁）、[65256619ko-sudo/TRPG_Char_Maker](https://github.com/65256619ko-sudo/TRPG_Char_Maker)（MIT；參照式聊天面板）',
    legacy: '`6957b28`',
  },
  'roll20-import': {
    readme:
      '貼上試算表或 CCFOLIA 的角色，轉成貼到 Roll20 就填好的內容（CoC 7 版的英文與繁體中文角色卡，1920 年代與現代）：能力值、技能、武器、背景都對到角色卡的格子，放不下的會提醒。繁中角色卡用內建的 JSON 匯入，免費帳號就能用；Pro 帳號可以用本站的指令碼整批建立 NPC，或用 ChatSetAttr',
    attribution:
      '[롤20세팅／탐사자 시트 데이터 입력기](https://trpgdata.tistory.com/35)（CC BY-NC，改自 kibkibe/roll20-api-scripts；只參考功能）、[Roll20/roll20-character-sheets](https://github.com/Roll20/roll20-character-sheets)（MIT；角色卡的屬性名稱與預設值）',
  },
  'coc-sheet': {
    readme:
      '在瀏覽器填好 CoC 調查員角色卡（支援 7 版與 6 版）：屬性、HP、SAN、DB、移動力與技能點數自動算，可以管理多張角色卡、裁切頭像，印成 A4 兩頁或存成 PDF、PNG，也能複製成 CCFOLIA 角色',
    sources:
      '[ihoukentiku/ihoukentiku.github.io](https://github.com/ihoukentiku/ihoukentiku.github.io)、[65256619ko-sudo/TRPG_Char_Maker](https://github.com/65256619ko-sudo/TRPG_Char_Maker)（參照式聊天面板）、[curryudondon/trpg-palette-format](https://github.com/curryudondon/trpg-palette-format)、[Ndo-trpg/CoC6-](https://github.com/Ndo-trpg/CoC6-)（整形聊天面板）',
    attribution:
      '[ihoukentiku/ihoukentiku.github.io](https://github.com/ihoukentiku/ihoukentiku.github.io)（MIT；舊版 trpg-lab 的調查員角色卡）、[65256619ko-sudo/TRPG_Char_Maker](https://github.com/65256619ko-sudo/TRPG_Char_Maker)（MIT；參照式聊天面板、6 版模式、多個傷害式、成長紀錄、PNG 嵌入、讀回 CCFOLIA）、[curryudondon/trpg-palette-format](https://github.com/curryudondon/trpg-palette-format)、[Ndo-trpg/CoC6-](https://github.com/Ndo-trpg/CoC6-)（都未授權；整形聊天面板的功能參考）',
    legacy: '`6b497bd`',
  },
  'house-rules': {
    inspirationName: 'くま。／CoCハウスルール表メーカー',
    readme:
      '把 CoC 6 版／7 版團的房規整理成一張表：從常見的規則勾選、調整數值、寫注記，匯出 PNG、純文字或 Markdown',
    attribution:
      '[くま。／TRPG WEBツール観測所](https://kumachansteps.github.io/trpg-web-tools/)（`house-rule-table`，未授權）',
  },
  'grid-maker': {
    readme:
      '疊在地圖上的三種透明圖，格子大小設一次就好。網格：方格或六角格，可以加 1-1、A1、流水號等座標，六角格能做成 CCFOLIA 對得齊的尺寸。距離量尺：把每一格離中心多遠寫在格子上、依距離上色。範圍與狀態標記：圓形、扇形、直線等法術範圍照格子對齊，七種效果，另有中毒、倒地等 20 個狀態標記，可以印成 A4 剪下來用',
    attribution:
      '[ihoukentiku/ihoukentiku.github.io](https://github.com/ihoukentiku/ihoukentiku.github.io)（MIT；舊版 trpg-lab 的方格與六角格產生器合併）',
    legacy: '`6957b28`',
  },
  'range-ruler': {
    attribution:
      '[ihoukentiku/ihoukentiku.github.io](https://github.com/ihoukentiku/ihoukentiku.github.io)（MIT；舊版 trpg-lab 的方格與六角格量尺合併）',
    legacy: '`6957b28`',
  },
  'map-editor': {
    readme:
      '在方格或六角格上畫戰鬥地圖與平面圖：地面、牆壁、房間、家具與地圖符號、格子填色、手繪與文字，可以群組與布林運算；也能依種子隨機產生村鎮（建築的室內擺好家具）與城市平面圖再接著改；現成的戰鬥地圖圖片可以對齊格線，自動產生 VTT 用的牆、門、窗與光源；地圖自動存在瀏覽器，選範圍匯出 PNG、JPEG、SVG 或 .dd2vtt',
    attribution:
      '[ihoukentiku/ihoukentiku.github.io](https://github.com/ihoukentiku/ihoukentiku.github.io)（MIT；舊版 trpg-lab 的地圖一覽與地圖編輯器合併）、[AlexisRodenas/eugea-map-maker](https://github.com/AlexisRodenas/eugea-map-maker)（MIT；2026-12 的村鎮與城市隨機產生）、[Santoro-Capital-UG/gridwallvtt](https://github.com/Santoro-Capital-UG/gridwallvtt)（MIT；2026-12 的地圖圖片對齊格線、VTT 的牆與光源、.dd2vtt 匯出）、[CyberDelaai/gridmap-ui](https://github.com/CyberDelaai/gridmap-ui)（MIT；格線的自動偵測）',
    legacy:
      '`6b497bd`（eugea-map-maker、gridwallvtt、gridmap-ui 沒有舊版，參考的原作 commit `a46c068`、`42e9119`、`a26c788`）',
  },
  'ai-fail': {
    readme:
      '放一張照片，畫上 AI 物件辨識風格的綠框與標籤（例如把貓標成「object」），做成「AI 認錯了」的梗圖：可以多個框、改顏色與字級、調整前後，存成 PNG',
    sources:
      '[swoonqx／ai-fails-meme-maker](https://github.com/swoonqx)（原作的 repo 2026-12 起不公開）',
    attribution:
      '[swoonqx／ai-fails-meme-maker](https://github.com/swoonqx)（未授權；原作的 repo 2026-12 起不公開，連到作者的 GitHub）',
  },
  'char-chart': {
    readme:
      '一份角色清單做成兩張圖：性格四象限（拖曳角色、算契合度）與關係圖（頭像排成一圈、用不同的線連起來），存成 PNG',
    sources:
      '[sotsotssi/char-quadrant](https://github.com/sotsotssi/char-quadrant)、[sotsotssi/visual-coupling-map](https://github.com/sotsotssi/visual-coupling-map)',
    attribution:
      '[sotsotssi/char-quadrant](https://github.com/sotsotssi/char-quadrant)、[sotsotssi/visual-coupling-map](https://github.com/sotsotssi/visual-coupling-map)（都未授權）',
  },
  'floor-plan': {
    inspirationName: 'くま。／TRPG室内図メーカー',
    readme:
      '探索場景用的室內平面圖：從住宅、洋館、飯店、醫院、廢墟等範本開始擺房間（牆自動產生）、門窗與家具（可以一鍵套用書房、臥室等內裝），圓形、八角形、船體等曲線的房間與船的甲板，夜裡只有燭台與窗邊亮著的光源，所有樓層疊起來的立體樓層圖與樓層總覽、PL 看不到的祕密樓層，把房間藏成「？？？」再沿著移動路線一步步公開的演出（影片、逐步公開 ZIP），事件前與事件後兩個狀態（血跡只在事件後、家具倒下、窗戶破掉、停電），和室的榻榻米與暖桌、屏風、石燈籠等和風素材，GM 用、PL 用與揭露用分開匯出 PNG',
    sources:
      '[くま。／TRPG室内図メーカー](https://kumachansteps.github.io/trpg-web-tools/)、[GMW／Maptsukuri](https://maptsukuri.pages.dev/)（分享連結、房間編號）、[KIIN／マップ制作スタジオ](https://kiin.booth.pm/)（自動化、L 形房間、圖面風格與座標、VTT 匯出；v2.0 的夜的光源、內裝預設、自由線、曲線的房間與甲板等；v3.0 的事件前後、和風素材與榻榻米的鋪法）、[KIIN／立体フロアガイド制作スタジオ](https://kiin-floor-guide.pages.dev/)（立體樓層圖、樓層總覽、快速建立樓層、祕密樓層、演出）',
    attribution:
      '[くま。／TRPG WEBツール観測所](https://kumachansteps.github.io/trpg-web-tools/)（`indoor-map-maker`，未授權）、[GMW／Maptsukuri](https://maptsukuri.pages.dev/)（分享連結與房間編號的功能參考，未授權）、[KIIN／マップ制作スタジオ](https://kiin.booth.pm/)（自動化、L 形房間、圖面風格與座標、VTT 匯出、v2.0 的光源、內裝預設、曲線的房間與甲板等、v3.0 的事件前後與和風素材的功能參考，未授權）、[KIIN／立体フロアガイド制作スタジオ](https://kiin-floor-guide.pages.dev/)（立體樓層圖、樓層總覽、快速建立樓層、祕密樓層、演出的功能參考，BOOTH 的商品，視同未授權）',
  },
  'rank-chart': {
    readme: '盲選排行榜：一次揭曉一位、當場決定名次，名次確定後就不能改，排完存成 PNG 或 WebP',
    attribution: '[sotsotssi/would-you-rank](https://github.com/sotsotssi/would-you-rank)（MIT）',
  },
  polaroid: {
    readme:
      '把照片放進拍立得相框：縮放與拖曳照片、寫一行字、用筆在上面畫、貼最多 5 張貼紙，存成高解析度的 PNG',
    sources: '[swoonqx／sw-polaroid](https://github.com/swoonqx)（原作的 repo 2026-12 起不公開）',
    attribution:
      '[swoonqx／sw-polaroid](https://github.com/swoonqx)（未授權；原作的 repo 2026-12 起不公開，連到作者的 GitHub）',
  },
  'relation-chart': {
    readme:
      '在畫布上擺角色、定義關係的顏色與線型、點兩個人拉出關係線，用標籤框出陣營、整理角色庫與關係庫、加便利貼與世界觀，自動排列後匯出 PNG、分層 SVG／PSD、可以分享的互動網頁，或把分頁做成時間軸動畫（GIF／影片）',
    sources:
      '[PaiTei4234／Relationship Chart Maker](https://paitei4234.itch.io/relationshipchartmaker)（CC BY-NC-SA 4.0）',
  },
  'prose-card': {
    readme:
      '把台詞、後日談、劇本宣傳文句或心得排成 1200 × 1600 的直式圖片：封面、內文頁或照片＋文字三種版面，文字可以加粗、換色、螢光筆，放不下時自動接到下一頁，存成 PNG 或 ZIP',
    attribution: '[dan0030/writeediter2](https://github.com/dan0030/writeediter2)（未授權）',
  },
  'captcha-card': {
    readme:
      '做一張「請選出所有包含 ○○ 的圖片」的驗證題梗圖：放代表圖與 3 × 3／4 × 4 的圖片格、勾選答案，匯出 PNG，或游標一格一格點選、按下驗證的 GIF 動畫',
    sources: '[dearmysn1p3r/DearMySn1p3r_44](https://github.com/dearmysn1p3r/DearMySn1p3r_44)',
    attribution:
      '[dearmysn1p3r/DearMySn1p3r_44](https://github.com/dearmysn1p3r/DearMySn1p3r_44)（未授權）',
  },
  'social-post': {
    readme:
      '做出相片社群 App 的首頁動態、貼文、留言、限時動態、個人頁與私訊畫面：照片輪播、按讚與留言、朋友的貼文與限時動態、限時動態的版面與貼紙、訊息列表與對話，存成 PNG，或從首頁動態與個人頁點進貼文、限時動態與私訊的 HTML 檔',
    sources: '[s2ndrome/4layout](https://github.com/s2ndrome/4layout)',
    attribution: '[s2ndrome/4layout](https://github.com/s2ndrome/4layout)（未授權）',
  },
  'family-tree': {
    authorUnknown: true,
    readme:
      '從始祖一路加上子女、配偶與兄弟姊妹，一代一列自動排好的家系圖：雙擊就地編輯、拖曳換順序或換父母、折疊子孫、色分類與圖例；過繼（出系／入系）、母系外孫、跨家系的婚姻、存歿與失蹤、頭像，GM 專用的人與欄位在 PL 版自動拿掉；匯出整張、某人以下或框選範圍的直式、橫式 PNG 與 SVG；舊家、遺產與血脈的劇本 handout',
    attribution: '[가계도 편집기](https://gagyedo.j-segrc.workers.dev)（作者不明、未授權）',
  },
  'qr-maker': {
    readme:
      '把劇本販售頁、線索、角色卡的連結做成有樣式的 QR code：點與三個角的形狀和顏色、漸層、背景、中間放 Logo，產生後自動讀一次確認掃得出來，匯出 PNG、JPEG、WebP、SVG',
    attribution:
      '[kozakdenys/qr-code-styling](https://github.com/kozakdenys/qr-code-styling)（MIT）',
  },
  'cipher-maker': {
    readme:
      '打一句話做成密碼或符號的道具圖：豬圈密碼、摩斯電碼、點字、旗語、國際信號旗、凱撒、維吉尼亞、數字編碼等 16 種，中文有注音鍵盤、中文電碼、換行抄寫、柵欄與挖洞的格板；附解答、對照表、三層提示與檢算，匯出 PNG、JPEG、WebP、SVG 或整包 ZIP',
    attribution:
      '[puzztool/puzztool](https://github.com/puzztool/puzztool)、[puzztool/puzzle-lib](https://github.com/puzztool/puzzle-lib)（MIT）',
  },
  jigsaw: {
    readme:
      '把地圖、照片或一段文字切成拼片，存成玩家用瀏覽器打開就能拼的 HTML（拖曳、自動接上、旋轉、記住進度、拼好時顯示線索）；方格或不規則的切法、三種接縫、先扣住幾片之後再給；也能存成單片透明 PNG（ZIP）、編號對照與切線 SVG',
    attribution:
      '[weevilgenius/puzzle-generator](https://github.com/weevilgenius/puzzle-generator)（MIT）',
  },
  'metro-map': {
    readme:
      '虛構城市的捷運與鐵路圖：放站、接線，自動走水平、垂直與 45 度，同一段的線並排、站名自動避開線；轉乘站、支線、環狀線、快車跳站、停用的站；「不存在的車站」與路線只有主持人版看得到；另有車廂路線條、站名牌與搭車查詢，存成 PNG、SVG 或整組 ZIP',
    attribution:
      '[fibo3090-code/transit-diagram-studio](https://github.com/fibo3090-code/transit-diagram-studio)、[tnf-inc/metro-map-maker](https://github.com/tnf-inc/metro-map-maker)（都是 MIT）',
  },
  'voice-fx': {
    readme:
      '用麥克風錄一段話或放一個音檔，變成電話、答錄機、錄音帶、對講機、老收音機、怪物、幽靈、機器人等 17 種聲音，每一項可以微調；某一段可以消音或蓋上雜訊，加底噪、環境音與提示音，存成 MP3 或 WAV；錄音只留在瀏覽器',
    attribution:
      '[Inkesk-Dozing/Awaaz](https://github.com/Inkesk-Dozing/Awaaz)（Apache-2.0；沒有用它打包的 rubberband 與 soundtouch）',
  },
  'beam-puzzle': {
    readme:
      '出一間推鏡子、轉鏡子把光束引到水晶的機關房：三種難度、只能轉／只能推／混著，附陷阱水晶、坑、玻璃與不相干的鏡子；每一題都確認解得開、也沒有少動幾面就過的捷徑；給起始圖、解答圖、空房間、解法步驟與危險的動作，還能做成玩家自己推的 HTML',
    attribution:
      '[jl9937/ttrpg-mirror-puzzle-generator](https://github.com/jl9937/ttrpg-mirror-puzzle-generator)（未授權，只參考功能）',
  },
  'star-map': {
    readme:
      '科幻團的六角格星圖：隨機產生星系、行星、勢力範圍與航線，再逐格修改、搬移、接航線；每個星系可以設定玩家知道多少，分成主持人版與玩家版；單一星系的檔案頁、兩地最快的走法，整組打包成 ZIP（含主持人手冊）；不綁規則',
    attribution:
      '[satoru-suzukii/swn-sector-forge](https://github.com/satoru-suzukii/swn-sector-forge)（MIT；沒有沿用 Stars Without Number 的規則內容，字表與文字是本站寫的）',
  },
  'spectro-puzzle': {
    readme:
      '把一句話、圖案或一張圖藏進聲音，打開頻譜圖才看得到：調長度與頻率、線性或對數刻度，蓋上環境音或自己的配樂，並檢查還看不看得清楚；存成 MP3、WAV，或玩家自己打開頻譜圖的 HTML',
    attribution: '[alexadam/img-encode](https://github.com/alexadam/img-encode)（MIT）',
  },
  'lock-maker': {
    readme:
      '一道接一道的密碼鎖：數字、文字、方向、圖形、轉盤、圖案六種，解開才看得到線索與下一道；可以設提示、答錯要等幾秒，附主持人的答案表；玩家的 HTML 離線可用，答案與後面的內容都加密',
    attribution: '[jhcp/escape-the-room-js](https://github.com/jhcp/escape-the-room-js)（CC0-1.0）',
  },
  'terminal-prop': {
    readme:
      '玩家自己操作的舊電腦：打指令（中文、英文都通）或直接點，翻資料夾、輸入密碼看檔案、讀信、打出隱藏的指令；四種螢幕顏色、開機畫面與登入；存成離線的 HTML，或把一個畫面存成圖片',
    attribution:
      '[flippelt/Immersive-Terminal-for-RPGs](https://github.com/flippelt/Immersive-Terminal-for-RPGs)（MIT）',
  },
  'seal-maker': {
    readme:
      '做道具用的印章：圓章、方印、長條章、日期章、郵戳、火漆，54 種圖案；缺墨、暈開、歪斜的痕跡，同一顆章可以一次蓋出 6 種樣子；存成透明 PNG',
    attribution:
      '[fisher0627/DrawStamp Studio](https://github.com/fisher0627/DrawStamp_Studio)（Apache-2.0）；另外參考 [pansyjs/seal](https://github.com/pansyjs/seal)、[uetchy/hankogen](https://github.com/uetchy/hankogen)（都是 MIT）',
  },
  'crest-maker': {
    readme:
      '貴族、騎士團、學院的盾徽：9 種盾形、14 種分割、13 種條帶、54 種圖案，加上冠冕、桂冠與格言飾帶；檢查配色規則、用一句話說明；可以隨機抽一面，或一次抽 12 面存成 ZIP',
    attribution: '[TiltTek/heraldry](https://github.com/TiltTek/heraldry)（MIT）',
  },
  'world-calendar': {
    readme:
      '架空世界的曆法：自己訂月份、插入的節日、星期、閏年、月亮與紀元，加上節日與劇情事件；「今天」跟著跑團往前走，算差幾天與下一次滿月；月曆、年曆圖片分玩家版與主持人版',
    attribution: '[TiltTek/fantasy-calendar](https://github.com/TiltTek/fantasy-calendar)（MIT）',
  },
  'logic-grid': {
    readme:
      '自動出「誰坐哪裡、誰帶了什麼」的推理題：3～5 個位置、2～5 類東西都能自己填，三種難度，線索保證只有一個答案、每一條都用得到；附刪去表、解答圖與純文字',
    attribution: '[tuchandra/zebra](https://github.com/tuchandra/zebra)（MIT）',
  },
  'clue-board': {
    readme:
      '調查團的線索牆：照片、拍立得、便條、剪報、名牌釘在軟木板、水泥牆或黑板上，用紅線連起來並寫上關係；每張卡可以設第幾次公開，一次匯出每個階段的圖',
    attribution:
      '[Wired-Square/Conspiracy-Board](https://github.com/Wired-Square/Conspiracy-Board)（MIT）',
  },
  'bomb-puzzle': {
    readme:
      '一個人看炸彈、其他人看手冊的合作謎題：電線、符號鍵、字母轉輪、開關四種機關，規則每次重新出；玩家操作的 HTML（倒數、失誤次數）、給隊友的手冊圖與主持人的解答',
    attribution: '[ChallengeSY/katane-blitz](https://github.com/ChallengeSY/katane-blitz)（MIT）',
  },
  'radio-puzzle': {
    readme:
      '玩家轉動旋鈕，在雜訊裡找出藏著的電台：播報、摩斯電碼、數字電台、旋律與怪聲，越接近頻率越清楚；FM、AM、短波三種刻度，匯出離線的 HTML 與主持人的頻率表',
    sources: '（本站原創）',
  },
  'spirit-board': {
    readme:
      '指針在通靈板上一個字一個字拼出訊息的動畫：英文字母、注音或自己排的字，三種板子、三種指針，會發抖與猶豫；匯出 GIF、WebP、APNG，或只存整張板子',
    attribution: '[pibulus/ouija](https://github.com/pibulus/ouija)（MIT）',
  },
  'forensic-match': {
    readme:
      '指紋、DNA 條帶、彈頭紋路的比對道具：現場採到的殘缺證據配上 2～8 位嫌疑人的樣本，讓玩家用眼睛找出是誰；可以調殘缺、髒污與歪斜，附主持人的解答圖',
    sources: '（本站原創）',
  },
  'coin-maker': {
    readme:
      '架空世界的硬幣與鈔票：五種金屬、五種形狀、正反兩面與磨損的程度；鈔票有防偽的花紋、圖案與編號，可以一次匯出一整疊連號',
    attribution: '[stabla/guillocheJS](https://github.com/stabla/guillocheJS)（MIT）',
  },
  'flag-maker': {
    readme:
      '國家、勢力、船團的旗幟：19 種分割、54 種圖案與排法、四種旗形，附顏色與圖案的含意；隨機抽一面或一次 12 面，匯出平面圖、隨風飄動的 GIF、WebP',
    sources: '（本站原創）',
  },
  'glyph-maker': {
    readme:
      '一鍵產生一整套沒人看過的文字：五種筆觸，英文字母、數字或注音各對應一個不重複的字形；也有《魔法少女小圓》的魔女文字（古體、現代體、樂譜體、拉丁體）；打一句話就變成銘文，橫寫、直寫、由右往左，附對照表與可以只給一部分的殘缺版',
    sources: '（本站原創）',
  },
  'fortune-slip': {
    readme:
      '廟裡的籤詩、神社的御神籤與符咒：籤號、吉凶、詩句、解曰自己寫，或從本站寫的 20 支裡抽；一次匯出一整筒；符咒的筆畫依種子產生，每次都不同',
    sources: '（本站原創）',
  },
  'news-screen': {
    readme:
      '把劇本裡的事件做成電視新聞畫面：頭條、副標、跑馬燈、快訊與直播標示、地點與時間，三種年代的樣式，放照片或用內建的四種背景；匯出 PNG 或跑馬燈會動的 GIF、WebP',
    sources: '（本站原創）',
  },
  constellation: {
    readme:
      '不存在的星空：隨機產生星座，或自己點星星、連線、取名字、寫傳說；古典星圖、羊皮紙、現代三種畫風，圓形或長方形，附只有星星的玩家版',
    attribution:
      '[TreeLizarde/night_sky_generator](https://github.com/TreeLizarde/night_sky_generator)（MIT）',
  },
  'progress-clock': {
    readme:
      '看得見的倒數：圓鐘、進度條、點數三種，2～24 格，點一下填一格；另開玩家視窗同步顯示（主持人專用的不會出現），或把每一格存成一組圖貼進 CCFOLIA',
    attribution:
      '[CarlosFdez/global-progress-clocks](https://github.com/CarlosFdez/global-progress-clocks)（MIT）',
  },
  'recruit-post': {
    readme:
      '把招募資訊排成一張圖：劇本、系統、名額、時間、平台、注意事項與聯絡方式，五種風格、三種尺寸，可以放主視覺；同時產生貼到 Discord、X 的文字',
    sources: '（本站原創）',
  },
  'session-poster': {
    readme:
      '把劇本名、時間、規則排成一張有設計感的海報：27 種整套風格（包浩斯、像素、孟菲斯、普普漫畫、維多利亞、裝飾藝術、新藝術、青花、塔羅牌、哥德、蒸汽龐克、極光、賽博龐克、蒸氣波、孔版印刷、龐克撕字、廟口吉祥…），每種有自己的排版、字型、圖案、質感與三組配色；放進去的圖自動變成那種風格的樣子（網點、像素、點描、版畫線條），一次出海報、貼文、限時動態三種尺寸',
    sources:
      '[PhotoshopVIP／グラフィックデザイン 53 スタイル早見表](https://x.com/photoshopvip/status/2135716357631299755)（只參考有哪些風格）',
    attribution:
      '[PhotoshopVIP／グラフィックデザイン 53 スタイル早見表](https://x.com/photoshopvip/status/2135716357631299755)（只參考有哪些風格與各自的特徵；排版、圖案、配色與範例文字都是本站自己做的，沒有使用原圖與原文）',
  },
  'dice-odds': {
    attribution: '[Shiroko7/dice-slop](https://github.com/Shiroko7/dice-slop)（MIT）',
  },
  'bingo-card': {
    readme:
      '跑團用的賓果卡：四組內建題庫（CoC、奇幻、主持人、年末回顧）或自己的題目，3 × 3～5 × 5、中間免費格，一次最多 60 張不重複的卡；印成 PDF、PNG，或玩家自己點的 HTML',
    attribution:
      '[townsean/bingo-card-generator](https://github.com/townsean/bingo-card-generator)（MIT）',
  },
  'paper-mini': {
    readme:
      '把立繪印成剪下來、摺一摺就站得住的紙棋子：高度照公釐、一次好幾份並編號，背面可以鏡像、剪影或另一張圖；三種底座，自動排進 A4／A3／Letter 的 PDF，附校正用的尺',
    attribution:
      '[cookie-rain/ttrpg-paper-mini-tool](https://github.com/cookie-rain/ttrpg-paper-mini-tool)（MIT）',
  },
  'log-stats': {
    readme:
      '讀 CCFOLIA 的聊天日誌（或貼上文字），統計每個人的擲骰次數、成功率、大成功與大失敗、平均骰值與骰運，列出可以做成長檢定的技能；匯出戰績圖與 CSV，檔案不會上傳',
    attribution:
      '[bi9dri/coc-growing-checker](https://github.com/bi9dri/coc-growing-checker)（MIT）',
  },
  lockpick: {
    readme:
      '玩家在瀏覽器裡真的動手開的鎖：挑一支鎖針、轉到對的角度插進缺口，一圈一圈往裡開；五種難度、限時、能錯幾次，可以先選 CoC 的檢定結果來決定難度；每一把都解得開，附解答圖',
    attribution:
      '[pierretusseau/lockpick-minigame](https://github.com/pierretusseau/lockpick-minigame)（MIT）',
  },
  stereogram: {
    readme:
      '把一句話、圖案或自己的圖藏進立體視圖案（3D 立體圖），放鬆眼睛才會浮出來：平行視與鬥雞眼兩種看法、四種花紋、可以調浮起來多少，附對眼睛用的點與解答圖',
    attribution:
      '[KilledByAPixel/stereogram](https://github.com/KilledByAPixel/stereogram)（MIT）、[dgtized/autostereogram](https://github.com/dgtized/autostereogram)（MIT）',
  },
  'overlay-cipher': {
    attribution: '[coduri/VisualCrypto](https://github.com/coduri/VisualCrypto)（MIT）',
  },
  'light-reveal': {
    readme:
      '一片漆黑的房間，玩家用手電筒、紫外線燈或蠟燭照到哪裡才看得到哪裡：把字、腳印、圖案藏在牆上，照到了就跳出說明，全部找到有最後一段話；三種場景或自己的圖，匯出玩家的 HTML',
    sources: '（本站原創）',
  },
  'phone-puzzle': {
    readme:
      '一支真的能撥的電話：轉盤、按鍵、公共電話三種，撥對號碼會接通、忙線、沒人接或聽到傳真聲，接通後還能做語音選單；附一頁混著湊數人家的電話簿與主持人的號碼表，匯出離線的 HTML',
    sources: '（本站原創）',
  },
  'pipe-puzzle': {
    readme:
      '點一下轉 90 度的接管線謎題：水管、電路、魔力三種樣子，把源頭接到每個終點就解開；格數、終點數、固定的格子、限時都能調，自動出題而且一定有解；匯出玩家的 HTML、題目與解答圖',
    attribution:
      '[HidayetDurandurdu/the-water-lines-of-farawayland](https://github.com/HidayetDurandurdu/the-water-lines-of-farawayland)（MIT）',
  },
  'tarot-deck': {
    readme:
      '二十二張大牌的塔羅牌組：圖案全部由本站自己畫，木刻、夜金、彩繪三種風格；每一張都能換名字、編號、意思與圖片，做成劇本專用的牌；四種牌陣抽牌、正位逆位、翻牌動圖，整副和牌背存成 ZIP',
    sources: '（本站原創）',
  },
  'forum-thread': {
    readme:
      '都市傳說劇本的討論串截圖：黑底 BBS、匿名版、現代卡片三種版面，自動排樓層、時間與每個人的代號，可以回覆某一樓、推噓、標成被刪除；整段對話貼上就分樓，逐樓公開存成一組圖',
    sources: '（本站原創）',
  },
  'instrument-screen': {
    readme:
      '生命徵象監視器、雷達／聲納、測謊機／地震儀的動態畫面：設定第幾秒發生什麼事，心跳會加速、漏跳、變成一直線，光點越靠越近，紙上的筆突然大抖；匯出 GIF、WebP、APNG 與圖片',
    attribution:
      '[smappaa/live-canvas-ecg-display](https://github.com/smappaa/live-canvas-ecg-display)（MIT）、[junisan/RadarJS](https://github.com/junisan/RadarJS)（MIT）',
  },
  'treasure-map': {
    readme:
      '自動畫出一座島，拖著放上 15 種地標、虛線路線與打叉的地方，加上海怪、羅盤、燒焦的邊緣；羊皮紙、泡過海水、沾了血三種紙，還能撕成 2～6 片分別存成透明背景的圖，讓玩家一片一片找',
    sources: '（本站原創）',
  },
  'bottle-label': {
    readme:
      '藥局藥水、鍊金藥劑、酒標、毒藥、罐頭五種標籤，貼在六種裝著液體的瓶子上（透明背景），或只印標籤貼在真的瓶子上；可以做舊、撕掉一角、留下水漬，再用手寫的字藏線索',
    sources: '（本站原創）',
  },
  'train-timetable': {
    readme:
      '填車站與行車分鐘數、幾種車多久一班，就排出整條路線：車站看板（翻牌或燈號）、車站時刻表、全線時刻表、運行圖四種圖；寫上誤點與停駛會一起改，還能查「幾點的人最快幾點到得了」，用來做不在場證明',
    attribution: '[seanyih/TrainDiagramMaker](https://github.com/seanyih/TrainDiagramMaker)（MIT）',
  },
  'tier-list': {
    readme:
      '把角色、劇本、怪物拖進 S、A、B、C 的分級表：文字一行一個，圖片一次拖好幾張，級別的名字與顏色自己訂；滑鼠、觸控、鍵盤都能排，匯出圖片與文字版',
    attribution:
      '[joeseesun/hangbang](https://github.com/joeseesun/hangbang)（MIT）、[SuperFola/TierListMaker](https://github.com/SuperFola/TierListMaker)（MIT）',
  },
  'phase-timer': {
    readme:
      '謀殺之謎與跑團的分段倒數：閱讀、搜證、討論、投票一段一段排好，玩家看的大字計時另開視窗，主持人的備忘不會出現在那裡；可以加時、暫停、跳段、自動進下一段，時間到會響；附時程表圖片',
    sources: '（本站原創）',
  },
  'spin-wheel': {
    readme:
      '一行一個選項的輪盤，後面加「*3」就有三倍的機會：三種風格、抽中就拿掉、每一格畫成一樣大不洩漏機率、列出每一格的機會與之前的結果；也能匯出停在指定結果的 GIF，或讓玩家自己轉的 HTML',
    attribution: '[CrazyTim/spin-wheel](https://github.com/CrazyTim/spin-wheel)（MIT）',
  },
  'solo-oracle': {
    readme:
      '單人跑團或臨時沒有靈感時問的神諭：五種可能性回答「是、不是、但是、而且」，緊張程度越高越容易有轉折；開場景時看它照不照計畫走，再加兩個靈感詞、自己的隨機表與筆記，邊問邊記成一份日誌',
    attribution:
      '[WickedCreativeSystems/solo-oracle](https://github.com/WickedCreativeSystems/solo-oracle)（MIT）',
  },
  'hex-flower': {
    readme:
      '十九格排成一朵花的隨機表：擲 2d6 決定往哪個方向走一格，天氣、旅途、城市氣氛會慢慢變化而不是亂跳；天氣、森林旅行、城市氣氛三組範例，每一格的字與顏色都能改，有紀錄，匯出空白的花與現在的位置',
    attribution: '[wmudge/hex-flower](https://github.com/wmudge/hex-flower)（MIT）',
  },
  'scenario-desk': {
    readme:
      '寫劇本、主持時邊讀邊送：頁面分層與流程圖，富文字、注音、表格、圖片，全文搜尋與取代；要唸給玩家的段落做成卡片，按一下就複製到 CCFOLIA 貼上，或用 Webhook 直接送到 Discord，送過的打勾；能匯入 PDF、Word、網頁與文字檔，匯出 CCFOLIA 劇本文字、網頁、PDF 與備份。也能只貼上劇本，選一段就做成場景、探索地點、資料、技能成功等 12 種資訊卡片，複製成固定格式的文字，或整批放進主持台',
    attribution:
      '[CuEdit](https://usuitouge.booth.pm/items/9269233)（うすい；不可重新散布，只參考功能）',
  },
  'book-shelf': {
    readme:
      '規則書、擴充、劇本與小說漫畫的書架：打書名或 ISBN 就知道有沒有買過、買在哪裡，用鏡頭掃條碼一本接一本加，也能一次加整套或貼上試算表；列出系列缺哪幾集、想買的清單、借給誰、買了兩次的；篩選好的書單可以用連結分享（不含價格與備註），匯出書架圖與 CSV',
    attribution: '[書島 BookIsle](https://book-isle.com/)（未授權，只參考功能）',
  },
  'novel-book': {
    readme:
      '貼上小說或跑團紀錄，馬上排成一本書：直書、橫書、上下兩欄，25 開、文庫本、四六判等紙張；注音與讀音、著重號、縱中橫、避頭尾，書名頁、目錄、頁碼、書眉、版權頁、插圖與封面；會列出要改的地方，在書頁上按兩下就跳回原稿；存成向量文字的 PDF（可以加出血）或 PNG',
    attribution: '[ビブリオPDF](https://10to.sub.jp/tool/biblio/)（未授權，只參考功能）',
  },
  'party-bag': {
    readme:
      '隊伍共用的行囊：誰拿著什麼、有幾個、每個人背了多重（太重會標紅），錢幣的種類與幣值自己訂；公費一鍵平分，可以找錢、也可以照手上的錢幣發，零頭算清楚；匯出清單圖片與文字',
    sources: '（本站原創）',
  },
  'slide-puzzle': {
    readme:
      '推開擋路的石塊、木箱或車子，讓關鍵的那一塊從缺口滑出去：自動出題、照最少步數分四種難度，可以限步數、限時；拖著滑或用方向鍵，匯出玩家的 HTML、題目與解答圖',
    sources: '（本站原創）',
  },
  'tile-lights': {
    readme:
      '踩一塊，旁邊的石板跟著亮或暗，全部亮起來門才會開：四種連動、3 × 3 到 7 × 7、可以缺格、限次數、限時，一定有解而且算得出最少幾次；匯出玩家的 HTML、題目與解答圖',
    sources: '（本站原創）',
  },
  'melody-puzzle': {
    readme:
      '用簡單的數字寫下旋律，變成五線譜、簡譜或只有符號的神祕樂譜，附四種音色的音檔；玩家在鍵盤上彈對才看得到線索（原始碼裡也找不到），可以放譜、讓人聽，或什麼都不給',
    sources: '（本站原創）',
  },
  'board-game': {
    readme:
      '擺出西洋棋、象棋、圍棋、將棋的盤面當線索圖：讀寫 FEN／SFEN、圈起某一格、附開局與殘局；也能錄下正確的走法，玩家在網頁上走對、對手自動回應，下完才看得到線索',
    sources: '（本站原創）',
  },
  'secret-letter': {
    readme:
      '一個網頁裝好每位玩家的祕密：各自輸入密碼拆自己的信，別人的打不開，原始碼裡也看不到；密碼一鍵產生，附主持人的密碼表與每個人的信封圖，適合發暗盤、秘匿任務與謀殺之謎的角色本',
    sources: '（本站原創）',
  },
  'balance-puzzle': {
    readme:
      '一堆一模一樣的金幣、寶石、蛋或藥瓶裡有一枚假的，用天平秤幾次把它找出來：3 到 13 枚、比較重、比較輕或不知道，算得出最少要秤幾次，附主持人看的完整秤法；可以設成不能靠運氣',
    sources: '（本站原創）',
  },
  certificate: {
    readme:
      '獎狀、畢業證書、西式證書、契約書與惡魔的契約五種：花邊、關防、火漆、簽名、指印與手印都畫好，文字與紋樣自己改，還能做舊、加摺痕與破邊，當道具或團後發給玩家的紀念都行',
    sources: '（本站原創）',
  },
  'medical-file': {
    readme:
      '病歷、驗屍報告、檢驗報告與藥袋四種文件：人體圖上拖著標出外傷、瘀傷、咬痕，編號對到旁邊的說明；檢驗值超出參考範圍會標紅；蓋上「機密」、做舊，就是查到的線索',
    sources: '（本站原創）',
  },
  'browser-page': {
    readme:
      '做一個網頁的截圖當線索：搜尋結果、凌晨的瀏覽紀錄、百科條目、地方新聞與被刪掉的頁面五種，電腦與手機兩種尺寸、深淺兩色，網址、分頁、時間、電量都能寫，網站是虛構的',
    sources: '（本站原創）',
  },
  'notice-sign': {
    readme:
      '禁止進入、注意落石、往車站的指示牌、木牌、路牌與公告六種：大字、圖示、箭頭自己選，加上鏽、彈孔、歪掉與噴漆的字；透明背景，直接插在 CCFOLIA 的場景裡',
    sources: '（本站原創）',
  },
  'calendar-prop': {
    readme:
      '某年某月的月曆或某一天的日曆紙：1850 到 2099 年星期都對，附農曆、民國、昭和等年號；圈起日期、打叉、劃掉過去的日子、寫上手寫的字，藏「他是哪一天不見的」這種線索',
    sources: '（本站原創）',
  },
  'book-cover': {
    readme:
      '做一本劇本裡的書：皮面古書、小說、學術期刊、童書、雜誌、筆記本六種，有封面、書脊、封底與立體的樣子，可以放自己的圖、做舊；整張展開能印成 PDF 包在真的書上',
    sources: '（本站原創）',
  },
  'sound-board': {
    readme:
      '跑團時一按就響的音效：敲門、門軸、玻璃碎、雷聲、槍聲、怪物低吼、心跳、鐘聲等內建 20 種（程式合成，隨便用），也能放自己的音檔；鍵盤就能觸發，Esc 全部停；可以下載成 MP3 放進 CCFOLIA',
    sources: '（本站原創）',
  },
  'weather-overlay': {
    readme:
      '雨、雷雨、雪、花瓣、落葉、火星、螢火蟲、霧、光塵、泡泡、彩紙、流星 12 種天氣，加上稜鏡碎光、玻璃碎片、鑽石塵、金粉、光斑、星芒、光花瓣 7 種邊緣有彩虹色散的彩光，都是透明、沒有接縫的循環動畫；調多寡、快慢、方向、色散、景深與顏色，也能疊在自己的圖上，匯出 WebP、APNG、GIF、透明的 WebM 或剪影片用的黑底 MP4',
    sources: '（本站原創）',
  },
  'stain-maker': {
    readme:
      '血濺、手印、鞋印、咖啡漬、墨漬、燒焦、彈孔、裂痕、爪痕等 12 種透明素材，按一下換一個形狀、一次存六種變化；也能直接蓋在自己的圖上，拖到位置、調大小，讓線索看起來出過事',
    sources: '（本站原創）',
  },
  'sky-almanac': {
    readme:
      '查某年某月某日某個城市的日出、日落、天黑、月出月落、月相，以及幾點時月亮在哪個方向，寫劇本不會讓滿月出現在新月那天：1850 到 2099 年、內建各地城市或自訂座標，跳到下一個滿月，畫成當晚的天空或整個月的月相圖',
    sources: '[mourner/suncalc](https://github.com/mourner/suncalc)',
    attribution: '[mourner/suncalc](https://github.com/mourner/suncalc)（BSD-2-Clause）',
  },
  'npc-sketch': {
    sources: '（本站原創）',
  },
  'area-marker': {
    sources: '（本站原創）',
  },
  'truth-puzzle': {
    readme:
      '自動出「誰在說謊」的推理題：每個人說一句話，找出誰是騙子，或在有幾個人說謊的情況下找出是誰做的，保證只推得出一個答案；做成口供、酒館、深色三種證詞圖，附解答，也能匯出玩家作答的網頁（原始碼裡找不到答案）',
    sources: '（本站原創）',
  },
  'hole-letter': {
    readme:
      '兩種疊起來才看得到的密信。挖洞的紙板：一封看起來很普通的信，疊上挖了洞的紙板只剩要說的話，可以自己寫信或自動排一片亂字。疊起來的透明片：兩張或三張看起來都是雜點的紙，疊在一起才浮出字或圖案，少一張就什麼都看不出來。都能印出來剪，或匯出讓玩家拖著對的網頁',
    sources: '（本站原創）',
  },
  'potion-puzzle': {
    readme:
      '前人留下幾次失敗的調配紀錄，每次寫著幾樣完全對、幾樣順序不對，推出唯一的配方；煉金、實驗室、調酒三種樣子，材料名稱自己取，匯出玩家的網頁可以真的把材料放進去調',
    sources: '（本站原創）',
  },
  'elevator-panel': {
    readme:
      '做一座電梯的按鈕面板與樓層介紹牌：不鏽鋼、黃銅、老公寓三種，樓層、文字、亮燈自己定，少一層就是不存在的樓層；匯出玩家的網頁可以真的按，門會開、每層看得到不同的景象，照順序按就會到隱藏的樓層（原始碼裡找不到）',
    sources: '（本站原創）',
  },
  'maze-walk': {
    readme:
      '玩家用第一人稱在迷宮裡走的網頁：地下城、樹籬、醫院走廊、太空船四種場景，沿路撿紙條、找鑰匙開門，可以限時；自動產生、每一格都走得到，附主持人的地圖（路線、紙條、鑰匙）與空白地圖',
    sources: '（本站原創）',
  },
  'jug-puzzle': {
    readme:
      '用沒有刻度的容器量出剛好的份量：自動出題（照最少步數分三種難度）或自己寫大小，附步數最少的倒法；陶壺、藥瓶、油桶三種樣子，匯出玩家的網頁可以真的倒',
    sources: '（本站原創）',
  },
  'ledger-prop': {
    readme:
      '讓玩家從一排名字裡找線索的登記簿：圖書館借書卡、旅館登記簿、訪客名單、打卡單、乘客名單五種，一行一筆；同一個名字筆跡一樣，可以劃掉、圈起來、改紅字，加上後來寫上去的話',
    sources: '（本站原創）',
  },
  'rule-notice': {
    readme:
      '做一張越看越不對勁的守則：公司、旅館、學校、手寫字條、看板五種樣子，規則自動編號、可以少一條、劃掉一條、塗黑幾個字、多一條別人用筆加上去的，附印章與指印',
    sources: '（本站原創）',
  },
  'menu-prop': {
    readme:
      '酒館、西餐廳、咖啡店黑板、昭和喫茶店、居酒屋短冊、當鋪價目表六種菜單：分類、價錢、說明一行一樣，推薦打星、賣完劃掉，錢的寫法自己定，可以排成兩三欄，旁邊能有人用筆寫字，店名可以換成昭和招牌的平頭粗線',
    sources: '（本站原創）',
  },
  'mail-prop': {
    readme:
      '寄來的信長什麼樣子：明信片（內建剪影風景或自己的照片）、西式信封、直式紅框信封、電報，正反兩面；郵票、郵戳的地點與日期、退回與查無此人的章、火漆封口都可以改，線索就藏在郵戳裡',
    sources: '（本站原創）',
  },
  'name-card': {
    readme:
      'NPC 遞過來的名片：現代、典雅、日式、黑金、維多利亞五種樣子，一行一個人、整間公司一次做好；背面可以印口號或有人用筆寫字，印成 A4 一頁十張、雙面對得起來',
    sources: '（本站原創）',
  },
  'playing-cards': {
    readme:
      '畫一手撲克牌當線索圖，或直接發牌：手牌照你寫的排、從一副牌隨機發給每個人不重複，算出誰的牌型最大與二十一點的點數；整副 54 張一張一個檔給 CCFOLIA 當牌組，或印成 A4 剪下來用',
    sources: '（本站原創）',
  },
  'scene-backdrop': {
    readme:
      '沒有版權問題的背景圖：山、森林、城市、村莊、海邊、廢墟、沙漠、雪地八種剪影風景，清晨、白天、黃昏、夜晚、血月、陰天六種天色，按一下換一張；同一張風景換時間形狀不變，適合做日夜差分；每一層分開存成透明的圖，放進影片或 CCFOLIA 做出景深',
    sources: '（本站原創）',
  },
  'footprint-trail': {
    readme:
      '在地圖上拖幾個點，腳印就沿著路線自己排好：鞋印、赤腳、狗、熊、鳥、馬、蛇的爬痕、觸手拖痕等 17 種，雪地、泥地、血腳印，可以跛腳、拖著腳、越走越淡；匯出透明的 PNG 疊在 CCFOLIA 的地圖上，或放自己的地圖',
    sources: '（本站原創）',
  },
  'collage-set': {
    readme:
      '用網頁做一整套 CCFOLIA 的場景組：場景（16:9 與橫長）、團務卡、立繪卡、SD 卡與六種會動的判定 cut-in 共用同一組顏色、字型和圖，黑白拼貼、單色和風、螢光城市、深海玻璃、白色 HUD、哥德血紅、古董雕花、粉紅蕾絲、雨夜、星空占星、證物室、漂浮（沒有背景）、墨書拼貼、螢光剪貼、全像薄荷、票券與蕾絲、白底星圖、光碟播放、黃色實驗室、星燭夜會 20 種風格；內建 61 件去背的館藏物品、20 張老照片和 20 種程式畫的景，還有愛心氣球、膠囊、燒瓶、光碟、票券、緞帶這類小物與氣球字、剪貼字，自己的圖也會套上雙色、網點、雕版等質感；每個元素都能拖曳、換樣式、加動態，存成整張、每個元素各一張透明圖、六種判定的動圖或 CCFOLIA 房間 ZIP',
    sources: '（本站原創；內建圖片是大都會藝術博物館、克里夫蘭美術館、NASA 的公有領域收藏）',
  },
  'title-screen': {
    readme:
      '把劇本做成遊戲的樣子：標題選單、讀取進度、結局、遊戲結束四種畫面，視覺小說、奇幻、復古點陣、恐怖、未來五種風格；內建剪影背景或自己的圖，光點、雪、花瓣會飄，存成圖片或會動的 GIF、WebP、APNG',
    sources: '（本站原創）',
  },
  'evidence-cards': {
    readme:
      '線索卡、證物卡、證詞卡：打上標題與內文，選一個主題（81 種：雪山山莊、洋館、哥德、和風、塔羅、賽博…）就有整套花飾，外框、角落、底紋、徽記、標題樣式、風景、質感、飄的東西每一項都能交給主題，也能攤開來比較後自己指定；同一個主題換編號就是另一種搭配，六種方案一次看。內文可以只替幾個字加粗、畫線、換顏色，放照片，做背面，照一張圖配色，一次貼上整批。再把卡片與自己的圖拖到盤面上排好：吸附格線、對齊、平均分布、疊的順序、混合模式。存成圖、整疊正反面的 ZIP、實際大小的 PDF，或 CCFOLIA 的房間 ZIP（每張卡是一個可以翻面的螢幕面板）',
    sources:
      '[Shadowgenic／カード・盤面デザイナー](https://shadowgenic.booth.pm/items/9530512)（只參考功能）',
    attribution:
      '[Shadowgenic／カード・盤面デザイナー](https://shadowgenic.booth.pm/items/9530512)（免費的 Windows 軟體，未採開放授權；只看公開的說明參考功能，沒有下載，主題、花飾、底紋、範例文字與程式都是本站自己做的）',
    inspirationName: 'カード・盤面デザイナー（Shadowgenic）',
  },
  'item-card': {
    readme:
      '把道具、武器、法術、怪物、線索、能力做成一疊卡片：數值、說明、可以打勾的次數格、一句話、圖示或自己的圖，說明太長字會自動縮小；從試算表一次貼上整批，印成 A4 一頁九張附卡背，或一張一個檔',
    sources: '[crobi/rpg-cards](https://github.com/crobi/rpg-cards)',
    attribution:
      '[crobi/rpg-cards](https://github.com/crobi/rpg-cards)（程式 MIT、圖示 CC BY 3.0；只參考功能）',
  },
  divination: {
    readme:
      '角色去問神明、找算命師時按一下就有結果：擲筊（連續三次聖筊會幫忙數）、三枚銅錢起卦的六十四卦（變爻與之後的卦）、盧恩符文一到五顆；附給劇情用的白話意思，也能指定結果，做成圖給玩家看',
    sources: '（本站原創）',
  },
  'time-poll': {
    readme:
      '喬團不用註冊：列出可以的日期與時段，傳一個連結給玩家勾可以、也許、不行，玩家把拿到的一段文字貼回群組，整段貼進來就算出哪天人最齊；可以標「少了他不開團」，畫成熱度表。沒有伺服器，資料只在那段文字裡',
    sources: '（本站原創）',
  },
  'flat-avatar': {
    readme:
      '選零件組成一張沒有線稿的扁平風圓形頭像：大眼睛、網點漸層、貼紙白邊；臉、眼睛、嘴、瀏海、後髮、帽子、獸耳與角、眼鏡與面具、耳環、衣服、翅膀與尾巴、手勢、貼圖加起來三百多種，12 組配色、每個顏色都能改，可以拖曳構圖、放貼圖與自己的圖、隨機抽，存成透明的 PNG 或 SVG',
    sources:
      '[구르미／아스트랄 파티풍 스타트 포인트](https://x.com/cloudy_1126/status/2135300561276727649)（只參考畫風）',
    attribution:
      '[구르미／아스트랄 파티풍 스타트 포인트](https://x.com/cloudy_1126/status/2135300561276727649)（可自由使用、不可重新散布；只參考畫風，圖都是本站自己畫的）',
  },
  henshin: {
    readme:
      '魔法少女的變身與必殺技，角色與顏色設一次兩段都用。變身：象徵發光、剪影轉圈纏上緞帶、由下往上現身，最後定格亮出稱號與名字。必殺技：魔法陣展開、集氣、發射、亮出招式名，光束砲、箭雨、象徵風暴、大爆發、連續斬擊五種。背景可以透明，放立繪或用內建的小人，匯出 WebP、APNG、GIF',
    sources: '（本站原創）',
  },
  'magic-gem': {
    readme:
      '魔法少女的變身寶石：七種形狀、六種外框、四種金屬與 15 種象徵；「混濁」由 0 到 100% 慢慢染黑、裂開，自動做成好幾階的差分圖，連同狀態條複製成 CCFOLIA 棋子；也可以隨機抽一顆，做成 1:1 的頭像（五種背景）',
    sources: '（本站原創）',
  },
  'magical-girl': {
    readme:
      '一鍵產生魔法少女的設定：稱號、代表色、象徵、武器、魔法、變身台詞、必殺技、願望與代價，閃亮、日常、黑暗三種調性；喜歡的欄位留著再抽，一次抽一整隊（顏色與武器不重複、附彼此的關係），做成角色卡與隊伍圖，複製成 CCFOLIA 棋子',
    sources: '（本站原創）',
  },
  'witch-barrier': {
    readme:
      '魔女結界那種拼貼風的異空間：甜點、劇場、花園、鐘塔、書庫、遊樂園、深海、病院、教室、宇宙十種主題，剪紙、花紋紙與塗鴉隨機排出來，每次都不一樣，也可以從 138 種剪紙裡自己挑，每一類元素都能開關，剪紙、塗鴉、紙條、花紋紙都能在畫面上點選拖曳；背景與透明的前景分開編輯、分開匯出，可以像定格動畫一樣抖動，寫上魔女文字，匯出圖片或動圖',
    sources: '（本站原創）',
  },
  'witch-file': {
    readme:
      '魔女（或其他怪異）的介紹卡：從頭、身體、手與裝飾隨機拼出魔女的樣子，或放自己的圖；名字用魔女文字寫，性質、願望、弱點、手下可以一項一項決定公開了沒，沒公開的蓋成魔女文字；三種版面，玩家版與主持人版一起存',
    sources: '（本站原創）',
  },
  'x-banner': {
    readme:
      'X（Twitter）的個人頁面橫幅 2026 年 12 月改成顯示 5:2：放進圖就看得到哪裡會被裁掉，哪裡在手機上會被時間、前鏡頭、返回鍵、右上的按鈕與頭像蓋住。把臉、Logo、標題框起來會說被擋住多少，也能自動移到看得到的地方；手機與電腦的個人頁面預覽可以換自己的頭像與名字。存成 3:1 或 5:2 的上傳用圖、透明的參考線（有字、無字），或手機與電腦的對照圖。',
    sources:
      '[kentax／KTX X Header Preview](https://x.com/kentax/status/2135738550599717293)（只參考做法；尺寸照 [X 設計師公布的版型](https://x.com/alexabraham/status/2133274289201610958)另外量）',
    attribution:
      '[kentax／KTX X Header Preview](https://x.com/kentax/status/2135738550599717293)（未標示授權；沒有下載或讀它的程式，只從貼文的截圖參考「3:1 與 5:2 的參考線、手機與電腦的預覽、匯出」的做法，尺寸照 [X 的設計師公布的版型](https://x.com/alexabraham/status/2133274289201610958)自己量，程式、範例圖與介面都是自己做的）',
  },
  'slash-logo': {
    readme:
      '把標題的字換成向量外框，傾斜、拉寬、修角，再斜斜切開、一部分塗上漸層色，做成動畫片名那種 Logo：14 種樣子、10 種切法、14 組漸層，也能單獨改一個字的大小、切法、顏色，或把筆畫拉長；繁中、日文、韓文、英文都能打，附副標與圖示。存透明 PNG、不用裝字型的 SVG，或登場動畫（GIF、WebP、APNG）。',
    sources:
      '[rnarr_／超ロゴメーカー！](https://cpk-logo-maker.rnarron.workers.dev/)（只參考做法；字形、配色與程式都是自己做的）',
    attribution:
      '[rnarr_／超ロゴメーカー！](https://cpk-logo-maker.rnarron.workers.dev/)（非官方的粉絲工具，未標示授權；只參考「斜切上色的片名 Logo、點字改字」的做法，字形、配色與程式都沒有沿用）',
  },
  'block-title': {
    readme:
      '把劇本名、團名變成一格一格方塊堆成的立體標題：繁中、日文、英文都能打，像素材質、粗描邊、從下面往上看的鏡頭。35 種材質（石磚、黃金、熔岩、冰、符文、血肉、電路板…，也能用自己的圖）、17 種光澤與裝飾（反光、積雪、往下滴、裂縫…），兩端拉長、拱形、扇形、圍成一圈；主標題、副標、小字可以各用不同的材質，加上 390 個像素圖示、自己的圖或一塊板子，也能一格一格改字形。20 個範本，存成透明 PNG（長邊到 8192）、每一段一張的分層 PNG、SVG、會動的 GIF／WebP／APNG／MP4，或 3D 模型 GLB',
    sources: '[Ewan Howell／Minecraft Title Generator](https://mctitlegenerator.com/)（只參考功能）',
    attribution:
      '[Ewan Howell／Minecraft Title Generator](https://mctitlegenerator.com/)（原作保留所有權利；只看過介紹的文章與說明，參考有哪些功能，沒有看它的程式；字形、材質、範本、程式都是本站自己做的）',
  },
  'anime-title': {
    readme:
      '把跑團做成電視動畫：作品標題、每一話的副標、中場卡、下回預告、待續五張，填一次標題、話數與預告就全部做好；魔法少女、暗黑、復古三種風格，換顏色與象徵、放自己的圖，可以整組打包',
    sources: '（本站原創）',
  },
  'anime-fx': {
    readme:
      '平塗、沒有漸層的動畫風特效，背景透明，十類 86 種：角色頭上的情緒符號（怒筋、冷汗、燈泡、呼呼大睡等 18 種）、閃亮、衝擊（打中、漫畫爆炸框、集中線等）、狀態（能力升降、恢復、防護罩、中毒、落雷等 11 種）、適合恐怖劇本的怪異（眼睛、觸手、裂縫、手印等 8 種）、中間會蓋滿畫面的轉場、普普色塊、軟煙、液體，還有 12 種動作配愛心、星星、骰子等 43 種圖案或自己打的字（可以選字型）。最多五個顏色、描邊、貼紙白邊、平塗影子、光暈、抽格，會循環的也可以只播一次；93 個跑團情境點一下就套上，拖曳對準立繪，匯出 WebP、APNG、GIF 或影片剪輯用的連番 PNG',
    sources:
      '[PaRa／アニメ風ハートエフェクト素材](https://hidfx.booth.pm/items/9319943)、[NopiA／アニメ風手書きエフェクト素材集](https://nopia31.booth.pm/items/8912675)、[techmeparty／動く表情エフェクト](https://booth.pm/ja/items/9478760)、[AG Studio／動く感情・漫符](https://booth.pm/ja/items/9039967)、[IrisuWave／PaperPop](https://booth.pm/ja/items/8955696)（只參考動作與畫風）',
    attribution:
      '[PaRa／アニメ風ハートエフェクト素材](https://hidfx.booth.pm/items/9319943)、[NopiA／アニメ風手書きエフェクト素材集[ポップ]](https://nopia31.booth.pm/items/8912675)、[同作者［キラキラ］](https://nopia31.booth.pm/items/9211636)、[techmeparty／動く表情エフェクト](https://booth.pm/ja/items/9478760)、[AG Studio／動く感情・漫符](https://booth.pm/ja/items/9039967)、[IrisuWave／PaperPop](https://booth.pm/ja/items/8955696)（素材不可重新散布；只參考有哪些題材、動作與畫風，圖都是本站自己畫的）',
  },
  'number-fx': {
    readme:
      '一個數字變成另一個數字的 37 種方式：滾動、斬斷、碎成粒子、翻牌、里程表、拉霸、七段顯示器、日曆、電梯、進度條、指針、碼表、骰子、愛心、蠟燭、正字等；可以變一次、一格一格倒數或自己列一串，看得懂千分位、百分比與時間，旁邊寫標題、差多少與結果；20 個跑團情境點一下就套上，匯出透明的 WebP、APNG、GIF',
    sources:
      '[barvian/number-flow](https://github.com/barvian/number-flow)、[inorganik/countUp.js](https://github.com/inorganik/countUp.js)、[pqina/flip](https://github.com/pqina/flip)、[objectivehtml/FlipClock](https://github.com/objectivehtml/FlipClock)',
    attribution:
      '[barvian/number-flow](https://github.com/barvian/number-flow)（MIT）、[inorganik/countUp.js](https://github.com/inorganik/countUp.js)（MIT）、[pqina/flip](https://github.com/pqina/flip)（MIT）、[objectivehtml/FlipClock](https://github.com/objectivehtml/FlipClock)（MIT）',
  },
  'sakuga-fx': {
    readme:
      '像手繪動畫（作畫）的透明特效，每一格都用計算畫出來：爆炸、火焰、水花、閃電、閃光、斬擊、煙、集氣、火柱、光束、龍捲風、地裂、煙火、結冰、帶電、飛濺、奔跑煙塵、集中線、閃亮、魔法陣 20 種，每種 3～5 套固定的演法，或自己組合從哪裡出來 × 怎麼動 × 怎麼結束；抽 8 個候選慢慢挑，最多疊 6 層、12 段現成的演出；6 種場面轉換與 6 種手繪火焰轉場會告訴你第幾格全部蓋住；16 組配色、只用兩色、衝擊格，匯出 WebP、APNG、GIF、連番 PNG 與精靈圖',
    sources: '[852wa／koukaniFX](https://github.com/852wa/koukaniFX)',
    attribution: '[852wa／koukaniFX](https://github.com/852wa/koukaniFX)（Apache-2.0）',
  },
  'skill-fx': {
    readme:
      '立體的技能特效，從哪個角度看都可以：6 份精選、10 招技能、88 種組合、256 個零件，直接用或一個一個疊起來（最多 24 層）。23 種動作（漩渦、爆開、閃電、光束、刀光、光紋、衝擊波、黑洞、火球、煙霧與火焰、冰柱、岩石、碎塊…）、94 種光紋，也能貼自己的圖或自己寫算式；一層接一層、沿路線飛、被風吹、碰到地板彈起來。聲音照每一層的動作自動配好，3 種風格、8 種配法。招式可以試放：按住蓄力、拖曳瞄準、放開發射，看命中、被擋下、打在地上。匯出 WebP、APNG、GIF、連番 PNG、精靈圖、透明 WebM、MP4 與聲音檔',
    sources: '[HarukiExplorer/tsubunova](https://github.com/HarukiExplorer/tsubunova)',
    attribution:
      '[HarukiExplorer/tsubunova](https://github.com/HarukiExplorer/tsubunova)（MIT；音效是 BigSoundBank 的 CC0 錄音）',
  },
  'game-vfx': {
    readme:
      '107 種 3D 遊戲的特效，挑一個就能播：投射物、光束、範圍招式、爆發與斬擊、漩渦、護盾、煙霧、場景物件，還有把整個畫面變成黑白墨線的衝擊格；照屬性篩選、用字找。每一種有自己的設定（顏色、數量、長短…），也能整份換色；從哪個角度看都可以。光束、法陣、護盾、龍捲風可以一直循環，頭尾自動接好；飛行的可以讓鏡頭跟著。背景透明，或放一個顏色、自己的圖。匯出 WebP、APNG、GIF、連番 PNG、精靈圖、透明 WebM 與 MP4',
    sources: '[00GameDevs VFX Library](https://github.com/00vchannel/00GameDevs-VFX-Library)',
    attribution:
      '[00GameDevs VFX Library](https://github.com/00vchannel/00GameDevs-VFX-Library)（MIT）',
  },
  finisher: {
    sources: '（本站原創）',
  },
  'mascot-maker': {
    readme:
      '說要和你簽契約的吉祥物：四種身體、八種耳朵、尾巴、翅膀、花紋、飾品、帽子與毛色自由搭配，九種表情與表情表一次打包，台詞自動加上語尾，複製成帶差分的 CCFOLIA 棋子',
    sources: '（本站原創）',
  },
  'magic-wand': {
    readme:
      '魔法少女的變身道具與它的玩具盒。道具：魔杖、粉餅盒、胸針、手鏡、懷錶五種，換外框、象徵、翅膀與配色，平常與發動兩種樣子，透明圖可以當棋子，也能做成設定卡。玩具包裝：同一件道具直接裝進開窗的盒子或吊卡，寫品名、宣傳字與價格貼紙，還能只剩空的底座，當成道具被拿走的線索',
    sources: '（本站原創）',
  },
  'magic-outfit': {
    readme:
      '魔法少女的服裝設定圖：五種領子、五種袖子、四種上身、五種下身、鞋襪、手套、背飾與頭飾，正面背面並排，附色票、款式與備註；一鍵隨機、隊伍五色的配色圖，附給繪師的文字',
    sources: '（本站原創）',
  },
  'loop-timeline': {
    readme:
      '給會重來好幾次的劇本：每一輪從哪裡開始、走到哪裡、在哪裡和上一輪岔開、怎麼結束、誰還記得，畫成時間線或一輪一圈的懷錶；秘密的事件在玩家版寫成？？？，主持人與玩家兩個版本一起匯出，附文字版',
    sources: '（本站原創）',
  },
  'toy-box': {
    sources: '（本站原創）',
  },
  'prescript-pager': {
    readme:
      '一台會收到指令的呼叫器：嗶一聲，螢幕上的亂碼一個字一個字變成指令，玩家照做後按「完成」或「違背」，記下各幾次；四種機身、四種亂碼、可以限時，想不到寫什麼就抽一則。存成動畫（GIF／WebP／APNG）放進 CCFOLIA，或匯出玩家真的能按的 HTML',
    attribution:
      '[Kritzkingvoid/Prescripts](https://github.com/Kritzkingvoid/Prescripts)（未授權；只參考功能，指令、圖與聲音本站自己做）',
  },
  'coin-clash': {
    readme:
      '兩種拼點規則，名字、立繪與顏色設一次。硬幣拼點：填基礎威力、硬幣威力、數量與理智，算出精確的勝率、剩幾枚硬幣與平均傷害，硬幣一枚一枚翻的動畫可以存成 GIF，技能可以從技能卡產生器帶過來。戰鬥書頁：一張書頁最多 5 顆骰子，兩張一顆對一顆，算出誰打出的傷害多、平均傷害與震退，再播一段逐骰拼點的動畫',
    attribution:
      '[SyxP/LimComClashCalc](https://github.com/SyxP/LimComClashCalc)（MIT）、[dhnam/limbusclashcalc_web](https://github.com/dhnam/limbusclashcalc_web)（程式 Unlicense；圖不沿用）',
  },
  'anomaly-file': {
    readme:
      '收容機構的怪物檔案：編號、五級危險程度、外觀、處置方式與觀察紀錄，每一段設第幾階才看得到，還沒解開的塗黑；玩家調查到了就輸入密碼解開下一階（內容真的加密，看原始碼也看不到），也能一階一張圖發下去',
    sources: '（本站原創）',
  },
  'branch-map': {
    readme:
      '自動長出一層一層分岔的節點圖：戰鬥、強敵、事件、商店、休息、寶物、頭目的比例自己調，每一種都能放自己的清單；玩家選路往前走，走到了才知道前面是什麼，走過的路會留下。匯出玩家看的圖、主持人的完整圖、給玩家點的 HTML 與文字清單',
    sources: '（本站原創）',
  },
  'limbus-sheet': {
    readme:
      'LimbusTRPG（同人規則）的角色卡：人格、HP、SAN、速度、三種抗性、精神、被動、戰術 0～4、五個等級的 E.G.O、物品；一鍵複製成 CCFOLIA 棋子（HP／SAN 是狀態，速度和威力骰自動變成聊天面板的指令），也能存成角色卡圖片。規則與角色資料要自己照規則書填',
    attribution:
      '[RoRoCrate/Limbus-TRPG-Sheet](https://github.com/RoRoCrate/Limbus-TRPG-Sheet)（未授權；只參考欄位，不附資料）',
  },
  'limbus-mirror': {
    readme:
      '查《Limbus Company》（邊獄公司）鏡像迷宮：486 個 E.G.O 飾品的三級效果、價格、從哪裡拿、能合成什麼；132 個主題卡包出現在哪幾層、限定飾品、頭目的弱點與抗性；一百多個事件每個選項的判定目標值、加成、成功與失敗的結果；61 種合成配方與合成點數計算；星之恩惠與苦難。說明裡的名字可以一路點下去，中、英、日、韓名稱都找得到。「我的計畫」記想要的飾品，列出還缺的材料，選每一層的卡包時把拿得到最多的排前面，可以複製成文字。文字是繁體中文，不含遊戲的圖',
    sources:
      '[Kareido_if／鏡ダンジョン攻略サイト](https://x.com/Kareido_if/status/2136733961510596703)（只參考功能）、[tool-jx3/limbus-translate](https://github.com/tool-jx3/limbus-translate)（譯文，CC BY-NC-SA 4.0）',
    attribution:
      '[Kareido_if／鏡ダンジョン攻略サイト](https://x.com/Kareido_if/status/2136733961510596703)（只看了介紹的貼文，參考有哪些功能）、[tool-jx3/limbus-translate](https://github.com/tool-jx3/limbus-translate)（繁中譯文，CC BY-NC-SA 4.0，本工具的資料繼承同一授權）',
  },
  'gacha-pull': {
    readme:
      '把道具、怪物、角色放進抽取池，分成四級，單抽或十連做成一張一張翻開的動畫（鐵門、隧道、流星三種開場）；機率、比重與兩道保底自己調，算得出抽到想要的那一個平均要幾抽。匯出動畫、結果圖、機率表、文字紀錄，與玩家自己抽的 HTML（可以限制次數）',
    attribution:
      '[Jongmin-Lee-DEV/limbus-pity-calculator](https://github.com/Jongmin-Lee-DEV/limbus-pity-calculator)（MIT；只參考機率的算法）',
  },
  'event-choice': {
    sources: '（本站原創）',
  },
  'work-shift': {
    readme:
      '對收容中的怪物選四種作業之一，一格一格判定成功與失敗，失敗會受傷，成功的格數決定良好、普通或惡劣，計數器降到 0 就暴走；成功率、傷害、計數器都能改，附精確的機率表。匯出作業的動畫、結果圖、紀錄，與玩家自己值班的 HTML',
    sources: '（本站原創）',
  },
  'combat-page': {
    sources: '（本站原創）',
  },
  'status-stacks': {
    readme:
      '有「強度」和「次數」兩個數字的狀態（燒傷、流血、破裂…八種，可以全部換掉）：設定什麼時候發作、扣體力或理智、發作之後怎麼減少，帶團時按出手、被打中、回合結束就自動結算並寫紀錄。匯出場上的總表、狀態一覽，與每種狀態的透明圖示',
    sources: '（本站原創）',
  },
  'skill-chain': {
    readme:
      '每個隊員三招，照張數放進自己的牌堆，每回合兩招選一招或防守；全隊照順序排成一串，自動算出同屬性的共鳴與連續共鳴，也能自動排出最長的。出過的招變成資源，夠了就能放大招。直接點圖上的技能就能選，匯出這回合與資源的圖、文字',
    sources: '（本站原創）',
  },
  'chart-maker': {
    readme:
      '填數字就長出會動的圖表：直條、橫條、長條競賽、折線、面積、直條＋折線、圓餅、雷達、環狀、方格、區塊、前後對照、熱度 13 種；新聞畫面、開票結果、機密檔案、監控螢幕、黑板等 10 種風格，可以把一列特別標出來、加警戒線；先播公開的數字，過幾秒變成真正的數字；從試算表貼上，13 個跑團範例；匯出 GIF、WebP、APNG 與停住的圖（SVG、PNG）',
    attribution:
      '[legions-developer/evilcharts](https://github.com/legions-developer/evilcharts)（MIT）、[kuratlielia/uiarc](https://github.com/kuratlielia/uiarc)（MIT）',
  },
  'pixel-moves': {
    readme:
      '按鈕、清單、開關用像素畫的必殺技完成自己的工作：破壞光束、打雷、日光束、結界、異常狀態、劇毒、暗爪、鋼鐵拳套、吸取、念力、衝浪、挖洞、幽靈按鈕、替身 14 招，每招都有兩三個跑團範例，字、清單、數值與訊息列都能改，深色、淺色或透明背景；存成 GIF、WebP、APNG 貼進聊天室，或匯出玩家真的能按、有八位元音效的 HTML',
    attribution:
      '[finktheartist/moveset-ui](https://github.com/finktheartist/moveset-ui)（MIT；授權全文在 `UPSTREAM_LICENSE`）',
  },
  'game-feel': {
    readme:
      '做遊戲的技巧，玩過就懂：上下兩格收到同樣的操作，上面沒做、下面有做。操作與跳躍、打擊感、鏡頭、動作與動態、光與粒子、敵人與 AI、機率與節奏、時間與碰撞、介面與提示共 59 個對照示範，加上兩個可以自由調手感的試玩場（輕快的平台、穿盔甲的騎士、飄飄的月球…）；每個都能調數字、放慢、一格一格看，有說明、常見的錯與虛擬碼，也可以從「跳起來輕飄飄」這種感覺找到先試哪一招；依引擎（Unity、Godot、Unreal、網頁、RPG Maker）複製成給 AI 的指令，每天五題小測驗；存成 GIF、WebP、APNG，或匯出別人打開就能玩的 HTML',
    attribution:
      '[gamedev-superpowers/gamedev-superpowers](https://github.com/gamedev-superpowers/gamedev-superpowers)（MIT；授權全文在 `UPSTREAM_LICENSE`）',
  },
  'cursor-maker': {
    readme:
      '像素小人的整套滑鼠游標：28 個範例角色，髮型、帽子、獸耳、衣服等 140 多種零件、8 種顏色都能換，也可以放自己的圖自動變成像素；17 個游標各自換道具（74 種）、表情、姿勢與旁邊的小符號，10 種「一整組的安排」一次換好；箭頭 16 種、手指、忙碌圖示、縮放箭頭與質感另外選。可以在網頁上試用，匯出 Windows 的 `.ani`／`.cur`（附 `install.inf`）、網頁用的 CSS、Linux 游標主題、PNG，與排成一張的展示圖',
    sources:
      '[morae（@moraenise）的像素滑鼠游標](https://x.com/moraenise/status/2135705396212084882)（只參考「小人配符號的一整組」這個形式）',
    attribution:
      '[morae（@moraenise）的像素滑鼠游標](https://x.com/moraenise/status/2135705396212084882)（二次創作的免費素材，禁止擅自散布與分享；沒有下載也沒有收錄它的檔案，只參考「小人配符號的一整組」這個形式，角色、零件與符號都是本站自己畫的）',
  },
  'chibi-sticker': {
    readme:
      '粗黑輪廓線、平塗、大圓眼的 Q 版角色：從瀏海、後髮、帽子、獸耳與角、眼鏡、衣服、翅膀等兩百多種零件拼出自己的角色（14 組配色、每個顏色都能改，也可以隨機抽），再一次做一整組表情貼圖：45 張範本（含大成功、大失敗、理智檢定、撕卡這些跑團常用的），眼睛、嘴巴、27 種手勢、台詞、汗與愛心等小東西都能換、能拖曳，還有 10 種動作。存成 PNG、SVG、GIF／WebP／APNG、整組一覽圖、CCFOLIA 差分用的 ZIP，或 Discord 貼圖大小的打包',
    sources:
      '[Zzul（@Zzul0714）的 Q 版貼圖](https://x.com/Zzul0714/status/2135391435394568476)（只參考畫風）',
    attribution:
      '[Zzul（@Zzul0714）的 Q 版貼圖](https://x.com/Zzul0714/status/2135391435394568476)（作者的二次創作圖，未授權；只參考粗線平塗的畫風，角色與零件都是本站自己畫的）',
  },
  'typing-pet': {
    readme:
      '跟著打字的桌面小角色：和 Q 版貼圖同一套零件拼一個人、28 種小動物（貓、寶箱怪、二十面骰、克蘇魯…），或放自己的立繪與差分；桌子 15 種、鍵盤到大釜 21 種、擺設 28 種、整套桌面 24 組。平常、左手、右手之外最多 20 個按鍵反應（49 個範本：Enter 拍桌、Esc 躲起來、大成功、理智歸零…），姿勢、表情、28 種特效、台詞都能換，在頁面上打字就能試。存成 Typing Pet 用的圖包（PNG／APNG）、單一檔案的網頁版，或配合 OBS 的 input-overlay 外掛、在任何視窗打字都會動的 OBS 版',
    sources:
      '[Typing Pet](https://github.com/swoonqx/TypingPet)（只照公開的說明做它能用的圖，沒有用它的程式與圖）',
    attribution:
      '[Typing Pet](https://github.com/swoonqx/TypingPet)（swoonqx；沒有標示授權，只照公開的說明做它能用的圖，程式與圖都是本站自己做的）',
  },
  cinemagraph: {
    readme:
      '圈出插圖或照片裡的幾個地方讓它們動，其他地方和原圖一模一樣：窗外的雨與玻璃上的水滴、雪和花瓣、熱氣、水面、流動的雲、搖擺的頭髮與樹枝、呼吸、爐火與蠟燭、霓虹燈、星星、眨眼（可以幫忙畫閉眼），電視和手機的畫面可以放自己的影片。範圍用拖的圈，可以再補上、擦掉，或只挑暗的、亮的、某個顏色的地方；每一種都能調快慢、大小、顏色，頭尾一定接得起來。存成 WebP、GIF、APNG、MP4。沒有圖時有四張範例可以先玩',
    sources:
      '[shironagasu_ai／插圖做成循環動圖的文章](https://x.com/shironagasu_ai/status/2105793357452829056)（只參考做法）',
    attribution:
      '[shironagasu_ai／插圖做成循環動圖的文章](https://x.com/shironagasu_ai/status/2105793357452829056)（未標示授權；只參考「用遮罩決定哪裡會動、其他地方留原圖、每一種動作都是整數圈」的做法，沒有使用文章的圖、影片與文字，程式與四張範例圖都是自己做的）',
  },
  'video-check': {
    readme:
      '影片（AI 做的漫畫動畫、短片、CCFOLIA 的切入）交出去之前檢查一遍：整支影片一格一格看過去，自動切出每個鏡頭並排好開頭、中間、結尾，挑出可疑的地方（黑畫面、全白、一閃而過的格、停住、重複與跳掉的格、同一個鏡頭裡忽然跳動、強烈閃光、太短的鏡頭、曝光過度、顏色忽然變、黑邊、循環接不起來、無聲、爆音、只有一邊有聲音、太小聲），對照要交的規格與檔名；32 項自己寫的檢查表可以增減，臉像不像這種要用眼睛看的就把設定圖和每個鏡頭排在一起；要改的地方記下時間、圈起來，匯出文字、CSV、字幕檔與 A4 報告；新的一版放進來，上次要改的還在。影片只在瀏覽器裡看',
    sources:
      '[rillvela／AI 漫畫動畫交件前檢查表的貼文](https://x.com/rillvela/status/2135729728019460104)（只參考「交件前照表檢查」這個題目）',
    attribution:
      '[rillvela／AI 漫畫動畫交件前檢查表的貼文](https://x.com/rillvela/status/2135729728019460104)（檢查表禁止再散布；只參考「影片交件前照表檢查」這個題目，沒有下載、沒有使用檢查表的檔案與文字，檢查項目、分類與程式都是本站自己寫的）',
  },
  'holo-popup': {
    readme:
      '像全像投影一樣彈出來的科幻面板：直接打字做（小標、標題、一行一筆的資料、重點與警告、按鈕），12 種外框、7 種花紋、12 種會照顏色畫的儀表圖（雷達、指紋、心電圖、DNA、等高線、城市…），或一次放很多張自己做好的圖（透明的邊自動裁掉、光貼著輪廓）。10 種打開方式（一條光上下展開、左右拉開、四角拉開、方格拼出來、百葉窗、由下往上投影、訊號不良…），紅藍錯位、雜訊、掃描線、速度都能調；字可以一行一行打出來，停住時光掃過或忽明忽暗，最後留著、收回去或像關掉螢幕。16 種外觀範本只換樣子不動內容，11 種現成的內容（秘密 HO、任務簡報、系統警告、身分檔案、來電…）。存成 WebP、APNG、GIF，整批打包自動壓到 CCFOLIA 的面板 5 MB 或切入 1 MB，切入附一樣長的無聲 MP3，也有只追加螢幕面板或切入的房間 ZIP',
    sources:
      '[쏘랑（nyacha75）／SF 팝업 핸드아웃 생성기](https://nyacha75.github.io/SF_popup/)（只參考功能）',
    attribution:
      '[쏘랑（nyacha75）／SF 팝업 핸드아웃 생성기](https://nyacha75.github.io/SF_popup/)（未標示授權；只參考功能，程式、外框、儀表圖、特效與範例文字都是本站自己做的）',
  },
  'focus-zoom': {
    readme:
      '集中線放大動畫：放一張圖，點一下臉或眼睛，畫面就咚、咚、咚地拉近，加上漫畫的集中線和大字。拉近 1～6 下、慢慢逼近或不拉近，咚一下、彈幾下、直接跳，可以歪頭、震動、閃白、負片、最後一下變黑白；集中線七種（細線、一束一束、粗尖刺、塗滿尖牙、短針、放射光束、左右流線），顏色、粗細、中間留多大都能調，去背的圖還能把線畫在後面；字可以直書、最後一下才砸下來，或一下換一行。大失敗、大成功、兇手就是你、理智斷線等 12 個現成的效果，縮圖就是自己的圖。存成 GIF、WebP、APNG，或帶著咚、碰、咻咚音效的 MP4 與透明 WebM',
    sources: '[れとるときゃりー／集中線ズームメーカー](https://asonde.me/zoom/)（只參考功能）',
    attribution:
      '[れとるときゃりー／集中線ズームメーカー](https://asonde.me/zoom/)（未標示授權；只參考功能，程式、集中線的畫法、聲音、示範的圖都是本站自己做的）',
  },
  'image-motion': {
    readme:
      '一張去背的圖（道具、立繪、標誌）做成透明的動圖：25 種動作（漂浮、鐘擺、硬幣翻轉、卡片翻面、心跳、隨風搖曳…）與 49 種效果（反光、發光、火焰、氣場、全像投影、錄影帶、熱浪、閃電、愛心、花瓣…）可以疊好幾個、各自調幅度、次數與用在哪一段，也能在小地圖上拉出自己的移動路線；登場 55 種、退場 54 種（從火中出現、化成沙、被斬開、結冰、變成花瓣散掉…），加上文字、背面的圖、背景與 34 個現成的組合，自己調的也能存起來；循環一定接得起來，畫面自動留邊，匯出 APNG、WebP、GIF，可以自動壓到 1 MB、5 MB 以下',
    sources:
      '[みさき／Float 画像APNGメーカー](https://float.tamaomisaki.workers.dev/)（只參考功能）',
    attribution:
      '[みさき／Float 画像APNGメーカー](https://float.tamaomisaki.workers.dev/)（作者保留權利；只從操作畫面參考功能，程式與圖都是本站自己做的）',
  },
  'letter-desk': {
    readme:
      '在 14 種會動的風景前面用打字機寫信（雪夜的郵筒、流星、極光、壁爐、雨窗、燈塔、血月廢墟、海底…，也能放自己的圖）：每打一個字都有打字聲，快到行尾會響鈴，寫錯的字打叉留在紙上，也有紅色色帶；換信紙、花飾、信封、內裡與封蠟，正反兩面，12 封範本與 24 個寫信題目。封起來以後把連結傳給對方（內容只在網址裡，不會上傳），對方點開封蠟、信自己打出來，還能寫回信；也有離線的玩家 HTML、拆信與打字的動圖、信紙和信封的圖',
    sources:
      '[Anirudh Pareek／Letterfield](https://letterfield.site)（只參考功能，背景、圖案、聲音自己做）',
    attribution:
      '[Anirudh Pareek／Letterfield](https://letterfield.site)（未授權；只參考功能，背景、圖案、聲音、範例都是本站自己做的）',
  },
  'mineral-garden': {
    readme:
      '種下 8 種種子的其中一種，一天餵一種養分，七天長出一顆立體的礦石：66 種（現實的礦物與奇幻的）、26 種晶形、12 種裡面的東西，光會真的穿過晶體折射；可以自己調形狀、顏色、發光、岩石、場景與燈光（含紫外線）。存成透明圖、轉一圈或慢慢長大的動圖、道具卡、GLB／STL，或給玩家自己種的單檔 HTML（可以放 GM 自訂的礦石與說明）',
    attribution:
      '[Hami／宝石の種（Crystal Garden）](https://crystal-garden.thrivingreindeer8.chatgpt.site)（未授權；只參考玩法，程式、模型、礦石的外觀與說明都是本站自己做的）',
  },
  'parfait-maker': {
    readme:
      '調一杯立體的芭菲：14 種杯子（含聖杯、燒瓶、燒杯），17 種夾層由下往上疊，裡面可以封骰子、金魚、眼珠；119 種配料（冰淇淋、水果、餅乾、八種骰子、墓碑、史萊姆、觸手、藥水…）點了就放好，也能在畫面上拖曳，巧克力可以自己畫、餅乾可以印圖。26 份現成菜單，或照角色的顏色和感覺調一杯，也能把聊天 AI 寫的配方貼回來。八種光線、桌面與背景；存成透明圖、圖解／菜單／手寫信／夜色／道具卡五種圖卡、轉動或一層一層疊起來的動畫、展示架與 GLB',
    attribution:
      '[lokilily／芭菲 Parfait for Two](https://github.com/lokilily/parfait-for-two)（程式 PolyForm Noncommercial 1.0.0、文字與美術 CC BY-NC 4.0，都限制商業使用；只參考玩法，沒有讀它的程式碼，也沒有使用它的模型、圖片與文字；形狀、材質、菜單與介面都是本站自己做的）',
  },
  'glass-light': {
    readme:
      '玻璃杯瓶、藥水和飲料的立體場景：光線真的照著玻璃的形狀彎折，在桌上留下有顏色的影子和亮亮的光紋。55 種杯瓶與寶石（酒杯、藥水瓶、骷髏瓶、水晶球、三稜鏡…）、51 種玻璃與金屬、8 種雕花、62 種飲料與藥水（三層顏色、混濁、發光、氣泡、泡沫、亮粉），裡面可以放冰塊、檸檬、眼珠、鑰匙等 30 種東西；十種標籤可以改字、換圖案或放自己的圖，做成貼紙、蝕刻或燙金。21 種桌面、16 種背景、10 種光、窗格與樹葉的影子，一次最多擺 8 個，在畫面上直接拖。22 個範本，存成 PNG（可以透明，也可以連影子和光紋一起留著）、JPEG、會動的 WebP／GIF／APNG 與 MP4',
    attribution:
      '[Voyde Procedural／PrismForge](https://x.com/i/status/2135924127206944952)（付費的 Blender 外掛；只看過介紹的貼文與示範影片，參考「玻璃、飲料、光紋做成一套」這個想法，沒有它的程式與檔案；畫法、形狀、材質、範本都是本站自己做的）',
  },
  'birthstone-roll': {
    readme:
      '寶石從畫面外滾進來、停好、浮起來慢慢轉，光穿過每一個切面落在底下的紙上。47 種寶石（日本與美國的誕生石、星光藍寶、蛋白石、賢者之石、魔力結晶…）、26 種切工（含六種骰子）、12 種登場方式（慌慌張張、半夢半醒、先探個頭、從天而降…），翻滾是真的照形狀算出來的，按一下就換一次滾法；37 種畫好的紙或自己的圖、8 種光、可以加名字（橫書、直書）。一次最多 12 顆，在畫面上直接拖。25 個範本，存成動態 WebP／GIF／APNG／MP4、透明的 WebM 與 PNG（可以連影子和光斑一起留著）、頭尾接得起來的循環，或連動作一起的 GLB',
    attribution:
      '[Ning Everhart／拾光石 Tumblelight](https://github.com/Ning-Everhart/Tumblelight)（美術與動畫 CC BY-NC 4.0，程式另有非商用許可；只參考「誕生石滾進來、自轉、光落在紙上」這個想法，沒有使用它的模型、動作資料、紙樣與程式；寶石的形狀、物理、畫法、紙和範本都是本站自己做的）',
  },
  'cute-frame': {
    readme:
      '少女風的透明相框：26 個範本（緞帶、愛心、蕾絲、櫻花、玫瑰、珍珠、羽翼、寶石、地雷系、黑玫瑰、貓咪…），角落 9 種、邊線 17 種、26 種圖案、底紙與 15 組配色自由搭配；9:16、4:5、3:4、1:1、16:9、4:3 或自訂尺寸，裝飾不會被拉長，六種尺寸可以一次打包；也能放照片、立繪直接套好，下面加一行字',
    sources:
      '[Kawaii Deco LAB／透過PNGフレーム素材](https://photorom.booth.pm/items/9172675)（只參考題材，圖案自己畫）',
    attribution:
      '[Kawaii Deco LAB／透過PNGフレーム素材](https://photorom.booth.pm/items/9172675)（可商用、不可重新散布；只參考題材與尺寸，圖案都是本站自己畫的）',
  },
  'crayon-art': {
    readme:
      '蠟筆線加水彩的可愛插圖：20 張範本、45 隻現成的角色，身體、耳朵、花紋、頭髮、帽子、表情、衣服、手上拿的各自能換，63 種小物、43 種小塗鴉、手寫感的文字，在圖上直接拖曳擺放；也能用同樣質感的筆（蠟筆、圈起來塗色、水彩、腮紅、白粉筆）自己畫；背景、毛邊框、散落的小塗鴉、貼紙白邊都能調，可以輸出透明的圖、每個東西各一張，或線條輕輕抖動的 GIF、APNG、WebP',
    sources:
      '[てまりまろ／聖誕倒數插圖](https://x.com/temariame14/status/2135503152338059441)（只參考蠟筆與水彩的畫法，圖都是自己畫的）',
    attribution:
      '[てまりまろ／聖誕倒數插圖](https://x.com/temariame14/status/2135503152338059441)（作者禁止使用、加工、轉載與 AI 學習；只參考蠟筆線與水彩的畫法，圖沒有收進本站，所有零件都是本站自己畫的）',
  },
  'hand-drawn': {
    readme:
      '手繪筆觸的透明素材：188 種圖案（花、葉、樂器、緞帶、星月與魔法、點心、古董、生物、怪異、和風、筆刷記號），水彩、色鉛筆、炭筆、墨線、平塗、剪影、霓虹燈七種筆觸，14 組配色；把花組成花束、花圈、角落、花串、拱門等 9 種排法；九種版面（入場券、唱片房規卡、播放列、數字棋、郵票、圓章標籤、立繪框、網格底板、房間樣板）；整類圖案、全部配色、數字 1～12 一次打包，也能存成手繪抖動的 GIF、WebP、APNG，房間樣板可以存成 CCFOLIA 房間 ZIP',
    sources:
      '[愛のむきだし／花に音色](https://kodamasa.booth.pm/items/9429629)（只參考題材與種類，圖案自己畫）',
    attribution:
      '[愛のむきだし／花に音色](https://kodamasa.booth.pm/items/9429629)（不可當成素材再散布；只參考題材與種類，圖案、版面都是本站自己畫的）',
  },
  'icon-ring': {
    readme:
      '把收到的頭像外框（直播的回禮、委託的外框、活動配布）套在自己的頭像上：拖曳、滾輪與兩指縮放、旋轉、翻面；中間是白底這類單色的外框會自動挖空，頭像照量到的洞自動裁圓。沒有外框圖時用站內的：28 個範本、21 種環（珍珠、蕾絲、荊棘、鎖鏈、魔法陣、鐘面、齒輪、霓虹…）、60 多種圖案、8 種排法、18 組配色，可以加名字、隨機配一個。一次放 12 張頭像，整團一起套好打包；400～2048 px、圓形或正方形，也能只存外框',
    sources:
      '[アイコンリングメーカー（灯ノ影シグレ）](https://tools.hinokage-shigure.com/icon-ring/)（只參考功能）',
    attribution:
      '[アイコンリングメーカー（灯ノ影シグレ）](https://tools.hinokage-shigure.com/icon-ring/)（未標示授權；只參考功能，程式、外框、圖案與說明都是本站自己做的）',
  },
  'chara-totem': {
    readme:
      '幾何圖騰風格的角色徽記：線一樣粗、只用四種顏色，像現代的標誌也像徽章。側臉或正面，選眼睛、瀏海、後面的頭髮、挑染、頭上與臉上的東西、衣服、武器與物品、身體周圍的能力、人物後面的圓環、底部的紋樣（圖案或一個字）；20 個範例角色、24 組配色，隨機抽的時候可以鎖住想留的部分；直式海報、角色卡、方形、圓形徽章四種尺寸，底可以是單色、貼紙白邊或透明；存成 PNG、JPEG、WebP、SVG，留下來的整組打包；附照現在的樣子寫好的畫圖 AI 提示詞',
    sources: '[VoxCat／符号化角色几何主义](https://x.com/VoxcatAI/status/2136474689996472378)（只參考畫風，零件自己畫）',
    attribution:
      '[VoxCat／符号化角色几何主义](https://x.com/VoxcatAI/status/2136474689996472378)（貼文沒有寫授權；只參考「同樣粗的線加平塗色塊、少數幾種顏色」的畫風，零件、範例角色、配色與提示詞都是本站自己做的）',
  },
  'y2k-kit': {
    readme:
      '千禧年（Y2K）風格的透明裝飾素材：208 種圖案（閃光、星星、流星、軌道、月亮、地球與網格、液態、花、尖刺刺青、愛心與蝴蝶、箭頭符號、分隔線、科技介面、千禧小物、跑團小物），全部本站自己畫；7 種可以拉滑桿自己調的形狀，能拉長、傾斜、排成一圈；14 種質感（鉻金屬、果凍、發光、立體、空心、一圈一圈、網點、橫條、錯位、像素等）與 18 種現成風格；九種版面（標題、海報、立繪框、角色名牌、圓形棋子框、光碟貼、分隔線、素材表、無縫底紋）；存成 PNG、SVG，或流光、一閃一閃、轉圈的 GIF、WebP、APNG，整類、全部、每種質感都能一次打包',
    sources:
      '[4EYEKIDZ／FREE Y2K ASSET PACK](https://4eyekidz.gumroad.com/l/erzoz)（只參考題材與種類，圖案自己畫）',
    attribution:
      '[4EYEKIDZ／FREE Y2K ASSET PACK](https://4eyekidz.gumroad.com/l/erzoz)（可商用，但不可重新散布；只參考題材與種類，圖案、質感、版面都是本站自己做的）',
  },
  'pixel-icon': {
    readme:
      '390 個可愛的 28 × 28 像素圖示：點心、小動物、花、玩具、冒險道具、調查線索、狀態、骰子與牌、怪物、人物、地點、天氣與節日等 13 類，全部本站自己畫；14 組配色，也能只換一個圖示的顏色；白邊、影子、底板、數字角標、9 種動作；可以改每一格、從空白開始畫（自動加外框與明暗）、把圖片變成圖示，或用附的提示詞請 AI 畫再貼回來；排成物品欄、圖鑑卡、連續花紋，存成 PNG、SVG、GIF，整類或全部打包成 ZIP',
    sources:
      '[Sugar Pixel（intobrand）](https://intobrand.design/icons/sugar-pixel)（只參考 28 格、深色外框、三階明暗的畫風，圖示自己畫）',
    attribution:
      '[Sugar Pixel（intobrand）](https://intobrand.design/icons/sugar-pixel)（可以商用，但不可把整組圖示放進別的素材庫；只參考畫風，圖示都是本站自己畫的）',
  },
  'spot-color': {
    readme:
      '把立繪或照片變成限定色加大片留白的插圖：亮的地方留白、暗的地方只剩幾個顏色，頭髮和衣服填上花紋，邊緣化成筆觸慢慢消失；再疊上 18 種可以拖曳的裝飾（垂直線、散落方塊、線框、大色塊、粗筆刷、線稿花與蝶、網點、碎片、流下的顏料、文字、館藏圖…），16 個範本、22 組配色、20 種花紋、隨機擺一套；可以存透明圖、分層 PSD，一次存每種配色或每種尺寸；內建 6 位本站畫的人與 7 座雕像可以先試',
    sources:
      '[鮭まゆ／イラスト「Magic」](https://x.com/syakemayusan/status/2135703863407910946)（只參考「限定色＋大片留白＋幾何裝飾」的一般做法）',
    attribution:
      '[鮭まゆ／イラスト「Magic」](https://x.com/syakemayusan/status/2135703863407910946)（一張插圖，不是工具；沒有標示授權，圖沒有收進本站，也沒有照著描，程式、裝飾與內建的人都是本站自己做的）',
  },
  'toile-maker': {
    readme:
      '復古印花布的桌布：193 張十八、十九世紀的銅版畫與木刻（風景、畫框、花束、動物、鳥、奇獸、枝葉）自動排成接得起來的花紋，田園散點、鏡框、直條花綵、對稱渦卷、大馬士革、菱格、滿地花 7 種排法，葉藤、荊棘、緞帶等 5 種藤蔓，亞麻、緞面、絲絨、灰泥等 7 種質感；上面放有顏色的主角（18 種配色）與 12 種金屬星星，自己的立繪可以變成刻線印進花紋；20 個範本，手機、平板、電腦、CCFOLIA、卡背、A4 尺寸，可以看鎖定畫面、存成無縫拼貼',
    sources:
      '[Nythis／Vintage Folklore](https://x.com/Nythis110929/status/2135714542521090134)（只參考風格；花紋用公有領域的版畫）',
    attribution:
      '[Nythis／Vintage Folklore](https://x.com/Nythis110929/status/2135714542521090134)（未標示授權；只參考風格，圖沒有收錄也沒有照著描）',
  },
  'map-fx': {
    readme:
      '在地圖或平面圖上畫區域放大、移動路線與地點、房間遮罩：路線一路畫過去、迷霧散開、房間出現，匯出 PNG、APNG、影片，或給 CCFOLIA 自由探索用的每個房間一張遮罩 PNG；進階 3D 把平面圖變成線框立體空間，鏡頭沿路線走過去並存成影片',
    attribution:
      '[KIIN／マップ・見取り図 演出スタジオ](https://map-stage.pages.dev/)（BOOTH 販售的付費工具，條款禁止再散布程式與工具固有的意匠，視同未授權）',
  },
  'handout-maker': {
    readme:
      '做線索 handout：報紙剪報、通緝令、便條、便利貼、拍立得、系統視窗、遊戲的系統通知、終端機、手機簡訊、電子郵件、古文書・手記，部分文字塗黑、狀態印章、紙張質感、附圖濾鏡；證據資料的演出：發現時／UV・魯米諾／解讀後三種狀態與左右比較、可以拖曳旋轉的證據小物（塗黑條、紅圈、印章、便利貼、血跡、擦掉的血跡、隱形墨水、UV 魔法陣…）、紙張老化、直書（古文書、報紙三段）、簡訊的損壞與收回、撕碎與碎紙機拼圖（VTT 用的透明碎片 ZIP）、現場桌面，匯出 PNG、證據包 ZIP（含 GM 用文字）或直接複製貼到 CCFOLIA',
    sources:
      '[KKumuu/trpgforkk](https://github.com/KKumuu/trpgforkk)（`D.html`）、[KIIN／探索ハンドアウト・証拠資料制作スタジオ](https://kiin.booth.pm/items/9248030)（三種狀態、證據小物、紙張老化、古文書與直書、簡訊的演出、撕碎、現場桌面、證據包）',
    attribution:
      '[KKumuu/trpgforkk](https://github.com/KKumuu/trpgforkk)（`D.html`，未授權）、[KIIN／探索ハンドアウト・証拠資料制作スタジオ](https://kiin.booth.pm/items/9248030)（BOOTH 販售的付費工具 Pro v1.0.0，使用者上傳；作者條款，只參考功能：條款禁止再散布程式與內建素材，視同未授權）',
  },
  'ui-frame': {
    readme:
      '選一組世界觀預設與主色，做出整套透明 PNG 的 UI 框：CCFOLIA 螢幕面板與 OBS 用的畫面外框、角色框、狀態徽章、骰子面板、留言板，或文字冒險遊戲的訊息框、名字框、四種狀態的選項與系統按鈕（附 TyranoScript 配置程式碼），一次打包 ZIP',
    attribution:
      '[KIIN／ノベワク STUDIO](https://novewaku-studio.pages.dev)（BOOTH 販售的工具，條款禁止再散布程式，視同未授權）',
  },
  'session-calendar': {
    readme:
      '把場次、準備事項和其他預定排在同一張月曆：台灣的國定假日與補假、拖曳新增多日預定、配色與 CP 色、輸出空檔日期揪團、整月或整年存成 PNG、JSON／iCal 匯出入（可讀 Google 日曆匯出的檔案），一團可以直接送到跑團紀錄簿',
    sources:
      '[くま。／卓準備カレンダー](https://kumachansteps.github.io/trpg-web-tools/tools/session-check-calendar/)、[utiyoso/taku_calendar](https://github.com/utiyoso/taku_calendar)',
    attribution:
      '[くま。／卓準備カレンダー](https://kumachansteps.github.io/trpg-web-tools/tools/session-check-calendar/)（未授權）、[utiyoso/taku_calendar](https://github.com/utiyoso/taku_calendar)（未授權）',
  },
  'pdf-compress': {
    readme:
      '在瀏覽器裡縮小劇本、手冊、角色卡的 PDF：無損整理結構、重新壓縮照片並依解析度縮小，或整頁轉成圖片；可以一次多個檔案、看前後比對、打包成 ZIP，檔案不會上傳',
    sources:
      '[mrflamingchad67/qcompress](https://github.com/mrflamingchad67/qcompress)、[ECgear/wise-pdf](https://github.com/ECgear/wise-pdf)',
    attribution:
      '[mrflamingchad67/qcompress](https://github.com/mrflamingchad67/qcompress)（MIT）、[ECgear/wise-pdf](https://github.com/ECgear/wise-pdf)（MIT）',
  },
  'pdf-reader': {
    readme:
      '讀兩欄排版的劇本、規則書 PDF：分辨左右兩欄，頁面照原樣顯示，點一下段落就複製整段，也能拖曳選取、把文字排在頁面旁邊對照、一次複製全部；自動去掉頁首、頁碼與注音，檔案不會上傳',
    attribution:
      '[shiki365/pdf-column-reader](https://github.com/shiki365/pdf-column-reader)（MIT）',
  },
  'npc-names': {
    readme:
      '臨時要幫 NPC 取名時一鍵產生一批：日本、台灣、1920 年代的美國依實際的人數抽，另有弄墨 Inknomu 的考據語料（日本、台灣、韓國、英國、美國、俄羅斯、北歐、奇幻共 29 個年代與種族，每個姓與名附涵義），可以在語料裡查名字，點一下就複製。喜歡的名字可以接著做成整個人：長相、口氣、習慣、想要什麼、瞞著什麼、第一句話，喜歡的欄位留著重抽其他的，做成卡片圖或 CCFOLIA 棋子',
    sources:
      '本站原創（名字資料：willnet/gimei、japanese-personal-name-dataset、內政部姓名統計、美國社會安全局與人口普查；考據語料：[弄墨 Inknomu《角色姓名產生器》](https://inknomu.com/namegen/)〔CC BY 4.0〕）',
    attribution:
      '本站原創，沒有原作（名字資料的出處見下方；考據語料：[弄墨 Inknomu《角色姓名產生器》](https://inknomu.com/namegen/)，CC BY 4.0）',
  },
  'token-maker': {
    readme:
      '把立繪、頭像做成 CCFOLIA、Roll20、Foundry 等 VTT 用的圓形棋子：28 種有花紋的外框，頭、角、武器可以出框蓋在外框上（髮絲的半透明邊緣也留得住），名字牌與徽章，畫布可以剛好貼合外框，敵人可以做成編號 1～N 的一組，存成透明背景的 PNG（設定嵌在圖裡，之後可以再開來改）',
    sources:
      '[arcana-hanna/token-workshop](https://github.com/arcana-hanna/token-workshop)、[CyberDelaai/eidolon-ui](https://github.com/CyberDelaai/eidolon-ui)、[Sectr99/TokenForge](https://github.com/Sectr99/TokenForge)（自訂外框的開口偵測）',
    attribution:
      '[arcana-hanna/token-workshop](https://github.com/arcana-hanna/token-workshop)（MIT）、[CyberDelaai/eidolon-ui](https://github.com/CyberDelaai/eidolon-ui)（MIT）、[Sectr99/TokenForge](https://github.com/Sectr99/TokenForge)（MIT，只參考開口偵測）',
  },
  'pl-profile': {
    readme:
      '揪團、開團前的自我介紹卡＋地雷表：玩過的系統、喜歡的風格、可以的時段，跑團常見的題材用「盡量來～地雷」五級標出來；存成圖片、純文字或分享連結，KP 可以把幾個 PL 的地雷表合成對照表',
    sources:
      '[sonata9x/trpg-profile-maker](https://github.com/sonata9x/trpg-profile-maker)、[Jara03mofu/trpg-jirai-check](https://github.com/Jara03mofu/trpg-jirai-check)、[Tetoriapot/sosaku-sheet-maker](https://github.com/Tetoriapot/sosaku-sheet-maker)、[dearmysn1p3r/DearMySn1p3r_25](https://github.com/dearmysn1p3r/DearMySn1p3r_25)、[OEC309/trpg-consensus](https://github.com/OEC309/trpg-consensus)（只參考功能）',
    attribution:
      '[sonata9x/trpg-profile-maker](https://github.com/sonata9x/trpg-profile-maker)、[Jara03mofu/trpg-jirai-check](https://github.com/Jara03mofu/trpg-jirai-check)、[Tetoriapot/sosaku-sheet-maker](https://github.com/Tetoriapot/sosaku-sheet-maker)、[dearmysn1p3r/DearMySn1p3r_25](https://github.com/dearmysn1p3r/DearMySn1p3r_25)、[OEC309/trpg-consensus](https://github.com/OEC309/trpg-consensus)（都未授權，只參考功能）',
  },
  'scenario-timeline': {
    readme:
      '把劇本的事件經過、NPC 的行動排在可以縮放的時間軸上（真實日期、「第 N 天 21:00」或架空曆的年月日），依角色、地點分泳道、拖曳改時間、畫事件之間的關聯線；轉成年表列印或複製，PL 檢視拿掉 GM 專用的事件；推理劇本用的證詞與真相（偽裝的不在場證明、伏字、完全保密、調查後公開）、人物別的視角與資料、退場時刻、時刻／日程／倒數／階段的標示、整段插入或縮短時間，自動列出不在場證明的空白與同席調書、某個時刻每個房間有誰、遊戲中一步步公開，匯出 PNG（紙的樣式、A4 自動分頁）、SVG、文字年表與 CSV',
    sources:
      '[visjs/vis-timeline](https://github.com/visjs/vis-timeline)、[KIIN／事件タイムライン・アリバイ図面スタジオ](https://kiin.booth.pm/)（證詞與真相、人物別、退場、時間的標示、不在場證明空白與同席調書、時間切片、段階公開、紙的樣式與分頁）',
    attribution:
      '[visjs/vis-timeline](https://github.com/visjs/vis-timeline)（Apache-2.0 或 MIT 二選一，本站選 MIT）、[KIIN／事件タイムライン・アリバイ図面スタジオ](https://kiin.booth.pm/)（證詞與真相、公開範圍、人物別、退場時刻、時間的標示、插入與縮短、不在場證明空白、同席調書、時間切片、聚光、段階公開、紙的樣式與分頁的功能參考；BOOTH 的商品，視同未授權）',
  },
  'ambience-mixer': {
    readme:
      '把雨聲、風、雷、海浪、營火、時鐘、心跳、遠方的人聲等程式合成的環境音疊成跑團場景的背景聲，也能加自己的音檔；預設組合、分享連結，匯出可以無縫循環的 MP3 或 WAV 放進 CCFOLIA 當 BGM',
    sources: '[remvze/moodist](https://github.com/remvze/moodist)（只參考程式，音效一個都沒收）',
    attribution:
      '[remvze/moodist](https://github.com/remvze/moodist)（程式 MIT；音效的授權分不清，一個都沒收）',
  },
  'terrain-block': {
    readme:
      '做一塊可以轉動的立體地形，像紙一層一層疊起來：14 種地形（河谷、群島、峽谷、雪山、火山…）用筆刷堆高、挖低、整平、畫路、種樹，水、冰、岩漿會填進低的地方；9 種植物、7 種風格的村莊自動長出來，26 種地標（城堡、燈塔、拱橋、鳥居、金字塔、傳送門…）和地名點一下就放；時間、天氣、12 組配色與 12 個範本，匯出插圖、轉一圈的動圖與影片、有格線的俯視地圖、GLB 與可以 3D 列印的 STL',
    sources: '[Piers Cowburn／Topography](https://typo.toys/topography)（未授權，只參考功能）',
    attribution:
      '[Piers Cowburn／Topography](https://typo.toys/topography)（未授權；只參考功能，算法、模型、配色與範本都是本站自己做的）',
  },
  'planet-system': {
    readme:
      '設定自己世界的恆星系，用寫實的 3D 畫面看：1～3 顆太陽（恆星、巨星、白矮星、脈衝星、黑洞）、最多 40 個行星、衛星、小行星帶與彗星；29 種星球（有海有陸、冰裂、氣態巨星、都市、水晶、菌林、眼球…），海、冰、雲、大氣、燈火、星環、顏色都能調，也能包上自己畫的世界地圖。點了就飛過去，站在地面看天空、換時刻，時間可以快轉；一年、一天、重力、氣溫、月相自動算。12 個範本（含真的太陽系）與隨機產生；存成圖片、動圖與影片、星系圖卡、設定文字，或玩家可以自己飛的網頁',
    sources:
      '[GAJDVXHJ／アナンティア](https://x.com/i/status/2135823718060569081)（介紹自己架空世界恆星系的網站；沒有寫授權，只照貼文的說明做同類的功能）',
    attribution:
      '[GAJDVXHJ／アナンティア](https://x.com/i/status/2135823718060569081)（介紹自己架空世界恆星系的網站；沒有寫授權；只看了介紹的貼文，沒有看到原作本身；程式、外觀、範本與文字都是本站自己做的）',
  },
  'world-map': {
    readme:
      '畫跑團用的奇幻世界地圖：陸地、森林、山脈、沙漠、雪原、濕地，圈出國家、畫川與街道、航路與城牆，擺上王都、港口、遺跡等 32 種素材、自己的圖與地名，有羊皮紙、墨線、藏寶圖、藍曬圖、水墨等九種畫風，也能一鍵自動產生整個世界；算得出街道與航路要走幾天，GM 專用的據點與路線不會出現在公開用的 PNG，還能直接送到地圖演出產生器',
    attribution:
      '[KIIN／ワールドマップ制作スタジオ](https://kiin.booth.pm/)（BOOTH 販售的工具，條款禁止再散布程式與工具固有的意匠，視同未授權）',
  },
  'tile-map': {
    readme:
      '用圖塊一格一格拼戰鬥地圖（每格一張圖，和畫向量圖形的「地圖編輯器」不同）：畫筆、填滿、圖形、選取後搬動與轉向，地面、牆壁、物件分圖層；內建簡易地形與 Kenney 的地城圖塊，也能匯入自己的圖塊表；畫一小塊再照著它長滿整張地圖；讀 Tiled、LDtk 的地圖，匯出 VTT 用的 PNG、Tiled 地圖，或照實際格子尺寸分頁的列印 PDF',
    sources: '[deukrezia/trials](https://github.com/deukrezia/trials)',
    attribution:
      '[deukrezia/trials](https://github.com/deukrezia/trials)（程式未授權；內建圖塊的 Kenney Scribble Dungeons、Tiny Dungeon 是 CC0 1.0）',
  },
  'combat-tracker': {
    readme:
      '跑團戰鬥時記先攻順序、輪數、HP 與狀態（CoC、5e、PF2e、DX3 等都能用）：同名的怪物自動編 A、B、C，HP 欄打「-8」就扣血、臨時 HP 先扣，狀態的持續回合自動倒數，5e 的死亡豁免與專注提醒可以關掉；另開視窗給玩家看（不顯示敵人的 HP）',
    attribution:
      '[Sly Flourish／Lazy GM Tools](https://github.com/mshea/lazy_gm_tools)（`5e_artisanal_database/tools/combat_tracker`，程式 CC0；規則 SRD 5.2.1，CC BY 4.0）',
  },
  '5e-calc': {
    readme:
      '相容 5e（SRD 5.2.1）的 GM 速查：遭遇的 XP 預算與難度、挑戰等級 0～30 的快速怪物數值、能力值的點數購買與標準數組；怪物與遭遇可以一鍵加進先攻與戰鬥追蹤',
    attribution:
      "[Sly Flourish／Lazy GM Tools](https://github.com/mshea/lazy_gm_tools)（`encounter_calculator`、`point_buy_calculator` 程式 CC0，`quick_monster_stats` 只參考功能；規則與數值 SRD 5.2.1、SRD 5.1、Lazy GM's 5e Monster Builder Resource Document，CC BY 4.0）",
  },
  'fantasy-gen': {
    readme:
      '跑 5e 等奇幻 TRPG 時臨時要的東西一鍵產生：NPC、委託、陷阱、地點與地名、地標、遺物、法術捲軸、法術書、獨特武器與護甲、寶藏，可以鎖定某一欄重抽，也能自己寫產生器',
    attribution:
      '[Sly Flourish／Lazy GM Tools](https://github.com/mshea/lazy_gm_tools)（`generators`，引擎 CC0；名稱 SRD 5.1、SRD 5.2.1、BFRD 1.0、5e Artisanal Database 的共用詞，CC BY 4.0）',
  },
  'floria-veins': {
    readme:
      '同人 TRPG『翠緑のフローリア』用的魔法脈繪圖板：在方格上畫直線與多角形、把線圍出來的範圍塗色、標傷害格，PC、BOSS、隨從好幾張畫布一起管理、全員一覽、匯出 PNG，也能讀寫原作工具的資料（只有繪圖功能，不含規則書的內容）',
    attribution:
      '[Nuts-ABCd／floria_canvas](https://github.com/Nuts-ABCd/floria_canvas)（MIT；作品『翠緑のフローリア』的權利屬於猫憑／六畳間幻想空間）',
  },
  'plot-deck': {
    readme:
      '用卡片拼出 TRPG 劇本的骨架（不限規則系統）：選題材與氣氛，抽餘韻、導入、障礙、真相、結局、舞台、焦點、線索、NPC 與每位 PC 的關係和秘密，卡會偏向彼此合得來的；可以重抽、鎖定、自己挑，回答卡上的提問、把線索放進場景並檢查每道推理題的線索夠不夠，排成一份成品（列印／PDF、HTML、純文字，或送去劇本排版台）；現代與奇幻兩套卡，全部本站自己寫',
    sources: '[Xelltis エノキ／Kadan](https://www.xelltis.com/)（只參考功能）',
    attribution:
      '[Xelltis エノキ／Kadan](https://www.xelltis.com/)（BOOTH 販售的工具，All rights reserved；條款禁止再散布、整批轉載收錄的卡文、用收錄的卡文做同目的的製品：只參考功能）',
  },
  'ccfolia-batch': {
    inspirationName: 'shiki365／キャラクター一括メーカー',
    readme:
      '把劇本的 NPC 一次做成一批 CCFOLIA 棋子：幾行速記、直接貼上劇本的 NPC 資料（日文、繁中、簡中都讀得懂）、試算表或角色卡網站匯出的資料，狀態、參數、聊天面板、立繪與表情差分一起帶進去，「×3」一次做好幾個；匯出讀入房間就出現的 ZIP',
    sources: '[shiki365/character-batch-maker](https://github.com/shiki365/character-batch-maker)',
    attribution:
      '[shiki365/character-batch-maker](https://github.com/shiki365/character-batch-maker)（MIT）',
  },
  'char-cutin': {
    readme:
      '放進立繪與名字，做出跑團用的角色切入動畫：斬入、橫掠、眼部特寫、升起、重擊、VS、雷裂、撕破八種型，臉的位置自動對準、小標題自動編 ROUND；匯出 WebP／APNG（自動壓到 CCFOLIA 切入的 1 MB 以下）、影片、全員 ZIP 或登錄好切入的 CCFOLIA 房間 ZIP',
    attribution:
      '[あまやどり／カットインジェネレーター](https://nureenishi.booth.pm/)（BOOTH 販售的工具，使用者上傳的 v1.1.0 體驗版；未授權）',
  },
  'verdict-cutin': {
    readme:
      '替自己的劇本做一整套判定 cut-in：前段一角亮起、逐字報出劇本名，後段變成整個主題形狀（行星、月亮、日蝕、太陽、眼睛、時鐘、齒輪、唱片、花窗、花、水、寶石、漩渦、魔法陣、雪花、封蠟、蛛網、骰子，或自己的圖），亮出成功、困難成功、極限成功、大成功、失敗、大失敗；18 個範本、10 種會流動的表面花紋、10 種特效（星光、衝擊波、裂開、畫面壞掉…），判定的種類可以自己加到 12 種，文字、字型、顏色都能換。全部排在一起看，一次匯出整套透明的 WebP／APNG／GIF（自動壓到 CCFOLIA 切入的 1 MB 以下），或只追加切入的 CCFOLIA 房間 ZIP',
    sources:
      '[W_Without_W／劇本專用的判定 cut-in](https://x.com/W_Without_W/status/2135757419913547794)（只參考「先報劇本名、再亮結果」的演出形式）',
    attribution:
      '[W_Without_W／劇本專用的判定 cut-in](https://x.com/W_Without_W/status/2135757419913547794)（為特定劇本做的免費配布素材，沒有開放授權；沒有下載也沒有收錄它的檔案，只參考「先報劇本名、再亮結果」的演出形式）',
  },
  'cross-section': {
    readme:
      '把建築或列車從側面切開畫成斷面圖：建築地上與地下最多 12 層（隔間與 13 種用途、電梯與樓梯等縱向通道），列車最多 10 節（機關車與 8 種車廂、兩段折返、車頂的路線與床下的祕密空間），36 種側面的設備，6 種圖面樣式、白天／夜雨／停電／事件後與淹水，GM 用與 PL 用（祕密區域偽裝），匯出可以對齊 VTT 格子的 PNG，或 CCFOLIA 房間 ZIP（每個區域的遮罩、切入、KP 準備包）',
    attribution:
      '[KIIN／階層・連結マップ制作スタジオ](https://kiin.booth.pm/)（BOOTH 販售的工具，使用者上傳的 Pro v1.0；未授權）',
  },
  'yuyake-sheet': {
    attribution:
      '[mrkb-fvtt-modules/fvtt-gss](https://github.com/mrkb-fvtt-modules/fvtt-gss)（MIT；Foundry VTT 的ゆうやけこやけ系統）',
  },
  'skill-card': {
    readme:
      '把角色的技能排成一張卡：角色卡（立繪、稱號、稀有度、特徵、HP、速度與抗性）或奧義卡（等級、消耗與屬性抗性），每格技能有屬性、攻擊類型、硬幣與威力，說明裡用 [名字] 插入帶圖示的關鍵字；屬性與關鍵字都能自己改，也可以載入自己準備的素材包改用那些圖畫。匯出 PNG（一張或全部打包）',
    attribution:
      '[ggbb0711/limbus-id-creator](https://github.com/ggbb0711/limbus-id-creator)（未授權；另讀舊版的重新上傳 AnataAria/limbus-id-creator）',
  },
  'mystery-cast': {
    readme:
      '謀殺之謎與多角色劇本的配役：玩家把角色依想演的順序排好、標出不想要的，就得到配對結果——讓大家拿到的名次加起來最小（匈牙利法），或隨機排出順序公平地輪流挑；可以鎖定某人演某角，配不出來時說明卡在哪裡。不用註冊：產生填寫連結讓玩家自己排，回覆碼貼回來就加進清單；結果複製成文字（Discord）或下載圖片',
    attribution:
      '[azumay-ybk/Madamisu_haiyaku](https://github.com/azumay-ybk/Madamisu_haiyaku)（只有一行 README 的點子，沒有程式與授權；功能與程式本站自己做）',
  },
  'card-print': {
    readme:
      '把卡片的圖排成在家印、裁的 PDF：常見卡片尺寸或自訂、每張設張數、背面共用或各自設定，每頁張數自動算，間距、出血、裁切線與角落標記，雙面長邊翻、短邊翻並校正偏移；也能把劇本 PDF 拼成騎馬釘或分台的小冊子',
    sources:
      '[mephitrpg/rpg-cards](https://github.com/mephitrpg/rpg-cards)、[lukaszlasek/imposition-imp](https://github.com/lukaszlasek/imposition-imp)（小冊子拼版）',
    attribution:
      '[mephitrpg/rpg-cards](https://github.com/mephitrpg/rpg-cards)（MIT）、[lukaszlasek/imposition-imp](https://github.com/lukaszlasek/imposition-imp)（MIT；小冊子拼版）',
  },
  'table-buttons': {
    readme:
      '把隨機表做成 CCFOLIA 的螢幕面板按鈕：表名、骰子算式與每個骰值的結果（可以寫範圍，缺少、重複的骰值會提醒），試擲、看機率；按鈕圖的字型、圖示、背景、邊框、圓角與底圖；在盤面上對齊、等間隔、自動排列，匯出點一下就送出 /roll-table 的房間 ZIP，或加進自己的房間 ZIP',
    attribution:
      '[Tetoriapot/scenebutton-maker](https://github.com/Tetoriapot/scenebutton-maker)（未授權；只參考功能，程式、文字、範例、範本與圖示本站自己做）',
  },
  'image-split': {
    readme:
      '把大地圖、全景背景切成 CCFOLIA 上傳得了的塊（預設每塊 1280 × 720 以內、未滿 1 MB，可以改）：原解析度、拼回去無縫，太大的塊自動切得更細；PNG、JPG、WebP 與 APNG、動態 WebP、GIF 動圖都能切，切之前可以縮放；塊的邊界對齊盤面的格子，列出每塊在盤面上的位置，匯出 ZIP，或讀進房間就拼好的 CCFOLIA 房間 ZIP',
    attribution:
      '[chirorutyoco／ココフォリア用 分割圧縮ツール](https://github.com/chirorutyoco/split-compress-tool)（repo 只有 README，程式是 Windows 的 exe，沒有授權條款：只參考 README 寫的功能）',
  },
  'room-layout': {
    readme:
      '設計 CCFOLIA 房間的版面：4 種骨架（16:9 寬窗、4:3 精簡、直式、地圖併用）與參加人數，7 個配色主題或從前景圖自動配色，背景與前景窗（照片自動壓到 1 MB 以下）、黃昏與深夜等時間帶的預覽，標題、規則帶、透明備忘、立繪位等 9 種部件與自己的圖片（動態 PNG 原樣保留、外框圖一鍵挖出前景窗的洞），對照 CCFOLIA 的介面會蓋住哪裡（7 種畫面、安全範圍，標「估計」），匯出整個房間的 PNG，或做成 CCFOLIA 房間 ZIP（每張圖壓到 1 MB 以下；黃昏、深夜等時間帶的場景組、探索地圖場景，封面的裝飾切到地圖就消失）',
    attribution:
      '[KIIN／Room Atelier](https://room-atelier.pages.dev/)（使用者上傳的 Web 體驗版 v1.0.0；沒有授權條款，只參考功能，程式、配色、外框的畫法、範例文字本站自己做）',
  },
  'explore-turns': {
    readme:
      '跑團時推進時間、擲隨機遭遇的 GM 工具（不限系統：地城探索、荒野旅行、恐怖劇本的廢屋與山中）：每按一次推進一個回合（長度自訂，時間軌與遊戲內的時刻），每 N 回合擲遭遇檢定（1D100／1D20／1D12／1D6 或自訂算式，也收 BCDice 的寫法），命中時從遭遇表抽一列、數量先擲好，處理完之前鎖住下一回合；遭遇表可以有好幾張、自己編、讀入 CSV／JSON；火把、法術等計時器照真實時間或遊戲時間倒數，關掉頁面也照樣算；5e 的 XP 分配（SRD 5.2.1）可以打開，遭遇能一鍵送到先攻與戰鬥追蹤',
    attribution:
      '[Sectr99/DungeonTracker](https://github.com/Sectr99/DungeonTracker)（MIT；內建的遭遇表等「All non-SRD content reserved」的內容不沿用；5e 的 XP 數值取自 SRD 5.2.1，CC BY 4.0）',
  },
  'coc-chase': {
    readme:
      '《克蘇魯的呼喚》7 版追逐的 KP 面板：速度檢定與開始前的逃脫、地點軌（朗讀文字、地點之間的險境與障礙、隨機險境）、依 DEX 的行動順序與對抗 DEX、移動行動與欠下的行動、謹慎的獎勵骰、衝突、載具的全速前進與衝撞、乘客導航、中途加入；另有《Keeper Companion》的移動點數簡易規則（失去 1D6、花幸運、孤注一擲）。面板內擲骰，或複製 CCFOLIA 的擲骰指令讓玩家擲、再填回骰值；每一步寫進日誌、都能復原；常用的人物與載具存進卡庫（也能貼上 CCFOLIA 的角色資料），地點與 NPC 存成準備檔，讀得懂 coc-chase-manager 的檔案',
    sources:
      '[mkapornaky/coc-chase-manager](https://github.com/mkapornaky/coc-chase-manager)、[ModifyGG-cyber/coc7-mvp-chase](https://github.com/ModifyGG-cyber/coc7-mvp-chase)（簡易規則）',
    attribution:
      '[mkapornaky/coc-chase-manager](https://github.com/mkapornaky/coc-chase-manager)（MIT；標準規則）、[ModifyGG-cyber/coc7-mvp-chase](https://github.com/ModifyGG-cyber/coc7-mvp-chase)（MIT；簡易規則）；規則速查與範例本站自己寫',
  },
  'line-boil': {
    readme:
      '把插圖、立繪或文字的圖做成手繪動畫那種線條一直微微抖動的循環動畫（line boil）：輪廓優先（臉不走樣）、全體抖動、線與塗色分開抖的手繪色偏、照片也能變成手繪線稿；抖動幅度、起伏、筆尖的粗糙、筆壓、紙的晃動都能調，6 組預設集與「換一組亂數」，眼睛、小字用固定筆刷塗起來不抖；預覽可以一張一張看、開洋蔥皮、按住看原圖；匯出 GIF、APNG、WebP、影片、連番 PNG、精靈圖',
    attribution:
      '[Midori Tatsuta／LINE BOIL STUDIO](https://x.com/midori_tatsuta)（使用者上傳的檔案，沒有公開網址，連到作者的 X；All rights reserved、沒有授權條款：只參考功能、演算法與數值，程式、介面文字、預設集名稱與範例圖本站自己做）',
  },
  'era-map-puzzle': {
    readme:
      '做兩人合作的地圖謎題：兩位 PL 各拿同一棟建築在不同時代的地圖，不給對方看、只用說的交換同一個紋章、時之痕跡或位置的線索，輪流念出地點牌上的數字湊成 3～6 位數的號碼；自動排路線（數字輪流放在 A、B 的牌上，其他牌寫假的數字與假的「下一個」）並照名字實際解一遍檢算，列出要修的地方（房間名重複、牌重疊或超出地圖、公開的文字裡有答案、字太小、兩張圖長寬比不同）；內建洋樓、學校、車站三種平面圖或用自己的圖（1 張共用、2 張各一，疊色），拖曳地點牌（兩邊連動或各自移動、吸附原位、配合圖片排列、方向鍵），三組紙的配色；單人試玩，匯出 A、B 的全尺寸地圖、解答圖、GM 台本與 GM 整組 ZIP；給玩家的 HTML 離線可開，輸入兩人湊出的號碼才解得開結局（只是演出，不是保密；6 種開鎖演出、各自的結局），帶團進行時逐步看該聽到的線索並診斷哪裡念錯，兩圖比較與對照頁；紙質與老化、跨時代的記號與痕跡、UV 隱形墨水；每人一個的 CCFOLIA 房間 ZIP；從間取り圖產生器帶事件前、事件後兩張圖過來並照房間擺牌',
    attribution:
      '[KIIN／ふたりの異時図](https://kiin.booth.pm/items/9362382)（使用者上傳的 LITE v1.2.6；檔內沒有授權或規約，視同未授權：只參考功能、演算法與數值，範例、房間名、規則句、內建平面圖、紋章、配色本站自己做）',
  },
  'countdown-clock': {
    readme:
      '疊在直播畫面上的倒數時鐘：跨年、農曆新年、聖誕節、萬聖節、今晚八點開團一鍵套好，也能自己填日期與時區；海上日出、雲海、城市煙火、雪中鳥居、天燈、鞭炮、聖誕樹、魔法陣、齒輪鐘、星辰歸位、百物語、素色 12 種場景在最後一分鐘慢慢變化，最後十秒換成大數字，歸零時放煙火、彩帶、花瓣或波紋；圓形、橫長、整個畫面三種形狀；貼一條網址就放進 OBS，附觀眾看不到的控制面板（先測試歸零、調整提早幾秒），也能下載不用網路的 HTML 或匯出歸零前後的 WebP、APNG、GIF',
    sources:
      '[Katanari／年越しカウントダウン時計](https://katanari-art.com/guide/countdown)（只參考功能）',
    attribution:
      '[Katanari／年越しカウントダウン時計](https://katanari-art.com/guide/countdown)（付費素材，不可重新散布；只參考說明頁寫的功能，圖與程式都是本站自己做的）',
  },
  'stream-pack': {
    readme:
      '給直播或錄影跑團的人：填一次團名、劇本、系統、GM 與 PL 名單（最多 8 人）、社群帳號，做出一整套風格一致的 1920 × 1080 畫面——開場（倒數幾分鐘或倒數到幾點）、休息、結尾、跑團中（透明的鏡頭框 0～6 格與四種排法、名牌、聊天區的框、話題條、時鐘，也能把框外鋪滿變成整面的版面）、雜談；古書、深海、終端機、調查檔案、霓虹、夕陽、黑白、街機、柔光玻璃、魔法少女 10 種風格，主色、字型、動態可以改；匯出 OBS 的場景群組，匯入一次五個場景全部建好，也能複製瀏覽器來源的網址、下載不用網路的離線包（圖與字型都在檔案裡）與 PNG；聊天視窗與 Discord 通話立繪產生器做的 CSS 可以一起放進場景群組',
    attribution:
      '[z00mggwp/obs-overlay-wizard](https://github.com/z00mggwp/obs-overlay-wizard)（MIT；時鐘與話題條的功能參考 [garciakim/03.TokiBerry](https://github.com/garciakim/03.TokiBerry)〔CC0〕、[ibukishirou/obs-topic-overlay](https://github.com/ibukishirou/obs-topic-overlay)〔未授權，只參考功能〕，整面版面的功能參考 [knightleft/trpg-overlay](https://github.com/knightleft/trpg-overlay)〔未授權，只參考功能〕）',
  },
  'puzzle-sheet': {
    readme:
      '出解謎線索用的謎題紙，答案裡都藏得進線索：找字（中文、注音、英文、數字；三級方向，沒圈到的字依序讀得出一句話）、迷宮（走對的路讀得出一句話，岔路放別的字）、數織（手繪、文字或圖片變成 5～40 格的圖，檢查只有一個解、不用猜，不行時建議改哪一格或先給幾格）、數獨（四級難度，圈起來的格子讀出指定的數字，也能換成 9 個字）；每一題做好都自己解一遍，同樣的設定與題號可以再做出同一張；8 組配色、紙質、污漬與摺痕；匯出題目與解答的 PNG（可以透明）、A4 列印、離線也能解的玩家 HTML（解對了顯示一段文字）、附提示的 GM 說明',
    sources:
      '[monitacodes/large-print-word-search-generator](https://github.com/monitacodes/large-print-word-search-generator)、[muse-gs32/printable-puzzle-generator](https://github.com/muse-gs32/printable-puzzle-generator)（迷宮）、[kartarioofficial-cmd/sudoku-engine](https://github.com/kartarioofficial-cmd/sudoku-engine)（數獨）',
    attribution:
      '[monitacodes/large-print-word-search-generator](https://github.com/monitacodes/large-print-word-search-generator)（MIT；找字）、[muse-gs32/printable-puzzle-generator](https://github.com/muse-gs32/printable-puzzle-generator)（MIT；迷宮、檢查）、[kartarioofficial-cmd/sudoku-engine](https://github.com/kartarioofficial-cmd/sudoku-engine)（MIT；數獨）；數織只參考 [20leunam/Nonogram-book-generator](https://github.com/20leunam/Nonogram-book-generator)（GPL-3.0）README 寫的功能',
  },
  'point-map': {
    readme:
      '給寫城市調查、大宅探索、地城劇本的人：不畫平面圖，只畫有哪些地點、怎麼去、每個地點有什麼；地點（矩形、圓、多邊形等 7 種外形）寫給玩家的描述、GM 備註、出沒的人與標籤，路線有走路、門、上鎖的門、祕道、樓梯、車程、標示文字、單向與彎折，自動接到邊上、繞開擋路的地點；好幾個樓層或區域互相連結、連續編號，也能一鍵自動排列；剪紙、手繪筆記、地鐵路線圖、黑板、線稿五種風格共 16 組配色，22 個符號、手寫塗鴉與背景圖；地點、路線、整頁都能設「未公開」，玩家版自動拿掉並重新編號；檢查沒有名字、走不到、只有單向與說溜嘴的地方；匯出兩版的 PNG、整組 ZIP、列印，以及每個地點通到哪裡的清單（純文字、Markdown，或貼進劇本排版台）',
    attribution:
      '[ilkkahanninen/mapmaker](https://github.com/ilkkahanninen/mapmaker)（沒有授權條款，只參考 README 寫的功能；程式、畫法、符號、配色、範例本站自己做）',
  },
  'three-view': {
    readme:
      '做一個從正面、側面、上面看是三個不同圖的立體，當成解謎道具：玩家要轉到對的角度，才看得到密碼、符號或名字；三個面各放文字、本站自己畫的 18 個符號、圖片（照透明或照明暗，門檻自動算）或手繪的格子，也可以只用兩面；自動補正剪影、把離開的零件接成一塊、方形或圓形底座、表面方塊或圓滑，顯示每一面的一致率，太低時說怎麼改；單色或各面不同色、6 種材質、光與背景；自動找三面都讀不出來的角度當謎面或自己設，每一面寫 GM 的備註；匯出旋轉的 APNG、GIF、WebP、影片（一面一面看、轉一圈、搖擺，可以在答案的角度停一下）、各角度的 PNG、GM 的解答圖、玩家自己轉的單檔 HTML（離線可開，可以要求輸入答案，只是演出不是保密）、GLB 與 STL',
    attribution:
      '[chihaya369/voxmitsu](https://github.com/chihaya369/voxmitsu)（MIT；參考功能與做法，程式照本站的結構自己寫，介面文字、符號、範本、配色本站自己做）',
  },
  'reveal-map': {
    readme:
      '面對面或直播跑團時，把地圖投影給玩家看：一開始全部蓋著，走到哪裡揭開到哪裡；GM 的頁面看得到整張地圖，另開的玩家視窗只收得到揭開的部分（沒揭開的像素、GM 備註、還沒公開的地點都不會送過去），可以全螢幕、當 OBS 的視窗擷取，重新整理或關掉再開都接得回來；格子（方格、六角格）、圓刷、方塊、多邊形、一間一間的房間揭開或蓋回去，隊伍移動時自動揭開周圍；地點標記與 GM 備註、量距離、好幾張地圖、黑畫面、玩家視窗停在哪裡（整張、跟著 GM、框起來的範圍）；匯出玩家看到的 PNG 或遮罩、專案檔 ZIP；室內平面圖產生器的圖可以直接帶過來',
    attribution:
      '[jkfrydendahl/Hex-Atlas](https://github.com/jkfrydendahl/Hex-Atlas)（MIT；參考功能，程式照本站的結構自己寫，範例地圖、圖示、介面文字本站自己做）；另外只參考 [winddramon/TMW](https://github.com/winddramon/TMW)、[the-lich-king/TRPG-Map-Helper](https://github.com/the-lich-king/TRPG-Map-Helper) 的功能（未授權）',
  },
  'retro-sign': {
    readme:
      '做昭和年代的店家招牌，當商店街、喫茶店、小酒館、旅館、澡堂場景的道具與前景，或照片線索的素材：琺瑯、燈箱、側掛、霓虹、木招牌、布簾、燈籠、遮雨棚八種，各有自己的外形、材質與老化；改店名、副標、小字（1 字到 40 字都排得下）與 24 個圖案，霓虹的玻璃管沿著字的中心線彎；店名可以寫成昭和喫茶店那種平頭粗線、中間挖一條細線（中文、日文、英數都行），霓虹可以加一層鐵皮字；舊的程度從全新到廢墟，生鏽、掉瓷、發黃、裂痕、補丁可以個別關掉，同一個種子每次都一樣；白天、黃昏、晚上三種光，霓虹、燈箱、燈籠可以點選哪幾個字不亮或忽明忽暗；六種牆或透明，可以稍微轉個角度；字型沒有的字會自動換字型並說明是哪幾個字；21 個範本；匯出 PNG（光暈留在透明裡）、三個時間一次存的 ZIP、首尾相接的閃爍動圖（APNG、WebP、GIF，一秒內閃光不超過三次，可以減少閃爍）',
    sources:
      '[kanade0525/showa-retro-css](https://github.com/kanade0525/showa-retro-css)、[pauljcoles/neon-sign](https://github.com/pauljcoles/neon-sign)（字的中心線）、[QuQuLa89/neon-through-glass](https://github.com/QuQuLa89/neon-through-glass)（光暈）',
    attribution:
      '[kanade0525/showa-retro-css](https://github.com/kanade0525/showa-retro-css)（MIT；形狀比例與老化的方式，畫法、範本、圖案本站自己做，附的字型沒有收）、[pauljcoles/neon-sign](https://github.com/pauljcoles/neon-sign)（MIT；字的中心線）、[QuQuLa89/neon-through-glass](https://github.com/QuQuLa89/neon-through-glass)（MIT；光暈的分層）',
  },
  'quote-wall': {
    readme:
      '一行寫一句就把這次團的名言大大小小塞滿一張圖：每一列都剛好撐滿，加 ★ 的那句特別大；黑體、明體、楷體混用，照名字上色，五種底（紙、夜、色塊、標籤帶、霓虹），六種比例。可以從 CCFOLIA 的日誌（HTML）搜尋、點一下加進來',
    attribution:
      '[Yukihiro／発言まとめメーカー](https://hatsugen-matome-maker.yukihiro.work/)（未授權；只參考功能，程式與圖自己做）',
  },
  'panel-reveal': {
    readme:
      '把插圖、立繪或真相圖切成格子、磚塊、三角、碎玻璃、斜條、放射狀，或自己畫切線，每一塊蓋起來再一塊一塊打開；每塊可以寫編號、條件與打開後的話，立繪可以只切有圖的部分，還能先給剪影或馬賽克。匯出蓋住、開到一半、全開的圖，照順序打開的動畫，與玩家自己點的 HTML',
    attribution:
      '[Hyde／HydeyTools](https://hydeylab.com/tools/panel-opener/)（未授權；只參考功能，程式與圖自己做）',
  },
  'house-listing': {
    readme:
      '照條件隨機產生架空的租屋物件：八種建築外觀、照坪數與房數畫的格局圖、租金、屋齡、設備與房東的話，全部可以自己改；凶宅會多出告知事項與不自然的地方。匯出物件頁、搜尋結果、格局圖、櫥窗傳單與文字版',
    attribution:
      '[カップ／SOTHOS](https://axcupsoup.com/tools/sothos)（未授權；只參考功能，程式與圖自己做）',
  },
  'number-crest': {
    readme:
      '照固定的規則把一串數字走成線、左右或四面對稱，同樣的數字永遠是同一個紋章；十種外框、四種線條、九種對稱，一次產生一整排，還有規則說明、走法解答、考玩家的題目卷與一筆一筆畫出來的動畫。可以存 SVG',
    attribution:
      '[CSea／十二手紋](https://12move-pattern.cinnamon-studio.workers.dev)（未授權；只參考功能，程式與圖自己做）',
  },
  'sort-reveal': {
    readme:
      '把圖切成直條、橫條或方塊打亂，再用十一種排序演算法（氣泡、插入、選擇、雞尾酒、希爾、堆積、合併、快速、基數、奇偶、猴子）一步一步拼回來；可以標出正在比較的兩條、加上資料面板與錯位的顏色，匯出 GIF、WebP、APNG 與跟著步驟響的聲音',
    attribution: '[7M／SORT](https://sort.7m.plus/)（未授權；只參考功能，程式與圖自己做）',
  },
  'pc-roster': {
    readme:
      '貼上 CCFOLIA 的角色（一次可以貼很多個）或自己填，把所有探索者排成一張表：照任何一欄排序、平均與最高最低、六版與七版都能放；另外有身高比較圖、單項排行、兩人以上的雷達圖。匯出圖片與 CSV',
    attribution:
      '[nna66475-tech／探索者一覽](https://nna66475-tech.github.io/1126/)（未授權；只參考功能，程式與圖自己做）',
  },
  'magic-school': {
    readme:
      '回答幾個問題就分到學院、測出三項資質，拿到寫著名字的錄取通知書：最多六個學院、十二題，每個選項要加誰的分自己定，算得出每個學院有多容易抽到。匯出每個學院的通知書與徽章、印出來用的題目卷、主持人計分表，與玩家自己作答、存下通知書的 HTML',
    attribution:
      '[11H／マルベリー魔法学院](https://milk-tools.com/mulberry/about)（未授權；只參考功能，程式與圖自己做）',
  },
  'holo-card': {
    readme:
      '把角色的圖做成收藏卡：六種卡框、稀有度、屬性、兩個招式與數值，再貼上最多六層膜：六種材質（八種花樣的閃膜、金屬、拉絲金屬、亮粉、珍珠、局部上光），每一層各自選貼在哪裡（人物、背景、框和字、亮處、暗處、挑顏色、圖案、文字、遮罩圖、自己塗）、浮起來多少，四種燈光；匯出正面、背面、左右傾斜反光的動畫，與跟著手指轉動的 HTML',
    attribution:
      '[マメーオフィス／推しトレカメーカー](https://mamead.mameoffice.com/games/oshi-card)（未授權；只參考功能，程式與圖自己做）',
  },
  'spell-book': {
    readme:
      '一本書打開、書頁一張張翻過、光點往上飛，頁面浮出咒文的名稱、說明、魔法陣或自己的圖；六種書皮、三種光點，紙的顏色與光的顏色都能改。匯出透明背景的 GIF、WebP、APNG 與打開後的一張圖',
    attribution:
      '[りぜ／翻開魔法書的動畫](https://x.com/rize2296/status/2099084903916982538)（未授權；只參考功能，程式與圖自己做）',
  },
  'bgm-maker': {
    readme:
      '選氣氛就自動作曲的配樂：27 種氣氛（戰鬥、謎團、恐怖、偵探、儀式、深海、酒館、魔法少女…）與 16 種短曲（大成功、理智崩潰、揭曉、變身、升級…），六個聲部、40 種樂器、10 種鼓組都能換；同一個編號永遠是同一首，不喜歡旋律可以只換旋律。循環的曲子首尾相接，匯出 MP3、WAV（有循環點）與 MIDI，收藏起來的可以一次打包',
    sources:
      '[penguin-penpen-313/SimpleBGMMaker](https://github.com/penguin-penpen-313/SimpleBGMMaker)、[Jweokk/infinite-bgm](https://github.com/Jweokk/infinite-bgm)',
    attribution:
      '[penguin-penpen-313/SimpleBGMMaker](https://github.com/penguin-penpen-313/SimpleBGMMaker)（かんたんBGMメーカー，MIT）；氣氛的方向另參考 [Jweokk/infinite-bgm](https://github.com/Jweokk/infinite-bgm)（MIT）',
  },
  'music-box': {
    readme:
      '立體的音樂盒：在紙帶上打洞就有旋律，滾筒撥動音梳，每個音飛出一顆流星，小人偶跟著轉，發條轉完會越來越慢。15 首著作權已過期的老曲子、六種心情的隨機作曲、貼簡譜自動配伴奏、讀寫 MIDI，也能用滑鼠、電腦鍵盤、MIDI 鍵盤彈了錄下來；四種音色（新的、舊的、古董、倒著轉）、三種房間、可以弄斷幾根齒。四種盒子、10 種材質、10 種小人偶（或自己的圖）、8 種背景。存成 MP3、WAV、MIDI、有聲音的 MP4、循環動圖、當道具的打洞紙帶、照實際大小印的紙帶 PDF，或玩家可以自己轉把手的網頁與分享連結；聲音全部由程式合成',
    sources:
      '[Klevgrand × Wintergatan／Speldosa](https://klevgrand.com/products/speldosa)（只參考有哪些功能，聲音與畫面都是本站自己做的）',
    attribution:
      '[Klevgrand × Wintergatan／Speldosa](https://klevgrand.com/products/speldosa)（販售的音樂軟體；只照商品頁的說明參考有哪些功能，沒有使用它的取樣、圖與程式，聲音全部由本站的程式合成）',
  },
  'hand-writing': {
    readme:
      '一筆一筆寫出來的字：漢字照真正的筆順（繁簡日 9,574 字），任何字型都行；10 種墨（鋼筆、毛筆、粉筆、會往下流的血、霓虹、燒出來的字、魔法光、擦開玻璃上的霧…）、10 種紙、6 種筆，橫書直書、標點停頓、4 種收尾；也可以在手寫板上寫自己的筆跡照原速重播。匯出 GIF、WebP、APNG、連番 PNG',
    sources:
      '[gkurt/tegaki](https://github.com/gkurt/tegaki)、[hanzi-writer-data](https://github.com/chanind/hanzi-writer-data)',
    attribution:
      '[gkurt/tegaki](https://github.com/gkurt/tegaki)（MIT）；筆順資料取自 [hanzi-writer-data](https://github.com/chanind/hanzi-writer-data)（Make Me a Hanzi，Arphic Public License，全文在 `web/src/core/strokes/ARPHICPL.txt`）',
  },
  'stained-glass': {
    readme:
      '教堂的彩繪玻璃：8 種窗（尖拱、圓窗、雙窗加圓、三連窗…）、9 種切法（玫瑰窗、碎塊、菱格、魚鱗、放射、山與日出、海、照著圖片）、12 組配色；54 種紋樣、題字、破損與裂痕，點一片玻璃單獨換色。可以看掛在房間裡、光把顏色投到地板的樣子，存 PNG、SVG 與光在移動的 GIF／WebP／APNG',
    sources: '[AventurineDream/lightwell](https://github.com/AventurineDream/lightwell)',
    attribution: '[AventurineDream/lightwell](https://github.com/AventurineDream/lightwell)（MIT）',
  },
  'graffiti-wall': {
    readme:
      '噴滿塗鴉的牆：8 種字（立體字、泡泡字、簽名、噴漆、往下流、模板字、刮痕、告示）、13 種手繪圖案與 54 種標誌，7 種牆、4 種光；背景自動塗滿舊塗鴉。打一句暗號，會把那些字藏在不同的塗鴉裡，並另外給一張圈好順序的答案',
    sources: '[Muur](https://procgrafprot.vercel.app/wall)',
    attribution:
      '[Muur](https://procgrafprot.vercel.app/wall)（whtspc64，沒有標示授權，只參考功能；畫法、字與圖案都自己做）',
  },
  'glyph-anime': {
    readme:
      '會動的字元畫：立繪、GIF、影片（前 12 秒）、54 種標誌、打字，或 14 種內建畫面（轉動的環、火、眼睛、極光、掉落的程式碼…）變成一格一格的字；12 組字（英數、片假名、漢字、咒文…）也能自己打，會照濃淡排好，另有點字與方塊。9 種動法、舊螢幕與發光。匯出 GIF、WebP、APNG、純文字與真文字在動的 HTML',
    sources:
      '[narsixyz/glyphcast](https://github.com/narsixyz/glyphcast)、[ASCII Motion](https://ascii.kushagraswami.com/)',
    attribution:
      '[narsixyz/glyphcast](https://github.com/narsixyz/glyphcast)、[ASCII Motion](https://ascii.kushagraswami.com/)（都沒有標示授權，只參考功能；轉換與內建畫面都自己寫）',
  },
  'chara-theater': {
    readme:
      '角色檔案劇場：最多 16 個角色做成手機遊戲風的角色畫面。每個角色有立繪與造型（最多 8 張）、星級、標誌、一句話、資料、能力條、技能、故事、語音（可放音檔）。玩家在一覽選角色、點立繪會說話並增加好感度，故事與語音可以設好感度才公開；有背景音樂、只看立繪、手機直式版面。5 種畫面樣式、8 種風景背景或自己的圖。匯出單一 HTML 與每個角色一張 1920×1080 的圖',
    sources: '[misosiru714/chara-theater](https://github.com/misosiru714/chara-theater)',
    attribution:
      '[misosiru714/chara-theater](https://github.com/misosiru714/chara-theater)（沒有標示授權，只參考功能；畫面、範例角色與文字都自己做）',
  },
  'hand-prop': {
    readme:
      '立繪加手與道具：放一張去背的立繪，點一個道具就連手一起加上去。16 種手勢（握、捏、托、提、比 YA、手指愛心…）、80 種道具（飲料、食物、小東西、武器與法器、玩偶、頭飾、眼鏡）都能換色，也能拿自己的圖；10 種袖子與手套、指甲油、膚色從立繪上點一下取得。可以左右相反、躲到立繪後面、用橡皮擦擦掉多的部分、調線條粗細、整張描邊。存完成圖或只有手與道具的透明圖',
    sources: '[立ち絵着せ替え＆手素材メーカー](https://ohav-assist-maker.pages.dev/)',
    attribution:
      '[立ち絵着せ替え＆手素材メーカー](https://ohav-assist-maker.pages.dev/)（素材是作者的商品，沒有使用；手、道具與頭飾都是本站自己畫的向量圖，只參考「疊手與小物、用橡皮擦修掉超出的部分」這個用法）',
  },
  'picker-maker': {
    readme:
      '捏角色網頁：把自己畫的分層圖變成大家可以捏角色的網頁。放一個 PSD，群組就是部位（瀏海、衣服…）、圖層就是零件，遮色片、剪裁與色彩增值都照著疊；沒有 PSD 也可以放一組 PNG 或 ZIP。每個部位可以設一定要選、可以選好幾個、跟著別的部位、選到誰時藏起誰，給一組可以換的顏色（黑線與亮部會留著）。匯出單一 HTML：挑零件、換色、隨機（可以鎖住）、存全身與頭像的 PNG、用一串造型碼分享，還會寫上你訂的使用範圍。內建 15 個部位、99 個零件的範例，可以下載範例的 PSD 照著畫',
    sources: '[Meiker](https://meiker.io/)',
    attribution:
      '[Meiker](https://meiker.io/)（只參考「分圖層的 PSD 變成換裝遊戲」這個想法，沒有讀它的程式，也沒有使用任何製作器裡的圖與文字；介面、規則與範例的零件都是本站自己做的）',
  },
  'online-table': {
    readme:
      '線上跑團桌：開一間房間，把連結傳給玩家，大家就在同一張桌面上跑團，不用註冊。格子地圖（11 張內建，也可以放自己的圖），桌面可以從平面切成立體；棋子有圖、數值與異常狀態，可以貼上 CCFOLIA 的角色；法術範圍、遮罩、箱子、牌子、畫線、量距離。聊天有分頁、密語、立繪與差分，直接打指令擲骰（BCDice，336 種規則，有立體骰子和祕密擲骰）。還有先攻表、牌組與手牌、共用筆記、場景切換、切入、背景音樂、投票點名、鬧鐘、自訂表，紀錄可以存成和 CCFOLIA 同格式的 HTML。房間在 GM 的瀏覽器裡（GM 的頁面要開著），大家的瀏覽器直接互連；遮罩底下、藏起來的棋子、密語和別人的手牌不會傳到不該看到的人那裡',
    sources: '[たいたい竹流／どどんとふ２](https://funi.onlinesession.app/DodontoF2)',
    attribution:
      '[たいたい竹流／どどんとふ２](https://funi.onlinesession.app/DodontoF2)（沒有寫授權，只對照功能與操作；程式、介面、地圖與文字都是本站自己做的）。連線用 [Trystero](https://github.com/dmotz/trystero)（MIT），擲骰用 [bcdice-js](https://github.com/bcdice/bcdice-js)（BSD-3-Clause）',
  },
  'stream-goods': {
    readme:
      '給直播主的小東西，選一種樣子（14 種，顏色與小圖案可以改）就一整套換好：這週的直播時間表（橫的、方的、直的三種大小，一列一天、格子、直欄三種排法，可以放角色的立繪，沒開台的可以不列）、頻道頁下面的資訊面板（最多 12 塊，320 px 寬、存成兩倍大）、有人追隨、訂閱、送訂閱、贊助、揪團、加入會員時跳出來的動畫（五種進場、撒小圖案、放角色的圖，存成透明的 GIF、WebP、APNG 放進 StreamElements、Streamlabs）、訂閱徽章（七種外形、最多九級，72、36、18 px）；一次存成 ZIP',
    sources: '（本站原創）',
  },
  'talk-sprite': {
    readme:
      '說話立繪：放閉嘴和張嘴兩張去背的圖，角色就會跟著聲音張嘴、彈跳，有閉眼的圖還會眨眼；只有一張圖時可以在圖上畫一個嘴巴（八種樣子，可以用膚色蓋掉原本的嘴）。最多 12 個表情，直播時按數字鍵換；大聲時跳起來、換成別的表情。匯出一個 HTML 放進 OBS 的瀏覽器來源，直接讀 OBS 混音器的音量，不用麥克風的權限；也可以照一段台詞的聲音檔存成透明的動圖、有聲音的 MP4 或透明 WebM。沒有圖時有 16 個內建人物、6 種表情可以先玩',
    sources: '[veadotube mini](https://olmewe.itch.io/veadotube-mini)',
    attribution:
      '[veadotube mini](https://olmewe.itch.io/veadotube-mini)（只參考「用幾張圖就能跟著聲音說話」這個想法，沒有讀它的程式，也沒有使用它的圖與文字；規則、動作、嘴巴的樣子都是本站自己做的）',
  },
  'era-check': {
    readme:
      '選地方（台灣、日本、中國、英國、歐洲大陸、美國）與年份，列出一百多樣東西那時候還沒有、有但少見、常見，還是已經少見：手電筒、電話、指紋、手槍、速食麵都有。每一段都寫年份、普及到哪裡、資料的名稱，查不到的就寫沒查到，還沒有的會建議可以改寫成什麼。可以照種類或場面（案發現場、醫院、廚房…）看；把大綱或劇本貼進去，會標出那一年還沒有的東西；還有每天換一組的十題小測驗',
    sources: '[それもうあった？](https://existed.tools.niwatoliver.dev/)（只參考功能）',
    attribution:
      '[それもうあった？](https://existed.tools.niwatoliver.dev/)（おりばー／@oliver_diary；未標示授權，只參考功能，沒有使用它的考證資料、文字與圖；資料是本站另外查的，出處寫在每一條）',
  },
  'spin-viewer': {
    readme:
      '把立繪做成可以用手指轉一圈的角色，不用 AI、也不用 3D 模型：放一張去背的全身圖就會鼓成立體，再放側面、背面，那幾個角度就和原圖一樣；三視圖放進來會自動切開。有原地轉一圈的影片（MP4、WebM、GIF）或每個角度各一張圖時直接用它們，會自動找出轉完一圈的地方。檢視器可以拖、甩、照八個方向跳，四種速度，相鄰兩張淡入淡出，點一下換表情差分，也可以只在正面左右擺。存成一個不用連網的 HTML（放進 OBS 只有角色）、GIF／WebP／APNG、MP4、透明 WebM、八個方向的圖或每一張 PNG。沒有圖時有 24 個內建人物可以先玩；附兩段給外部 AI 畫三視圖、做轉圈影片的提示詞。可以裝進壓克力方盒、圓筒、玻璃鐘罩或放上轉台，14 種現成搭配，底座的材質、圖案、名牌、發光，盒子裡的背板與後面的佈景都能換；看的時候可以切全身、半身、臉部，放大與全螢幕。最多 10 個角色排上展示架一起轉，整個架子存成一個網頁、動圖或影片',
    sources:
      '[ojigineko_tips／立繪轉一圈的文章](https://x.com/ojigineko_tips/status/2135696937953468557)（只參考做法）、[haskaomni/mawari](https://github.com/haskaomni/mawari)（MIT；展示盒與展示架的功能）',
    attribution:
      '[ojigineko_tips／立繪轉一圈的文章](https://x.com/ojigineko_tips/status/2135696937953468557)（未標示授權；只參考「角度各一張圖、相鄰兩張淡入淡出、用手指拖著轉」的做法與功能，沒有使用文章的提示詞、圖、影片與網頁程式；鼓成立體的算法、介面、提示詞、內建人物都是自己做的）、[haskaomni/mawari](https://github.com/haskaomni/mawari)（MIT；壓克力盒、底座、佈景、取景、收藏櫃的功能，畫法、佈景與架子都是自己做的）',
  },
  'full-figure': {
    readme:
      '全身立繪：選零件組成一個全身的角色。八種體型（含魁梧、圓潤、少年少女、小孩）、兩隻手各 15 種姿勢、六種站法；28 件上衣、21 種外套與披風、23 種褲子與裙子、19 種鞋子、47 種手上的東西，加上扁平風頭像的髮型、五官、帽子、獸耳、翅膀；衣服會跟著體型變。36 套衣服一鍵整套換，14 組人的配色、18 組衣服的配色，也可以一個一個顏色改；可以隨機抽、鎖住不想換的部分。切換全身、半身、胸像，存成透明的 PNG／WebP／SVG，16 種表情的差分一次存成 ZIP，還能存分層 PSD 到繪圖軟體接著畫',
    sources: '[CHARAT](https://charat.me/)',
    attribution:
      '[CHARAT](https://charat.me/)（只參考「選零件組成全身的角色」這個想法，沒有讀它的程式，也沒有使用它的圖與文字；零件、配色、範例的人都是本站自己畫的）',
  },
  'hero-mini': {
    readme:
      '立體冒險者棋子：選零件捏一個可以 3D 列印的角色棋子。12 個種族（精靈、矮人、獸人、哥布林、龍人、貓人、骷髏…）、男女與四種體型、14 種髮型、12 種上衣與盔甲、8 種褲子與裙子、12 種帽子與頭盔、34 種武器與道具（盾牌有 7 種紋章）、披風與翅膀、20 種姿勢，手會真的握住武器；5 種底座、12 種地面，可以刻名字、留磁鐵洞。18 個範例、隨機抽一個、12 組配色。存成一整塊封閉的 STL（28～75 mm 或自己打）、有顏色的 GLB、透明的圖、轉一圈的動圖與影片，一整團的 STL 一次存成 ZIP',
    sources: '[Hero Forge](https://www.heroforge.com/)',
    attribution:
      '[Hero Forge](https://www.heroforge.com/)（只參考「選零件組成可以列印的立體棋子」這個想法，沒有讀它的程式，也沒有使用它的模型、圖與文字；模型、姿勢、配色、範例都是本站自己做的）',
  },
  'sewing-pattern': {
    readme:
      '服裝紙型產生器：選每個部位的樣子，做出可以剪布的實際大小紙型。女性、男性、兒童、娃娃、布偶五種身體共 27 個尺寸，也能填自己量的 16 個數字；上衣、洋裝、裙子、褲子、披風，8 種領子、3 種領口、5 種穿脫方式、6 種袖子、4 種袖口、5 種裙子、4 種褲管，長短與抽皺的量用滑桿調，會寫「140 公分縮成 70 公分」。旁邊用布料模擬把紙型縫起來穿在人台上，點衣服的部位就能改，改到的紙型變成淡藍色；16 個範本、9 種布料、5 種花色。紙型帶縫份、合印、摺雙、布紋線，附這件衣服自己的縫製順序圖、布要買多長、材料清單與每對縫線的長度檢查。存成分頁 PDF（A4、A3、Letter，有拼法與 5 公分校正方塊）、一整張的 PDF、公釐單位的 SVG、總圖與正面背面的 PNG。紙型是算出來的，沒有實際縫過，要先試做',
    sources: '[sion（@tamamoclub）的型紙作成工具](https://x.com/tamamoclub/status/2136020184922267975)',
    attribution:
      '[sion（@tamamoclub）的型紙作成工具](https://x.com/tamamoclub/status/2136020184922267975)（開發中、還沒公開的工具；只看過貼文的說明與截圖，參考「選部位、看立體、出紙型」的功能，沒有使用它的紙型、圖片與文字，版型、算式、圖都是本站自己做的）',
  },
  'slime-squish': {
    readme:
      '史萊姆捏捏樂：一隻會晃、會彈的軟軟的史萊姆，用滑鼠、手指或鍵盤戳、拉、捏、拍、壓扁，力氣、範圍、軟硬、會晃多久都能調。23 種造型（圓頂、水滴、方塊、布丁、貓耳、熊、幽靈、章魚…）、13 種質感（果凍、麻糬、液態金屬、珍珠、岩漿…）、19 種眼睛、14 種嘴巴，肚子裡可以放劍、骨頭、金幣或自己的圖，頭上可以戴王冠、帽子；16 個範本與隨機配一隻。15 種動作與錄下自己怎麼玩，存成背景透明的動態 WebP、APNG、GIF、MP4，一次存一整組（待機、攻擊、被打、倒下加六張表情差分），或做成玩家可以自己戳、戳滿幾下給線索的網頁，也有放進 OBS 的版本',
    sources: '（本站原創）',
  },
  'hand-motion': {
    readme:
      '手部動作參考：畫手用的立體參考，也能當畫圖 AI 的參考圖。133 個動作：69 個自己擺的跑團手勢（單手與雙手握劍、匕首、斧頭、弓、手槍、法杖、施法、結印、抽牌、擲骰、彈硬幣、開卷軸、比心、數字、牽手、握手…）與 64 個會動的手部動作（招手、敲桌、按、滑、抓握、攀爬、兩手接力…）。停在任何一格、轉到任何角度，手背、掌心、指尖正面等七個角度一按就到；拖指尖就能自己彎手指，整段動作都跟著改。人手與機械手、左右手、膚色、指甲、胖瘦，手上的東西約 80 種可以換。四種圖：立體、線稿（含指甲與皺褶）、深度圖、OpenPose 骨架；存成透明的圖、分解動作排成一張、動圖與影片、轉一圈、GLB、給 AI 的提示詞',
    sources: '[kevintngo/handcraft](https://github.com/kevintngo/handcraft)',
    attribution:
      '[kevintngo/handcraft](https://github.com/kevintngo/handcraft)（MIT，64 個手部動作與機械手的模型轉換自它的資料，中文名稱與說明重寫；播放、改彎、畫法、匯出是本站自己寫的。人手的模型、69 個跑團手勢、手上的東西都是本站自己做的）',
  },
  'gym-motion': {
    inspirationName: 'TalktoFit 3D Exercises',
    readme:
      '健身與運動動作：畫運動、打鬥、健身場景時的立體參考，也能當畫圖 AI 的參考圖。680 個會動的動作分 17 類（深蹲、弓步、硬舉、臥推、伏地挺身、推舉、肩膀、手臂、划船、引體向上、核心、爆發、懸吊、伸展、有氧與游泳…），用中文、英文、肌肉或器材都找得到；男性與女性各一套，槓鈴、啞鈴、滑輪、機器跟著動。用到的肌肉照用力的程度變紅，可以只看一塊，也能點身體找練那裡的動作；每個動作有兩三種常見的錯誤，正確與錯誤一鍵互換，畫面會轉到看得清楚的角度。四種圖：立體、線稿、深度圖、OpenPose 骨架；存成透明的圖、分解動作排成一張、動圖與影片（正確與錯誤並排、轉一圈）、會動的 GLB、BVH、給 AI 的提示詞，也能把姿勢送到人物姿勢參考、角色提示詞、布料皺褶參考與立體捏角色。每個動作有一步一步的做法、要準備的東西，也能只看暖身、訓練或收操伸展。另一頁「訓練表與紀錄」：選一週幾天、有什麼器材、想練什麼，馬上排好一週的訓練表，印成可以打勾的 A4；估第一次該拿多重的啞鈴；記下每一組，看大約最多能舉多重和進步的圖',
    sources:
      '[cihataykas/talktofit-3d-exercises](https://github.com/cihataykas/talktofit-3d-exercises)、[devteamdrew/gym3d](https://github.com/devteamdrew/gym3d)',
    attribution:
      '[cihataykas/talktofit-3d-exercises](https://github.com/cihataykas/talktofit-3d-exercises)（MIT，680 個動作、常見的錯誤、男女身體與肌肉的範圍轉換自它的資料，壓成約十七分之一；中文名稱是本站翻譯，播放、畫法、篩選、匯出是本站自己寫的；沒有使用它的名稱與標誌）、[devteamdrew/gym3d](https://github.com/devteamdrew/gym3d)（MIT，機器與長椅的模型，隨 TalktoFit 3D Exercises 一起取得）',
  },
  'gym-plan': {
    inspirationName: 'Free Trainer',
    sources: '[genneel/free-trainer](https://github.com/genneel/free-trainer)',
    attribution:
      '[genneel/free-trainer](https://github.com/genneel/free-trainer)（沒有寫授權，只參考有哪些功能；課表的分法、挑的動作、份量、啞鈴重量的比例、做法的文字與圖都是本站自己做的，沒有使用它的程式、資料、圖片與影片連結）',
  },
  'hair-strands': {
    inspirationName: 'AnyHair',
    readme:
      '頭髮模型轉髮絲：把雕刻的、AI 做的、一片一片的 3D 頭髮或鬍子模型，在瀏覽器裡變成幾萬根髮絲。放 GLB、VRM、FBX、OBJ 進來，整個角色也行，會自動找出頭髮；沒有模型就用內建的 14 種（大波浪、公主切、雙馬尾、麻花辮、狼尾、落腮鬍…）。一根分成幾根、毛躁、波浪、捲、聚成一束、亂翹、長短都能調，七種現成的造型、14 種髮色或模型原本的顏色，寫實與動漫兩種畫法；頭髮會被風吹、跟著轉頭、甩頭、點頭、跳。可以左右對照原本的模型、看髮流。存成透明的圖（可以只留頭髮，疊在角色圖上）、好幾個角度排成一張、動態 WebP、GIF、MP4，或給 Blender、Unreal、Maya 的髮絲檔（Alembic），或給遊戲用的髮片與實心髮束（GLB）。檔案都留在瀏覽器裡',
    sources: '[baitouwuya/any-hair](https://github.com/baitouwuya/any-hair)',
    attribution:
      '[baitouwuya/any-hair](https://github.com/baitouwuya/any-hair)（Apache-2.0，找髮流、長髮絲、分束與髮絲檔屬性的做法參考它改寫，程式用 TypeScript 重新寫；原作附的 27 個 GLB 範例是 AI 產生的、沒有寫來源，沒有使用。造型、髮色、畫法、晃動、髮片、動圖與內建的頭髮都是本站自己做的）',
  },
  'cloth-folds': {
    readme:
      '布料皺褶參考：把衣服穿到立體人偶身上，用真的布料模擬算出皺褶，給畫衣服時參考，也能當畫圖 AI 的參考圖。30 件衣服（襯衫、帽 T、百褶裙、長禮服、大衣、斗篷、和服、袴…）、16 組整套、9 種布料，鬆緊、長短、顏色都能改；沿用人物姿勢參考的 245 個姿勢，椅子、王座也坐得下去。可以直接用手拉布、釘住，加風，轉圈、走路、跑、跳，停在喜歡的那一刻。另有七種基本褶子（管狀、垂墜、之字、螺旋、半鎖、落、靜止）與桌巾、窗簾、旗子等 8 種練習。六種看法：立體、明暗分階、線稿、法線圖、深度圖、拉扯圖；存成多角度的圖、動圖與影片、GLB、給 AI 的提示詞',
    sources: '[ycwdjb599-hub/ThreadFit](https://github.com/ycwdjb599-hub/ThreadFit)',
    attribution:
      '[ycwdjb599-hub/ThreadFit](https://github.com/ycwdjb599-hub/ThreadFit)（MIT，布料模擬、裁片縫合、布碰身體的做法參考它改寫；原作附的 AC03 衣服、貼圖、人體、動作與碰撞資料不在 MIT 範圍內，全部沒有使用，衣服的版型、布料、姿勢、練習都是本站自己做的）',
  },
  'modeling-terms': {
    readme:
      '3D 建模用語圖解：請 AI 做 3D 模型時，知道那一招叫什麼、要講到什麼程度。100 個用語分 12 類（基本構造、編輯網格、長出形狀、細分與變形、雕刻與布線、材質與貼圖、燈光與鏡頭、著色器、骨架、減量與輸出、3D 列印…），每一個都有可以轉、可以停在任何一步、可以看線框的立體示範，拉數值時示範和指令裡的數字一起變。附什麼時候用、說得太含糊會怎樣、常見的錯、Blender／Maya／three.js 各叫什麼。「步驟」把好幾個用語排成一整份指令（8 個現成的：寶箱、藥水瓶、可以列印的棋子、地城磚…），「規則」寫好單位、座標、命名，「測驗」練習看示範認名字、從白話找用語、自己寫指令。示範可以存成圖、動圖、影片與 GLB',
    sources: '[コトカタ](https://kotokata.makery.co.jp/modeling)',
    attribution:
      '[コトカタ](https://kotokata.makery.co.jp/modeling)（未授權；只參考「用會動的 3D 示範講解建模用語、附上給 AI 的指令與練習」這個想法和常見用語的範圍，沒有使用它的文字、指令、示範與程式，全部是本站自己寫、自己做的）',
    },
  'figure-viewer': {
    readme:
      '3D 角色檢視器：不用開 DAZ Studio，在瀏覽器直接打開自己買的 DAZ 角色（商品的 ZIP 或整個素材庫資料夾），檔案只在自己的裝置上讀。點衣服、頭髮就會穿上，貼著體型走；體型與表情的滑桿、材質、DAZ 的姿勢檔都能用。也收 VRM、GLB、FBX、OBJ、STL、PLY，讀不到的時候會說缺哪個檔案。沒有骨架的人物模型可以裝上骨架：自動找出 19 個關節，在畫面上拖準就能走路、跳舞、擺姿勢，再存成 VRM 或 GLB。附走路、跳舞等七個動作與兩百多個姿勢，也能放自己的 BVH、FBX、GLB、VRMA。頭髮、裙襬會晃、會被風吹；打開重力之後身體有重量，肌力越小越往下垂，拉到 0 會癱倒在地上，可以推、可以按住拉。六種燈光、八個角度，存透明 PNG、WebP、APNG、GIF、WebM、MP4；DAZ 的角色連衣服可以存成一個 GLB',
    sources: '[かぶきんがー／AI製DAZモデルビューア](https://x.com/kabukinger/status/2135885810968981926)',
    attribution:
      '[かぶきんがー／AI製DAZモデルビューア](https://x.com/kabukinger/status/2135885810968981926)（未授權；只參考貼文與解說文章寫的功能，沒有使用它的程式與素材）；DAZ 檔案格式的讀法參考 [import-daz](https://github.com/HighCWu/import-daz)（Thomas Larsson，BSD-2-Clause）、[MidnightArrowStudios/dufman-legacy](https://github.com/MidnightArrowStudios/dufman-legacy)（MIT）、[LucasDash/dson-valve](https://github.com/LucasDash/dson-valve)（MIT）與 DAZ 公開的 DSON 格式說明改寫；沒有附任何 DAZ 的素材，附的角色是站內「立體捏角色」做的',
  },
  'avatar-studio': {
    readme:
      '立體捏角色：在瀏覽器裡做一個動漫風的立體角色，手機也能用。26 個現成角色、10 種體型，也能載入自己下載的 anime-body 動漫人體（調身高、三圍、胖瘦與臉型，衣服、髮型、姿勢都套得上去）；另有男女兩種 VRoid 素體，調身高、頭的大小、腿長、肩寬、胖瘦；Siroino 素體可以把手臂、胸部、腰、臀部、腿分開調；還有寫實人體，調性別、年齡、身高、體重、肌肉與六十幾個細部，也能放一張照片自動對出臉型（照片不會離開你的裝置）；自己下載的髮型與服裝（VRM、GLB、FBX、OBJ）可以載入來戴、來穿，會照現在的身材改大小，工具裡附可以下載的地方，也內建 6 頂整頂髮型和 6 套整套服裝（大衣、圍裙洋裝、機能服、禮服、帽T）。隨機一鍵換長相、髮型、衣服或配色；眼型、瞳孔、睫毛、眉毛、異色瞳，眼睛裡會跟著角度移動的圓點、星芒或水潤亮點，25 種表情還能細調；瀏海、鬢髮、後髮、綁髮分開挑，也可以直接在畫面上一縷一縷梳、撫平、捏成束、弄蓬、剪、染、加、拔，自己抓起來綁成反穿、三股辮、魚骨辮、扭繩或丸子（可以調多緊）、一刀剪齊、整頭染內層或挑染、頭髮的反光可以換成鋸齒狀、把 15 種髮飾別在任何位置，還有兩種日本髮和九種鬍子；上衣、下身、外套、襪子、鞋子、手套、領口、腰間、機能配件九個部位（有露出肩膀的落肩長外套、臂章、袖口綁繩、腿環、護膝），16 種花紋，另有帽子、眼鏡、獸耳、角、光環、翅膀、尾巴等配件；沿用人物姿勢參考的姿勢，也能拖圓點自己擺，手上可以拿武器和道具；散步、走路、小跑到衝刺可以拉速度，腳踩地不打滑。存透明 PNG、位置都一樣的整組表情差分（ZIP）、呼吸眨眼或轉圈的動圖（WebP、GIF、APNG、MP4）、從線框到上色再跳舞的「建模過程」短片、GLB（可以選少面數），以及有骨架、手指、表情、會搖的頭髮與裙子的 VRM 1.0',
    sources:
      '[azakhary/humanoit](https://github.com/azakhary/humanoit)、[vibegameengine/mesh-2-hair](https://github.com/vibegameengine/mesh-2-hair)、[aigamedev916/anime-body](https://github.com/aigamedev916/anime-body)、[MakeHuman](https://github.com/makehumancommunity/makehuman)、[VRoid Studio β 版的基本模型](https://opengameart.org/content/vroid-studio-cc0-models)、[SiroinoSotai](https://booth.pm/ja/items/8268676)、[andrewtdiz/anime-pilot](https://github.com/andrewtdiz/anime-pilot)',
    attribution:
      '[azakhary/humanoit](https://github.com/azakhary/humanoit)（MIT，在瀏覽器裡捏身體與臉、弄頭髮、穿衣服、擺姿勢、匯出的做法參考它改寫；原作附的角色、衣服、頭髮與貼圖另有發行者的條款，全部沒有使用，身體、臉、髮型、衣服、配件都是本站用算式做的）、[vibegameengine/mesh-2-hair](https://github.com/vibegameengine/mesh-2-hair)（MIT，頭髮筆刷有哪幾種與鬍子的分類參考它的說明；程式是自己寫的）、[aigamedev916/anime-body](https://github.com/aigamedev916/anime-body)（程式 Apache-2.0，讀它的模型檔、照尺寸變形、皮膚與表情的算法參考它改寫；模型檔另有條款，本站沒有附上，使用者自己下載、只在自己的瀏覽器裡用）、[MakeHuman](https://github.com/makehumancommunity/makehuman)（寫實人體的網格、變形資料、皮膚、眉毛、睫毛，CC0；它的程式是 AGPL，沒有使用）、[VRoid Studio β 版的基本模型](https://opengameart.org/content/vroid-studio-cc0-models)（VRoid 素體的網格、表情、皮膚與五官的圖，和內建的 6 頂整頂髮型、6 套整套服裝，CC0；正式版附的模型不是 CC0，沒有使用）、[SiroinoSotai](https://booth.pm/ja/items/8268676)（CC0，Siroino 素體脖子以下的網格、骨架與體型變形整理自它；頭接 VRoid 素體的，皮膚的顏色自己算）、[andrewtdiz/anime-pilot](https://github.com/andrewtdiz/anime-pilot)（MIT，步伐、眼睛的亮點、側臉修正、頭髮鋸齒反光的做法參考它改寫；它的角色造型、名稱、標誌與參考圖沒有使用）',
  },
  'sheet-model': {
    readme:
      '設定圖與 3D 模型：放一張角色設定圖（三視圖、四視圖、八面圖），自動去背、切成一個一個角度，量好中心軸、頭頂和鞋底，再檢查正面和背面、左側和右側有沒有互相矛盾，圈出差在哪裡。照每個角度的剪影在瀏覽器裡捏出有顏色的立體草模，可以轉、可以存成 GLB，也能送到「3D 角色檢視器」裝上骨架。自己做好的模型（GLB、VRM、FBX、OBJ、STL、PLY）放進來會自動對齊，用外框線、疊在一起、左右各半、差異圖比對每個角度，算出重疊幾 %；還能看灰模、檢查破洞、藏起某幾件、擺姿勢找穿模。存全部角度對照圖、繞一圈的圖、設定圖→灰模→上色→對照→轉一圈的展示動畫、輪廓表，也能打包給 dollkit',
    sources: '[king78122/dollkit](https://github.com/king78122/dollkit)',
    attribution:
      '[king78122/dollkit](https://github.com/king78122/dollkit)（MIT；切開設定圖、互相矛盾的檢查、剪影重疊的算法、破洞與穿模的檢查、展示動畫的順序參考它改寫。原作是 Claude Code 技能加 Blender 腳本，由 AI 在自己電腦上建模；本站沒有 AI，草模是自己寫的算法從剪影捏出來的，範例的設定圖與模型也是本站自己做的）',
  },
  'animal-booth': {
    readme:
      '動物玩偶拍貼機：44 種毛茸茸的立體動物，捏臉（14 種眼睛、異色瞳、22 種臉上的記號）、換毛色與花紋、耳朵尾巴自由混搭；68 套成套造型，兩百多件上衣、外套、帽子、眼鏡、鞋子、背飾與手上的道具，每一件都能改三個顏色和 16 種布料花樣，手舉牌可以寫字。一到四隻一起拍，46 種姿勢、14 種舞蹈、28 種表情、32 種背景與自己的圖、6 種燈光，拖曳就能換角度；按「開拍」會拉開布幕倒數 3、2、1，拍完把相片印出來。10 種版面（直條四格、兩排、一大三小、拍立得、手機桌布…）、16 組配色、9 種濾鏡、13 種塗鴉筆、46 種貼紙與文字貼紙。存 PNG、JPEG、4×6 沖洗用、每一格分開（ZIP）、去背、會跳舞的動圖（WebP、GIF、APNG）與 MP4',
    sources: '[Plush Booth](https://yuuuulll35.github.io/plush-booth/)',
    attribution:
      '[Plush Booth](https://yuuuulll35.github.io/plush-booth/)（@gimgane051407 作，未授權；只參考「捏動物玩偶、換衣服、拍四格拍貼、拍完塗鴉」的玩法，沒有使用它的模型、圖片、文字與程式，玩偶、衣服、背景、貼紙都是本站用算式做的、畫的）',
  },
  'log-theater': {
    readme:
      '日誌對話劇：讀 CCFOLIA 的 HTML 日誌（新舊兩種格式、多個分頁檔可以合併），選分頁、去掉擲骰與閒聊，變成一行一句的台本；日誌裡的頭像會變成角色的表情。台本可以直接改，也能從頭自己寫：換背景、登場退場、換表情、音樂、章節、6 種效果。8 種內建風景與自己的背景圖、7 種對話框、16:9／4:3／1:1。匯出單一 HTML：打字機出字、自動播放、快轉、回顧、章節、記住上次看到哪裡；另有封面圖',
    sources:
      '[一幕。](https://sazano123.com/blog/89071.html)、[rururu222/ccfolia-novel](https://github.com/rururu222/ccfolia-novel)、[nagamine-rgb/adv-maker](https://github.com/nagamine-rgb/adv-maker)',
    attribution:
      '[一幕。](https://sazano123.com/blog/89071.html)、[rururu222/ccfolia-novel](https://github.com/rururu222/ccfolia-novel)、[nagamine-rgb/adv-maker](https://github.com/nagamine-rgb/adv-maker)（都沒有標示授權，只參考「日誌變成視覺小說式的回放」與「一行一個指令的台本」這兩個想法；程式、畫面、範例台本都自己寫）',
  },
  'mini-room': {
    readme:
      '微縮房間：一間切開來看的 3D 小房間，轉動時擋住視線的牆會自己收掉（或留矮牆、變透明）。12 種範本（酒館、偵探的書房、地牢、魔女的房間、和室、現代的客廳、教室、地下實驗室、太空船的艦橋、廢棄的聖堂、麵包店、龍的寶庫）、約 120 種家具與小東西、12 種地板、12 種牆；在預覽上點就放、拖曳就搬，小東西會自己放到桌面上，掛牆的會貼牆，立牌與畫可以放自己的圖。白天到只有燈光 4 種時間、從窗戶照進來的光、會搖的火光。匯出這個角度的 PNG／JPEG、轉一圈的 GIF／WebP／APNG／MP4、對齊格線的俯視地圖、GLB',
    sources:
      '[johnpolacek/three-isometric-cutaway](https://github.com/johnpolacek/three-isometric-cutaway)',
    attribution:
      '[johnpolacek/three-isometric-cutaway](https://github.com/johnpolacek/three-isometric-cutaway)（MIT；參考「面向鏡頭的兩面牆收掉、轉動時自動換邊」「牆和地板露出切面、下面墊一塊底座」的做法與酒館、墓穴、鍊金室三間示範的擺設；改成整面牆升降，家具、花紋、燈光與範本都自己寫）',
  },
  'pixel-walk': {
    readme:
      '選零件配出一個 Q 版像素小人，側面會走會跳：14 種瀏海、22 種頭髮、獸耳與角、26 種帽子、24 種衣服、26 種武器與道具、背上的東西、尾巴，共兩百多種，13 個顏色；30 個現成的角色，也可以隨機一個。走路、站著、跑、跳、攻擊、施法、防禦、受傷、倒下、揮手、歡呼、說話、坐、睡 14 種動作，最多 8 個人排成一排。匯出透明的 GIF／WebP／APNG、連續圖加 JSON 說明（給遊戲引擎），或一群人在畫面底部走來走去的 HTML（OBS 用）；也可以放自己的走路連續圖',
    attribution:
      '[yiqiangchen2026/pixel-ai-chan](https://github.com/yiqiangchen2026/pixel-ai-chan)、[cayden970207/nb3-pixel-character-craft](https://github.com/cayden970207/nb3-pixel-character-craft)（工具與說明 MIT；參考 64 × 64 一格、走路與站著各一排的規格；它們的角色圖是 CC BY-NC-SA 4.0，沒有收錄也沒有照著畫，角色、零件、動作都是本站自己畫的）',
  },
  'voxel-walker': {
    readme:
      '會轉身的像素小人：用小方塊堆出來的角色，從任何方向、任何高度看都是對的。4 種體型、15 種髮型、21 種帽子與頭飾、耳朵與角、14 種臉、18 種衣服、背上與手上的東西，10 個顏色；32 個現成的角色與 6 組隊伍，也可以隨機一個。走路、跑步、躡手躡腳、揮武器、施法、跳舞等 20 種動作，最多 6 個人排一排、三角隊形或繞圈走。匯出 GIF／WebP／APNG／MP4／PNG，與 4／8／16 方向的走路圖、RPG Maker 格式的走路圖',
    sources:
      '[loktar00/sprite-stack-animation](https://github.com/loktar00/sprite-stack-animation)',
    attribution:
      '[loktar00/sprite-stack-animation](https://github.com/loktar00/sprite-stack-animation)（MIT；參考「把每個部位切成一片一片疊起來轉」「腳踩在地上、照走過的距離決定步伐、兩節骨頭算膝蓋」的做法；改成一顆一顆方塊投影並比較前後，角色的零件、動作、範本都自己寫）',
  },
  'map-grow': {
    readme:
      '畫一小塊範例（或用一張小圖、16 種內建的），就長出一大張處處像它的新地圖：同一個編號長出來的一樣，想要的地方直接畫上去固定住、其他的配合它，走不到的地方自動挖路接起來；彩色地圖、墨線、藍圖、一格一色四種畫法，22 種地形，存成 PNG 或一格一格長出來的動圖',
    attribution:
      '[mxgmn/WaveFunctionCollapse](https://github.com/mxgmn/WaveFunctionCollapse)（MIT；重疊模型的演算法改寫，加上撞牆時只重長附近、挖路接通；範例與畫法都是本站自己做的）',
  },
  'texture-maker': {
    readme:
      '四邊接得起來的底紋：石板、磚牆、木地板、鐵板、皮革、熔岩等 38 種材質、20 種現成的，調顏色、起伏，再疊上磨損、裂縫、髒污、青苔、積水；自己的照片也能把四邊接起來。鋪開看有沒有接縫，貼在球、方塊上或走在地上看，一次打包 3D 軟體與遊戲引擎要的八張貼圖（法線、粗糙度、環境遮蔽…）',
    attribution:
      '[RodZill4/material-maker](https://github.com/RodZill4/material-maker)（MIT；由雜訊與圖樣算出高低、再算出整套貼圖的做法參考它改寫，沒有節點編輯器；材質與現成的組合都是本站自己做的）',
  },
  'ink-story': {
    readme:
      '用 ink（inkle 做《80 Days》的劇情語言）寫有分支的劇情：左邊寫、右邊馬上玩，寫錯的地方用中文說是哪一行；自動試玩幾百次，列出到得了的結局、斷掉的地方與從來沒走到的節。附五篇範例與點一下就插進去的小抄，三種排法（往下接、一次一頁、聊天）、頭像與插圖；存成傳給別人就能玩的網頁，或給 Unity、Godot 用的 .ink、.json',
    attribution:
      '[inkle/ink](https://github.com/inkle/ink)（MIT，劇情語言）；編譯與執行用 [y-lohse/inkjs](https://github.com/y-lohse/inkjs)（MIT，npm 套件）；範例劇本、小抄與玩家的畫面都是本站自己做的',
  },
  'iso-pixel': {
    readme:
      '從斜上方看下去的像素小場景：在圖上點一下就擺上房子、樹、家具、人與動物（八十多種），堆高、挖低、鋪水就有懸崖和瀑布；四季、白天到晚上、下雨下雪，晚上的窗戶與營火會照亮旁邊，水會流。14 個現成的場景（酒館、港口、雪村、地城…），存成圖、頭尾相接的動圖，或把每樣東西單獨存成透明背景的棋子',
    sources: '[cayden970207/pixel-barista](https://github.com/cayden970207/pixel-barista)',
    attribution:
      '[cayden970207/pixel-barista](https://github.com/cayden970207/pixel-barista)、[nb3-pixel-scene-craft](https://github.com/cayden970207/nb3-pixel-scene-craft)、[pixel-water-and-25d-layers](https://github.com/cayden970207/pixel-water-and-25d-layers)（程式 MIT、示範圖 CC0；角度、水與瀑布的動法參考它們改寫；所有的東西與場景都是本站用程式畫的，沒有使用原作的圖）',
  },
  gamebook: {
    readme:
      '遊戲書：一段一段寫有分支的故事，選項可以要有某樣東西、要數值夠高，或要擲骰（加總、1D100），走到某一段會拿到或失去東西、加減體力；自動檢查死路與走不到的段落，匯出傳給別人就能玩的 HTML、段落號碼打散的 A5 書（PDF），或 ink 的寫法。抉擇事件：一個場面有圖、文字和最多 5 個選項，可以先丟硬幣、擲骰或看百分比，選派誰去做，匯出玩家看的圖、主持人的總表與玩家自己選的 HTML；寫長了可以接著變成一整本遊戲書',
    sources: '（本站原創）',
  },
  'any-dice': {
    attribution:
      '[bcdice/bcdice-js](https://github.com/bcdice/bcdice-js)、[bcdice/BCDice](https://github.com/bcdice/BCDice)（BSD-3-Clause；從 npm 使用）',
  },
  'pixel-planet': {
    readme:
      '同一個編號永遠是同一顆的像素星球：地球型、乾燥、冰、熔岩、海洋群島、沒有大氣、氣態巨星、有環的、恆星、小行星、星系、黑洞共 12 種，大小、顏色、雲量、光的方向、傾斜都能調，一直自轉也沒有接縫。匯出動圖、一格一格的圖、PNG 與隨機寫好的行星資料卡',
    attribution:
      '[Deep-Fold/PixelPlanets](https://github.com/Deep-Fold/PixelPlanets)（MIT；著色器的做法改寫成逐格計算的程式）',
  },
  'vocal-harmony': {
    readme:
      '放一段清唱（音檔、影片，或直接用麥克風錄），自動找出旋律、調與和弦，用同一個人的聲音配上一部高的、一部低的和聲；哪一段加和聲、加多厚、每個音唱什麼都能改，有音色、殘響與回聲的效果，可以加伴奏；存成 MP3、WAV（也可以只存其中一部），或有畫面的 MP4，八種樣子、22 種配色',
    attribution: '[852wa/UTAMITAI](https://github.com/852wa/UTAMITAI)（MIT）',
  },
  'memory-reel': {
    readme:
      '把照片與幾句話做成瀕死前跑過眼前的走馬燈：每一張慢慢推近、淡入淡出，配上字幕、開頭與結尾的字、飄過去的彈幕、舊底片的顆粒與漏光；配樂用內建的或自己的音檔，存成有聲音的 MP4 或沒有聲音的動圖',
    attribution: '[走馬灯メーカー](https://somato.hitorikoubou.com/)（未授權；只參考想法）',
  },
  'chara-qa': {
    readme:
      '讓角色回答問題，排成一張圖：內建 12 套各 10 題（深掘、調查員、兩人的關係、反派、日常…），可以隨機抽、改題目、兩個角色一起答，放立繪，10 種樣子；題目多的時候自動分頁，空白的題組可以用連結或文字傳給別人回答',
    attribution:
      '[創作一問一答メーカー](https://o-ta.work/creative-qa/)（未授權；只參考想法，題目自己寫）',
  },
  photofit: {
    readme:
      '照目擊者的說法拼出一張警方畫像：臉型、頭髮、眼睛、眉毛、鼻子、嘴、耳朵、鬍子、皺紋、疤、眼鏡、帽子一項一項選與調，鉛筆、炭筆、鋼筆、電腦合成、條狀拼臉五種畫法；設定每個目擊者記得多準，自動畫出不一樣的版本，附案件資料的畫像單',
    sources: '（本站原創）',
  },
  'lore-wiki': {
    readme:
      '把自己的角色與世界觀寫成一個維基：八種分類的頁面（角色、世界、種族、地點、組織、事件、物品、其他），打 `[[名字]]` 就連過去，改標題時連結一起改；有封面、資料表、目錄、折疊、註腳、按了才看得到的防雷、年表、能力圖、作者筆記，還能把角色頁排成人物關係圖；10 種樣式，可以貼上 CCFOLIA 的角色；整份存成一個 HTML 檔給別人看（不公開的頁不放），或用連結傳一頁',
    attribution:
      '[創作キャラウィキ](https://oc-wiki-a4c.pages.dev/ja/)（未授權；只參考功能，版面、圖與文字自己做）',
  },
};

/** README 上半部工具表裡的其他網站（首頁「其他網站」的工具；不在 registry） */
export const EXTERNAL_DOCS = {
  jizura: {
    name: 'JIZURA 字面',
    url: 'https://tool-jx3.github.io/toolkit/tools/jizura/',
    readme:
      '貼上歌詞、點按拍點，自動排出文字 PV（歌詞動態影片）：一鍵換方案，版面、登場、特效等可以逐段替換，匯出 MP4、綠幕、黑幕或 PNG 序列（連到原作者網站的官方繁中版）',
  },
  'fantasy-map': {
    name: '奇幻世界地圖產生器',
    url: 'https://azgaar.github.io/Fantasy-Map-Generator/',
    readme:
      '一鍵產生整片大陸的奇幻世界地圖：地形、氣候、河流、國家、城鎮、文化、宗教與道路都能逐項編輯，匯出 PNG、SVG 或存成地圖檔（連到 Azgaar 的 Fantasy Map Generator 原站，英文介面）',
  },
  'pixel-grove': {
    name: '像素動畫素材庫',
    url: 'https://goemon-labs.github.io/pixel-grove/',
    readme:
      '四千種會動的像素圖：人物、魔物、動物、道具、特效、場景、遊戲介面等，每一種有五種畫風，可以存成透明的 PNG、GIF、SVG 或精靈圖，圖是 CC0、可以商用（連到 [goemon-labs/pixel-grove](https://github.com/goemon-labs/pixel-grove) 的原站，日文與英文介面）',
  },
  'sprite-pilot': {
    name: '遊戲素材包（像素與音效）',
    url: 'https://spritepilot.com/free-game-assets',
    readme:
      '118 個像素的道具、魔法、天氣、小怪與平台圖塊，150 個音效（WAV、OGG、MP3），一套像素字型與 6 組多層背景，都是 CC0、可以商用（連到 [SpritePilot](https://spritepilot.com/free-game-assets) 的原站，英文介面）',
  },
};

/**
 * 各個表的列的順序（照以前手寫的文件，三個表各不相同）。不在清單裡的工具依 registry 的順序排在後面，
 * 所以新工具不用加進來；拿掉某個清單就整個表照 registry 的順序。
 * - `readmeList`：README 上半部的工具表（含 `EXTERNAL_DOCS` 的其他網站）。
 * - `readmeRewritten`：README「本站重寫的工具」表。
 * - `attribution`：ATTRIBUTION「本站重寫的工具（靈感來源）」表。
 */
export const ORDER = {
  readmeList: [
    'magic-circle',
    'typewriter',
    'text-path',
    'discord-color',
    'speech-bubble',
    'collage-letter',
    'emotion-maker',
    'loading-maker',
    'foreground-frame',
    'scene-transition',
    'status-bar',
    'cutin',
    'character-select',
    'character-editor',
    'chat-window',
    'message-box',
    'ui-frame',
    'portrait-size',
    'bg-remover',
    'height-board',
    'room-zip',
    'scenario-text',
    'table-buttons',
    'image-split',
    'review-grid',
    'crossword',
    'cipher-maker',
    'jigsaw',
    'lock-maker',
    'terminal-prop',
    'scratch-card',
    'clue-map',
    'lock-screen',
    'id-ticket',
    'handout-maker',
    'seal-maker',
    'crest-maker',
    'card-print',
    'pair-maker',
    'skill-card',
    'ai-fail',
    'rank-chart',
    'char-chart',
    'polaroid',
    'relation-chart',
    'family-tree',
    'prose-card',
    'captcha-card',
    'social-post',
    'pl-profile',
    'mystery-cast',
    'qr-maker',
    'color-palette',
    'acrylic-goods',
    'video-anim',
    'gif-combiner',
    'music-frame',
    'ambience-mixer',
    'voice-fx',
    'spectro-puzzle',
    'geo-bloom',
    'vhs-frame',
    'coc-dice',
    'coc-sheet',
    'coc-npc',
    'npc-names',
    'house-rules',
    'grid-maker',
    'map-editor',
    'floor-plan',
    'world-map',
    'tile-map',
    'combat-tracker',
    'explore-turns',
    'coc-chase',
    '5e-calc',
    'fantasy-gen',
    'floria-veins',
    'yuyake-sheet',
    'plot-deck',
    'ccfolia-batch',
    'char-cutin',
    'cross-section',
    'jizura',
    'fantasy-map',
    'pixel-grove',
    'sprite-pilot',
    'anime-rig',
    'coc-typesetter',
    'scenario-editor',
    'obs-tachie',
    'bg-motion',
    'screenshot-fx',
    'map-fx',
    'metro-map',
    'beam-puzzle',
    'star-map',
    'icon-maker',
    'token-maker',
    'session-log',
    'session-report',
    'session-calendar',
    'world-calendar',
    'scenario-timeline',
    'pdf-compress',
    'log-converter',
    'psd-studio',
    'textbox',
    'battlemap',
    'text-fx',
    'lyric-fx',
    'rpg-screenshot',
  ],
  readmeRewritten: [
    'battlemap',
    'text-fx',
    'lyric-fx',
    'rpg-screenshot',
    'textbox',
    'portrait-size',
    'text-path',
    'collage-letter',
    'status-bar',
    'message-box',
    'chat-window',
    'obs-tachie',
    'icon-maker',
    'color-palette',
    'typewriter',
    'height-board',
    'emotion-maker',
    'cutin',
    'scene-transition',
    'loading-maker',
    'bg-motion',
    'screenshot-fx',
    'map-fx',
    'ui-frame',
    'character-editor',
    'foreground-frame',
    'room-zip',
    'log-converter',
    'psd-studio',
    'session-log',
    'session-report',
    'session-calendar',
    'pdf-compress',
    'coc-typesetter',
    'scenario-editor',
    'gif-combiner',
    'video-anim',
    'magic-circle',
    'pair-maker',
    'character-select',
    'acrylic-goods',
    'music-frame',
    'bg-remover',
    'coc-dice',
    'coc-npc',
    'npc-names',
    'grid-maker',
    'anime-rig',
    'coc-sheet',
    'map-editor',
    'ai-fail',
    'discord-color',
    'scenario-text',
    'house-rules',
    'speech-bubble',
    'floor-plan',
    'rank-chart',
    'scratch-card',
    'clue-map',
    'crossword',
    'review-grid',
    'polaroid',
    'char-chart',
    'lock-screen',
    'id-ticket',
    'relation-chart',
    'family-tree',
    'prose-card',
    'captcha-card',
    'social-post',
    'geo-bloom',
    'vhs-frame',
    'handout-maker',
    'token-maker',
    'qr-maker',
    'pl-profile',
    'scenario-timeline',
    'ambience-mixer',
    'world-map',
    'tile-map',
    'combat-tracker',
    '5e-calc',
    'fantasy-gen',
    'floria-veins',
    'plot-deck',
    'ccfolia-batch',
    'char-cutin',
    'cross-section',
    'yuyake-sheet',
    'skill-card',
  ],
  attribution: [
    'battlemap',
    'text-fx',
    'lyric-fx',
    'rpg-screenshot',
    'textbox',
    'portrait-size',
    'text-path',
    'collage-letter',
    'status-bar',
    'message-box',
    'chat-window',
    'obs-tachie',
    'icon-maker',
    'color-palette',
    'typewriter',
    'height-board',
    'emotion-maker',
    'cutin',
    'scene-transition',
    'loading-maker',
    'bg-motion',
    'screenshot-fx',
    'map-fx',
    'character-editor',
    'foreground-frame',
    'room-zip',
    'log-converter',
    'psd-studio',
    'session-log',
    'session-report',
    'coc-typesetter',
    'scenario-editor',
    'gif-combiner',
    'video-anim',
    'magic-circle',
    'pair-maker',
    'character-select',
    'acrylic-goods',
    'music-frame',
    'bg-remover',
    'coc-dice',
    'coc-npc',
    'npc-names',
    'grid-maker',
    'coc-sheet',
    'map-editor',
    'ai-fail',
    'discord-color',
    'scenario-text',
    'house-rules',
    'speech-bubble',
    'floor-plan',
    'rank-chart',
    'char-chart',
    'review-grid',
    'polaroid',
    'crossword',
    'scratch-card',
    'clue-map',
    'lock-screen',
    'id-ticket',
    'relation-chart',
    'family-tree',
    'prose-card',
    'captcha-card',
    'social-post',
    'geo-bloom',
    'vhs-frame',
    'handout-maker',
    'session-calendar',
    'ui-frame',
    'pdf-compress',
    'token-maker',
    'qr-maker',
    'pl-profile',
    'scenario-timeline',
    'ambience-mixer',
    'world-map',
    'tile-map',
    'combat-tracker',
    '5e-calc',
    'fantasy-gen',
    'floria-veins',
    'plot-deck',
    'ccfolia-batch',
    'char-cutin',
    'cross-section',
    'yuyake-sheet',
    'skill-card',
    'anime-rig',
  ],
};

/**
 * 作者清單（README 與 ATTRIBUTION 的開頭）。清單從 registry 推出來：每個已上線工具的靈感來源作者都會列出，一位只列一次。
 * - 這裡寫的是顯示名稱、連結與順序，照列出的順序排在前面（不是 GitHub 帳號的也可以：BOOTH、itch.io、個人網站；
 *   也可以列 registry 以外、只在說明段落提到的原作者）。
 * - 工具的作者怎麼對到這裡的一位：靈感來源的網址同一個 GitHub 帳號（`github.com/<帳號>`、gist、`<帳號>.github.io`，不分大小寫）
 *   或同一個主機名稱；或靈感來源的名稱「作者／作品」的「作者」和這裡的 `name` 相同（例如 KIIN 的幾個網站）。
 * - 對不到的作者自動照 registry 的順序接在後面：名稱是「作者／作品」的「作者」，沒有「／」時是 GitHub 帳號或靈感來源的名稱；
 *   連結是 GitHub 帳號的頁面，不是 GitHub 時是靈感來源的網址。要改顯示名稱、連結或順序，就把那一位寫進這裡。
 * - `node scripts/sync-docs.mjs --authors` 印出推出來的清單與每一位對到的工具。
 */
export const AUTHORS = [
  { name: 'sotsotssi', url: 'https://github.com/sotsotssi' },
  { name: 'shiki365', url: 'https://github.com/shiki365' },
  { name: 'Taku_Taku_Taku', url: 'https://github.com/Taku-Taku-Taku' },
  { name: 'kimtaehee2018-maker', url: 'https://github.com/kimtaehee2018-maker' },
  { name: '巡涯学派', url: 'https://github.com/organon-torah' },
  { name: 'Wool&Wag', url: 'https://github.com/woolwag3338' },
  { name: 'johnko00', url: 'https://github.com/johnko00' },
  { name: 'baegop157902', url: 'https://github.com/baegop157902' },
  { name: '違法建築', url: 'https://github.com/ihoukentiku' },
  { name: 'hakoniwa', url: 'https://github.com/852wa' },
  { name: 'max-enterme', url: 'https://github.com/max-enterme' },
  { name: 'sedn14636361', url: 'https://github.com/sedn14636361' },
  { name: 'くま。', url: 'https://github.com/kumachansteps' },
  { name: 'Eon-00', url: 'https://github.com/Eon-00' },
  { name: 'fyam-hamu', url: 'https://github.com/fyam-hamu' },
  { name: 'usagineko7865-debug', url: 'https://github.com/usagineko7865-debug' },
  { name: 'zznaptime', url: 'https://github.com/zznaptime' },
  { name: 'swoonqx', url: 'https://github.com/swoonqx' },
  { name: 'rebane2001', url: 'https://github.com/rebane2001' },
  { name: 'dan0030', url: 'https://github.com/dan0030' },
  { name: 'dearmysn1p3r', url: 'https://github.com/dearmysn1p3r' },
  { name: 'aokmri', url: 'https://github.com/aokmri' },
  { name: 'PaiTei4234', url: 'https://paitei4234.itch.io/' },
  { name: 's2ndrome', url: 'https://github.com/s2ndrome' },
  { name: 'al1scut', url: 'https://github.com/al1scut' },
  { name: 'YouRanCoder', url: 'https://github.com/YouRanCoder' },
  { name: 'momo102938', url: 'https://github.com/momo102938' },
  { name: 'KIIN', url: 'https://kiin.booth.pm/' },
  { name: 'あまやどり', url: 'https://nureenishi.booth.pm/' },
  { name: 'Xelltis エノキ', url: 'https://www.xelltis.com/' },
  { name: 'KKumuu', url: 'https://github.com/KKumuu' },
  { name: 'utiyoso', url: 'https://github.com/utiyoso' },
  { name: 'saturn97v', url: 'https://github.com/saturn97v' },
  { name: 'mrflamingchad67', url: 'https://github.com/mrflamingchad67' },
  { name: 'ECgear', url: 'https://github.com/ECgear' },
  { name: 'arcana-hanna', url: 'https://github.com/arcana-hanna' },
  { name: 'CyberDelaai', url: 'https://github.com/CyberDelaai' },
  { name: 'Sectr99', url: 'https://github.com/Sectr99' },
  { name: 'mrkb-fvtt-modules', url: 'https://github.com/mrkb-fvtt-modules' },
  { name: 'ggbb0711', url: 'https://github.com/ggbb0711' },
  { name: 'SkyTNT', url: 'https://github.com/SkyTNT' },
  { name: 'crobi', url: 'https://github.com/crobi' },
];

/**
 * README 開頭的一段。
 * - `separators`：作者之間的分隔，第 1 個、第 2 個…，之後都用最後一個（`\n` 是換行）。
 * - `template`：`{authors}` 換成作者清單、`{count}` 換成已上線的工具數、`{notes}` 換成 `notes` 以「；」連接。
 * - `notes`：附註；`{unknown}` 換成作者不明的工具數（中文數字）。原創工具（registry 沒有 `inspiration`）的名稱一定要出現在某一條裡（sync-docs 檢查）。
 */
export const README_INTRO = {
  separators: ['、', '、\n', ' 與\n'],
  template:
    '{authors} 等人製作的網頁小工具與開源專案為靈感來源的 {count} 個 TRPG 工具合輯（{notes}），另外連到 JIZURA 字面與 Azgaar 的 Fantasy Map Generator 的原站。所有工具都由本站以共用的框架改寫，只有繁體中文介面。',
  notes: [
    'NPC 名字與速寫、收音機謎題、鑑識比對、旗幟產生器、架空文字、籤詩與符咒、電視新聞畫面、招團貼產生器、手電筒線索、電話謎題、塔羅牌製作、匿名論壇產生器、藏寶圖製作、瓶身標籤產生器、階段計時器、隊伍背包、滑塊機關、石板機關、旋律謎題、棋局道具、秘匿信封、天平謎題、證書與契約、醫療與驗屍文件、網頁道具、告示牌、日曆道具、書封製作、音效板、天氣與彩光粒子、污漬與破損、範圍與狀態標記、誰在說謊、疊起來才看得到（挖洞的紙板）、調藥推理、電梯面板、第一人稱迷宮、倒水謎題、登記簿與借書卡、規則怪談、菜單與價目表、明信片與電報、名片、撲克牌、剪影背景、足跡、拼貼場景組、遊戲標題畫面、卜卦與擲筊、約團時段、變身與必殺技演出、變身寶石、魔法少女設定、魔女結界、魔女檔案、動畫標題卡、契約吉祥物、變身道具與玩具包裝、魔法少女服裝、輪迴時間線、收容檔案、分岔路線圖、收容作業、戰鬥書頁、狀態層數、技能鏈、直播小物、遊戲書與抉擇事件、模擬畫像、史萊姆捏捏樂由本站原創',
    '「文字演出產生器」以くま。的工具為靈感，由本 repo 以無塵室方式獨立撰寫',
    '其中{unknown}個工具的作者不明',
  ],
};

/** ATTRIBUTION 開頭的一段：同一份作者清單；`separators`、`template` 同 README_INTRO（`{unknown}` 是作者不明的工具數） */
export const ATTRIBUTION_INTRO = {
  separators: ['、\n', '、\n', ' 與\n'],
  template:
    '本站的工具都以 {authors} 等人製作的網頁工具與開源專案，以及{unknown}個作者不明的工具為靈感來源，\n由本站以自己的框架（`web/`）重寫，\n只有繁體中文介面；介面上不放原作者的其他標示，只在頁尾放「靈感來源」連結。所有原作的著作權屬各自的作者所有。',
};

/**
 * docs/refactor/PLAN.md 第 3 節的群組表：每個群組的共用引擎（群組名稱與工具從 registry 讀）。
 * 有已上線工具的群組都要有一筆；表照這裡的順序。
 */
export const PLAN_GROUPS = {
  G1: { engine: '文字排版（直書、禁則、自動縮小）、逐字動畫時間軸、字型' },
  G2: { engine: '時間軸、遮罩與轉場、圖片動態' },
  G3: { engine: '圖片匯入、批次處理、裁切、透明邊偵測、取色' },
  G4: { engine: 'CCFOLIA／Discord 畫面模擬、CSS 產生器、預覽' },
  G5: { engine: '房間 ZIP、角色 JSON、聊天面板、日誌解析' },
  G6: { engine: '富文本與分頁排版、列印／PDF、紀錄資料庫' },
  G11: { engine: '謎題產生與自動解題、給玩家的互動 HTML、答案加密' },
  G12: { engine: '紙張與材質、向量圖、給玩家的互動 HTML' },
  G7: { engine: '版型畫布（Konva）、3D（three.js）' },
  G8: { engine: '影片解碼、動圖編碼、程序生成' },
  G9: {
    engine:
      'CoC 規則（骰子算式、成功等級、DB／體格、衍生值）、5e 的規則資料（`core/srd5`）、戰鬥追蹤',
  },
  G10: { engine: '格子幾何（方格／六角格、座標、距離）、地圖畫布（Fabric）' },
};
