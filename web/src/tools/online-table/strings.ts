import type { AreaShape, CUTIN_SPOTS, Role } from './model';

export const S = {
  name: '線上跑團桌',
  roles: { gm: 'GM', player: '玩家', watch: '觀眾' } satisfies Record<Role, string>,
  board: { hidden: '玩家看不到', locked: '鎖住了', closed: '蓋著的牌子' },
  cards: { back: '牌背' },
  areas: {
    circle: '圓形',
    square: '方形',
    cone: '錐形',
    line: '直線',
    diamond: '菱形（走幾格）',
  } satisfies Record<AreaShape, string>,
  spots: {
    full: '整個桌面',
    center: '中間',
    left: '左邊',
    right: '右邊',
    bottom: '下面一條',
  } satisfies Record<(typeof CUTIN_SPOTS)[number], string>,
  no: {
    pass: '密碼不對，再試一次。',
    full: '房間滿了（最多 20 人）。',
    kicked: 'GM 請你離開了這間房間。',
    version: '你和 GM 的網頁版本不一樣，兩邊都重新整理一次再進來。',
    watch: '這間房間不開放觀眾，請用玩家身分進來。',
  },
  privacy: [
    '房間的內容只存在 GM 的瀏覽器，不會上傳到任何網站。',
    '大家的瀏覽器直接互連，所以同一間房間的人查得到彼此的網路位址（IP）。只把連結給認識的人。',
    'GM 看得到所有的密語與祕密擲骰。',
  ],
  usage: [
    'GM 按「開房間」，把右上角「邀請」的連結傳給玩家。玩家打開連結、取個名字就進來了，不用註冊。',
    '房間開在 GM 的瀏覽器裡：GM 的頁面要一直開著，關掉時大家會斷線，再打開同一間就會自己連回來。內容會自動存檔，下次從「我的房間」繼續。',
    '桌面：拖棋子就能移動，拖空白的地方移動畫面，滾輪或兩指縮放。按「立體」可以斜著看，用右鍵拖曳（手機用兩指）轉方向。',
    '聊天欄直接打指令就會擲骰，例如 2D6+3、CCB<=65。系統在「房間」分頁換，有 336 種規則。指令前面加 S 是祕密擲骰，只有自己和 GM 看得到結果。',
    '用棋子說話時，句尾打 @差分名稱 會換立繪；打 :HP-3 直接改數值，:HP-1D6 會擲完再扣。',
    'CCFOLIA 的角色可以直接貼上：在 CCFOLIA 對角色按「複製到剪貼簿」，再到「棋子」分頁按「貼上角色」。',
    '遮罩底下和藏起來的棋子、別人的手牌與密語，不會傳到不該看到的人的瀏覽器，用開發者工具也翻不到。',
    '少數公司、學校或手機網路會擋住直接連線。連不上時換一個網路（例如改用手機熱點）最快。',
  ],
} as const;
