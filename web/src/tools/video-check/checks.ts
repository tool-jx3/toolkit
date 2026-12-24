/** 檢查表的項目與交件的規格。項目是本站自己寫的，使用者可以改、可以加。 */
import { CODES, type Code } from './findings';

export const GROUPS = [
  '人物和東西',
  '畫面',
  '動作',
  '光和顏色',
  '鏡頭接起來',
  '聲音和字幕',
  '檔案',
  '跑團用',
] as const;
export type Group = (typeof GROUPS)[number];
/** 按「去看」時換到哪一種預覽 */
export const VIEWS = ['play', 'shots', 'joints', 'compare', 'pages'] as const;
export type View = (typeof VIEWS)[number];

export interface CheckItem {
  id: string;
  group: Group;
  text: string;
  /** 這些代號的問題算在這一項 */
  codes: Code[];
  /** 規格、檔名：機器看就夠 */
  machine: '' | 'spec' | 'names';
  view: View;
  on: boolean;
}
type Seed = [id: string, text: string, view?: View, codes?: Code[], machine?: CheckItem['machine']];

const SEEDS: Record<Group, Seed[]> = {
  人物和東西: [
    ['face', '臉和設定圖是同一個人，換角度也認得出來', 'compare'],
    ['outfit', '頭髮、眼睛、衣服的顏色和左右，每個鏡頭都一樣', 'compare'],
    ['hands', '手指、手臂的數量和方向正常', 'shots'],
    ['props', '拿的東西沒有換手、變大小、換樣子', 'joints'],
  ],
  畫面: [
    ['crop', '重要的人和東西沒有被切到奇怪的地方', 'shots'],
    ['safe', '字幕和重要的東西沒有被手機介面蓋住（打開參考線看）', 'play'],
    ['stray', '沒有多出來的字、浮水印、介面、游標', 'shots'],
    ['warp', '背景的直線、門窗、招牌沒有歪掉或融化', 'shots'],
    ['bars', '四邊沒有不該有的黑邊', 'play', ['bars']],
  ],
  動作: [
    [
      'smooth',
      '動作順，沒有卡住、少格或突然跳一下',
      'play',
      ['freeze', 'stutter', 'gap', 'jump', 'still', 'repeat'],
    ],
    ['morph', '東西沒有黏在一起、憑空出現或消失', 'play'],
    ['weight', '走路沒有滑步，跌倒、拿東西看得出重量', 'play'],
  ],
  光和顏色: [
    ['expose', '亮的地方沒有整片死白，暗的地方看得到東西', 'shots', ['bright', 'dark']],
    ['match', '同一場的顏色和亮度一致', 'joints', ['color']],
    ['light', '同一場的光從同一邊來，影子的方向也對', 'joints'],
    ['strobe', '沒有刺眼的快速閃爍', 'play', ['strobe']],
  ],
  鏡頭接起來: [
    ['joint', '前後兩個鏡頭的姿勢、位置接得上', 'joints'],
    ['side', '人物看的方向、誰在左誰在右沒有反過來', 'joints'],
    ['glitch', '接點沒有閃一格、黑一格', 'joints', ['flash', 'black', 'white']],
    ['pace', '每個鏡頭都來得及看懂', 'play', ['short']],
  ],
  聲音和字幕: [
    ['lips', '嘴巴的開合和台詞對得上', 'play'],
    [
      'sound',
      '聲音沒有破音、忽大忽小、斷掉',
      'play',
      ['clip', 'quiet', 'loud', 'oneside', 'silence', 'length'],
    ],
    ['subs', '字幕沒有錯字，停留的時間讀得完', 'play'],
    ['rights', '音樂、音效、字型、素材都可以用在這裡'],
  ],
  檔案: [
    ['spec', '尺寸、長度、格式、大小符合要求', 'play', [], 'spec'],
    ['names', '檔名照格式，編號沒有跳號或重複', 'play', [], 'names'],
    ['folder', '資料夾裡只有要交的檔案，試做的版本已經拿掉'],
    ['whole', '從頭到尾用正常速度看過一次，中間沒有停', 'play'],
  ],
  跑團用: [
    ['loop', '要循環的，頭尾接得起來', 'play', [], 'spec'],
    ['alpha', '去背的邊緣在深色和淺色的底上都乾淨', 'play'],
    ['spoiler', '沒有劇透：玩家還不該看到的名字、臉、地圖'],
    ['hold', '重要的字停得夠久，邊擲骰邊看也來得及', 'play'],
  ],
};
const itemOf = (
  group: Group,
  [id, text, view = 'play', codes = [], machine = '']: Seed,
  on: boolean,
): CheckItem => ({
  id,
  group,
  text,
  codes: [...codes],
  machine,
  view,
  on,
});

export const KITS = ['film', 'short', 'table'] as const;
export type Kit = (typeof KITS)[number];
export const KIT_LABEL: Record<Kit, string> = {
  film: '劇情影片、動畫',
  short: '一般短片',
  table: '跑團的切入、動圖',
};
const SKIP: Record<Kit, ReadonlySet<string>> = {
  film: new Set(['loop', 'alpha', 'spoiler', 'hold']),
  short: new Set(['side', 'weight', 'props', 'light', 'loop', 'alpha', 'spoiler', 'hold']),
  table: new Set([
    'side',
    'light',
    'match',
    'lips',
    'subs',
    'folder',
    'safe',
    'pace',
    'weight',
    'joint',
  ]),
};
/** 整張檢查表；用不到的先關掉，隨時可以打開 */
export const kitItems = (kit: Kit): CheckItem[] =>
  GROUPS.flatMap((g) => SEEDS[g].map((s) => itemOf(g, s, !SKIP[kit].has(s[0]))));
export const DEFAULT_IDS: ReadonlySet<string> = new Set(
  GROUPS.flatMap((g) => SEEDS[g].map((s) => s[0])),
);
export const isCode = (v: unknown): v is Code => CODES.includes(v as Code);

/* ---------- 規格 ---------- */

export const PRESETS = ['wide', 'tall', 'square', 'discord', 'cutin', 'free'] as const;
export type Preset = (typeof PRESETS)[number];
export const FORMATS = ['mp4', 'mov', 'webm', 'gif', 'png', 'webp'] as const;
export type FileFormat = (typeof FORMATS)[number];
export const FORMAT_LABEL: Record<FileFormat, string> = {
  mp4: 'MP4',
  mov: 'MOV',
  webm: 'WebM',
  gif: 'GIF',
  png: 'APNG',
  webp: 'WebP',
};
export interface Spec {
  preset: Preset;
  /** 0＝不管 */
  width: number;
  height: number;
  /** 尺寸不用剛好，比例對就可以 */
  ratioOnly: boolean;
  fps: number;
  maxSeconds: number;
  maxMB: number;
  /** 空的＝都可以 */
  formats: FileFormat[];
  sound: 'any' | 'need' | 'none';
  loop: boolean;
  alpha: boolean;
}
const FREE: Omit<Spec, 'preset'> = {
  width: 0,
  height: 0,
  ratioOnly: false,
  fps: 0,
  maxSeconds: 0,
  maxMB: 0,
  formats: [],
  sound: 'any',
  loop: false,
  alpha: false,
};
export const PRESET: Record<Preset, { label: string; spec: Spec }> = {
  wide: {
    label: '橫式影片（1920 × 1080）',
    spec: {
      ...FREE,
      preset: 'wide',
      width: 1920,
      height: 1080,
      formats: ['mp4', 'mov'],
      sound: 'need',
    },
  },
  tall: {
    label: '直式短片（1080 × 1920，3 分鐘內）',
    spec: {
      ...FREE,
      preset: 'tall',
      width: 1080,
      height: 1920,
      maxSeconds: 180,
      formats: ['mp4', 'mov'],
      sound: 'need',
    },
  },
  square: {
    label: '方形（1080 × 1080）',
    spec: { ...FREE, preset: 'square', width: 1080, height: 1080, formats: ['mp4', 'mov'] },
  },
  discord: {
    label: '傳到 Discord（免費帳號 20 MB）',
    spec: { ...FREE, preset: 'discord', maxMB: 20, formats: ['mp4', 'webm', 'gif', 'webp'] },
  },
  cutin: {
    label: 'CCFOLIA 切入（1 MB，會循環）',
    spec: { ...FREE, preset: 'cutin', maxMB: 1, formats: ['png', 'gif'], loop: true, alpha: true },
  },
  free: { label: '自己填', spec: { ...FREE, preset: 'free' } },
};

export interface FileFacts {
  name: string;
  size: number;
  width: number;
  height: number;
  seconds: number;
  fps: number;
  even: boolean;
  sound: boolean;
  /** 頭尾兩格差多少、有透明的像素占多少（還沒看完時是 null） */
  loop: number | null;
  clear: number | null;
}
export type SpecKey =
  | 'size'
  | 'ratio'
  | 'fps'
  | 'uneven'
  | 'seconds'
  | 'weight'
  | 'format'
  | 'sound'
  | 'mute'
  | 'loop'
  | 'alpha'
  | 'odd';
export interface SpecProblem {
  key: SpecKey;
  level: 'error' | 'warning';
}
export const formatOf = (name: string): FileFormat | '' => {
  const ext = /\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase() ?? '';
  if (ext === 'apng') return 'png';
  if (ext === 'm4v') return 'mp4';
  return FORMATS.includes(ext as FileFormat) ? (ext as FileFormat) : '';
};
/** 和規格比，哪裡不對 */
export function checkSpec(f: FileFacts, s: Spec): SpecProblem[] {
  const out: SpecProblem[] = [];
  const add = (key: SpecKey, level: 'error' | 'warning' = 'error') => out.push({ key, level });
  if (s.width && s.height && f.width) {
    const same = Math.abs(f.width / f.height - s.width / s.height) < 0.01 * (s.width / s.height);
    if (!same) add('ratio');
    else if (!s.ratioOnly && (f.width !== s.width || f.height !== s.height)) add('size');
  }
  const video = ['mp4', 'mov'].includes(formatOf(f.name));
  if (video && (f.width % 2 || f.height % 2)) add('odd', 'warning');
  if (s.fps && f.fps && Math.abs(f.fps - s.fps) > 0.06) add('fps');
  if (!f.even && video) add('uneven', 'warning');
  if (s.maxSeconds && f.seconds > s.maxSeconds + 0.05) add('seconds');
  if (s.maxMB && f.size > s.maxMB * 1e6) add('weight');
  if (s.formats.length && !s.formats.includes(formatOf(f.name) as FileFormat)) add('format');
  if (s.sound === 'need' && !f.sound) add('sound');
  if (s.sound === 'none' && f.sound) add('mute', 'warning');
  if (s.loop && f.loop !== null && f.loop > 0.12) add('loop', 'warning');
  if (s.alpha && f.clear !== null && f.clear < 0.005) add('alpha', 'warning');
  return out;
}
