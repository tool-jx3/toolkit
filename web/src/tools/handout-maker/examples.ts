/**
 * 範例（本站自己寫的；事件、人名、地名都是虛構的）：每個主題一個，另外 3 張示範證據資料的功能（2026-12-07，規格 F75）。
 * 套用時只換文字、主題與版面設定；圖片不動。
 */
import { type ChatMessage, MARK_DEFAULTS, type Mark, newDocFields } from './evidence';
import {
  type Align,
  blankHandout,
  DEFAULT_EXTRAS,
  type Extras,
  type Handout,
  type StampId,
  type TextureId,
  THEME_IDS,
  type ThemeId,
} from './model';

export interface Example {
  theme: ThemeId;
  title: string;
  body: string;
  stamp?: StampId;
  align?: Align;
  texture?: TextureId;
  fontSize?: number;
  width?: number;
  height?: number;
  snap?: boolean;
  extra?: Partial<Extras>;
  /** 範例卡的 id 與名稱（示範新功能的範例；沒有時用主題） */
  id?: string;
  name?: string;
  /** 證據資料的欄位（2026-12-07；沒有時和以前相同） */
  patch?: Partial<Pick<Handout, EvidenceKey>>;
}

type EvidenceKey =
  | 'marks'
  | 'aging'
  | 'vertical'
  | 'doc'
  | 'news'
  | 'chat'
  | 'tear'
  | 'desk'
  | 'keepCensor'
  | 'bgColor'
  | 'textColor';

/** 證據小物的簡寫（範例用） */
const mk = (
  id: string,
  kind: Mark['kind'],
  cx: number,
  cy: number,
  w: number,
  h: number,
  o: Partial<Mark> = {},
): Mark => ({
  id,
  kind,
  cx,
  cy,
  w,
  h,
  rot: 0,
  color: MARK_DEFAULTS[kind].color,
  text: '',
  seed: 1,
  ...o,
});

export const EXAMPLES: Record<ThemeId, Example> = {
  basic: {
    theme: 'basic',
    title: '線索一：停在三點十七分的懷錶',
    body:
      '在書房抽屜的最深處找到一只懷錶，指針停在 3 點 17 分。\n' +
      '錶蓋內側刻著「致 ||H. L.||，永不分離」。\n' +
      '錶鏈上沾著還沒乾透的紅土——宅邸附近只有後山才有這種土。',
    stamp: 'investigating',
  },
  memo: {
    theme: 'memo',
    title: '給值夜班的人',
    body:
      '如果聽到三樓走廊有敲門聲，\n' +
      '||不要回應，也不要開門。||\n' +
      '天亮之前一切都會恢復原狀。\n' +
      '\n' +
      '—— 前任管理員 留',
    stamp: 'danger',
    texture: 'ruled',
    fontSize: 16,
  },
  sticky: {
    theme: 'sticky',
    title: '別忘了！',
    body: '週四晚上九點\n舊港 7 號倉庫\n帶上 ||那把銅鑰匙||\n不要告訴阿德',
    stamp: 'important',
    fontSize: 18,
    width: 336,
    height: 336,
    snap: true,
  },
  polaroid: {
    theme: 'polaroid',
    title: '1923・夏・鹿鳴湖',
    body: '大家都到齊了，\n除了 ||拿著相機的那個人||。',
    fontSize: 16,
    width: 360,
    height: 456,
    snap: true,
  },
  newspaper: {
    theme: 'newspaper',
    title: '東區漁工接連失蹤　警方束手無策',
    body:
      '【本報訊】霧港東區近一個月內已有三名漁工在夜間下落不明，最後一次被人看見都是在凌晨的第三號碼頭。' +
      '警方表示目前 ||尚無任何線索||，呼籲民眾夜間不要單獨前往碼頭一帶。\n' +
      '據附近居民描述，事發前後數晚，海面上都曾出現微弱的綠光，並伴隨低沉的鐘聲。' +
      '漁會理事長陳海生受訪時神情凝重，只說「那是老一輩人才記得的事」，便不願再多談。\n' +
      '本報將持續追蹤此事。',
    align: 'justify',
    texture: 'noise',
    fontSize: 14,
    width: 600,
    height: 720,
    snap: true,
    extra: { masthead: '霧港日報', dateline: '民國十七年五月三日　星期四　號外' },
  },
  wanted: {
    theme: 'wanted',
    title: '「黑帽」陳九',
    body:
      '涉嫌在霧港碼頭縱火，並竊取博物館館藏。\n' +
      '身高約五尺八寸，左頰有一道刀疤。\n' +
      '提供線索者，賞金 ||大洋五百元||。\n' +
      '—— 霧港警察局',
    stamp: 'danger',
    texture: 'parchment',
    extra: { heading: '懸賞通緝' },
  },
  window: {
    theme: 'window',
    title: '觀察紀錄_第七天.txt',
    body:
      '第七天。\n' +
      '實驗體 ||K-03|| 的反應越來越強烈，今天它第一次對著鏡子說話。\n' +
      '我不確定還能瞞住所長多久。\n' +
      '如果有人看到這份紀錄，請立刻離開研究所。',
    stamp: 'locked',
  },
  status: {
    theme: 'status',
    title: '隱藏任務解鎖',
    body:
      '條件達成：在午夜前抵達鐘樓。\n' +
      '獎勵：？？？\n' +
      '失敗的懲罰：||SAN 值 −1D6||\n' +
      '剩餘時間：00:59:59',
    stamp: 'question',
    fontSize: 16,
    extra: { label: '【系統通知】' },
  },
  terminal: {
    theme: 'terminal',
    title: 'logs/0413.txt',
    body:
      'ACCESS GRANTED\n' +
      '正在讀取觀測紀錄……\n' +
      '04/13 02:14　第三號感測器偵測到異常訊號\n' +
      '04/13 02:15　訊號來源：||地下二樓||\n' +
      '04/13 02:16　連線中斷',
    stamp: 'hidden',
    extra: { prompt: 'kp@archive' },
  },
  sms: {
    theme: 'sms',
    title: '',
    body:
      '你到了嗎？\n' +
      '||剛到，門是開著的||\n' +
      '不要進去\n' +
      '我是說真的，不要進去\n' +
      '||為什麼？||\n' +
      '那間屋子三年前就拆掉了',
    fontSize: 15,
    width: 360,
    height: 624,
    snap: true,
    extra: { contact: '阿凱' },
  },
  email: {
    theme: 'email',
    title: 'Re: 關於上週的田野調查',
    body:
      '各位：\n' +
      '錄音檔我聽完了。第 42 分鐘那一段，大家應該都聽到了吧？\n' +
      '那不是我們任何一個人的聲音。\n' +
      '我已經把檔案交給 ||王教授||，在他回覆之前，請不要再去 ||後山的廟||。\n' +
      '\n' +
      '雅婷',
    stamp: 'important',
    width: 480,
    height: 528,
    extra: { from: '林雅婷', to: '民俗研究室全體', date: '1998/11/02 23:47' },
  },
  manuscript: {
    theme: 'manuscript',
    title: '燈塔看守日誌・殘頁',
    body:
      '十一月初三，海上起霧，第三盞燈無故熄滅。\n' +
      '我循著油跡下到地窖，看見石壁上刻著從未見過的紋樣，形狀像一隻睜開的眼。\n' +
      '||鑰匙已交給碼頭的老周||，若我未能歸來，切莫獨自點燈。',
    texture: 'parchment',
    fontSize: 15,
    width: 432,
    height: 576,
    snap: true,
    patch: {
      doc: {
        ...newDocFields(),
        tag: '檔案 第七號',
        date: '光緒二十年　冬',
        signature: '守燈人　沈青',
        rule: 'emboss',
      },
      aging: { burn: 45, stains: 30, edges: 25, wear: 20, curl: 30, fold: 'none', seed: 2207 },
      marks: [
        mk('ex-seal', 'uvseal', 326, 430, 120, 120, { text: '眼', seed: 31, rot: -8 }),
        mk('ex-ink', 'uvink', 170, 470, 200, 60, { text: '燈下第三塊磚', seed: 7, rot: -4 }),
      ],
    },
  },
};

/** 示範證據資料的範例（2026-12-07） */
export const SHOWCASES: readonly Example[] = [
  {
    id: 'news-uv',
    name: '新聞與 UV',
    theme: 'newspaper',
    title: '山城旅社住客失蹤　房內只留濕腳印',
    body:
      '【本報訊】山城旅社一名住客於昨夜離奇失蹤。旅社老闆表示，清晨送熱水時發現 207 號房的房門反鎖，破門而入後房內空無一人，' +
      '只有一行濕漉漉的腳印從床邊延伸到窗前。\n' +
      '窗外是三層樓高的斷崖，下方即是溪谷。警方在窗台上找到一枚刻有陌生符號的銅幣，目前仍不清楚與案情是否有關。\n' +
      '據其他住客描述，失蹤者入住當天曾向櫃台打聽||後山古井||的位置，並說要去「還一樣東西」。\n' +
      '旅社老闆回憶，失蹤者是一名三十歲上下的男子，操外地口音，登記的姓名是「陳文德」，身上只帶著一只舊皮箱。' +
      '皮箱至今仍留在房內，裡面除了換洗衣物，還有一本寫滿數字的筆記本與一張泛黃的地圖，地圖上用紅筆圈出了後山的位置。\n' +
      '鎮上的老人說，後山古井早在日治時期就已封填，數十年來偶有人在井邊撿到同樣的銅幣，' +
      '撿到的人往往在一個月內搬離小鎮，再也沒有回來。\n' +
      '警方已派員前往後山搜索，並呼籲知情民眾與派出所聯絡。本報將持續追蹤。',
    texture: 'noise',
    fontSize: 14,
    width: 600,
    height: 720,
    snap: true,
    extra: { masthead: '霧港日報', dateline: '民國十七年五月四日　星期五' },
    patch: {
      vertical: true,
      news: {
        subhead: '房門反鎖　窗外是三層樓高的斷崖',
        caption: '旅社二樓的 207 號房（四日清晨攝）',
      },
      aging: { burn: 30, stains: 25, edges: 35, wear: 0, curl: 0, fold: 'cross', seed: 518 },
      marks: [
        mk('ex-bar', 'redact', 247.5, 202.5, 58, 18, { rot: 90, seed: 21 }),
        mk('ex-stamp', 'stamp', 470, 640, 150, 58, { text: '證物', rot: -10, seed: 5 }),
        mk('ex-circle', 'circle', 386, 272, 46, 86, { seed: 12, rot: 3 }),
        mk('ex-blood', 'blood', 110, 600, 130, 120, { wiped: true, seed: 44, rot: 14 }),
        mk('ex-ink', 'uvink', 300, 560, 230, 80, { text: '井底還有兩枚', seed: 9, rot: -5 }),
      ],
    },
  },
  {
    id: 'diary-vertical',
    name: '手記直書',
    theme: 'manuscript',
    title: '藥鋪帳本夾頁',
    body:
      '三月十二，霧。\n' +
      '今日來抓藥的客人又少了一位。城東的阿福伯已經五天沒出門，鄰居說夜裡聽見他屋裡有人在數銅錢。\n' +
      '我照著古方配了安神湯送去，門縫裡卻塞著一張寫滿||紅字的符紙||。\n' +
      '此事不宜聲張。若我也開始在夜裡數錢，請把這本帳燒了。',
    texture: 'washi',
    fontSize: 16,
    width: 480,
    height: 600,
    snap: true,
    patch: {
      vertical: true,
      doc: { ...newDocFields(), date: '民國三十七年　春', signature: '回春堂　許文' },
      aging: { burn: 20, stains: 35, edges: 15, wear: 40, curl: 0, fold: 'half', seed: 1948 },
      marks: [mk('ex-tape', 'tape', 240, 60, 150, 32, { rot: -3, seed: 3 })],
    },
  },
  {
    id: 'chat-restore',
    name: '手機訊息損壞與還原',
    theme: 'sms',
    title: '',
    body: '',
    fontSize: 14,
    width: 360,
    height: 720,
    snap: true,
    extra: { contact: '小雯（姊姊）' },
    patch: {
      bgColor: '#111216',
      textColor: '#e8e8ec',
      chat: {
        sub: '最後上線 昨天 21:14',
        time: '02:14',
        signal: 'none',
        battery: 9,
        input: '無法傳送訊息',
        screen: 'dark',
        frame: true,
        crack: 55,
        noise: 30,
        seed: 1103,
        list: true,
        messages: [
          msg('c1', 'system', '11 月 3 日（五）'),
          msg('c2', 'other', '我到舊醫院了，二樓走廊的燈全都亮著。', {
            name: '小雯',
            time: '20:48',
          }),
          msg('c3', 'self', '不是說好等我嗎？你先出來', { time: '20:51', read: true }),
          msg('c4', 'other', '護理站的電話在響，我去看一下', { name: '小雯', time: '20:56' }),
          msg('c5', 'other', '電話那頭的人在叫我的名字，用的是媽媽的聲音。', {
            name: '小雯',
            time: '21:02',
            recalled: true,
          }),
          msg('c6', 'self', '小雯？回我！', { time: '21:05' }),
          msg('c7', 'system', '未接來電（3）'),
          msg('c8', 'other', '我在地下室的停屍間，門打不開。鑰匙在院長室的保險箱裡。', {
            name: '小雯',
            time: '21:14',
            corrupt: true,
          }),
        ],
      },
    },
  },
];

function msg(
  id: string,
  side: ChatMessage['side'],
  text: string,
  o: Partial<ChatMessage> = {},
): ChatMessage {
  return {
    id,
    side,
    name: '',
    color: '#8a5a7a',
    text,
    time: '',
    read: false,
    recalled: false,
    corrupt: false,
    garbled: '',
    ...o,
  };
}

/** 範例的清單（照主題的順序，最後是示範證據資料的） */
export const EXAMPLE_LIST: readonly Example[] = [
  ...THEME_IDS.map((t) => EXAMPLES[t]),
  ...SHOWCASES,
];

/** 範例卡的 id */
export const exampleId = (ex: Example): string => ex.id ?? ex.theme;

/**
 * 範例套到一張上（id 與圖片保留；其他欄位照範例，沒寫的用主題的預設）。
 */
export function applyExample(base: Handout, ex: Example): Handout {
  const blank = blankHandout(ex.theme, base.id);
  return {
    ...blank,
    title: ex.title,
    body: ex.body,
    stamp: ex.stamp ?? 'none',
    align: ex.align ?? 'left',
    texture: ex.texture ?? 'none',
    fontSize: ex.fontSize ?? blank.fontSize,
    width: ex.width ?? blank.width,
    height: ex.height ?? blank.height,
    snap: ex.snap ?? false,
    extra: { ...DEFAULT_EXTRAS, ...ex.extra },
    image: base.image,
    imageSize: base.imageSize,
    imageFilter: base.imageFilter,
    bg: { ...base.bg },
    /* QR 碼和圖片一樣留著（2026-12-06） */
    ...(base.qr ? { qr: { ...base.qr } } : {}),
    /* 證據資料（2026-12-07）：照範例；範例沒有時就沒有 */
    ...(ex.patch ? structuredClone(ex.patch) : {}),
  };
}

/** 範例做成新的一張 */
export const exampleHandout = (ex: Example, id?: string): Handout =>
  applyExample({ ...blankHandout(ex.theme, id) }, ex);
