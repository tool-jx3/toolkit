/**
 * 範例（規格 3.9；故事、房間名、痕跡、導入、結局、備忘全部本站自己寫）：
 * 1. 霧鐘館的留聲機：洋樓、同一個紋章、4 位數、A 先開口；
 * 2. 舊宿舍的門禁時間：學校、時之痕跡、5 位數、B 先開口、各自的結局；
 * 3. 山線小站的電報機：車站、只看位置、6 位數、A 先開口；
 * 4. 照相館的寄件盒（演出範例，第二批）：洋樓、同一個紋章、4 位數、B 先開口、各自的結局、開鎖的演出「信封」；
 *    第三批加上 B 的舊紙（羊皮紙、日曬、污漬、十字折）、A 的高級紙、跨時代的記號（B→A：便利貼、紅圈、雨漬）、兩則 UV 訊息。
 * 假的數字與「下一個」用固定的種子產生，所以每次開範例都一樣（視覺基準與 FILE 代碼固定）。
 * 另有「空白題目」：答案、房間名都是空的，路線與假的數字用亂數。
 */
import {
  blankFinish,
  type ClueKind,
  copyPins,
  type Doc,
  defaultPins,
  type EffectKind,
  newSalt,
  PLACE_INDEXES,
  type PlaceMark,
  type PlanKind,
  type SheetFinish,
  SIZE_DEFAULT,
  type Side,
  TINT_DEFAULT,
} from './model';
import { cryptoRand, randomDecoys, reshuffleRoute, seededRand } from './puzzle';

interface SampleSpec {
  id: string;
  plan: PlanKind;
  clue: ClueKind;
  theme: number;
  first: Side;
  answer: string;
  order: number[];
  seed: number;
  title: string;
  eras: [string, string];
  rooms: [string[], string[]];
  traces: [string[], string[]];
  intro: string;
  ending: string;
  endings?: [string, string];
  notes: string;
  /** 開鎖的演出（不給＝不演出） */
  effect?: EffectKind;
  /** 第三批：紙質與老化（不給＝原色、沒有老化）、跨時代的記號（B→A）、UV 隱形墨水 */
  finish?: [SheetFinish, SheetFinish];
  marks?: Partial<Record<number, PlaceMark>>;
  uv?: [string, string];
}

const SPECS: readonly SampleSpec[] = [
  {
    id: 'fog-bell',
    plan: 'manor',
    clue: 'emblem',
    theme: 0,
    first: 0,
    answer: '2719',
    order: [4, 1, 5, 0, 2, 3],
    seed: 1301,
    title: '霧鐘館的留聲機',
    eras: ['現在・2026', '過去・1996'],
    rooms: [
      ['修復工作室', '售票處', '主展廳', '導覽台', '休息區', '紀念品店'],
      ['縫紉間', '麻將間', '宴會廳', '主臥室', '兒童房', '閣樓'],
    ],
    traces: [
      ['', '', '', '', '', ''],
      ['', '', '', '', '', ''],
    ],
    intro:
      '霧鐘館改成博物館的第十年。閉館廣播結束後，展示櫃裡的舊留聲機自己轉了起來，喇叭傳出一個孩子的聲音：「我把寶盒藏好了，可是忘了密碼……你那邊看得到我家嗎？」',
    ending:
      '寶盒的鎖喀一聲打開。裡面是一張全家福，背面寫著：「給三十年後，還記得這個家的人。」留聲機的唱針慢慢停了下來。',
    notes:
      'A 拿現在的博物館導覽圖，B 拿三十年前的住家平面圖。第一個數字由 B 念。卡關時提醒：兩張圖上同一個位置的紋章一樣，房間名不一樣。',
  },
  {
    id: 'dorm-curfew',
    plan: 'school',
    clue: 'trace',
    theme: 1,
    first: 1,
    answer: '61830',
    order: [2, 5, 0, 3, 1, 4],
    seed: 2207,
    title: '舊宿舍的門禁時間',
    eras: ['現在・2026', '過去・1988'],
    rooms: [
      ['咖啡廳', '共享工作室', '選物店', '攝影棚', '展演空間', '管理辦公室'],
      ['交誼廳', '自習室', '洗衣間', '舍監室', '寢室', '澡堂'],
    ],
    traces: [
      [
        '壁上的舊電話',
        '刻字的長桌',
        '孤零零的水龍頭',
        '褪色的值班表',
        '牆上的床架痕跡',
        '封起來的磁磚牆',
      ],
      ['投幣公用電話', '剛上漆的長桌', '一整排水龍頭', '新的值班表', '上下鋪', '冒熱氣的磁磚牆'],
    ],
    intro:
      '這棟老宿舍改建成文創園區。深夜收工時，共享工作室的舊對講機突然響起：「這裡是三樓的阿珍，舍監把門鎖了，我得在門禁前把密碼告訴樓下的人……」原來對講機接到了 1988 年。',
    ending: '',
    endings: [
      '對講機那頭傳來歡呼聲。隔天，你在選物店的舊鐵盒裡找到一張泛黃的明信片，署名是阿珍。',
      '舍監室的鎖打開了。你趕在門禁前跑下樓，對講機裡最後傳來一句：「謝謝你，未來的室友。」',
    ],
    notes:
      '時之痕跡要靠推理配對：同一個位置，兩個時代留下的東西不一樣。先開口的是 B，第一個數字由 A 念。',
  },
  {
    id: 'mountain-line',
    plan: 'station',
    clue: 'position',
    theme: 2,
    first: 0,
    answer: '305182',
    order: [1, 3, 0, 5, 2, 4],
    seed: 3119,
    title: '山線小站的電報機',
    eras: ['現在・2026', '過去・1979'],
    rooms: [
      ['單車租借', '遊客中心', '觀景台', '紀念品攤', '步道入口', '洗手間'],
      ['油燈房', '電報室', '工務段', '給水塔', '煤台', '轉車台'],
    ],
    traces: [
      ['', '', '', '', '', ''],
      ['', '', '', '', '', ''],
    ],
    intro:
      '山線停駛二十年後，小站改成了單車驛站。遊客中心展示櫃裡那台舊電報機，今天下午忽然自己滴滴答答敲了起來：發報的人說他在 1979 年，工班的薪餉箱換了密碼鎖，抄著密碼的紙條卻被雨泡爛了。',
    ending:
      '薪餉箱喀的一聲打開。電報機最後敲出一串訊號，譯出來是：「收到。山上的工班今晚有熱飯吃了。」',
    notes:
      '只看位置：牌上沒有記號，玩家要用「左上」「中下」這類說法描述房間在哪裡。6 位數，兩人各念 3 位。',
  },
  {
    id: 'darkroom-box',
    plan: 'manor',
    clue: 'emblem',
    theme: 1,
    first: 1,
    answer: '3086',
    order: [2, 5, 1, 4, 0, 3],
    seed: 4421,
    title: '照相館的寄件盒',
    eras: ['現在・2026', '過去・1974'],
    rooms: [
      ['吧台', '烘豆室', '閱讀角', '手沖教室', '儲藏間', '露臺'],
      ['接待櫃台', '暗房', '攝影棚', '修片桌', '底片冷藏室', '老闆辦公室'],
    ],
    traces: [
      ['', '', '', '', '', ''],
      ['', '', '', '', '', ''],
    ],
    intro:
      '老照相館改成咖啡館的第五年。打烊後，牆上那台老相機的快門自己響了一聲；從觀景窗看出去，是 1974 年的照相館，學徒正對著鏡頭說話：「老闆把客人的相片鎖進寄件盒就出遠門了，密碼拆成好幾段抄在店裡……你那邊也看得到這間店嗎？」',
    ending: '',
    endings: [
      '寄件盒喀的一聲彈開。觀景窗裡，學徒舉起一張泛黃的全家福——相片背面寫的，正是這間咖啡館的地址。你轉過頭，吧台上不知道什麼時候多了一個沒拆的牛皮紙袋。',
      '盒子打開了。你把相片交給在門口等了一整天的客人，他笑著說：「底片你留著，五十年後會有人來拿。」觀景窗那頭的快門，輕輕響了最後一次。',
    ],
    notes:
      '演出範例：玩家的 HTML 有號碼鎖，開鎖的演出是「信封」，A、B 看到的結局不同。先開口的是 B，第一個數字由 A 念。1974 年的地圖是舊紙；B 留下的便利貼、紅圈、雨漬，在 A 的地圖上只剩痕跡。兩人各有一則 UV 訊息。',
    effect: 'envelope',
    finish: [
      { texture: 'fine', sun: 0, stain: 0, fold: 'none', seed: 2026 },
      { texture: 'parchment', sun: 55, stain: 35, fold: 'cross', seed: 1974 },
    ],
    marks: {
      1: { kind: 'note', text: '紅燈要關' },
      3: { kind: 'circle', text: '' },
      5: { kind: 'rain', text: '' },
    },
    uv: ['吧台最下面那塊木板是活動的。', '老闆把備用鑰匙藏在暗房的紅燈後面。'],
  },
];

function fromSpec(spec: SampleSpec): Doc {
  const start = defaultPins();
  return {
    title: spec.title,
    eras: [...spec.eras],
    answer: spec.answer,
    first: spec.first,
    clue: spec.clue,
    rooms: [[...spec.rooms[0]], [...spec.rooms[1]]],
    traces: [[...spec.traces[0]], [...spec.traces[1]]],
    order: [...spec.order],
    decoys: randomDecoys(seededRand(spec.seed)),
    map: { plan: spec.plan, images: [null, null], tint: TINT_DEFAULT },
    pins: { size: SIZE_DEFAULT, a: start, b: null, homes: [copyPins(start), copyPins(start)] },
    paper: {
      theme: spec.theme,
      swapped: false,
      finish: spec.finish
        ? [{ ...spec.finish[0] }, { ...spec.finish[1] }]
        : [blankFinish(11), blankFinish(12)],
    },
    marks: {
      from: 1,
      list: PLACE_INDEXES.map((i) => ({
        kind: spec.marks?.[i]?.kind ?? 'none',
        text: spec.marks?.[i]?.text ?? '',
      })),
    },
    uv: spec.uv ? [...spec.uv] : ['', ''],
    story: {
      intro: spec.intro,
      ending: spec.ending,
      endings: spec.endings ? [...spec.endings] : ['', ''],
      separateEndings: !!spec.endings,
      hint: '',
      notes: spec.notes,
      autoUnlock: true,
      effect: spec.effect ?? 'none',
    },
    salt: `sample-${spec.id}`,
  };
}

export interface SampleEntry {
  id: string;
  title: string;
  plan: PlanKind;
  clue: ClueKind;
  digits: number;
  effect: EffectKind;
  make: () => Doc;
}

export const SAMPLES: readonly SampleEntry[] = SPECS.map((spec) => ({
  id: spec.id,
  title: spec.title,
  plan: spec.plan,
  clue: spec.clue,
  digits: spec.answer.length,
  effect: spec.effect ?? 'none',
  make: () => fromSpec(spec),
}));

/** 開頁的預設題目＝範例 1 */
export const firstSample = (): Doc => fromSpec(SPECS[0]);

/** 空白題目：答案、房間名都是空的，用洋樓；路線與假的數字用亂數 */
export function blankDoc(): Doc {
  const d = fromSpec(SPECS[0]);
  const empty = () => ['', '', '', '', '', ''];
  return {
    ...d,
    title: '',
    eras: ['現在', '過去'],
    answer: '',
    rooms: [empty(), empty()],
    traces: [empty(), empty()],
    order: reshuffleRoute([0, 1, 2, 3, 4, 5], 6, cryptoRand),
    decoys: randomDecoys(cryptoRand),
    story: { ...d.story, intro: '', ending: '', notes: '' },
    salt: newSalt(),
  };
}
