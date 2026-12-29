/**
 * 工具清單（單一來源）。
 *
 * - 建置設定（vite.config.ts）依 `status` 決定輸出位置：`next` → `next/<id>/`、`live` → `tools/<id>/`。
 * - ToolShell 的標題、群組分頁與靈感來源頁尾、首頁卡片也從這裡讀；首頁卡片的一句話說明另外放在 `summaries.ts`。
 * - README、ATTRIBUTION 的工具表與工具數也從這裡產生（repo 根目錄的 `npm run sync-docs`）：文件才要的欄位
 *   （README 的說明、原作的授權、舊版的 commit）放在 `docs/tools.mjs`，不放這裡——這個檔案會打包進每一頁。
 *
 * 這個檔案同時被 Node（建置設定）與瀏覽器載入，不可以 import 任何只在瀏覽器存在的東西。
 */

export type ToolStatus = 'next' | 'live';

export type GroupId =
  | 'G1'
  | 'G2'
  | 'G3'
  | 'G4'
  | 'G5'
  | 'G6'
  | 'G7'
  | 'G8'
  | 'G9'
  | 'G10'
  | 'G11'
  | 'G12'
  | 'dev';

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
  group: GroupId;
  status: ToolStatus;
  /** 原創工具不填 */
  inspiration?: Inspiration;
  /**
   * 合併起來的工具（2026-12-25）：頁首下面多一列，切換裡面的幾個部分；打開時先看到第一個。
   * 第一個的 id 就是這個工具的 id；其他的是併進來的舊工具，id 沿用（存在瀏覽器裡的內容、專案檔都照它分開存），
   * 舊網址 `tools/<部分的 id>/` 建置時自動產生轉址頁。用法見 `docs/refactor/reference/ui-shell.md`「合併的工具」。
   */
  parts?: readonly ToolPart[];
}

export interface ToolPart {
  id: string;
  /** 切換列上的名稱（短的） */
  name: string;
  /** 這個部分的靈感來源（第一個用工具自己的；沒有就不填） */
  inspiration?: Inspiration;
}

/** 群組；列出的順序就是首頁與分類列的順序（編號只是代號，後來加的 G11、G12 排在 G6 後面） */
export const GROUPS: Record<GroupId, { name: string }> = {
  G1: { name: '文字演出' },
  G2: { name: '轉場與動態' },
  G3: { name: '立繪工作台' },
  G4: { name: 'OBS 疊加' },
  G5: { name: 'CCFOLIA 資料' },
  G6: { name: '劇本與紀錄' },
  G11: { name: '謎題與機關' },
  G12: { name: '線索與道具' },
  G7: { name: '介紹圖與宣傳' },
  G8: { name: '影像與動圖' },
  G9: { name: '跑團輔助' },
  G10: { name: '地圖與網格' },
  dev: { name: '開發用' },
};

/** 名稱就是 GitHub 的「作者/專案」的靈感來源（這個檔案每一頁都載入，網址不重複寫） */
const github = (name: string): Inspiration => ({ name, url: `https://github.com/${name}` });

export const TOOLS: readonly ToolEntry[] = [
  {
    id: '_gallery',
    name: '元件展示',
    group: 'dev',
    status: 'next',
  },
  {
    id: 'textbox',
    name: '文字方框產生器',
    group: 'G1',
    status: 'live',
    inspiration: github('sotsotssi/TextBoxGen'),
  },
  {
    id: 'portrait-size',
    name: '立繪差分整理',
    group: 'G3',
    status: 'live',
    inspiration: github('woolwag3338/character-image-size'),
    parts: [
      { id: 'portrait-size', name: '統一尺寸' },
      {
        id: 'ccfolia-cropper',
        name: '裁切',
        inspiration: github('kimtaehee2018-maker/ccfolia-cropper'),
      },
      {
        id: 'variant-manager',
        name: '命名與打包',
        inspiration: {
          name: 'くま。／TRPG WEBツール観測所',
          url: 'https://kumachansteps.github.io/trpg-web-tools/',
        },
      },
    ],
  },
  {
    id: 'battlemap',
    name: '戰鬥地圖產生器',
    group: 'G10',
    status: 'live',
    inspiration: github('usagineko7865-debug/battlemap-generator'),
  },
  {
    id: 'message-box',
    name: '訊息框產生器',
    group: 'G4',
    status: 'live',
    inspiration: github('shiki365/message-box-maker'),
  },
  {
    id: 'chat-window',
    name: '聊天視窗產生器',
    group: 'G4',
    status: 'live',
    inspiration: github('shiki365/chat-window-maker'),
  },
  {
    id: 'text-fx',
    name: '文字演出產生器',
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
    group: 'G4',
    status: 'live',
    inspiration: github('max-enterme/obs-tachie-generator'),
  },
  {
    id: 'status-bar',
    name: '狀態條產生器',
    group: 'G4',
    status: 'live',
    inspiration: github('shiki365/status-bar-maker'),
  },
  {
    id: 'text-path',
    name: '文字軌跡產生器',
    group: 'G1',
    status: 'live',
    inspiration: github('sotsotssi/text-path-generator'),
  },
  {
    id: 'collage-letter',
    name: '匿名拼貼信產生器',
    group: 'G1',
    status: 'live',
    inspiration: github('sotsotssi/collage-letter'),
  },
  {
    id: 'typewriter',
    name: '打字機動畫產生器',
    group: 'G1',
    status: 'live',
    inspiration: github('sotsotssi/Typewriter-apng'),
  },
  {
    id: 'cutin',
    name: '切入素材產生器',
    group: 'G1',
    status: 'live',
    inspiration: github('Taku-Taku-Taku/cutin-maker'),
  },
  {
    id: 'discord-color',
    name: 'Discord 彩色文字產生器',
    group: 'G1',
    status: 'live',
    inspiration: {
      name: 'rebane2001／Discord Colored Text Generator',
      url: 'https://gist.github.com/rebane2001/07f2d8e80df053c70a1576d27eabe97c',
    },
  },
  {
    id: 'kaomoji',
    name: '顏文字製作器',
    group: 'G1',
    status: 'live',
    inspiration: {
      name: 'kanamori／かわいい顔文字メーカー（Kao Studio）',
      url: 'https://kawaii-moji.com/kao-studio/',
    },
  },
  {
    id: 'text-deco',
    name: '文字裝飾產生器',
    group: 'G1',
    status: 'live',
    inspiration: { name: 'kanamori／かわいい文字素材', url: 'https://kawaii-moji.com/' },
  },
  {
    id: 'speech-bubble',
    name: '動態對話泡泡產生器',
    group: 'G1',
    status: 'live',
    inspiration: github('sotsotssi/TextBubbleMaker-preview'),
  },
  {
    id: 'lyric-fx',
    name: '歌詞演出產生器',
    group: 'G1',
    status: 'live',
    inspiration: github('YouRanCoder/LimbusLyricSimulator'),
  },
  {
    id: 'rpg-screenshot',
    name: 'RPG 截圖產生器',
    group: 'G1',
    status: 'live',
    inspiration: {
      name: 'dearmysn1p3r/DearMySn1p3r_43（RPG Screenshot Maker）',
      url: 'https://dearmysn1p3r.github.io/DearMySn1p3r_43/',
    },
  },
  {
    id: 'icon-maker',
    name: '簡易頭像產生器',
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
    group: 'G3',
    status: 'live',
    inspiration: github('sotsotssi/CharColorPalette'),
  },
  {
    id: 'height-board',
    name: '立繪身高比較板',
    group: 'G3',
    status: 'live',
    inspiration: github('woolwag3338/character-height-board'),
  },
  {
    id: 'emotion-maker',
    name: '表情產生器',
    group: 'G3',
    status: 'live',
    inspiration: github('sotsotssi/emotion-maker'),
  },
  {
    id: 'bg-remover',
    name: '立繪去背工具',
    group: 'G3',
    status: 'live',
    inspiration: github('SkyTNT/anime-segmentation'),
  },
  {
    id: 'illust-touchup',
    name: '插圖調整與消除',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: 'shin_no_kokera／AIイラストの調整屋さん',
      url: 'https://x.com/shin_no_kokera/status/2135058051510264109',
    },
  },
  {
    id: 'anime-rig',
    name: '2.5D 動態立繪',
    group: 'G3',
    status: 'live',
    inspiration: github('852wa/Anime2.5DRig'),
  },
  {
    id: 'scene-transition',
    name: '場景轉換素材',
    group: 'G2',
    status: 'live',
    inspiration: github('shiki365/scene-transition-maker'),
    parts: [
      { id: 'scene-transition', name: '場景轉換' },
      { id: 'apng-wipe', name: '輕量小圖', inspiration: { name: '出處不明的轉場 APNG 小工具' } },
    ],
  },
  {
    id: 'loading-maker',
    name: '讀取動畫產生器',
    group: 'G2',
    status: 'live',
    inspiration: github('sotsotssi/loading-maker'),
  },
  {
    id: 'motion-layers',
    name: '動態圖形編排',
    group: 'G2',
    status: 'live',
    inspiration: {
      name: 'Alex／15 open-source repos for motion design',
      url: 'https://x.com/alexpursue/status/2135405099866522061',
    },
  },
  {
    id: 'bg-motion',
    name: '動態背景產生器',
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
    group: 'G5',
    status: 'live',
    inspiration: github('johnko00/ccfolia-room-zip-maker-demo'),
  },
  {
    id: 'character-editor',
    name: '角色資料編輯器',
    group: 'G5',
    status: 'live',
    inspiration: github('organon-torah/ccfoliaCharacterEditor'),
  },
  {
    id: 'foreground-frame',
    name: '前景框產生器',
    group: 'G5',
    status: 'live',
    inspiration: github('shiki365/foreground-frame-maker'),
  },
  {
    id: 'log-converter',
    name: 'CCFOLIA 日誌轉換器',
    group: 'G5',
    status: 'live',
    inspiration: github('Eon-00/eon-ccfolia-log-converter'),
  },
  {
    id: 'psd-studio',
    name: 'CCFOLIA & 圖片調色工作室',
    group: 'G5',
    status: 'live',
    inspiration: github('fyam-hamu/F_Ccfolia-PSD-Studio'),
  },
  {
    id: 'scenario-text',
    name: '劇本文字產生器',
    group: 'G5',
    status: 'live',
    inspiration: github('shiki365/scenario-text-maker'),
  },
  {
    id: 'scenario-editor',
    name: '劇本排版台',
    group: 'G6',
    status: 'live',
    inspiration: github('sedn14636361/trpg-scenario-editor'),
  },
  {
    id: 'rulebook-page',
    name: '規則書職業頁',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'redscardog／ネクロニカ同人誌的職業頁',
      url: 'https://x.com/red87505775/status/2135656451796603271',
    },
  },
  {
    id: 'session-log',
    name: '跑團紀錄簿',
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
    group: 'G6',
    status: 'live',
    inspiration: github('sotsotssi/scenario-review'),
  },
  {
    id: 'crossword',
    name: '填字遊戲產生器',
    group: 'G11',
    status: 'live',
    inspiration: github('sotsotssi/text2crossword'),
  },
  {
    id: 'scratch-card',
    name: '刮刮卡產生器',
    group: 'G12',
    status: 'live',
    inspiration: github('sotsotssi/Scratchcard'),
  },
  {
    id: 'lock-screen',
    name: '鎖定畫面訊息產生器',
    group: 'G12',
    status: 'live',
    inspiration: { name: 'TEXTSCENE', url: 'https://textscene.netlify.app/' },
  },
  {
    id: 'id-ticket',
    name: '證件與票券產生器',
    group: 'G12',
    status: 'live',
    inspiration: {
      name: 'dearmysn1p3r/DearMySn1p3r_20',
      url: 'https://dearmysn1p3r.github.io/DearMySn1p3r_20/',
    },
  },
  {
    id: 'clue-map',
    name: '調查熱點圖',
    group: 'G11',
    status: 'live',
    inspiration: {
      name: 'momo102938/MUNgs_click（콕콕）',
      url: 'https://momo102938.github.io/MUNgs_click/',
    },
  },
  {
    id: 'video-anim',
    name: '影片轉動圖工具',
    group: 'G8',
    status: 'live',
    inspiration: github('sotsotssi/video-to-pic'),
  },
  {
    id: 'flash-player',
    name: 'Flash 播放與轉檔',
    group: 'G8',
    status: 'live',
    inspiration: { name: 'Ruffle', url: 'https://github.com/ruffle-rs/ruffle' },
  },
  {
    id: 'gif-combiner',
    name: 'GIF 接合器',
    group: 'G8',
    status: 'live',
    inspiration: github('sotsotssi/GIF-Combiner'),
  },
  {
    id: 'music-frame',
    name: '音樂播放畫面產生器',
    group: 'G8',
    status: 'live',
    inspiration: { name: 'zZnaptime／MVmaker', url: 'https://github.com/zZnaptime' },
  },
  {
    id: 'geo-bloom',
    name: '幾何花紋產生器',
    group: 'G8',
    status: 'live',
    inspiration: { name: 'al1scut/tkmizGeo', url: 'https://al1scut.github.io/tkmizGeo/' },
  },
  {
    id: 'vhs-frame',
    name: '錄影帶畫面產生器',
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
    group: 'G7',
    status: 'live',
    inspiration: github('sotsotssi/magic-circle-maker'),
  },
  {
    id: 'pair-maker',
    name: '角色介紹圖產生器',
    group: 'G7',
    status: 'live',
    inspiration: github('baegop157902/PairMaker'),
  },
  {
    id: 'character-select',
    name: '選角畫面產生器',
    group: 'G7',
    status: 'live',
    inspiration: github('sotsotssi/select-your-chara'),
  },
  {
    id: 'acrylic-goods',
    name: '壓克力周邊工房',
    group: 'G7',
    status: 'live',
    inspiration: github('sotsotssi/acrylic-goods'),
  },
  {
    id: 'online-table',
    name: '線上跑團桌',
    group: 'G9',
    status: 'live',
    inspiration: {
      name: 'たいたい竹流／どどんとふ２',
      url: 'https://funi.onlinesession.app/DodontoF2',
    },
  },
  {
    id: 'coc-dice',
    name: '擲骰與機率',
    group: 'G9',
    status: 'live',
    inspiration: github('ihoukentiku/ihoukentiku.github.io'),
    parts: [
      { id: 'coc-dice', name: 'CoC 檢定與傷害' },
      { id: 'any-dice', name: '各種系統', inspiration: github('bcdice/bcdice-js') },
      { id: 'dice-odds', name: '機率', inspiration: github('Shiroko7/dice-slop') },
    ],
  },
  {
    id: 'coc-npc',
    name: 'CoC NPC 產生器',
    group: 'G9',
    status: 'live',
    inspiration: github('ihoukentiku/ihoukentiku.github.io'),
  },
  {
    id: 'roll20-import',
    name: 'Roll20 角色卡匯入',
    group: 'G9',
    status: 'live',
    inspiration: {
      name: '롤20세팅／탐사자 시트 데이터 입력기',
      url: 'https://trpgdata.tistory.com/35',
    },
  },
  {
    id: 'coc-sheet',
    name: 'CoC 調查員角色卡',
    group: 'G9',
    status: 'live',
    inspiration: github('ihoukentiku/ihoukentiku.github.io'),
  },
  {
    id: 'house-rules',
    name: 'CoC 房規表產生器',
    group: 'G9',
    status: 'live',
    inspiration: {
      name: 'くま。／CoCハウスルール表メーカー',
      url: 'https://kumachansteps.github.io/trpg-web-tools/',
    },
  },
  {
    id: 'grid-maker',
    name: '格線、量尺與範圍',
    group: 'G10',
    status: 'live',
    inspiration: github('ihoukentiku/ihoukentiku.github.io'),
    parts: [
      { id: 'grid-maker', name: '網格' },
      {
        id: 'range-ruler',
        name: '距離量尺',
        inspiration: github('ihoukentiku/ihoukentiku.github.io'),
      },
      { id: 'area-marker', name: '範圍與狀態標記' },
    ],
  },
  {
    id: 'map-editor',
    name: '地圖編輯器',
    group: 'G10',
    status: 'live',
    inspiration: github('ihoukentiku/ihoukentiku.github.io'),
  },
  {
    id: 'ai-fail',
    name: 'AI 誤判梗圖產生器',
    group: 'G7',
    status: 'live',
    inspiration: { name: 'swoonqx／ai-fails-meme-maker', url: 'https://github.com/swoonqx' },
  },
  {
    id: 'char-chart',
    name: '角色分析圖產生器',
    group: 'G7',
    status: 'live',
    inspiration: github('sotsotssi/char-quadrant'),
  },
  {
    id: 'floor-plan',
    name: '室內平面圖產生器',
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
    group: 'G7',
    status: 'live',
    inspiration: github('sotsotssi/would-you-rank'),
  },
  {
    id: 'polaroid',
    name: '拍立得相框產生器',
    group: 'G7',
    status: 'live',
    inspiration: { name: 'swoonqx／sw-polaroid', url: 'https://github.com/swoonqx' },
  },
  {
    id: 'relation-chart',
    name: '角色關係圖產生器',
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
    group: 'G7',
    status: 'live',
    inspiration: github('dan0030/writeediter2'),
  },
  {
    id: 'captcha-card',
    name: '驗證題梗圖產生器',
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
    group: 'G7',
    status: 'live',
    inspiration: { name: '가계도 편집기', url: 'https://gagyedo.j-segrc.workers.dev' },
  },
  {
    id: 'qr-maker',
    name: 'QR Code 產生器',
    group: 'G7',
    status: 'live',
    inspiration: github('kozakdenys/qr-code-styling'),
  },
  {
    id: 'map-fx',
    name: '地圖演出產生器',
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
    group: 'G12',
    status: 'live',
    inspiration: github('KKumuu/trpgforkk'),
  },
  {
    id: 'ui-frame',
    name: 'UI 框素材產生器',
    group: 'G4',
    status: 'live',
    inspiration: { name: 'KIIN／ノベワク STUDIO', url: 'https://novewaku-studio.pages.dev' },
  },
  {
    id: 'session-calendar',
    name: '團期行事曆',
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
    group: 'G6',
    status: 'live',
    inspiration: github('mrflamingchad67/qcompress'),
  },
  {
    id: 'pdf-reader',
    name: 'PDF 分欄閱讀器',
    group: 'G6',
    status: 'live',
    inspiration: github('shiki365/pdf-column-reader'),
  },
  {
    id: 'npc-names',
    name: 'NPC 名字與速寫',
    group: 'G9',
    status: 'live',
    parts: [
      { id: 'npc-names', name: '只要名字' },
      { id: 'npc-sketch', name: '整個人' },
    ],
  },
  {
    id: 'token-maker',
    name: 'VTT 棋子產生器',
    group: 'G3',
    status: 'live',
    inspiration: github('arcana-hanna/token-workshop'),
  },
  {
    id: 'pl-profile',
    name: 'PL 自介卡與地雷表',
    group: 'G7',
    status: 'live',
    inspiration: github('sonata9x/trpg-profile-maker'),
  },
  {
    id: 'scenario-timeline',
    name: '劇本時間表',
    group: 'G6',
    status: 'live',
    inspiration: github('visjs/vis-timeline'),
  },
  {
    id: 'ambience-mixer',
    name: '環境音混音器',
    group: 'G8',
    status: 'live',
    inspiration: github('remvze/moodist'),
  },
  {
    id: 'world-map',
    name: '世界地圖產生器',
    group: 'G10',
    status: 'live',
    inspiration: { name: 'KIIN／ワールドマップ制作スタジオ', url: 'https://kiin.booth.pm/' },
  },
  {
    id: 'terrain-block',
    name: '立體地形沙盤',
    group: 'G10',
    status: 'live',
    inspiration: { name: 'Piers Cowburn／Topography', url: 'https://typo.toys/topography' },
  },
  {
    id: 'planet-system',
    name: '架空恆星系',
    group: 'G10',
    status: 'live',
    inspiration: {
      name: 'GAJDVXHJ／アナンティア',
      url: 'https://x.com/i/status/2135823718060569081',
    },
  },
  {
    id: 'tile-map',
    name: '圖塊地圖編輯器',
    group: 'G10',
    status: 'live',
    inspiration: { name: 'deukrezia／Trials', url: 'https://github.com/deukrezia/trials' },
  },
  {
    id: 'combat-tracker',
    name: '先攻與戰鬥追蹤',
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
    group: 'G6',
    status: 'live',
    inspiration: { name: 'Xelltis エノキ／Kadan', url: 'https://www.xelltis.com/' },
  },
  {
    id: 'ccfolia-batch',
    name: 'CCFOLIA 角色批次產生器',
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
    group: 'G10',
    status: 'live',
    inspiration: { name: 'KIIN／階層・連結マップ制作スタジオ', url: 'https://kiin.booth.pm/' },
  },
  {
    id: 'yuyake-sheet',
    name: '夕色染空角色卡',
    group: 'G9',
    status: 'live',
    inspiration: github('mrkb-fvtt-modules/fvtt-gss'),
  },
  {
    id: 'skill-card',
    name: '技能卡產生器',
    group: 'G7',
    status: 'live',
    inspiration: github('ggbb0711/limbus-id-creator'),
  },
  {
    id: 'mystery-cast',
    name: '謀殺之謎配役',
    group: 'G9',
    status: 'live',
    inspiration: github('azumay-ybk/Madamisu_haiyaku'),
  },
  {
    id: 'card-print',
    name: '卡牌與小冊子列印',
    group: 'G6',
    status: 'live',
    inspiration: github('mephitrpg/rpg-cards'),
  },
  {
    id: 'table-buttons',
    name: '隨機表按鈕產生器',
    group: 'G5',
    status: 'live',
    inspiration: github('Tetoriapot/scenebutton-maker'),
  },
  {
    id: 'image-split',
    name: '大圖分割器',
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
    group: 'G5',
    status: 'live',
    inspiration: { name: 'KIIN／Room Atelier', url: 'https://room-atelier.pages.dev/' },
  },
  {
    id: 'explore-turns',
    name: '探索回合與隨機遭遇',
    group: 'G9',
    status: 'live',
    inspiration: github('Sectr99/DungeonTracker'),
  },
  {
    id: 'coc-chase',
    name: 'CoC 追逐面板',
    group: 'G9',
    status: 'live',
    inspiration: github('mkapornaky/coc-chase-manager'),
  },
  {
    id: 'line-boil',
    name: '線條抖動產生器',
    group: 'G3',
    status: 'live',
    inspiration: { name: 'Midori Tatsuta／LINE BOIL STUDIO', url: 'https://x.com/midori_tatsuta' },
  },
  {
    id: 'era-map-puzzle',
    name: '雙時代地圖謎題',
    group: 'G11',
    status: 'live',
    inspiration: { name: 'KIIN／ふたりの異時図', url: 'https://kiin.booth.pm/items/9362382' },
  },
  {
    id: 'stream-pack',
    name: '直播畫面包產生器',
    group: 'G4',
    status: 'live',
    inspiration: github('z00mggwp/obs-overlay-wizard'),
  },
  {
    id: 'stream-goods',
    name: '直播小物',
    group: 'G4',
    status: 'live',
  },
  {
    id: 'countdown-clock',
    name: '直播倒數時鐘',
    group: 'G4',
    status: 'live',
    inspiration: {
      name: 'Katanari／年越しカウントダウン時計',
      url: 'https://katanari-art.com/guide/countdown',
    },
  },
  {
    id: 'puzzle-sheet',
    name: '謎題紙產生器',
    group: 'G11',
    status: 'live',
    inspiration: github('monitacodes/large-print-word-search-generator'),
  },
  {
    id: 'point-map',
    name: '地點關係圖產生器',
    group: 'G10',
    status: 'live',
    inspiration: github('ilkkahanninen/mapmaker'),
  },
  {
    id: 'three-view',
    name: '三視錯視立體產生器',
    group: 'G11',
    status: 'live',
    inspiration: github('chihaya369/voxmitsu'),
  },
  {
    id: 'reveal-map',
    name: '地圖揭露台',
    group: 'G10',
    status: 'live',
    inspiration: github('jkfrydendahl/Hex-Atlas'),
  },
  {
    id: 'cipher-maker',
    name: '密碼與符號謎題',
    group: 'G11',
    status: 'live',
    inspiration: github('puzztool/puzztool'),
  },
  {
    id: 'jigsaw',
    name: '拼圖線索',
    group: 'G11',
    status: 'live',
    inspiration: github('weevilgenius/puzzle-generator'),
  },
  {
    id: 'metro-map',
    name: '路線圖',
    group: 'G10',
    status: 'live',
    inspiration: github('fibo3090-code/transit-diagram-studio'),
  },
  {
    id: 'voice-fx',
    name: '錄音道具',
    group: 'G8',
    status: 'live',
    inspiration: github('Inkesk-Dozing/Awaaz'),
  },
  {
    id: 'beam-puzzle',
    name: '光束機關',
    group: 'G11',
    status: 'live',
    inspiration: github('jl9937/ttrpg-mirror-puzzle-generator'),
  },
  {
    id: 'star-map',
    name: '星域圖',
    group: 'G10',
    status: 'live',
    inspiration: github('satoru-suzukii/swn-sector-forge'),
  },
  {
    id: 'spectro-puzzle',
    name: '聲音頻譜謎題',
    group: 'G11',
    status: 'live',
    inspiration: github('alexadam/img-encode'),
  },
  {
    id: 'lock-maker',
    name: '密碼鎖',
    group: 'G11',
    status: 'live',
    inspiration: github('jhcp/escape-the-room-js'),
  },
  {
    id: 'terminal-prop',
    name: '復古終端機',
    group: 'G12',
    status: 'live',
    inspiration: github('flippelt/Immersive-Terminal-for-RPGs'),
  },
  {
    id: 'seal-maker',
    name: '印章產生器',
    group: 'G12',
    status: 'live',
    inspiration: {
      name: 'fisher0627/DrawStamp Studio',
      url: 'https://github.com/fisher0627/DrawStamp_Studio',
    },
  },
  {
    id: 'crest-maker',
    name: '紋章產生器',
    group: 'G7',
    status: 'live',
    inspiration: github('TiltTek/heraldry'),
  },
  {
    id: 'world-calendar',
    name: '架空曆法',
    group: 'G9',
    status: 'live',
    inspiration: github('TiltTek/fantasy-calendar'),
  },
  {
    id: 'retro-sign',
    name: '懷舊招牌產生器',
    group: 'G5',
    status: 'live',
    inspiration: github('kanade0525/showa-retro-css'),
  },
  {
    id: 'logic-grid',
    name: '推理邏輯題',
    group: 'G11',
    status: 'live',
    inspiration: github('tuchandra/zebra'),
  },
  {
    id: 'clue-board',
    name: '線索板',
    group: 'G12',
    status: 'live',
    inspiration: github('Wired-Square/Conspiracy-Board'),
  },
  {
    id: 'bomb-puzzle',
    name: '拆彈謎題',
    group: 'G11',
    status: 'live',
    inspiration: github('ChallengeSY/katane-blitz'),
  },
  {
    id: 'radio-puzzle',
    name: '收音機謎題',
    group: 'G11',
    status: 'live',
  },
  {
    id: 'spirit-board',
    name: '通靈板',
    group: 'G11',
    status: 'live',
    inspiration: github('pibulus/ouija'),
  },
  {
    id: 'forensic-match',
    name: '鑑識比對',
    group: 'G11',
    status: 'live',
  },
  {
    id: 'coin-maker',
    name: '架空貨幣',
    group: 'G7',
    status: 'live',
    inspiration: github('stabla/guillocheJS'),
  },
  {
    id: 'flag-maker',
    name: '旗幟產生器',
    group: 'G7',
    status: 'live',
  },
  {
    id: 'glyph-maker',
    name: '架空文字',
    group: 'G1',
    status: 'live',
  },
  {
    id: 'fortune-slip',
    name: '籤詩與符咒',
    group: 'G12',
    status: 'live',
  },
  {
    id: 'news-screen',
    name: '電視新聞畫面',
    group: 'G7',
    status: 'live',
  },
  {
    id: 'constellation',
    name: '架空星座圖',
    group: 'G10',
    status: 'live',
    inspiration: github('TreeLizarde/night_sky_generator'),
  },
  {
    id: 'progress-clock',
    name: '進度鐘',
    group: 'G9',
    status: 'live',
    inspiration: github('CarlosFdez/global-progress-clocks'),
  },
  {
    id: 'recruit-post',
    name: '招團貼產生器',
    group: 'G7',
    status: 'live',
  },
  {
    id: 'session-poster',
    name: '跑團海報',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'PhotoshopVIP／グラフィックデザイン 53 スタイル早見表',
      url: 'https://x.com/photoshopvip/status/2135716357631299755',
    },
  },
  {
    id: 'bingo-card',
    name: '賓果卡產生器',
    group: 'G12',
    status: 'live',
    inspiration: github('townsean/bingo-card-generator'),
  },
  {
    id: 'paper-mini',
    name: '紙立牌',
    group: 'G3',
    status: 'live',
    inspiration: github('cookie-rain/ttrpg-paper-mini-tool'),
  },
  {
    id: 'log-stats',
    name: '日誌擲骰統計',
    group: 'G9',
    status: 'live',
    inspiration: github('bi9dri/coc-growing-checker'),
  },
  {
    id: 'lockpick',
    name: '開鎖小遊戲',
    group: 'G11',
    status: 'live',
    inspiration: github('pierretusseau/lockpick-minigame'),
  },
  {
    id: 'stereogram',
    name: '立體視謎圖',
    group: 'G11',
    status: 'live',
    inspiration: github('KilledByAPixel/stereogram'),
  },
  {
    id: 'light-reveal',
    name: '手電筒線索',
    group: 'G11',
    status: 'live',
  },
  {
    id: 'phone-puzzle',
    name: '電話謎題',
    group: 'G11',
    status: 'live',
  },
  {
    id: 'pipe-puzzle',
    name: '管線機關',
    group: 'G11',
    status: 'live',
    inspiration: github('HidayetDurandurdu/the-water-lines-of-farawayland'),
  },
  {
    id: 'tarot-deck',
    name: '塔羅牌製作',
    group: 'G7',
    status: 'live',
  },
  {
    id: 'forum-thread',
    name: '匿名論壇產生器',
    group: 'G7',
    status: 'live',
  },
  {
    id: 'instrument-screen',
    name: '儀器畫面產生器',
    group: 'G8',
    status: 'live',
    inspiration: github('smappaa/live-canvas-ecg-display'),
  },
  {
    id: 'treasure-map',
    name: '藏寶圖製作',
    group: 'G10',
    status: 'live',
  },
  {
    id: 'bottle-label',
    name: '瓶身標籤產生器',
    group: 'G7',
    status: 'live',
  },
  {
    id: 'train-timetable',
    name: '列車時刻表',
    group: 'G10',
    status: 'live',
    inspiration: github('seanyih/TrainDiagramMaker'),
  },
  {
    id: 'tier-list',
    name: '分級表製作',
    group: 'G7',
    status: 'live',
    inspiration: github('joeseesun/hangbang'),
  },
  {
    id: 'phase-timer',
    name: '階段計時器',
    group: 'G9',
    status: 'live',
  },
  {
    id: 'spin-wheel',
    name: '命運輪盤',
    group: 'G9',
    status: 'live',
    inspiration: github('CrazyTim/spin-wheel'),
  },
  {
    id: 'solo-oracle',
    name: '單人神諭',
    group: 'G9',
    status: 'live',
    inspiration: github('WickedCreativeSystems/solo-oracle'),
  },
  {
    id: 'hex-flower',
    name: '六角花隨機表',
    group: 'G9',
    status: 'live',
    inspiration: github('wmudge/hex-flower'),
  },
  {
    id: 'party-bag',
    name: '隊伍背包',
    group: 'G9',
    status: 'live',
  },
  {
    id: 'slide-puzzle',
    name: '滑塊機關',
    group: 'G11',
    status: 'live',
  },
  {
    id: 'tile-lights',
    name: '石板機關',
    group: 'G11',
    status: 'live',
  },
  {
    id: 'melody-puzzle',
    name: '旋律謎題',
    group: 'G11',
    status: 'live',
  },
  {
    id: 'board-game',
    name: '棋局道具',
    group: 'G11',
    status: 'live',
  },
  {
    id: 'secret-letter',
    name: '秘匿信封',
    group: 'G12',
    status: 'live',
  },
  {
    id: 'balance-puzzle',
    name: '天平謎題',
    group: 'G11',
    status: 'live',
  },
  {
    id: 'certificate',
    name: '證書與契約',
    group: 'G12',
    status: 'live',
  },
  {
    id: 'medical-file',
    name: '醫療與驗屍文件',
    group: 'G12',
    status: 'live',
  },
  {
    id: 'browser-page',
    name: '網頁道具',
    group: 'G12',
    status: 'live',
  },
  {
    id: 'notice-sign',
    name: '告示牌',
    group: 'G12',
    status: 'live',
  },
  {
    id: 'calendar-prop',
    name: '日曆道具',
    group: 'G12',
    status: 'live',
  },
  {
    id: 'book-cover',
    name: '書封製作',
    group: 'G12',
    status: 'live',
  },
  {
    id: 'sound-board',
    name: '音效板',
    group: 'G8',
    status: 'live',
  },
  {
    id: 'weather-overlay',
    name: '天氣與彩光粒子',
    group: 'G8',
    status: 'live',
  },
  {
    id: 'stain-maker',
    name: '污漬與破損',
    group: 'G8',
    status: 'live',
  },
  {
    id: 'sky-almanac',
    name: '那一天的天空',
    group: 'G9',
    status: 'live',
    inspiration: github('mourner/suncalc'),
  },

  /* 第十二～十四批（2026-12-23） */
  {
    id: 'truth-puzzle',
    name: '誰在說謊',
    group: 'G11',
    status: 'live',
  },
  {
    id: 'hole-letter',
    name: '疊起來才看得到',
    group: 'G11',
    status: 'live',
    parts: [
      { id: 'hole-letter', name: '挖洞的紙板' },
      { id: 'overlay-cipher', name: '疊起來的透明片', inspiration: github('coduri/VisualCrypto') },
    ],
  },
  {
    id: 'potion-puzzle',
    name: '調藥推理',
    group: 'G11',
    status: 'live',
  },
  {
    id: 'elevator-panel',
    name: '電梯面板',
    group: 'G11',
    status: 'live',
  },
  {
    id: 'maze-walk',
    name: '第一人稱迷宮',
    group: 'G11',
    status: 'live',
  },
  {
    id: 'jug-puzzle',
    name: '倒水謎題',
    group: 'G11',
    status: 'live',
  },
  {
    id: 'ledger-prop',
    name: '登記簿與借書卡',
    group: 'G12',
    status: 'live',
  },
  {
    id: 'rule-notice',
    name: '規則怪談',
    group: 'G12',
    status: 'live',
  },
  {
    id: 'menu-prop',
    name: '菜單與價目表',
    group: 'G12',
    status: 'live',
  },
  {
    id: 'mail-prop',
    name: '明信片與電報',
    group: 'G12',
    status: 'live',
  },
  {
    id: 'name-card',
    name: '名片',
    group: 'G12',
    status: 'live',
  },
  {
    id: 'playing-cards',
    name: '撲克牌',
    group: 'G12',
    status: 'live',
  },
  {
    id: 'scene-backdrop',
    name: '剪影背景',
    group: 'G8',
    status: 'live',
  },
  {
    id: 'footprint-trail',
    name: '足跡',
    group: 'G10',
    status: 'live',
  },
  {
    id: 'evidence-cards',
    name: '線索卡與盤面',
    group: 'G12',
    status: 'live',
    inspiration: {
      name: 'カード・盤面デザイナー（Shadowgenic）',
      url: 'https://shadowgenic.booth.pm/items/9530512',
    },
  },
  {
    id: 'item-card',
    name: '道具與怪物卡',
    group: 'G12',
    status: 'live',
    inspiration: github('crobi/rpg-cards'),
  },
  {
    id: 'collage-set',
    name: '拼貼場景組',
    group: 'G5',
    status: 'live',
  },
  {
    id: 'title-screen',
    name: '遊戲標題畫面',
    group: 'G7',
    status: 'live',
  },
  {
    id: 'divination',
    name: '卜卦與擲筊',
    group: 'G9',
    status: 'live',
  },
  {
    id: 'time-poll',
    name: '約團時段',
    group: 'G6',
    status: 'live',
  },
  {
    id: 'flat-avatar',
    name: '扁平風頭像',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: '구르미／아스트랄 파티풍 스타트 포인트',
      url: 'https://x.com/cloudy_1126/status/2135300561276727649',
    },
  },
  {
    id: 'icon-ring',
    name: '頭像外框合成',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: 'アイコンリングメーカー（灯ノ影シグレ）',
      url: 'https://tools.hinokage-shigure.com/icon-ring/',
    },
  },
  {
    id: 'chara-totem',
    name: '角色圖騰徽記',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: '符号化角色几何主义（VoxCat）',
      url: 'https://x.com/VoxcatAI/status/2136474689996472378',
    },
  },
  {
    id: 'scenario-desk',
    name: '劇本主持台',
    group: 'G6',
    status: 'live',
    inspiration: { name: 'CuEdit', url: 'https://usuitouge.booth.pm/items/9269233' },
    parts: [
      { id: 'scenario-desk', name: '主持台' },
      {
        id: 'scenario-cards',
        name: '資訊卡片',
        inspiration: {
          name: 'くま。／TRPG WEBツール観測所',
          url: 'https://kumachansteps.github.io/trpg-web-tools/',
        },
      },
    ],
  },
  {
    id: 'book-shelf',
    name: '跑團藏書',
    group: 'G6',
    status: 'live',
    inspiration: { name: '書島 BookIsle', url: 'https://book-isle.com/' },
  },
  {
    id: 'henshin',
    name: '變身與必殺技演出',
    group: 'G2',
    status: 'live',
    parts: [
      { id: 'henshin', name: '變身' },
      { id: 'finisher', name: '必殺技' },
    ],
  },
  {
    id: 'magic-gem',
    name: '變身寶石',
    group: 'G12',
    status: 'live',
  },
  {
    id: 'mineral-garden',
    name: '礦石培育',
    group: 'G12',
    status: 'live',
    inspiration: {
      name: 'Hami／宝石の種（Crystal Garden）',
      url: 'https://crystal-garden.thrivingreindeer8.chatgpt.site',
    },
  },
  {
    id: 'parfait-maker',
    name: '立體芭菲調製',
    group: 'G12',
    status: 'live',
    inspiration: {
      name: 'lokilily／芭菲 Parfait for Two',
      url: 'https://github.com/lokilily/parfait-for-two',
    },
  },
  {
    id: 'glass-light',
    name: '玻璃光影',
    group: 'G12',
    status: 'live',
    inspiration: {
      name: 'Voyde Procedural／PrismForge',
      url: 'https://x.com/i/status/2135924127206944952',
    },
  },
  {
    id: 'birthstone-roll',
    name: '誕生石登場',
    group: 'G12',
    status: 'live',
    inspiration: {
      name: 'Ning Everhart／拾光石 Tumblelight',
      url: 'https://github.com/Ning-Everhart/Tumblelight',
    },
  },
  {
    id: 'magical-girl',
    name: '魔法少女設定',
    group: 'G9',
    status: 'live',
  },
  {
    id: 'witch-barrier',
    name: '魔女結界',
    group: 'G8',
    status: 'live',
  },
  {
    id: 'witch-file',
    name: '魔女檔案',
    group: 'G7',
    status: 'live',
  },
  {
    id: 'anime-title',
    name: '動畫標題卡',
    group: 'G7',
    status: 'live',
  },
  {
    id: 'x-banner',
    name: 'X 橫幅預覽與裁切',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'kentax／KTX X Header Preview',
      url: 'https://x.com/kentax/status/2135738550599717293',
    },
  },
  {
    id: 'block-title',
    name: '方塊立體標題',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'Minecraft Title Generator',
      url: 'https://mctitlegenerator.com/',
    },
  },
  {
    id: 'slash-logo',
    name: '斜切標題 Logo',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'rnarr_／超ロゴメーカー！',
      url: 'https://cpk-logo-maker.rnarron.workers.dev/',
    },
  },
  {
    id: 'verdict-cutin',
    name: '劇本判定 cut-in',
    group: 'G2',
    status: 'live',
    inspiration: {
      name: 'W_Without_W／劇本專用的判定 cut-in',
      url: 'https://x.com/W_Without_W/status/2135757419913547794',
    },
  },
  {
    id: 'anime-fx',
    name: '動畫風特效',
    group: 'G2',
    status: 'live',
    inspiration: {
      name: 'PaRa／アニメ風ハートエフェクト素材',
      url: 'https://hidfx.booth.pm/items/9319943',
    },
  },
  {
    id: 'number-fx',
    name: '數字動畫',
    group: 'G2',
    status: 'live',
    inspiration: github('barvian/number-flow'),
  },
  {
    id: 'sakuga-fx',
    name: '作畫特效',
    group: 'G2',
    status: 'live',
    inspiration: { name: '852wa／koukaniFX', url: 'https://github.com/852wa/koukaniFX' },
  },
  {
    id: 'skill-fx',
    name: '立體技能特效',
    group: 'G2',
    status: 'live',
    inspiration: { name: 'TsubuNova', url: 'https://github.com/HarukiExplorer/tsubunova' },
  },
  {
    id: 'game-vfx',
    name: '遊戲大招特效',
    group: 'G2',
    status: 'live',
    inspiration: {
      name: '00GameDevs VFX Library',
      url: 'https://github.com/00vchannel/00GameDevs-VFX-Library',
    },
  },
  {
    id: 'mascot-maker',
    name: '契約吉祥物',
    group: 'G3',
    status: 'live',
  },
  {
    id: 'magic-wand',
    name: '變身道具與玩具包裝',
    group: 'G12',
    status: 'live',
    parts: [
      { id: 'magic-wand', name: '道具' },
      { id: 'toy-box', name: '玩具包裝' },
    ],
  },
  {
    id: 'magic-outfit',
    name: '魔法少女服裝',
    group: 'G3',
    status: 'live',
  },
  {
    id: 'loop-timeline',
    name: '輪迴時間線',
    group: 'G6',
    status: 'live',
  },
  {
    id: 'prescript-pager',
    name: '指令呼叫器',
    group: 'G12',
    status: 'live',
    inspiration: github('Kritzkingvoid/Prescripts'),
  },
  {
    id: 'coin-clash',
    name: '拼點對決',
    group: 'G9',
    status: 'live',
    inspiration: github('SyxP/LimComClashCalc'),
    parts: [
      { id: 'coin-clash', name: '硬幣拼點' },
      { id: 'combat-page', name: '戰鬥書頁' },
    ],
  },
  {
    id: 'anomaly-file',
    name: '收容檔案',
    group: 'G12',
    status: 'live',
  },
  {
    id: 'branch-map',
    name: '分岔路線圖',
    group: 'G10',
    status: 'live',
  },
  {
    id: 'limbus-sheet',
    name: 'LimbusTRPG 角色卡',
    group: 'G9',
    status: 'live',
    inspiration: github('RoRoCrate/Limbus-TRPG-Sheet'),
  },
  {
    id: 'limbus-mirror',
    name: '鏡牢攻略查詢',
    group: 'G9',
    status: 'live',
    inspiration: {
      name: '鏡ダンジョン攻略サイト（Kareido_if）',
      url: 'https://x.com/Kareido_if/status/2136733961510596703',
    },
  },
  {
    id: 'gacha-pull',
    name: '抽取演出',
    group: 'G9',
    status: 'live',
    inspiration: github('Jongmin-Lee-DEV/limbus-pity-calculator'),
  },
  {
    id: 'work-shift',
    name: '收容作業',
    group: 'G9',
    status: 'live',
  },
  {
    id: 'status-stacks',
    name: '狀態層數',
    group: 'G9',
    status: 'live',
  },
  {
    id: 'skill-chain',
    name: '技能鏈',
    group: 'G9',
    status: 'live',
  },
  {
    id: 'cursor-maker',
    name: '滑鼠游標產生器',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: 'morae（@moraenise）的像素滑鼠游標',
      url: 'https://x.com/moraenise/status/2135705396212084882',
    },
  },
  {
    id: 'chibi-sticker',
    name: 'Q 版貼圖',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: 'Zzul（@Zzul0714）的 Q 版貼圖',
      url: 'https://x.com/Zzul0714/status/2135391435394568476',
    },
  },
  {
    id: 'typing-pet',
    name: '打字桌寵',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: 'Typing Pet',
      url: 'https://github.com/swoonqx/TypingPet',
    },
  },
  {
    id: 'novel-book',
    name: '小說本排版',
    group: 'G6',
    status: 'live',
    inspiration: { name: 'ビブリオPDF', url: 'https://10to.sub.jp/tool/biblio/' },
  },
  {
    id: 'image-motion',
    name: '圖片動態產生器',
    group: 'G2',
    status: 'live',
    inspiration: {
      name: 'みさき／Float 画像APNGメーカー',
      url: 'https://float.tamaomisaki.workers.dev/',
    },
  },
  {
    id: 'holo-popup',
    name: '科幻彈出視窗',
    group: 'G2',
    status: 'live',
    inspiration: {
      name: 'SF 팝업 핸드아웃 생성기（쏘랑／nyacha75）',
      url: 'https://nyacha75.github.io/SF_popup/',
    },
  },
  {
    id: 'focus-zoom',
    name: '集中線放大動畫',
    group: 'G2',
    status: 'live',
    inspiration: { name: '集中線ズームメーカー', url: 'https://asonde.me/zoom/' },
  },
  {
    id: 'cinemagraph',
    name: '局部動態圖',
    group: 'G2',
    status: 'live',
    inspiration: {
      name: 'shironagasu_ai／插圖做成循環動圖的文章',
      url: 'https://x.com/shironagasu_ai/status/2105793357452829056',
    },
  },
  {
    id: 'video-check',
    name: '影片交件檢查',
    group: 'G8',
    status: 'live',
    inspiration: {
      name: 'rillvela／AI 漫畫動畫交件前檢查表的貼文',
      url: 'https://x.com/rillvela/status/2135729728019460104',
    },
  },
  {
    id: 'chart-maker',
    name: '動態圖表產生器',
    group: 'G8',
    status: 'live',
    inspiration: github('legions-developer/evilcharts'),
  },
  {
    id: 'pixel-moves',
    name: '像素招式',
    group: 'G2',
    status: 'live',
    inspiration: github('finktheartist/moveset-ui'),
  },
  {
    id: 'game-feel',
    name: '遊戲手感圖解',
    group: 'G2',
    status: 'live',
    inspiration: github('gamedev-superpowers/gamedev-superpowers'),
  },
  {
    id: 'quote-wall',
    name: '語錄拼貼圖',
    group: 'G6',
    status: 'live',
    inspiration: {
      name: 'Yukihiro／発言まとめメーカー',
      url: 'https://hatsugen-matome-maker.yukihiro.work/',
    },
  },
  {
    id: 'panel-reveal',
    name: '格子揭圖',
    group: 'G11',
    status: 'live',
    inspiration: {
      name: 'Hyde／HydeyTools',
      url: 'https://hydeylab.com/tools/panel-opener/',
    },
  },
  {
    id: 'house-listing',
    name: '架空租屋網',
    group: 'G12',
    status: 'live',
    inspiration: {
      name: 'カップ／SOTHOS',
      url: 'https://axcupsoup.com/tools/sothos',
    },
  },
  {
    id: 'number-crest',
    name: '數字家紋',
    group: 'G11',
    status: 'live',
    inspiration: {
      name: 'CSea／十二手紋',
      url: 'https://12move-pattern.cinnamon-studio.workers.dev',
    },
  },
  {
    id: 'sort-reveal',
    name: '排序演出',
    group: 'G2',
    status: 'live',
    inspiration: {
      name: '7M／SORT',
      url: 'https://sort.7m.plus/',
    },
  },
  {
    id: 'pc-roster',
    name: '角色名冊',
    group: 'G9',
    status: 'live',
    inspiration: {
      name: 'nna66475-tech／探索者一覽',
      url: 'https://nna66475-tech.github.io/1126/',
    },
  },
  {
    id: 'magic-school',
    name: '魔法學院入學測驗',
    group: 'G9',
    status: 'live',
    inspiration: {
      name: '11H／マルベリー魔法学院',
      url: 'https://milk-tools.com/mulberry/about',
    },
  },
  {
    id: 'holo-card',
    name: '角色閃卡',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'マメーオフィス／推しトレカメーカー',
      url: 'https://mamead.mameoffice.com/games/oshi-card',
    },
  },
  {
    id: 'spell-book',
    name: '翻開的魔法書',
    group: 'G2',
    status: 'live',
    inspiration: {
      name: 'りぜ／翻開魔法書的動畫',
      url: 'https://x.com/rize2296/status/2099084903916982538',
    },
  },
  {
    id: 'cute-frame',
    name: '可愛相框',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'Kawaii Deco LAB／透過PNGフレーム素材',
      url: 'https://photorom.booth.pm/items/9172675',
    },
  },
  {
    id: 'crayon-art',
    name: '蠟筆插圖',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'てまりまろ／聖誕倒數插圖',
      url: 'https://x.com/temariame14/status/2135503152338059441',
    },
  },
  {
    id: 'hand-drawn',
    name: '手繪素材組',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: '愛のむきだし／花に音色',
      url: 'https://kodamasa.booth.pm/items/9429629',
    },
  },
  {
    id: 'y2k-kit',
    name: 'Y2K 裝飾素材',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'FREE Y2K ASSET PACK（4EYEKIDZ）',
      url: 'https://4eyekidz.gumroad.com/l/erzoz',
    },
  },
  {
    id: 'pixel-icon',
    name: '像素圖示',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'Sugar Pixel（intobrand）',
      url: 'https://intobrand.design/icons/sugar-pixel',
    },
  },
  {
    id: 'letter-desk',
    name: '打字機寫信',
    group: 'G12',
    status: 'live',
    inspiration: { name: 'Anirudh Pareek／Letterfield', url: 'https://letterfield.site' },
  },
  {
    id: 'spot-color',
    name: '限定色立繪',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: '鮭まゆ／イラスト「Magic」',
      url: 'https://x.com/syakemayusan/status/2135703863407910946',
    },
  },
  {
    id: 'pose-doll',
    name: '人物姿勢參考',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: 'ギア／ポージングデータベース',
      url: 'https://x.com/giaaibusi/status/2135676901196972492',
    },
  },
  {
    id: 'motion-capture',
    name: '影片動作捕捉',
    group: 'G3',
    status: 'live',
    inspiration: { name: 'Google／GNM', url: 'https://github.com/google/GNM' },
  },
  {
    id: 'chara-prompt',
    name: '角色提示詞',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: 'POSE & CHARACTER Atlas',
      url: 'https://ai-pose-gallery.anhao.app/characters',
    },
  },
  {
    id: 'toile-maker',
    name: '復古花紋桌布',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'Nythis／Vintage Folklore',
      url: 'https://x.com/Nythis110929/status/2135714542521090134',
    },
  },
  {
    id: 'bgm-maker',
    name: '配樂產生器',
    group: 'G8',
    status: 'live',
    inspiration: {
      name: 'penguin-penpen-313/SimpleBGMMaker',
      url: 'https://github.com/penguin-penpen-313/SimpleBGMMaker',
    },
  },
  {
    id: 'music-box',
    name: '音樂盒',
    group: 'G8',
    status: 'live',
    inspiration: {
      name: 'Klevgrand × Wintergatan／Speldosa',
      url: 'https://klevgrand.com/products/speldosa',
    },
  },
  {
    id: 'hand-writing',
    name: '手寫動畫',
    group: 'G1',
    status: 'live',
    inspiration: {
      name: 'gkurt/tegaki',
      url: 'https://github.com/gkurt/tegaki',
    },
  },
  {
    id: 'stained-glass',
    name: '彩繪玻璃',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'AventurineDream/lightwell',
      url: 'https://github.com/AventurineDream/lightwell',
    },
  },
  {
    id: 'graffiti-wall',
    name: '塗鴉牆',
    group: 'G1',
    status: 'live',
    inspiration: {
      name: 'Muur（whtspc64）',
      url: 'https://procgrafprot.vercel.app/wall',
    },
  },
  {
    id: 'glyph-anime',
    name: '會動的字元畫',
    group: 'G8',
    status: 'live',
    inspiration: {
      name: 'narsixyz/glyphcast',
      url: 'https://github.com/narsixyz/glyphcast',
    },
  },
  {
    id: 'chara-theater',
    name: '角色檔案劇場',
    group: 'G7',
    status: 'live',
    inspiration: {
      name: 'misosiru714/chara-theater',
      url: 'https://github.com/misosiru714/chara-theater',
    },
  },
  {
    id: 'hand-prop',
    name: '立繪加手與道具',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: '立ち絵着せ替え＆手素材メーカー',
      url: 'https://ohav-assist-maker.pages.dev/',
    },
  },
  {
    id: 'log-theater',
    name: '日誌對話劇',
    group: 'G5',
    status: 'live',
    inspiration: {
      name: '一幕。',
      url: 'https://sazano123.com/blog/89071.html',
    },
  },
  {
    id: 'mini-room',
    name: '微縮房間',
    group: 'G10',
    status: 'live',
    inspiration: {
      name: 'johnpolacek/three-isometric-cutaway',
      url: 'https://github.com/johnpolacek/three-isometric-cutaway',
    },
  },
  {
    id: 'pixel-walk',
    name: '像素角色動畫',
    group: 'G10',
    status: 'live',
    inspiration: github('yiqiangchen2026/pixel-ai-chan'),
  },
  {
    id: 'voxel-walker',
    name: '會轉身的像素小人',
    group: 'G10',
    status: 'live',
    inspiration: {
      name: 'loktar00/sprite-stack-animation',
      url: 'https://github.com/loktar00/sprite-stack-animation',
    },
  },
  {
    id: 'picker-maker',
    name: '捏角色網頁',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: 'Meiker',
      url: 'https://meiker.io/',
    },
  },
  {
    id: 'talk-sprite',
    name: '說話立繪',
    group: 'G4',
    status: 'live',
    inspiration: {
      name: 'veadotube mini',
      url: 'https://olmewe.itch.io/veadotube-mini',
    },
  },
  {
    id: 'full-figure',
    name: '全身立繪',
    group: 'G3',
    status: 'live',
    inspiration: { name: 'CHARAT', url: 'https://charat.me/' },
  },
  {
    id: 'hero-mini',
    name: '立體冒險者棋子',
    group: 'G3',
    status: 'live',
    inspiration: { name: 'Hero Forge', url: 'https://www.heroforge.com/' },
  },
  {
    id: 'slime-squish',
    name: '史萊姆捏捏樂',
    group: 'G3',
    status: 'live',
  },
  {
    id: 'hand-motion',
    name: '手部動作參考',
    group: 'G3',
    status: 'live',
    inspiration: { name: 'Handcraft', url: 'https://github.com/kevintngo/handcraft' },
  },
  {
    id: 'gym-motion',
    name: '健身與運動動作',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: 'TalktoFit 3D Exercises',
      url: 'https://github.com/cihataykas/talktofit-3d-exercises',
    },
    parts: [
      { id: 'gym-motion', name: '動作' },
      {
        id: 'gym-plan',
        name: '訓練表與紀錄',
        inspiration: { name: 'Free Trainer', url: 'https://github.com/genneel/free-trainer' },
      },
    ],
  },
  {
    id: 'hair-strands',
    name: '頭髮模型轉髮絲',
    group: 'G3',
    status: 'live',
    inspiration: { name: 'AnyHair', url: 'https://github.com/baitouwuya/any-hair' },
  },
  {
    id: 'cloth-folds',
    name: '布料皺褶參考',
    group: 'G3',
    status: 'live',
    inspiration: { name: 'ThreadFit', url: 'https://github.com/ycwdjb599-hub/ThreadFit' },
  },
  {
    id: 'sewing-pattern',
    name: '服裝紙型產生器',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: 'sion（@tamamoclub）的型紙作成工具',
      url: 'https://x.com/tamamoclub/status/2136020184922267975',
    },
  },
  {
    id: 'avatar-studio',
    name: '立體捏角色',
    group: 'G3',
    status: 'live',
    inspiration: { name: 'Humanoit', url: 'https://github.com/azakhary/humanoit' },
  },
  {
    id: 'figure-viewer',
    name: '3D 角色檢視器',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: 'かぶきんがー／AI製DAZモデルビューア',
      url: 'https://x.com/kabukinger/status/2135885810968981926',
    },
  },
  {
    id: 'sheet-model',
    name: '設定圖與 3D 模型',
    group: 'G3',
    status: 'live',
    inspiration: github('king78122/dollkit'),
  },
  {
    id: 'animal-booth',
    name: '動物玩偶拍貼機',
    group: 'G3',
    status: 'live',
    inspiration: { name: 'Plush Booth', url: 'https://yuuuulll35.github.io/plush-booth/' },
  },

  /* 第三次搜尋的一批（2026-12-24） */
  {
    id: 'gamebook',
    name: '遊戲書與抉擇事件',
    group: 'G6',
    status: 'live',
    parts: [
      { id: 'gamebook', name: '遊戲書' },
      { id: 'event-choice', name: '抉擇事件' },
    ],
  },
  {
    id: 'pixel-planet',
    name: '像素星球',
    group: 'G10',
    status: 'live',
    inspiration: github('Deep-Fold/PixelPlanets'),
  },
  {
    id: 'vocal-harmony',
    name: '歌聲和聲產生器',
    group: 'G8',
    status: 'live',
    inspiration: github('852wa/UTAMITAI'),
  },
  {
    id: 'memory-reel',
    name: '走馬燈影片',
    group: 'G8',
    status: 'live',
    inspiration: { name: '走馬灯メーカー', url: 'https://somato.hitorikoubou.com/' },
  },
  {
    id: 'chara-qa',
    name: '角色一問一答',
    group: 'G7',
    status: 'live',
    inspiration: { name: '創作一問一答メーカー', url: 'https://o-ta.work/creative-qa/' },
  },
  {
    id: 'photofit',
    name: '模擬畫像',
    group: 'G12',
    status: 'live',
  },
  {
    id: 'spin-viewer',
    name: '旋轉立繪',
    group: 'G3',
    status: 'live',
    inspiration: {
      name: 'ojigineko_tips／立繪轉一圈的文章',
      url: 'https://x.com/ojigineko_tips/status/2135696937953468557',
    },
  },
  {
    id: 'map-grow',
    name: '範例長地圖',
    group: 'G10',
    status: 'live',
    inspiration: github('mxgmn/WaveFunctionCollapse'),
  },
  {
    id: 'texture-maker',
    name: '材質底紋',
    group: 'G8',
    status: 'live',
    inspiration: github('RodZill4/material-maker'),
  },
  {
    id: 'ink-story',
    name: 'ink 分支劇情',
    group: 'G6',
    status: 'live',
    inspiration: github('inkle/ink'),
  },
  {
    id: 'iso-pixel',
    name: '等距像素場景',
    group: 'G10',
    status: 'live',
    inspiration: github('cayden970207/pixel-barista'),
  },
  {
    id: 'modeling-terms',
    name: '3D 建模用語圖解',
    group: 'G3',
    status: 'live',
    inspiration: { name: 'コトカタ', url: 'https://kotokata.makery.co.jp/modeling' },
  },
  {
    id: 'era-check',
    name: '年代考證查詢',
    group: 'G6',
    status: 'live',
    inspiration: { name: 'それもうあった？', url: 'https://existed.tools.niwatoliver.dev/' },
  },
  {
    id: 'lore-wiki',
    name: '角色與世界觀維基',
    group: 'G6',
    status: 'live',
    inspiration: { name: '創作キャラウィキ', url: 'https://oc-wiki-a4c.pages.dev/ja/' },
  },
];

/** 工具；給合併進去的部分（舊工具）的 id 時，傳回合併之後的工具 */
export function getTool(id: string): ToolEntry | undefined {
  return TOOLS.find((t) => t.id === id) ?? TOOLS.find((t) => t.parts?.some((p) => p.id === id));
}

/** 記在瀏覽器裡的工具 id（釘選、最近用過）換成現在的：併進別的工具的換成那個工具，重複的只留第一個 */
export const currentIds = (ids: readonly string[]): string[] => [
  ...new Set(ids.map((id) => getTool(id)?.id ?? id)),
];

/** 併進別的工具、不再有自己的頁面的舊工具（舊網址要轉到 `into` 的那一個部分） */
export function mergedParts(): { part: ToolPart; into: ToolEntry }[] {
  return TOOLS.flatMap((into) =>
    (into.parts ?? []).filter((p) => p.id !== into.id).map((part) => ({ part, into })),
  );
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

/** 同 hrefToTool，用 id 找；合併進去的部分會直接打開那一個部分 */
export function hrefToToolId(id: string): string {
  const tool = getTool(id);
  if (!tool) return '../../';
  return `${hrefToTool(tool)}${tool.id === id ? '' : `#${id}`}`;
}
