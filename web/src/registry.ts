/**
 * 工具清單（單一來源）。
 *
 * - 建置設定（vite.config.ts）依 `status` 決定輸出位置：`next` → `next/<id>/`、`live` → `tools/<id>/`。
 * - ToolShell 的標題、群組分頁與靈感來源頁尾、首頁卡片也從這裡讀。
 * - README、ATTRIBUTION 的工具表與工具數也從這裡產生（repo 根目錄的 `npm run sync-docs`）：文件才要的欄位
 *   （README 的說明、原作的授權、舊版的 commit）放在 `docs/tools.mjs`，不放這裡——這個檔案會打包進每一頁。
 *
 * 這個檔案同時被 Node（建置設定）與瀏覽器載入，不可以 import 任何只在瀏覽器存在的東西。
 */

export type ToolStatus = 'next' | 'live';

export type GroupId = 'G1' | 'G2' | 'G3' | 'G4' | 'G5' | 'G6' | 'G7' | 'G8' | 'G9' | 'G10' | 'dev';

export interface Inspiration {
  /** 顯示在頁尾「靈感來源：」後面的名稱 */
  name: string;
  /** 連結（原作網址）；出處不明、沒有網址時不填，頁尾只顯示名稱 */
  url?: string;
}

export interface ToolEntry {
  /** 網址用的 id，與目錄名稱相同（`web/src/tools/<id>/`） */
  id: string;
  /** 工具名稱（標題、群組分頁） */
  name: string;
  /** 一句話說明（首頁卡片、頁首） */
  summary: string;
  group: GroupId;
  status: ToolStatus;
  /** 原創工具不填 */
  inspiration?: Inspiration;
}

export const GROUPS: Record<GroupId, { name: string }> = {
  G1: { name: '文字演出' },
  G2: { name: '轉場與動態' },
  G3: { name: '立繪工作台' },
  G4: { name: 'OBS 疊加' },
  G5: { name: 'CCFOLIA 資料' },
  G6: { name: '劇本與紀錄' },
  G7: { name: '介紹圖與宣傳' },
  G8: { name: '影像與動圖' },
  G9: { name: '跑團輔助' },
  G10: { name: '地圖與網格' },
  dev: { name: '開發用' },
};

export const TOOLS: readonly ToolEntry[] = [
  {
    id: '_gallery',
    name: '元件展示',
    summary: '新框架的共用元件、核心模組與示範動畫，給實作者參考。',
    group: 'dev',
    status: 'next',
  },
  {
    id: 'textbox',
    name: '文字方框產生器',
    summary: '把文字排成框線方框或純文字表格，貼到 CCFOLIA 聊天欄也能左右對齊。',
    group: 'G1',
    status: 'live',
    inspiration: { name: 'sotsotssi/TextBoxGen', url: 'https://github.com/sotsotssi/TextBoxGen' },
  },
  {
    id: 'portrait-size',
    name: '立繪尺寸統一器',
    summary: '裁掉立繪四周的透明留白，再左右補透明邊統一寬度，切換差分時棋子大小不再忽大忽小。',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: 'woolwag3338/character-image-size',
      url: 'https://github.com/woolwag3338/character-image-size',
    },
  },
  {
    id: 'apng-wipe',
    name: '輕量轉場 APNG 產生器',
    summary:
      '做出只有幾 KB 的單色轉場動畫：整片淡入淡出或從任一方向擦過去，透明背景、可直接拉伸成全畫面。',
    group: 'G2',
    status: 'live',
    inspiration: { name: '出處不明的轉場 APNG 小工具' },
  },
  {
    id: 'battlemap',
    name: '戰鬥地圖產生器',
    summary:
      '一鍵產生俯視的地下城戰鬥地圖：房間、洞窟、迷宮等 6 種生成法，石砌地城、洞穴、墓室三種地形，可調格數與每格 px，匯出 PNG 當 VTT 背景。',
    group: 'G10',
    status: 'live',
    inspiration: {
      name: 'usagineko7865-debug/battlemap-generator',
      url: 'https://github.com/usagineko7865-debug/battlemap-generator',
    },
  },
  {
    id: 'message-box',
    name: '訊息框產生器',
    summary:
      '把 CCFOLIA 房間畫面發言時跳出的訊息框改成直播用的樣式：產生貼進 OBS 瀏覽器來源的自訂 CSS，畫面上只留訊息框。',
    group: 'G4',
    status: 'live',
    inspiration: {
      name: 'shiki365/message-box-maker',
      url: 'https://github.com/shiki365/message-box-maker',
    },
  },
  {
    id: 'chat-window',
    name: '聊天視窗產生器',
    summary:
      '做出 OBS 瀏覽器來源用的自訂 CSS，把 CCFOLIA 的聊天另開視窗變成直播畫面上的聊天／擲骰視窗，可以只列擲骰、依成敗上色。',
    group: 'G4',
    status: 'live',
    inspiration: {
      name: 'shiki365/chat-window-maker',
      url: 'https://github.com/shiki365/chat-window-maker',
    },
  },
  {
    id: 'text-fx',
    name: '文字演出產生器',
    summary:
      '把文字做成有登場、停留、退場動畫的透明素材（標語、長文、字幕、SF 風的 HUD 標題），匯出 APNG、GIF、WebP、PNG。',
    group: 'G1',
    status: 'live',
    inspiration: {
      name: 'くま。／文字画像APNGメーカー',
      url: 'https://kumachansteps.github.io/trpg-web-tools/tools/text-apng-maker/',
    },
  },
  {
    id: 'obs-tachie',
    name: 'Discord 通話立繪產生器',
    summary:
      '用 Discord 語音跑團直播時，把 Streamkit 的小頭像換成常駐立繪：說話時彈跳、發光、閃爍或張嘴，可附名字標籤，也能讓幾位候選人輪流用同一個席位，產生 OBS 瀏覽器來源的自訂 CSS。',
    group: 'G4',
    status: 'live',
    inspiration: {
      name: 'max-enterme/obs-tachie-generator',
      url: 'https://github.com/max-enterme/obs-tachie-generator',
    },
  },
  {
    id: 'status-bar',
    name: '狀態條產生器',
    summary:
      '把 CCFOLIA 的角色狀態頁變成直播用的 HP／MP 狀態條：調好外觀後複製 CSS 貼進 OBS 瀏覽器來源，數值會即時連動。',
    group: 'G4',
    status: 'live',
    inspiration: {
      name: 'shiki365/status-bar-maker',
      url: 'https://github.com/shiki365/status-bar-maker',
    },
  },
  {
    id: 'text-path',
    name: '文字軌跡產生器',
    summary:
      '把一段文字沿著圓、螺旋、愛心或自己畫的線排成文字圖案，輸出可以直接貼到聊天室或社群平台的純文字。',
    group: 'G1',
    status: 'live',
    inspiration: {
      name: 'sotsotssi/text-path-generator',
      url: 'https://github.com/sotsotssi/text-path-generator',
    },
  },
  {
    id: 'variant-manager',
    name: '角色差分管理器',
    summary:
      '一次整理同一個角色的表情差分：統一檔名、調整順序後打包成 ZIP，並產生 CCFOLIA 聊天面板用的「@差分名」清單。',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: 'くま。／TRPG WEBツール観測所',
      url: 'https://kumachansteps.github.io/trpg-web-tools/',
    },
  },
  {
    id: 'collage-letter',
    name: '匿名拼貼信產生器',
    summary:
      '把一段文字做成「從雜誌剪字拼貼」的匿名信圖片：每個字是一張歪斜的彩色紙片，可下載透明 PNG、紙張底 JPG，或複製成 HTML、Roll20 格式。',
    group: 'G1',
    status: 'live',
    inspiration: {
      name: 'sotsotssi/collage-letter',
      url: 'https://github.com/sotsotssi/collage-letter',
    },
  },
  {
    id: 'typewriter',
    name: '打字機動畫產生器',
    summary:
      '把一段文字做成逐字出現、亂碼閃爍、片尾名單捲動或卡拉 OK 變色的透明動畫，匯出 APNG、GIF、WebP，打字還能配上節奏對應的音效。',
    group: 'G1',
    status: 'live',
    inspiration: {
      name: 'sotsotssi/Typewriter-apng',
      url: 'https://github.com/sotsotssi/Typewriter-apng',
    },
  },
  {
    id: 'cutin',
    name: '切入素材產生器',
    summary:
      '把擲骰結果、勝負或一句喊話做成無縫循環的透明動畫：加工、配色、特效一次套好，匯出 CCFOLIA 切入或 Discord 貼圖用的 APNG、GIF。',
    group: 'G1',
    status: 'live',
    inspiration: {
      name: 'Taku-Taku-Taku/cutin-maker',
      url: 'https://github.com/Taku-Taku-Taku/cutin-maker',
    },
  },
  {
    id: 'discord-color',
    name: 'Discord 彩色文字產生器',
    summary:
      '選取文字套上粗體、底線、經典 8 色、自訂色或彩虹、漸層效果，預覽 Discord 四種主題，複製成 ANSI 程式碼區塊貼進 Discord 就是彩色訊息。',
    group: 'G1',
    status: 'live',
    inspiration: {
      name: 'rebane2001／Discord Colored Text Generator',
      url: 'https://gist.github.com/rebane2001/07f2d8e80df053c70a1576d27eabe97c',
    },
  },
  {
    id: 'speech-bubble',
    name: '動態對話泡泡產生器',
    summary:
      '選造型、填文字，做出會彈出、打字、漂浮再退場的對話泡泡、通知視窗與 RPG 對話框，匯出透明背景的 APNG、GIF、WebP 動畫。',
    group: 'G1',
    status: 'live',
    inspiration: {
      name: 'sotsotssi/TextBubbleMaker-preview',
      url: 'https://github.com/sotsotssi/TextBubbleMaker-preview',
    },
  },
  {
    id: 'lyric-fx',
    name: '歌詞演出產生器',
    summary:
      '放進音樂與有時間的歌詞，讓每一句帶著傾斜與透視落在畫面上逐字打出、抖動，唱完往上飄著淡出；匯出有聲影片、透明 WebM 或 PNG 連番，給直播疊加或 MV 用。',
    group: 'G1',
    status: 'live',
    inspiration: {
      name: 'YouRanCoder/LimbusLyricSimulator',
      url: 'https://github.com/YouRanCoder/LimbusLyricSimulator',
    },
  },
  {
    id: 'rpg-screenshot',
    name: 'RPG 截圖產生器',
    summary:
      '把一張圖做成老式 RPG 遊戲的截圖：像素化、抖色與色調濾鏡，加上訊息視窗、名字、選項、演出文字與掃描線，台詞可以分頁、換說話者、換顏色，匯出 PNG 或逐字打出的 GIF。',
    group: 'G1',
    status: 'live',
    inspiration: {
      name: 'dearmysn1p3r/DearMySn1p3r_43（RPG Screenshot Maker）',
      url: 'https://dearmysn1p3r.github.io/DearMySn1p3r_43/',
    },
  },
  {
    id: 'ccfolia-cropper',
    name: '立繪裁切器',
    summary:
      '把去背的全身立繪裁成 3:4 或 1:1 的上半身頭像：自動對準頭部，左右拖曳微調；或像證件照一樣把每一張的臉對到導引、裁成固定尺寸。可加描邊、光暈或陰影，逐張或整批下載 PNG。',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: 'kimtaehee2018-maker/ccfolia-cropper',
      url: 'https://github.com/kimtaehee2018-maker/ccfolia-cropper',
    },
  },
  {
    id: 'icon-maker',
    name: '簡易頭像產生器',
    summary:
      '把角色圖放進圓角外框，加上名字牌與 HO 牌，拖曳排好版面後下載 1024 × 1024 的正方形頭像 PNG。',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: 'くま。／TRPG WEBツール観測所',
      url: 'https://kumachansteps.github.io/trpg-web-tools/',
    },
  },
  {
    id: 'color-palette',
    name: '角色配色條產生器',
    summary:
      '替每位角色做一條直立的膠囊形配色條：由上到下排出髮色、膚色、衣服等顏色，長度依身高換算、底部對齊並排，可從立繪取色，匯出 PNG。同一份角色清單也能排成色票櫃（圓形頭像與髮色、瞳色一覽，依顏色排序、點色塊複製色碼）與配色卡（照片＋自動取出的顏色、色名與 HEX，PNG／GIF）。',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: 'sotsotssi/CharColorPalette',
      url: 'https://github.com/sotsotssi/CharColorPalette',
    },
  },
  {
    id: 'height-board',
    name: '立繪身高比較板',
    summary:
      '把多位角色的立繪依身高換成同一個比例尺並排在公分刻度上，一眼看出誰高誰矮：可調頭頂與腳底基準線、拖曳排位，匯出含刻度的 PNG。',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: 'woolwag3338/character-height-board',
      url: 'https://github.com/woolwag3338/character-height-board',
    },
  },
  {
    id: 'emotion-maker',
    name: '表情產生器',
    summary:
      '用眼睛、眉毛、嘴巴和汗滴、怒筋、臉紅等漫畫符號拼出 Q 版表情，存成清單後排成一張附文字的合輯圖，匯出透明 PNG。',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: 'sotsotssi/emotion-maker',
      url: 'https://github.com/sotsotssi/emotion-maker',
    },
  },
  {
    id: 'bg-remover',
    name: '立繪去背工具',
    summary:
      '去掉立繪、角色圖的背景：AI 模型認得動漫角色，白底與單色底也能依顏色去掉，再用筆刷修邊，存成透明 PNG／WebP。',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: 'SkyTNT/anime-segmentation',
      url: 'https://github.com/SkyTNT/anime-segmentation',
    },
  },
  {
    id: 'anime-rig',
    name: '2.5D 動態立繪',
    summary:
      '拖進分好部件的 PSD 就自動綁定、當場動起來：眨眼、嘴型、頭髮物理，可以用攝影機或麥克風帶動，匯出透明 PNG 或影片。',
    group: 'G3',
    status: 'live',
    inspiration: { name: '852wa/Anime2.5DRig', url: 'https://github.com/852wa/Anime2.5DRig' },
  },
  {
    id: 'scene-transition',
    name: '場景轉換素材產生器',
    summary:
      '做出拉滿畫面的換場動畫：淡出、擦除、圓形收束、溶解、血液垂流、花瓣、蝙蝠群等 57 種效果，可加字幕，匯出透明背景的 WebP 或 APNG。不需要伺服器，圖片不會離開你的電腦。',
    group: 'G2',
    status: 'live',
    inspiration: {
      name: 'shiki365/scene-transition-maker',
      url: 'https://github.com/shiki365/scene-transition-maker',
    },
  },
  {
    id: 'loading-maker',
    name: '讀取動畫產生器',
    summary:
      '把角色和進度條、轉圈圖示或換圖列組成跑團用的讀取畫面：可上傳角色動畫、拖曳排版，加上開場淡入與結尾消失演出，匯出 APNG、WebP、GIF。',
    group: 'G2',
    status: 'live',
    inspiration: {
      name: 'sotsotssi/loading-maker',
      url: 'https://github.com/sotsotssi/loading-maker',
    },
  },
  {
    id: 'bg-motion',
    name: '動態背景產生器',
    summary:
      '讓背景圖震動、搖晃、推近拉遠、水波扭曲、淡化，再加上夜晚、起霧等濾鏡；或用「圖片切換」把幾張圖接起來，每張各自設定秒數與切換效果。匯出動態 WebP、APNG、GIF。',
    group: 'G2',
    status: 'live',
    inspiration: {
      name: 'くま。／TRPG WEBツール観測所',
      url: 'https://kumachansteps.github.io/trpg-web-tools/',
    },
  },
  {
    id: 'screenshot-fx',
    name: '截圖演出產生器',
    summary:
      '在截圖上畫放大框、螢光筆、塗黑：周圍變暗、框彈出放大、螢光筆畫出來、塗黑揭開或蓋上，背景可以模糊或透明，加上出處，匯出完成圖 PNG、APNG 或影片。',
    group: 'G2',
    status: 'live',
    inspiration: {
      name: 'KIIN／スクショ演出スタジオ',
      url: 'https://screenshot-studio-8n8.pages.dev/',
    },
  },
  {
    id: 'room-zip',
    name: '房間 ZIP 產生器',
    summary:
      '把自己的背景、立繪、面板圖整理成 CCFOLIA 可以直接匯入的房間 ZIP：設計共用部件、一次排好多個場景的立繪與演出，再加上棋子與劇本文字；也可以讀入 CCFOLIA 匯出的房間 ZIP 繼續改。全部在瀏覽器裡完成。',
    group: 'G5',
    status: 'live',
    inspiration: {
      name: 'johnko00/ccfolia-room-zip-maker-demo',
      url: 'https://github.com/johnko00/ccfolia-room-zip-maker-demo',
    },
  },
  {
    id: 'character-editor',
    name: '角色資料編輯器',
    summary:
      '讀入角色 JSON、CCFOLIA 編輯畫面的文字或 .json 檔，逐項確認差異後再覆寫；編輯狀態、參數與聊天面板，輸出可以直接貼進 CCFOLIA 的角色資料。',
    group: 'G5',
    status: 'live',
    inspiration: {
      name: 'organon-torah/ccfoliaCharacterEditor',
      url: 'https://github.com/organon-torah/ccfoliaCharacterEditor',
    },
  },
  {
    id: 'foreground-frame',
    name: '前景框產生器',
    summary:
      '做出 CCFOLIA「前景」用的框圖片：中間的窗透明、框上加線條、陰影、藤蔓與鎖鏈等裝飾，還能依時間帶、天氣做出好幾張差分，一次匯出成 ZIP。',
    group: 'G5',
    status: 'live',
    inspiration: {
      name: 'shiki365/foreground-frame-maker',
      url: 'https://github.com/shiki365/foreground-frame-maker',
    },
  },
  {
    id: 'log-converter',
    name: 'CCFOLIA 日誌轉換器',
    summary:
      '把 CCFOLIA 匯出的聊天日誌轉成小說、時間軸或 CCFOLIA 風格的網頁：指定旁白與閒聊、嵌入頭像與插圖、分割檔案，也能做成貼進部落格的版本。全部在瀏覽器裡處理。',
    group: 'G5',
    status: 'live',
    inspiration: {
      name: 'Eon-00/eon-ccfolia-log-converter',
      url: 'https://github.com/Eon-00/eon-ccfolia-log-converter',
    },
  },
  {
    id: 'psd-studio',
    name: 'CCFOLIA & 圖片調色工作室',
    summary:
      '一次替房間 ZIP、PSD 的每個圖層或一整批圖片調色：色相、曲線、漸層對應，也能單張微調；房間 ZIP 會自動改名並同步房間資料，還能補邊到 24 px 倍數、把 APNG 壓到上傳限制以內。',
    group: 'G5',
    status: 'live',
    inspiration: {
      name: 'fyam-hamu/F_Ccfolia-PSD-Studio',
      url: 'https://github.com/fyam-hamu/F_Ccfolia-PSD-Studio',
    },
  },
  {
    id: 'scenario-cards',
    name: '劇本資訊卡片產生器',
    summary:
      'KP／GM 帶團前整理劇本：選取劇本內文做成場景、探索地點、NPC、HO 秘匿等資訊卡片，一鍵複製成貼進 CCFOLIA 聊天欄的固定格式文字。',
    group: 'G5',
    status: 'live',
    inspiration: {
      name: 'くま。／TRPG WEBツール観測所',
      url: 'https://kumachansteps.github.io/trpg-web-tools/',
    },
  },
  {
    id: 'scenario-text',
    name: '劇本文字產生器',
    summary:
      '貼上台本或描寫，切成一則一則的 CCFOLIA 劇本文字（シナリオテキスト），台詞帶說話者的立繪與差分、描寫與 HO 附圖，匯出成可以直接讀入房間的 ZIP。',
    group: 'G5',
    status: 'live',
    inspiration: {
      name: 'shiki365/scenario-text-maker',
      url: 'https://github.com/shiki365/scenario-text-maker',
    },
  },
  {
    id: 'scenario-editor',
    name: '劇本排版台',
    summary:
      '左邊逐段寫劇本、右邊即時排成 A4 書頁：標題、對話、檢定框、表格、流程圖、NPC 卡、目錄與彈出視窗，可以列印、下載 PDF 或匯出附目錄的閱覽 HTML；作品存在瀏覽器裡，保留過去的版本。',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'sedn14636361/trpg-scenario-editor',
      url: 'https://github.com/sedn14636361/trpg-scenario-editor',
    },
  },
  {
    id: 'session-log',
    name: '跑團紀錄簿',
    summary:
      '把玩過、帶過的團記成表格：統計場次與時數、整理已通關劇本清單，也能把一團帶到團報產生器。',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'くま。／TRPG WEBツール観測所',
      url: 'https://kumachansteps.github.io/trpg-web-tools/',
    },
  },
  {
    id: 'session-report',
    name: '團報產生器',
    summary:
      '填好系統、劇本、主持人與參加者，從 17 種版面挑一種，即時排出貼到 X 的團報：可以直接改、加分隔線與符號、算字數，一鍵複製或開啟發文畫面。',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'くま。／TRPG WEBツール観測所',
      url: 'https://kumachansteps.github.io/trpg-web-tools/',
    },
  },
  {
    id: 'coc-typesetter',
    name: 'CoC 劇本排版工具',
    summary:
      '用簡單的標記寫克蘇魯神話劇本，即時排成 A5／B5／A4 的書頁：封面、目錄、章節編號、描述、檢定、KP 資訊與資料卡，長段落自動接到下一頁，可以列印成 PDF 或存成列印用 HTML。',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'scenario-tool（作者不明）',
      url: 'https://scenario-tool-jade.vercel.app/coc-typesetter.html',
    },
  },
  {
    id: 'review-grid',
    name: '劇本心得九宮格',
    summary:
      '把跑過的劇本排成九宮格或清單：每格放劇本的圖、規則、作者，挑最多 3 個心得標籤（標籤可以自己改），存成 PNG 分享；收集團員的檔案還能排出同一個劇本的心得比較圖。',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'sotsotssi/scenario-review',
      url: 'https://github.com/sotsotssi/scenario-review',
    },
  },
  {
    id: 'crossword',
    name: '填字遊戲產生器',
    summary:
      '把答案與提示（或從劇本、跑團日誌挑出的單字與句子）自動排成填字遊戲，當作劇本的謎題講義；題目版與解答版都能下載 PNG、HTML 或列印。',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'sotsotssi/text2crossword',
      url: 'https://github.com/sotsotssi/text2crossword',
    },
  },
  {
    id: 'scratch-card',
    name: '刮刮卡產生器',
    summary:
      '做一張可以用滑鼠或手指刮開的刮刮卡當 handout：底下藏著隨機抽出的圖示、句子或圖片，刮開時噴出彩帶；可以存成能刮的互動 HTML，或複製分享連結給玩家。',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'sotsotssi/Scratchcard',
      url: 'https://github.com/sotsotssi/Scratchcard',
    },
  },
  {
    id: 'lock-screen',
    name: '鎖定畫面訊息產生器',
    summary:
      '做一張角色手機的鎖定畫面當 handout：換上桌布、寫下最多 4 則訊息，匯出 PNG 或訊息一則一則跳出來的 GIF，也能把手機放在外框照片上。',
    group: 'G6',
    status: 'live',
    inspiration: { name: 'TEXTSCENE', url: 'https://textscene.netlify.app/' },
  },
  {
    id: 'id-ticket',
    name: '證件與票券產生器',
    summary:
      '做跑團用的證件與票券道具：員工證、學生證、記者證、刑警證、會員卡、偵探執照、賽博龐克風的 SF 證件（公民 ID、執照卡、通行證等），以及電影票、登機證、車票、收據；照片可以變網點，條碼與 QR code 跟著編號，證件能匯出印刷用 PNG 或打掛繩孔，票券還能存成 GIF。',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'dearmysn1p3r/DearMySn1p3r_20',
      url: 'https://dearmysn1p3r.github.io/DearMySn1p3r_20/',
    },
  },
  {
    id: 'clue-map',
    name: '調查熱點圖',
    summary:
      '在場景圖上畫出可以點的熱點，每個熱點藏著一則線索（文字、圖片、檢定提示），可以設成先找到別的線索才出現或隱藏；PL 點一點就翻出線索卡，匯出能玩的互動 HTML、分享連結與 KP 用的總覽 PNG。',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'momo102938/MUNgs_click（콕콕）',
      url: 'https://momo102938.github.io/MUNgs_click/',
    },
  },
  {
    id: 'video-anim',
    name: '影片轉動圖工具',
    summary:
      '把影片的一段剪成循環播放的 APNG、WebP 或 GIF：選起點與終點、框出要的範圍、調整每秒格數、尺寸與播放速度，全部在瀏覽器裡轉換。',
    group: 'G8',
    status: 'live',
    inspiration: {
      name: 'sotsotssi/video-to-pic',
      url: 'https://github.com/sotsotssi/video-to-pic',
    },
  },
  {
    id: 'gif-combiner',
    name: 'GIF 接合器',
    summary:
      '把好幾張 GIF 動圖排進同一張畫布，各自照原本的速度循環：拖曳排版、拉角落改大小，或依格數一鍵排成格線，再合成一張 GIF（也能存成 APNG、WebP）。',
    group: 'G8',
    status: 'live',
    inspiration: {
      name: 'sotsotssi/GIF-Combiner',
      url: 'https://github.com/sotsotssi/GIF-Combiner',
    },
  },
  {
    id: 'music-frame',
    name: '音樂播放畫面產生器',
    summary:
      '做出跑團 BGM、角色主題曲的「正在播放」畫面：放進封面與音樂，選版面、配色、視覺化與邊框，可以隨時間顯示歌詞，存成 1920 × 1080 的 PNG 或有聲音的影片。',
    group: 'G8',
    status: 'live',
    inspiration: { name: 'zZnaptime／MVmaker', url: 'https://github.com/zZnaptime' },
  },
  {
    id: 'geo-bloom',
    name: '幾何花紋產生器',
    summary:
      '一鍵產生從中央的圓長出線條、圓與方形的幾何花紋，像星座圖、魔法陣或科幻介面：同一個種子畫出同一張，調數量、大小、重疊與配色，匯出 PNG 或 SVG，當封面、角色卡與宣傳圖的裝飾。',
    group: 'G8',
    status: 'live',
    inspiration: { name: 'al1scut/tkmizGeo', url: 'https://al1scut.github.io/tkmizGeo/' },
  },
  {
    id: 'vhs-frame',
    name: '錄影帶畫面產生器',
    summary:
      '把照片做成老錄影帶在映像管電視上播放的畫面：色差、撕裂、雜訊、掃描線與弧面，「磨損度」決定壞得多嚴重，加上字幕（可以分場景）、時間碼或攝影機的日期戳記，匯出 PNG 或字幕逐字打出的 GIF（可以加轉台的開場與關機的收尾），當作錄影帶或監視器截圖的 handout。',
    group: 'G8',
    status: 'live',
    inspiration: {
      name: 'dearmysn1p3r/VHS_Maker',
      url: 'https://dearmysn1p3r.github.io/VHS_Maker/',
    },
  },
  {
    id: 'magic-circle',
    name: '魔法陣製作器',
    summary:
      '用鋼筆、手繪、圓與星形加上對稱尺畫出魔法陣、印記或簽名，放上盧恩文字與發光效果，再排好出場動態，匯出 PNG、GIF、APNG 或 WebP。',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'sotsotssi/magic-circle-maker',
      url: 'https://github.com/sotsotssi/magic-circle-maker',
    },
  },
  {
    id: 'pair-maker',
    name: '角色介紹圖產生器',
    summary:
      '挑一個版型，在畫布上點哪裡就改哪裡：兩人資料、配對、花紋橫幅、多人資料卡、置頂貼文與會自動分頁的文字記錄，加上可自由旋轉的貼紙，下載 PNG 或 PDF。',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'baegop157902/PairMaker',
      url: 'https://github.com/baegop157902/PairMaker',
    },
  },
  {
    id: 'character-select',
    name: '選角畫面產生器',
    summary:
      '做出格鬥遊戲風格的選角畫面動畫：放進角色圖片、設定每位玩家要選誰，游標依序移動並確定，可加大主格與選取效果，存成 APNG、WebP、GIF、MP4，或做成能自己選的互動 HTML。',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'sotsotssi/select-your-chara',
      url: 'https://github.com/sotsotssi/select-your-chara',
    },
  },
  {
    id: 'acrylic-goods',
    name: '壓克力周邊工房',
    summary:
      '把去背圖做成可以轉動的 3D 壓克力立牌、會晃動的搖搖樂與多層的立體透視，調整厚度、留白與打光，存成會旋轉的 APNG、GIF、WebP 或 GLB 模型。',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'sotsotssi/acrylic-goods',
      url: 'https://github.com/sotsotssi/acrylic-goods',
    },
  },
  {
    id: 'coc-dice',
    name: 'CoC 擲骰工具',
    summary:
      'CoC 7 版的技能檢定（獎勵骰、懲罰骰、自動判定成功等級）與自訂算式擲骰，附擲骰紀錄；另有傷害計算：貼上 BCDice 的擲骰結果，扣掉護甲後加總成「:HP-」指令。',
    group: 'G9',
    status: 'live',
    inspiration: {
      name: 'ihoukentiku/ihoukentiku.github.io',
      url: 'https://github.com/ihoukentiku/ihoukentiku.github.io',
    },
  },
  {
    id: 'coc-npc',
    name: 'CoC NPC 產生器',
    summary:
      '一次管理多個 CoC 7 版／6 版的 NPC：用骰子算式擲屬性，自動算出 HP、MP、SAN、DB 與體格，加上技能與攻擊指令，輸出可以直接貼進 CCFOLIA 的角色 JSON 與聊天面板。',
    group: 'G9',
    status: 'live',
    inspiration: {
      name: 'ihoukentiku/ihoukentiku.github.io',
      url: 'https://github.com/ihoukentiku/ihoukentiku.github.io',
    },
  },
  {
    id: 'coc-sheet',
    name: 'CoC 調查員角色卡',
    summary:
      '在瀏覽器填好 CoC 調查員角色卡（支援 7 版與 6 版）：屬性、HP、SAN、DB、移動力與技能點數自動算，可以管理多張角色卡、裁切頭像，印成 A4 兩頁或存成 PDF、PNG，也能複製成 CCFOLIA 角色。',
    group: 'G9',
    status: 'live',
    inspiration: {
      name: 'ihoukentiku/ihoukentiku.github.io',
      url: 'https://github.com/ihoukentiku/ihoukentiku.github.io',
    },
  },
  {
    id: 'house-rules',
    name: 'CoC 房規表產生器',
    summary:
      '把 CoC 6 版／7 版團的房規整理成一張表：從常見的規則勾選、調整數值、寫注記，也能加自己的規則，匯出 PNG 圖片、純文字或 Markdown，貼到 Discord 或招募文。',
    group: 'G9',
    status: 'live',
    inspiration: {
      name: 'くま。／CoCハウスルール表メーカー',
      url: 'https://kumachansteps.github.io/trpg-web-tools/',
    },
  },
  {
    id: 'grid-maker',
    name: '網格產生器',
    summary:
      '產生透明背景的方格或六角格 PNG：設定格數、大小、線條與發光，可以加上 1-1、A1、流水號等座標；六角格能網格化成 CCFOLIA 對得齊的尺寸。',
    group: 'G10',
    status: 'live',
    inspiration: {
      name: 'ihoukentiku/ihoukentiku.github.io',
      url: 'https://github.com/ihoukentiku/ihoukentiku.github.io',
    },
  },
  {
    id: 'range-ruler',
    name: '距離量尺產生器',
    summary:
      '以中心格為起點，把每一格的距離寫在格子上、依距離上色，做成可以疊在地圖上的方格或六角格量尺 PNG；點格子就能個別改文字與顏色。',
    group: 'G10',
    status: 'live',
    inspiration: {
      name: 'ihoukentiku/ihoukentiku.github.io',
      url: 'https://github.com/ihoukentiku/ihoukentiku.github.io',
    },
  },
  {
    id: 'map-editor',
    name: '地圖編輯器',
    summary:
      '在方格或六角格上畫戰鬥地圖與平面圖：地面、牆壁、房間、家具與地圖符號、格子填色、手繪與文字，可以群組與布林運算；也能依種子隨機產生村鎮（建築的室內擺好家具）與城市平面圖再接著改；地圖自動存在瀏覽器，選範圍匯出 PNG、JPEG、SVG。',
    group: 'G10',
    status: 'live',
    inspiration: {
      name: 'ihoukentiku/ihoukentiku.github.io',
      url: 'https://github.com/ihoukentiku/ihoukentiku.github.io',
    },
  },
  {
    id: 'ai-fail',
    name: 'AI 誤判梗圖產生器',
    summary:
      '放一張照片，畫上 AI 物件辨識風格的綠框與標籤（例如把貓標成「object」），做成「AI 認錯了」的梗圖：可以多個框、改顏色與字級、調整前後，存成 PNG。',
    group: 'G7',
    status: 'live',
    inspiration: { name: 'swoonqx／ai-fails-meme-maker', url: 'https://github.com/swoonqx' },
  },
  {
    id: 'char-chart',
    name: '角色分析圖產生器',
    summary:
      '同一份角色清單做成兩種圖：把角色拖到性格四象限上（可以好幾頁，還能算兩人的契合度），或排成一圈畫關係圖、用不同的線連起來，存成 PNG。',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'sotsotssi/char-quadrant',
      url: 'https://github.com/sotsotssi/char-quadrant',
    },
  },
  {
    id: 'floor-plan',
    name: '室內平面圖產生器',
    summary:
      '探索場景用的室內平面圖：從套房、透天厝、洋館、飯店、醫院、廢墟等範本開始，擺房間（牆自動產生）、門窗與家具；GM 專用的房間在 PL 圖裡蓋灰，隱藏線索可以另外開關，多樓層匯出 PNG。',
    group: 'G10',
    status: 'live',
    inspiration: {
      name: 'くま。／TRPG室内図メーカー',
      url: 'https://kumachansteps.github.io/trpg-web-tools/',
    },
  },
  {
    id: 'rank-chart',
    name: '排行榜產生器',
    summary:
      '盲選排行榜：放進角色的名字與照片，一次揭曉一位、當場決定名次，下一位是誰事先不知道、名次確定後就不能改，排完存成 PNG 或 WebP。',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'sotsotssi/would-you-rank',
      url: 'https://github.com/sotsotssi/would-you-rank',
    },
  },
  {
    id: 'polaroid',
    name: '拍立得相框產生器',
    summary:
      '把角色圖放進拍立得相框、在下方白邊寫一行字，再用壓克力筆分三個圖層塗鴉、貼上自動加白邊的貼紙，存成 PNG。',
    group: 'G7',
    status: 'live',
    inspiration: { name: 'swoonqx／sw-polaroid', url: 'https://github.com/swoonqx' },
  },
  {
    id: 'relation-chart',
    name: '角色關係圖產生器',
    summary:
      '在畫布上擺角色、定義關係的顏色與線型、點兩個人拉出關係線，用標籤框出陣營、整理角色庫與關係庫、加便利貼與世界觀，自動排列後匯出 PNG、分層 SVG／PSD、可以分享的互動網頁，或把分頁做成時間軸動畫（GIF／影片）。',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'PaiTei4234／Relationship Chart Maker',
      url: 'https://paitei4234.itch.io/relationshipchartmaker',
    },
  },
  {
    id: 'prose-card',
    name: '短文圖片產生器',
    summary:
      '把台詞、後日談、劇本宣傳文句或心得排成 1200 × 1600 的直式圖片：封面、內文頁或照片＋文字三種版面，文字可以加粗、換色、螢光筆，放不下時自動接到下一頁，存成 PNG 或 ZIP。',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'dan0030/writeediter2',
      url: 'https://github.com/dan0030/writeediter2',
    },
  },
  {
    id: 'captcha-card',
    name: '驗證題梗圖產生器',
    summary:
      '做一張「請選出所有包含 ○○ 的圖片」的驗證題梗圖：放代表圖與 3 × 3／4 × 4 的圖片格、勾選答案，匯出 PNG，或游標一格一格點選、按下驗證的 GIF 動畫。',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'dearmysn1p3r/DearMySn1p3r_44',
      url: 'https://dearmysn1p3r.github.io/DearMySn1p3r_44/',
    },
  },
  {
    id: 'social-post',
    name: '社群貼文產生器',
    summary:
      '做出相片社群 App 的貼文、留言、限時動態、個人頁、首頁動態與私訊畫面：照片輪播、按讚與留言、限時動態的版面與貼紙、朋友的貼文與限時動態、私訊的對話，存成 PNG，或從首頁動態與個人頁點進貼文、限時動態與私訊的 HTML 檔，給角色的社群帳號、handout 與宣傳用。',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 's2ndrome/4layout',
      url: 'https://s2ndrome.github.io/4layout/',
    },
  },
  {
    id: 'family-tree',
    name: '家系圖產生器',
    summary:
      '一代一列地接出人物卡片，做成舊家、名門的家系圖：雙擊直接改字、拖曳換順序或換父母、顏色分類與折疊子孫，匯出縱向或橫向的 PNG，給 KP 整理人物關係與 handout 用。',
    group: 'G7',
    status: 'live',
    inspiration: { name: '가계도 편집기', url: 'https://gagyedo.j-segrc.workers.dev' },
  },
  {
    id: 'qr-maker',
    name: 'QR Code 產生器',
    summary:
      '把劇本販售頁、handout 的線索、角色卡的連結做成有樣式的 QR code：點與三個角的形狀和顏色（單色或漸層）、背景、中間放 Logo 或頭像、圓形，挑一組外觀預設就好看；產生後自動讀一次確認掃得出來，匯出 PNG、JPEG、WebP、SVG 或直接複製。',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'kozakdenys/qr-code-styling',
      url: 'https://github.com/kozakdenys/qr-code-styling',
    },
  },
  {
    id: 'map-fx',
    name: '地圖演出產生器',
    summary:
      '在地圖或平面圖上畫區域放大、移動路線與地點、房間遮罩，做成「路線一路畫過去、迷霧散開、房間出現」的探索演出，匯出 PNG、APNG、影片，或給 CCFOLIA 自由探索用的每個房間一張遮罩 PNG；進階 3D 把平面圖變成線框立體空間，鏡頭沿路線走過去並存成影片。',
    group: 'G10',
    status: 'live',
    inspiration: {
      name: 'KIIN／マップ・見取り図 演出スタジオ',
      url: 'https://map-stage.pages.dev/',
    },
  },
  {
    id: 'handout-maker',
    name: '線索道具產生器',
    summary:
      '做跑團用的線索道具圖：報紙剪報、通緝令、便條、便利貼、拍立得、系統視窗、遊戲的系統通知、終端機、手機簡訊、電子郵件、古文書・手記，可以塗黑、蓋狀態印章、換紙張質感，匯出 PNG 或直接複製貼到 CCFOLIA；也能做證據資料：UV 下才發光的隱形墨水與血跡、解讀後的原文、證據小物、紙張老化、直書、撕碎的拼圖碎片。',
    group: 'G6',
    status: 'live',
    inspiration: { name: 'KKumuu/trpgforkk', url: 'https://github.com/KKumuu/trpgforkk' },
  },
  {
    id: 'ui-frame',
    name: 'UI 框素材產生器',
    summary:
      '選一個主色，做出整套透明 PNG 的 UI 框：文字冒險的訊息框、名字框、選項與系統按鈕（一般、滑過、按下、停用）附 TyranoScript 配置程式碼，或 CCFOLIA 螢幕面板、OBS 用的畫面外框、角色框、狀態徽章、骰子面板與留言板。',
    group: 'G4',
    status: 'live',
    inspiration: { name: 'KIIN／ノベワク STUDIO', url: 'https://novewaku-studio.pages.dev' },
  },
  {
    id: 'session-calendar',
    name: '團期行事曆',
    summary:
      '把跑團的場次、準備事項和其他預定排在同一張月曆上：標出台灣的國定假日與補假，拖曳新增多日的預定、換日子，算出空檔日期拿去揪團，整個月或整年存成 PNG，匯出入 JSON／iCal（可讀 Google 日曆匯出的檔案），也能把一團送到跑團紀錄簿。',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'くま。／卓準備カレンダー',
      url: 'https://kumachansteps.github.io/trpg-web-tools/tools/session-check-calendar/',
    },
  },
  {
    id: 'pdf-compress',
    name: 'PDF 壓縮器',
    summary:
      '把劇本、手冊、角色卡的 PDF 縮小，方便傳 Discord（免費帳號 10 MB）、上傳 BOOTH 或雲端：整理結構、合併重複的圖片、照片依解析度重新壓縮，或整頁轉成圖片；一次可以壓很多個、留最小的、比原檔大就不換，檔案不會上傳。',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'mrflamingchad67/qcompress',
      url: 'https://github.com/mrflamingchad67/qcompress',
    },
  },
  {
    id: 'npc-names',
    name: 'NPC 名字產生器',
    summary:
      'KP 臨時要幫 NPC 取名時，一鍵產生一批像樣的名字：日本（現代、昭和、大正～昭和初期，附平假名、片假名與羅馬拼音）、台灣、1920 年代的美國，依實際的人數抽、同一批不重複，點一下就複製，喜歡的可以鎖定留著。',
    group: 'G9',
    status: 'live',
  },
  {
    id: 'token-maker',
    name: 'VTT 棋子產生器',
    summary:
      '把立繪、頭像做成 CCFOLIA、Roll20、Foundry 等 VTT 用的圓形棋子：放進有花紋的外框，頭、角、武器可以出框蓋在外框上，敵人可以做成編號 1～N 的一組，存成透明背景的 PNG；檔案不會上傳。',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: 'arcana-hanna/token-workshop',
      url: 'https://github.com/arcana-hanna/token-workshop',
    },
  },
  {
    id: 'pl-profile',
    name: 'PL 自介卡與地雷表',
    summary:
      '揪團、開團前的自我介紹卡＋地雷表：暱稱、頭像、玩過的系統、喜歡的風格、可以的時段，跑團常見的題材用「盡量來～地雷」五級標出來；存成圖片、純文字或分享連結，KP 還能把幾個 PL 的地雷表合成對照表。',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'sonata9x/trpg-profile-maker',
      url: 'https://github.com/sonata9x/trpg-profile-maker',
    },
  },
  {
    id: 'scenario-timeline',
    name: '劇本時間表',
    summary:
      '把劇本的事件經過、NPC 的行動排在可以縮放的時間軸上：1925 年這類真實日期、「第 N 天 21:00」或架空曆的年份都可以，依角色、NPC、地點分泳道，拖曳改時間；也能轉成年表列印或複製，PL 檢視拿掉 GM 專用的事件給玩家看，匯出 PNG、SVG、文字年表與 CSV。',
    group: 'G6',
    status: 'live',
    inspiration: { name: 'visjs/vis-timeline', url: 'https://github.com/visjs/vis-timeline' },
  },
  {
    id: 'ambience-mixer',
    name: '環境音混音器',
    summary:
      '把雨聲、風、雷、海浪、營火、時鐘、心跳、遠方的人聲等環境音疊成跑團場景的背景聲：預設組合一鍵套用，各自調音量與強度，分享連結，再匯出可以無縫循環的 MP3 或 WAV 放進 CCFOLIA 當 BGM；聲音都是程式合成的，可以自由使用。',
    group: 'G8',
    status: 'live',
    inspiration: { name: 'remvze/moodist', url: 'https://github.com/remvze/moodist' },
  },
  {
    id: 'world-map',
    name: '世界地圖產生器',
    summary:
      '畫跑團用的奇幻世界地圖：陸地、森林、山脈、沙漠、雪原、濕地，圈出國家、畫川與街道、航路與城牆，擺上王都、港口、遺跡等 32 種素材與地名，也能一鍵自動產生整個世界；GM 專用的據點與路線不會出現在公開用的 PNG，還能直接送到地圖演出產生器。',
    group: 'G10',
    status: 'live',
    inspiration: { name: 'KIIN／ワールドマップ制作スタジオ', url: 'https://kiin.booth.pm/' },
  },
  {
    id: 'tile-map',
    name: '圖塊地圖編輯器',
    summary:
      '用圖塊一格一格拼戰鬥地圖（像 RPG Maker、Tiled 那樣每格一張圖，和畫向量圖形的「地圖編輯器」不同）：畫筆、填滿、圖形、選取後搬動與轉向，地面、牆壁、物件分圖層；內建簡易地形與 Kenney 的地城圖塊，也能匯入自己的圖塊表（大圖塊一次佔好幾格），匯出 VTT 用的 PNG 或照實際尺寸分頁的列印 PDF。',
    group: 'G10',
    status: 'live',
    inspiration: { name: 'deukrezia／Trials', url: 'https://github.com/deukrezia/trials' },
  },
  {
    id: 'combat-tracker',
    name: '先攻與戰鬥追蹤',
    summary:
      '跑團戰鬥時記先攻順序、輪數、HP 與狀態：同名的怪物自動編 A、B、C，HP 欄打「-8」就扣血、臨時 HP 先扣，狀態的持續回合自動倒數；另開「玩家視圖」視窗分享畫面，敵人的 HP 只顯示概略。系統通用，5e 的死亡豁免與 SRD 的狀態可以關掉。',
    group: 'G9',
    status: 'live',
    inspiration: {
      name: 'Sly Flourish／Lazy GM Tools',
      url: 'https://github.com/mshea/lazy_gm_tools',
    },
  },
  {
    id: '5e-calc',
    name: '5e 速查計算',
    summary:
      '相容 5e（SRD 5.2.1）的 GM 速查：依隊伍人數與等級算遭遇的 XP 預算與難度、簡易遭遇基準，挑戰等級 0～30 的快速怪物數值與怪物特色，能力值的 27 點購買（2014 種族或 2024 背景的加值）；遭遇與怪物一鍵送進先攻與戰鬥追蹤。',
    group: 'G9',
    status: 'live',
    inspiration: {
      name: 'Sly Flourish／Lazy GM Tools',
      url: 'https://github.com/mshea/lazy_gm_tools',
    },
  },
  {
    id: 'fantasy-gen',
    name: '奇幻隨機產生器',
    summary:
      '跑 5e 等奇幻 TRPG 時臨時要的東西一鍵產生：NPC、委託、陷阱、地點與地名、地標、遺物、法術捲軸、法術書、獨特武器與護甲，以及依角色等級的寶藏（相容 SRD 5.1／5.2 與 Black Flag，名詞附英文原文）；可以只重抽或鎖定一欄、存成清單、複製成 CCFOLIA 的棋子，也能用自己寫的表做產生器。',
    group: 'G9',
    status: 'live',
    inspiration: {
      name: 'Sly Flourish／Lazy GM Tools',
      url: 'https://github.com/mshea/lazy_gm_tools',
    },
  },
  {
    id: 'floria-veins',
    name: '魔法脈繪製工具（翠緑のフローリア）',
    summary:
      '同人 TRPG『翠緑のフローリア』用的魔法脈繪圖板：在 11×11（隨從 6×6）的方格上畫直線與多角形、把線圍出來的範圍塗色、標出傷害格，好幾張畫布一起管理，全員一覽、匯出 PNG；也能讀原作的資料。只有繪圖功能，不含規則書的內容。',
    group: 'G9',
    status: 'live',
    inspiration: {
      name: 'Nuts-ABCd／floria_canvas',
      url: 'https://github.com/Nuts-ABCd/floria_canvas',
    },
  },
  {
    id: 'plot-deck',
    name: '劇本骨架抽卡',
    summary:
      '用卡片拼出 TRPG 劇本的骨架（不限規則系統）：餘韻、導入、障礙、真相、結局、舞台、焦點、線索、NPC 與每位 PC 的關係和秘密；現代與奇幻兩套卡。回答每張卡的提問、把線索放進場景、檢查每道推理題的線索夠不夠，排成一份成品（列印／PDF、HTML、純文字，或送去劇本排版台）。',
    group: 'G6',
    status: 'live',
    inspiration: { name: 'Xelltis エノキ／Kadan', url: 'https://www.xelltis.com/' },
  },
  {
    id: 'ccfolia-batch',
    name: 'CCFOLIA 角色批次產生器',
    summary:
      '把劇本的 NPC 一次做成一批 CCFOLIA 棋子：幾行速記、直接貼上劇本的 NPC 資料（日文、繁中、簡中）、試算表或角色卡網站的 CCFOLIA 輸出都讀得懂，狀態、參數、聊天面板、立繪與差分一起帶進去，「×3」一次做好幾個；匯出成讀入房間就出現的 ZIP。',
    group: 'G5',
    status: 'live',
    inspiration: {
      name: 'shiki365／キャラクター一括メーカー',
      url: 'https://github.com/shiki365/character-batch-maker',
    },
  },
  {
    id: 'char-cutin',
    name: '立繪切入產生器',
    summary:
      '放進立繪與名字，做出跑團用的切入動畫：斬入、橫掠、眼部特寫、升起、重擊、VS 六種型，臉的位置自動對準、小標題自動編 ROUND。匯出 WebP／APNG（640 × 360 自動壓到 1 MB 以下，CCFOLIA 的切入直接用）、影片，或全員一次匯出成 ZIP、CCFOLIA 房間 ZIP。',
    group: 'G2',
    status: 'live',
    inspiration: {
      name: 'あまやどり／カットインジェネレーター',
      url: 'https://nureenishi.booth.pm/',
    },
  },
  {
    id: 'cross-section',
    name: '斷面圖產生器',
    summary:
      '把建築或列車從側面切開畫成斷面圖：建築地上與地下最多 12 層，每層用隔間分成幾個區域，電梯、樓梯、梯子與祕密通風管貫穿好幾層；列車最多 10 節，4 節以上折成兩段，有連結器、車頂的路線與床下的祕密空間；擺上 36 種側面的設備；切換白天、夜、停電、事件後與淹水，祕密區域在 PL 用的圖裡偽裝起來，匯出 PNG（含對齊 VTT 的格子、事件前後兩張）或 CCFOLIA 房間 ZIP（每間的遮罩、零色差的偽裝、場景與切入）。',
    group: 'G10',
    status: 'live',
    inspiration: { name: 'KIIN／階層・連結マップ制作スタジオ', url: 'https://kiin.booth.pm/' },
  },
  {
    id: 'yuyake-sheet',
    name: '夕色染空角色卡',
    summary:
      '『夕色染空』（ゆうやけこやけ）的角色卡：能力值、特技與弱點、對小鎮與同伴的緣分；奇妙、思念、夢的增減都有紀錄，依緣分的深度幕間結算、花費夢加強緣分，場景結束時一次把夢分給同桌的每個角色。印成角色卡或 PNG，也能複製成 CCFOLIA 的棋子。規則書的特技與弱點不內建，自己填。',
    group: 'G9',
    status: 'live',
    inspiration: {
      name: 'mrkb-fvtt-modules/fvtt-gss',
      url: 'https://github.com/mrkb-fvtt-modules/fvtt-gss',
    },
  },
  {
    id: 'skill-card',
    name: '技能卡產生器',
    summary:
      '把角色的技能排成一張卡：角色卡（立繪、稱號、稀有度、特徵、HP 與速度、三種攻擊類型的抗性）與奧義卡（等級、精神與各屬性的消耗、屬性抗性），技能有屬性、攻擊類型、硬幣、威力與等級，說明裡用 [名字] 插入帶圖示的關鍵字。7 個屬性與關鍵字都能自己改；也可以載入自己準備的素材包，改用那些圖畫。匯出 PNG（一張或全部）。',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'ggbb0711/limbus-id-creator',
      url: 'https://github.com/ggbb0711/limbus-id-creator',
    },
  },
  {
    id: 'mystery-cast',
    name: '謀殺之謎配役',
    summary:
      '謀殺之謎與多角色劇本的配役：每位玩家把角色依想演的順序排好、標出不想要的，就得到配對結果——讓大家拿到的名次加起來最小，或公平地隨機輪流挑；可以鎖定某人演某角，配不出來時說明卡在哪裡。產生填寫連結讓玩家自己排、把回覆碼傳回來；結果複製成文字或下載圖片。',
    group: 'G9',
    status: 'live',
    inspiration: {
      name: 'azumay-ybk/Madamisu_haiyaku',
      url: 'https://github.com/azumay-ybk/Madamisu_haiyaku',
    },
  },
  {
    id: 'card-print',
    name: '卡牌與小冊子列印',
    summary:
      '把卡片的圖排成可以在家印、裁的 PDF：撲克、橋牌、塔羅等常見尺寸或自訂，每張設張數、背面共用或各自設定，A4、A3、Letter 等紙張自動算每頁張數，加間距、出血、裁切線與角落標記，雙面長邊翻、短邊翻並能校正偏移。也能把劇本 PDF 拼成騎馬釘或分台的小冊子，自動補空白頁、爬移補償。',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'mephitrpg/rpg-cards',
      url: 'https://github.com/mephitrpg/rpg-cards',
    },
  },
  {
    id: 'table-buttons',
    name: '隨機表按鈕產生器',
    summary:
      '把隨機表做成 CCFOLIA 的按鈕：編好表名、骰子算式與每個骰值的結果（可以寫範圍，缺少、重複的骰值會提醒），試擲、看機率；按鈕圖可以調字型、圖示、背景、邊框、圓角與底圖，排在盤面上對齊、等間隔，匯出成點一下就送出 /roll-table 的螢幕面板房間 ZIP，也能加進自己的房間 ZIP。',
    group: 'G5',
    status: 'live',
    inspiration: {
      name: 'Tetoriapot/scenebutton-maker',
      url: 'https://github.com/Tetoriapot/scenebutton-maker',
    },
  },
  {
    id: 'image-split',
    name: '大圖分割器',
    summary:
      '把大地圖、全景背景切成 CCFOLIA 上傳得了的塊（預設每塊 1280 × 720 以內、未滿 1 MB，可以改）：原解析度、拼回去無縫，太大的塊自動切得更細；PNG、JPG、WebP 與 APNG、動態 WebP、GIF 動圖都能切，切之前可以縮放。塊的邊界對齊盤面的格子，列出每塊在盤面上的位置，匯出 ZIP，或讀進房間就拼好的 CCFOLIA 房間 ZIP。',
    group: 'G5',
    status: 'live',
    inspiration: {
      name: 'chirorutyoco／ココフォリア用 分割圧縮ツール',
      url: 'https://github.com/chirorutyoco/split-compress-tool',
    },
  },
  {
    id: 'room-layout',
    name: '房間版面設計',
    summary:
      '設計 CCFOLIA 房間的版面：4 種骨架（16:9 寬窗、4:3 精簡、直式、地圖併用）與參加人數，7 個配色主題或從前景圖自動配色，背景與前景窗、時間帶的預覽，標題、規則帶、透明備忘、立繪位等 9 種部件與自己的圖片（動態 PNG 原樣保留、一鍵挖出前景窗的洞），對照 CCFOLIA 的介面會蓋住哪裡（估計），匯出整個房間的 PNG，或做成讀得進 CCFOLIA 的房間 ZIP（每張圖壓到 1 MB 以下；黃昏、深夜等時間帶的場景組與探索地圖場景）。',
    group: 'G5',
    status: 'live',
    inspiration: { name: 'KIIN／Room Atelier', url: 'https://room-atelier.pages.dev/' },
  },
  {
    id: 'explore-turns',
    name: '探索回合與隨機遭遇',
    summary:
      '跑團時推進時間、擲隨機遭遇的 GM 工具（不限系統）：每按一次推進一個回合（長度自訂，時間軌與遊戲內的時刻），每 N 回合擲遭遇檢定（也收 BCDice 的寫法），命中時從遭遇表抽一列、數量先擲好；遭遇表可以自己編、讀入 CSV／JSON，依區域切換；火把、法術等計時器照真實時間或遊戲時間倒數，關掉頁面也照樣算。5e 的 XP 分配可以打開，遭遇能一鍵送到先攻與戰鬥追蹤。',
    group: 'G9',
    status: 'live',
    inspiration: {
      name: 'Sectr99/DungeonTracker',
      url: 'https://github.com/Sectr99/DungeonTracker',
    },
  },
  {
    id: 'coc-chase',
    name: 'CoC 追逐面板',
    summary:
      '《克蘇魯的呼喚》7 版追逐的 KP 面板：速度檢定與開始前的逃脫、地點軌與地點之間的險境與障礙（也能擲隨機險境）、依 DEX 的行動順序、移動行動與欠下的行動、衝突、載具的全速前進與衝撞、中途加入；另有《Keeper Companion》的移動點數簡易規則。面板內擲骰或複製 CCFOLIA 指令讓玩家擲、再填回骰值，每一步寫進日誌、都能復原；地點與 NPC 存成準備檔，讀得懂 coc-chase-manager 的檔案。',
    group: 'G9',
    status: 'live',
    inspiration: {
      name: 'mkapornaky/coc-chase-manager',
      url: 'https://github.com/mkapornaky/coc-chase-manager',
    },
  },
  {
    id: 'line-boil',
    name: '線條抖動產生器',
    summary:
      '把插圖、立繪或文字的圖做成手繪動畫那種線條一直微微抖動的循環動畫：輪廓優先、全體抖動、線與塗色分開抖的手繪色偏、照片也能變成手繪線稿；抖動幅度、起伏、筆尖的粗糙、筆壓、紙的晃動都能調，眼睛、小字可以用固定筆刷塗起來不抖。匯出 GIF、透明的 APNG 與 WebP、影片、連番 PNG、精靈圖。',
    group: 'G3',
    status: 'live',
    inspiration: { name: 'Midori Tatsuta／LINE BOIL STUDIO', url: 'https://x.com/midori_tatsuta' },
  },
  {
    id: 'era-map-puzzle',
    name: '雙時代地圖謎題',
    summary:
      '做兩人合作的地圖謎題：兩位 PL 各拿同一棟建築在不同時代的地圖，不給對方看、只用說的交換紋章、時之痕跡或位置的線索，輪流念出牌上的數字湊成 3～6 位數的號碼。自動排路線與假的數字並實際解一遍檢算，內建洋樓、學校、車站的平面圖或用自己的圖，單人試玩；給玩家的 HTML 輸入號碼才解得開結局（附開鎖演出），帶團時有進行與診斷，紙可以加老化、跨時代的記號與 UV 隱形墨水，也能做成每人一個的 CCFOLIA 房間，或從間取り圖產生器帶事件前後兩張圖過來。',
    group: 'G6',
    status: 'live',
    inspiration: { name: 'KIIN／ふたりの異時図', url: 'https://kiin.booth.pm/items/9362382' },
  },
  {
    id: 'stream-pack',
    name: '直播畫面包產生器',
    summary:
      '填一次團名、劇本、GM 與 PL 名單，做出一整套風格一致的直播畫面：開場倒數、休息、結尾、跑團中（透明的鏡頭框、名牌、聊天區、話題條、時鐘）、雜談；古書、深海、終端機、調查檔案等 9 種風格與主色。匯出 OBS 的場景群組，匯入一次五個場景全部建好，也能複製瀏覽器來源的網址、下載離線包與 PNG，還能一起放上聊天視窗與 Discord 通話立繪。',
    group: 'G4',
    status: 'live',
    inspiration: {
      name: 'z00mggwp/obs-overlay-wizard',
      url: 'https://github.com/z00mggwp/obs-overlay-wizard',
    },
  },
  {
    id: 'puzzle-sheet',
    name: '謎題紙產生器',
    summary:
      '出解謎線索用的謎題紙：找字（沒圈到的字讀得出一句話）、迷宮（走對的路讀得出一句話）、數織（填完看到線索的圖）、數獨（圈起來的格子是你要的數字）。每一題做好都會自己解一遍，確認每個詞只有一處、只有一條路、只有一個解；同樣的設定與題號可以再做出同一張。匯出題目與解答的 PNG、列印成 A4、GM 說明，或給玩家一個沒有網路也能解的 HTML。',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'monitacodes/large-print-word-search-generator',
      url: 'https://github.com/monitacodes/large-print-word-search-generator',
    },
  },
  {
    id: 'point-map',
    name: '地點關係圖產生器',
    summary:
      '不畫平面圖，只畫有哪些地點、怎麼去：城市調查、大宅探索、地城都適用。地點寫給玩家的描述、GM 備註、出沒的人與標籤，路線有門、上鎖的門、祕道、樓梯、車程與單向，樓層之間互相連結；剪紙、手繪筆記、地鐵路線圖、黑板、線稿五種風格。未公開的地點與路線不會出現在玩家版；匯出兩版的 PNG、列印，以及每個地點通到哪裡的清單。',
    group: 'G10',
    status: 'live',
    inspiration: {
      name: 'ilkkahanninen/mapmaker',
      url: 'https://github.com/ilkkahanninen/mapmaker',
    },
  },
  {
    id: 'three-view',
    name: '三視錯視立體產生器',
    summary:
      '做一個從正面、側面、上面看是三個不同圖的立體，當成解謎道具：玩家要轉到對的角度，才看得到密碼、符號或名字。三個面各放文字、18 種符號、圖片或手繪的格子（也可以只用兩面），自動補正剪影、接起離開的零件、顯示每一面的一致率與怎麼改；顏色、材質、光、底座都能調，自動找三面都讀不出來的角度當謎面。匯出旋轉的 APNG、GIF、WebP 與影片、GM 的解答圖、玩家自己轉的單檔 HTML（可以要求輸入答案），以及 GLB 與 STL。',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'chihaya369/voxmitsu',
      url: 'https://github.com/chihaya369/voxmitsu',
    },
  },
  {
    id: 'reveal-map',
    name: '地圖揭露台',
    summary:
      '面對面或直播跑團時，把地圖投影給玩家看：一開始全部蓋著，走到哪裡揭開到哪裡。GM 的畫面看得到整張地圖，另開的玩家視窗只收得到揭開的部分。用格子（方格、六角格）、圓刷、方塊、多邊形、一間一間的房間揭開或蓋回去，隊伍移動時自動揭開周圍；地點標記與 GM 備註、量距離、好幾張地圖、黑畫面，匯出玩家看到的 PNG 或遮罩。',
    group: 'G10',
    status: 'live',
    inspiration: {
      name: 'jkfrydendahl/Hex-Atlas',
      url: 'https://github.com/jkfrydendahl/Hex-Atlas',
    },
  },
  {
    id: 'cipher-maker',
    name: '密碼與符號謎題',
    summary:
      '打一句話，做成密碼或符號的道具圖：豬圈密碼、摩斯電碼、點字、旗語、國際信號旗、凱撒、維吉尼亞、數字編碼等 16 種，中文有注音鍵盤、中文電碼、換行抄寫、柵欄和挖洞的格板。附解答、對照表與由淺到深的三層提示，做好會照密文解一次確認解得開，匯出 PNG、JPEG、WebP、SVG 或整包 ZIP。',
    group: 'G6',
    status: 'live',
    inspiration: { name: 'puzztool/puzztool', url: 'https://github.com/puzztool/puzztool' },
  },
  {
    id: 'jigsaw',
    name: '拼圖線索',
    summary:
      '把地圖、照片或一段文字切成拼片，存成玩家用瀏覽器打開就能拼的 HTML：拖曳、靠近自動接上、可以要求旋轉，拼好時顯示線索，進度會記住。方格或不規則的切法、圓頭／尖角／波浪的接縫，可以先扣住幾片之後再給；也能存成單片透明 PNG（放到 CCFOLIA 一起拼）與印出來剪的切線 SVG。',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'weevilgenius/puzzle-generator',
      url: 'https://github.com/weevilgenius/puzzle-generator',
    },
  },
  {
    id: 'metro-map',
    name: '路線圖',
    summary:
      '畫虛構城市的捷運與鐵路圖：放站、接線，自動走水平、垂直與 45 度，同一段的線並排、站名避開線；轉乘站、支線、環狀線、快車跳站、停用的站都有。「不存在的車站」只有主持人版看得到，另外能做車廂裡的橫式路線條與月台站名牌，存成 PNG、SVG 或整組 ZIP。',
    group: 'G10',
    status: 'live',
    inspiration: {
      name: 'fibo3090-code/transit-diagram-studio',
      url: 'https://github.com/fibo3090-code/transit-diagram-studio',
    },
  },
  {
    id: 'voice-fx',
    name: '錄音道具',
    summary:
      '用麥克風錄一段話或放一個音檔，變成電話、答錄機、錄音帶、對講機、老收音機、怪物、幽靈、機器人的聲音：17 種效果可以再微調，某一段可以消音或蓋上雜訊，加上底噪、環境音與電話嘟嘟聲，存成 MP3 或 WAV。錄音只留在瀏覽器，不會上傳。',
    group: 'G8',
    status: 'live',
    inspiration: {
      name: 'Inkesk-Dozing/Awaaz',
      url: 'https://github.com/Inkesk-Dozing/Awaaz',
    },
  },
  {
    id: 'beam-puzzle',
    name: '光束機關',
    summary:
      '出一間「推鏡子、轉鏡子，把光束引到水晶」的機關房：三種難度、只能轉／只能推／混著，附陷阱水晶、坑、玻璃與不相干的鏡子。每一題都確認解得開、沒有動一面就過的捷徑；給起始圖、解答圖、空房間、解法步驟與危險的動作，還能做成玩家自己動手玩的 HTML。',
    group: 'G10',
    status: 'live',
    inspiration: {
      name: 'jl9937/ttrpg-mirror-puzzle-generator',
      url: 'https://github.com/jl9937/ttrpg-mirror-puzzle-generator',
    },
  },
  {
    id: 'star-map',
    name: '星域圖',
    summary:
      '科幻團的六角格星圖：隨機產生星系、行星、勢力範圍與航線，再逐格修改、搬移、接航線。每個星系可以設定玩家知道多少，分成主持人版與玩家版；有單一星系的檔案頁、兩地最快的走法、整組打包的主持人手冊。不綁規則。',
    group: 'G10',
    status: 'live',
    inspiration: {
      name: 'satoru-suzukii/swn-sector-forge',
      url: 'https://github.com/satoru-suzukii/swn-sector-forge',
    },
  },
  {
    id: 'spectro-puzzle',
    name: '聲音頻譜謎題',
    summary:
      '把一句話或一張圖藏進怪聲裡，玩家打開頻譜圖才看得到；可以蓋上雨聲或自己的配樂，匯出 MP3 或玩家的 HTML。',
    group: 'G8',
    status: 'live',
    inspiration: { name: 'alexadam/img-encode', url: 'https://github.com/alexadam/img-encode' },
  },
  {
    id: 'lock-maker',
    name: '密碼鎖',
    summary:
      '數字、文字、方向、圖形、轉盤、圖案六種鎖，可以一道接一道；玩家在瀏覽器解開才看得到線索，答案加密。',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'jhcp/escape-the-room-js',
      url: 'https://github.com/jhcp/escape-the-room-js',
    },
  },
  {
    id: 'terminal-prop',
    name: '復古終端機',
    summary:
      '玩家自己打指令、輸入密碼翻檔案的舊電腦：資料夾、上鎖的檔案、信件與開機畫面，存成一個離線的 HTML。',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'flippelt/Immersive-Terminal-for-RPGs',
      url: 'https://github.com/flippelt/Immersive-Terminal-for-RPGs',
    },
  },
  {
    id: 'seal-maker',
    name: '印章產生器',
    summary:
      '公司章、機關印信、私章、日期章、郵戳與火漆封印，加上缺墨、暈開與歪斜，存成透明 PNG 蓋在線索上。',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'fisher0627/DrawStamp Studio',
      url: 'https://github.com/fisher0627/DrawStamp_Studio',
    },
  },
  {
    id: 'crest-maker',
    name: '紋章產生器',
    summary:
      '貴族、騎士團、學院的盾徽：分割、條帶、54 種圖案、冠冕與格言飾帶，自動檢查配色，也可以隨機產生一整批家族。',
    group: 'G7',
    status: 'live',
    inspiration: { name: 'TiltTek/heraldry', url: 'https://github.com/TiltTek/heraldry' },
  },
  {
    id: 'world-calendar',
    name: '架空曆法',
    summary:
      '自己訂月份、星期、閏年、月亮與節日的曆法：月曆圖、年曆、月相、日期換算，記下劇情發生在哪一天。',
    group: 'G9',
    status: 'live',
    inspiration: {
      name: 'TiltTek/fantasy-calendar',
      url: 'https://github.com/TiltTek/fantasy-calendar',
    },
  },
  {
    id: 'retro-sign',
    name: '懷舊招牌產生器',
    summary:
      '做昭和年代的店家招牌：琺瑯、燈箱、側掛、霓虹、木招牌、布簾、燈籠、遮雨棚八種，各有自己的材質與老化。改店名、副標、小字與圖案，拉新舊的程度，選白天、黃昏、晚上與牆；霓虹、燈箱、燈籠可以讓哪幾個字不亮或忽明忽暗。匯出透明或連牆的 PNG、閃爍的 APNG、WebP、GIF，當商店街、喫茶店、旅館場景的道具與前景，或照片線索的素材。',
    group: 'G5',
    status: 'live',
    inspiration: {
      name: 'kanade0525/showa-retro-css',
      url: 'https://github.com/kanade0525/showa-retro-css',
    },
  },
  {
    id: 'logic-grid',
    name: '推理邏輯題',
    summary:
      '自動出「誰坐哪裡、誰帶了什麼」的推理題：自己填人物、職業、物品，線索保證只有一個答案，也沒有多餘的一條；附玩家用的刪去表、解答圖與可以貼上的文字。',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'tuchandra/zebra',
      url: 'https://github.com/tuchandra/zebra',
    },
  },
  {
    id: 'clue-board',
    name: '線索板',
    summary:
      '把照片、便條、剪報釘在軟木板上，用紅線連起來，做成調查團的線索牆；每張卡可以排在第幾次公開，一次匯出每個階段的圖。',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'Wired-Square/Conspiracy-Board',
      url: 'https://github.com/Wired-Square/Conspiracy-Board',
    },
  },
  {
    id: 'bomb-puzzle',
    name: '拆彈謎題',
    summary:
      '一個人看炸彈、其他人看手冊的合作謎題：電線、符號鍵、字母轉輪、開關四種機關，每次的規則都不一樣；匯出玩家操作的 HTML、給隊友的手冊與主持人的解答。',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'ChallengeSY/katane-blitz',
      url: 'https://github.com/ChallengeSY/katane-blitz',
    },
  },
  {
    id: 'radio-puzzle',
    name: '收音機謎題',
    summary:
      '玩家轉動旋鈕，在雜訊裡找出藏著的電台：播報、摩斯電碼、數字電台、怪聲，越接近頻率聽得越清楚；匯出離線的 HTML 與主持人的頻率表。',
    group: 'G8',
    status: 'live',
  },
  {
    id: 'spirit-board',
    name: '通靈板',
    summary:
      '讓指針在通靈板上一個字一個字拼出訊息的動畫：英文字母、注音或自己的字，三種板子，指針會發抖、會猶豫；匯出 GIF、WebP 或整張板子的圖。',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'pibulus/ouija',
      url: 'https://github.com/pibulus/ouija',
    },
  },
  {
    id: 'forensic-match',
    name: '鑑識比對',
    summary:
      '做指紋、DNA 條帶、彈頭紋路的比對道具：現場採到的殘缺證據，和好幾位嫌疑人的樣本放在一起，讓玩家自己用眼睛找出是誰；附主持人的解答圖。',
    group: 'G6',
    status: 'live',
  },
  {
    id: 'coin-maker',
    name: '架空貨幣',
    summary:
      '設計架空世界的硬幣與鈔票：金屬、形狀、圖案、面額與環繞的字，鈔票有防偽花紋與連續編號，可以一次印出一整疊。',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'stabla/guillocheJS',
      url: 'https://github.com/stabla/guillocheJS',
    },
  },
  {
    id: 'flag-maker',
    name: '旗幟產生器',
    summary:
      '設計國家、勢力、船團的旗幟：19 種分割、54 種圖案、四種旗形，自動寫出顏色的含意；隨機抽一面或一次 12 面，還能存成隨風飄動的動畫。',
    group: 'G7',
    status: 'live',
  },
  {
    id: 'glyph-maker',
    name: '架空文字',
    summary:
      '一鍵產生一整套沒人看過的文字：五種筆觸，每個字母、數字或注音對應一個字形，保證不重複；打一句話就變成古文，附給玩家解讀的對照表。',
    group: 'G1',
    status: 'live',
  },
  {
    id: 'fortune-slip',
    name: '籤詩與符咒',
    summary:
      '做廟裡的籤詩、神社的御神籤與符咒：籤號、吉凶、籤詩、解曰都能自己寫，或從內建的 20 支隨機抽；符咒的筆畫每次都不同。',
    group: 'G6',
    status: 'live',
  },
  {
    id: 'news-screen',
    name: '電視新聞畫面',
    summary:
      '把劇本裡的事件做成電視新聞：頭條、副標、跑馬燈、快訊與直播標示，放照片或用內建的背景；存成圖片，或跑馬燈會動的 GIF、WebP。',
    group: 'G7',
    status: 'live',
  },
  {
    id: 'constellation',
    name: '架空星座圖',
    summary:
      '畫一張不存在的星空：隨機產生星座或自己點星星、連線、取名字、寫傳說；古典、羊皮紙、現代三種畫風，還能匯出只有星星的玩家版當謎題。',
    group: 'G10',
    status: 'live',
    inspiration: {
      name: 'TreeLizarde/night_sky_generator',
      url: 'https://github.com/TreeLizarde/night_sky_generator',
    },
  },
  {
    id: 'progress-clock',
    name: '進度鐘',
    summary:
      '看得見的倒數：把「邪教的儀式」「警方的懷疑」畫成分格的圓鐘或進度條，點一下填一格；另開玩家視窗同步顯示，也能把每一格存成一組圖。',
    group: 'G9',
    status: 'live',
    inspiration: {
      name: 'CarlosFdez/global-progress-clocks',
      url: 'https://github.com/CarlosFdez/global-progress-clocks',
    },
  },
  {
    id: 'recruit-post',
    name: '招團貼產生器',
    summary:
      '把招募資訊排成一張圖：劇本、系統、人數與名額、時間、需要的技能與注意事項，五種風格、三種尺寸；同時產生可以貼到 Discord 的文字。',
    group: 'G7',
    status: 'live',
  },
  {
    id: 'dice-odds',
    name: '骰子機率',
    summary:
      '算出骰子的機率：2d6+3、4d6 取最高 3 顆、爆骰、骰池數成功都行，最多四個算式疊在一起比；另有 CoC 獎勵骰、懲罰骰的成功率表。',
    group: 'G9',
    status: 'live',
    inspiration: {
      name: 'Shiroko7/dice-slop',
      url: 'https://github.com/Shiroko7/dice-slop',
    },
  },
  {
    id: 'bingo-card',
    name: '賓果卡產生器',
    summary:
      '做跑團用的賓果卡：內建四組「跑團常見事件」，也能用自己的題庫；一次產生好幾張不重複的卡，印成 PDF 或存成玩家自己點的 HTML。',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'townsean/bingo-card-generator',
      url: 'https://github.com/townsean/bingo-card-generator',
    },
  },
  {
    id: 'paper-mini',
    name: '紙立牌',
    summary:
      '把立繪印成可以剪下來、摺一摺就站得住的紙棋子：設定幾公分高、幾份、編號，正反兩面自動排進 A4；三種底座，印出來就是實際大小。',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: 'cookie-rain/ttrpg-paper-mini-tool',
      url: 'https://github.com/cookie-rain/ttrpg-paper-mini-tool',
    },
  },
  {
    id: 'log-stats',
    name: '日誌擲骰統計',
    summary:
      '讀 CCFOLIA 的日誌，算出每個人擲了幾次、成功率、大成功與大失敗、平均骰值，列出可以成長的技能；做成一張戰績圖分享。檔案不會上傳。',
    group: 'G9',
    status: 'live',
    inspiration: {
      name: 'bi9dri/coc-growing-checker',
      url: 'https://github.com/bi9dri/coc-growing-checker',
    },
  },
];

export function getTool(id: string): ToolEntry | undefined {
  return TOOLS.find((t) => t.id === id);
}

export function toolsInGroup(group: GroupId): ToolEntry[] {
  return TOOLS.filter((t) => t.group === group);
}

/**
 * 群組分頁要列的工具：已上線的頁面只列已上線的工具（重寫中、還沒驗證的不出現在正式網站的分頁）；
 * 重寫中的頁面（`next/<id>/`）與開發伺服器列出整組。
 */
export function groupTabTools(tool: Pick<ToolEntry, 'group' | 'status'>, dev = false): ToolEntry[] {
  const all = toolsInGroup(tool.group);
  return dev || tool.status !== 'live' ? all : all.filter((t) => t.status === 'live');
}

/** 工具建置後所在的目錄（相對於 repo 根目錄） */
export function outputDir(tool: Pick<ToolEntry, 'id' | 'status'>): string {
  return tool.status === 'live' ? `tools/${tool.id}` : `next/${tool.id}`;
}

/**
 * 從某個工具頁連到另一個工具頁的相對網址。
 * 所有工具頁都在根目錄下兩層（`tools/<id>/`、`next/<id>/`），所以一律先回到根目錄。
 */
export function hrefToTool(target: Pick<ToolEntry, 'id' | 'status'>): string {
  return `../../${outputDir(target)}/`;
}
