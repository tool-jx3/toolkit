/**
 * 一個時鐘的全部設定（網址、離線檔、預覽、動圖都用同一份）。
 * `clock/` 裡的檔只可以 import 自己資料夾的東西：給 OBS 開的頁面要輕（vite.config.ts 的 EXTRA_PAGES）。
 */
export const SCENE_IDS = [
  'sea',
  'peak',
  'city',
  'shrine',
  'lantern',
  'cracker',
  'tree',
  'circle',
  'gears',
  'eye',
  'candle',
  'plain',
] as const;
export type SceneId = (typeof SCENE_IDS)[number];

export const SHAPE_IDS = ['round', 'wide', 'full'] as const;
export type ShapeId = (typeof SHAPE_IDS)[number];

export const BURST_IDS = ['rings', 'confetti', 'fireworks', 'petals', 'none'] as const;
export type BurstId = (typeof BURST_IDS)[number];

export const UNIT_IDS = ['colon', 'words'] as const;
export type UnitId = (typeof UNIT_IDS)[number];

/** local＝跑 OBS 的那台電腦的時區 */
export const ZONE_IDS = [
  'local',
  'Asia/Taipei',
  'Asia/Tokyo',
  'Asia/Bangkok',
  'Australia/Sydney',
  'Europe/London',
  'Europe/Paris',
  'America/New_York',
  'America/Los_Angeles',
  'UTC',
] as const;
export type ZoneId = (typeof ZONE_IDS)[number];

export interface ClockFont {
  family: string;
  weight: number;
  /** true＝Google 字型；false＝電腦裡的字型 */
  web: boolean;
}

export interface ClockSpec {
  scene: SceneId;
  shape: ShapeId;
  /** 目標的日期與時刻：2027-01-01T00:00 */
  at: string;
  zone: ZoneId;
  /** 提早幾秒歸零（直播的延遲） */
  early: number;
  /** 最後幾秒場景開始變化 */
  rise: number;
  /** 最後幾秒換成一個大數字 */
  final: number;
  /** 剩幾分鐘才出現；0＝一直都在 */
  from: number;
  /** 歸零後幾秒消失；0＝留著 */
  after: number;
  burst: BurstId;
  units: UnitId;
  /** 另外寫出現在幾點 */
  now: boolean;
  motion: boolean;
  /** 倒數時上面的一行 */
  label: string;
  /** 歸零後的大字與下面的一行 */
  big: string;
  sub: string;
  /** 空字串＝照場景 */
  accent: string;
  font: ClockFont | null;
}

/** 畫布的大小；round、wide 四周留的空白是給歸零的演出散開用的 */
export const SHAPES: Record<ShapeId, { w: number; h: number }> = {
  round: { w: 480, h: 480 },
  wide: { w: 680, h: 260 },
  full: { w: 1920, h: 1080 },
};

export interface Look {
  /** 字 */
  ink: string;
  /** 字的外圍與字後面的暗處 */
  shade: string;
  accent: string;
  /** 外框 */
  frame: string;
  font: ClockFont;
  /** 主角在正中間，字疊在它上面；沒寫的是主角在下面、字在天空 */
  mid?: boolean;
}
const SERIF: ClockFont = { family: 'Noto Serif TC', weight: 900, web: true };
const SANS: ClockFont = { family: 'Noto Sans TC', weight: 700, web: true };
export const LOOKS: Record<SceneId, Look> = {
  sea: { ink: '#fff8ea', shade: '#14203f', accent: '#ffb45e', frame: '#fff1d6', font: SERIF },
  peak: { ink: '#fffaf0', shade: '#1d2547', accent: '#ffd07a', frame: '#f4e6d4', font: SERIF },
  city: { ink: '#ffffff', shade: '#0b1030', accent: '#ffd45e', frame: '#aab8ff', font: SANS },
  shrine: { ink: '#ffffff', shade: '#16233f', accent: '#ff8a70', frame: '#e8564a', font: SERIF },
  lantern: { ink: '#fff6e0', shade: '#1a1a3c', accent: '#ffb14a', frame: '#ffcf8a', font: SERIF },
  cracker: { ink: '#fff0c8', shade: '#5c0b12', accent: '#ffd36b', frame: '#f3c155', font: SERIF },
  tree: { ink: '#ffffff', shade: '#0d2a30', accent: '#ffd96a', frame: '#e9f4ef', font: SANS },
  circle: {
    ink: '#f6efff',
    shade: '#180b34',
    accent: '#b98cff',
    frame: '#cfaeff',
    font: SERIF,
    mid: true,
  },
  gears: {
    ink: '#fff0d2',
    shade: '#24160c',
    accent: '#f0b45a',
    frame: '#c98f45',
    font: SERIF,
    mid: true,
  },
  eye: { ink: '#eafff4', shade: '#04120f', accent: '#6ff0b4', frame: '#4f8f78', font: SERIF },
  candle: { ink: '#ffeacb', shade: '#0f0a0c', accent: '#ff9b4a', frame: '#7c5a48', font: SERIF },
  plain: {
    ink: '#ffffff',
    shade: '#23232b',
    accent: '#e5533c',
    frame: '#ffffff',
    font: SANS,
    mid: true,
  },
};

/** 網址裡省略的欄位就是這些值；改了會動到已經貼進 OBS 的網址，所以不可以改 */
export const BASE: ClockSpec = {
  scene: 'sea',
  shape: 'round',
  at: '2027-01-01T00:00',
  zone: 'local',
  early: 0,
  rise: 60,
  final: 10,
  from: 0,
  after: 0,
  burst: 'rings',
  units: 'colon',
  now: false,
  motion: true,
  label: '',
  big: '',
  sub: '',
  accent: '',
  font: null,
};
export const LIMITS = {
  early: [0, 60],
  rise: [10, 600],
  final: [0, 60],
  from: [0, 1440],
  after: [0, 3600],
} as const;
export const TEXT_MAX = { label: 24, big: 16, sub: 30 } as const;

const oneOf = <T extends string>(v: unknown, list: readonly T[], fallback: T): T =>
  list.includes(v as T) ? (v as T) : fallback;
const within = (v: unknown, [lo, hi]: readonly [number, number], fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;
/** 控制字元與改變文字方向的字元換成空白，最多 max 個字 */
const line = (v: unknown, max: number): string =>
  typeof v === 'string'
    ? Array.from(v.replace(/[\p{Cc}\p{Zl}\p{Zp}\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, ' '))
        .slice(0, max)
        .join('')
    : '';

/** 真的存在的日期時刻才留（2 月 30 日不行）；年份 1970～2199 */
export function cleanAt(v: unknown, fallback: string = BASE.at): string {
  const m = typeof v === 'string' ? /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/.exec(v) : null;
  if (!m) return fallback;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const t = new Date(Date.UTC(y, mo - 1, d, h, mi));
  const real =
    t.getUTCMonth() === mo - 1 && t.getUTCDate() === d && t.getUTCHours() === h && mi < 60;
  return real && y >= 1970 && y <= 2199 ? (v as string) : fallback;
}
/** 字型名稱會放進 CSS 與網址：只收字母、數字、空白與幾種符號 */
export const cleanFamily = (v: unknown): string =>
  typeof v === 'string' && /^[\p{L}\p{N}\p{M} ._+()&'-]{1,80}$/u.test(v.trim()) ? v.trim() : '';

export function cleanSpec(raw: unknown): ClockSpec {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const f = (o.font && typeof o.font === 'object' ? o.font : {}) as Record<string, unknown>;
  const family = cleanFamily(f.family);
  return {
    scene: oneOf(o.scene, SCENE_IDS, BASE.scene),
    shape: oneOf(o.shape, SHAPE_IDS, BASE.shape),
    at: cleanAt(o.at),
    zone: oneOf(o.zone, ZONE_IDS, BASE.zone),
    early: within(o.early, LIMITS.early, BASE.early),
    rise: within(o.rise, LIMITS.rise, BASE.rise),
    final: Math.round(within(o.final, LIMITS.final, BASE.final)),
    from: within(o.from, LIMITS.from, BASE.from),
    after: within(o.after, LIMITS.after, BASE.after),
    burst: oneOf(o.burst, BURST_IDS, BASE.burst),
    units: oneOf(o.units, UNIT_IDS, BASE.units),
    now: o.now === true,
    motion: o.motion !== false,
    label: line(o.label, TEXT_MAX.label),
    big: line(o.big, TEXT_MAX.big),
    sub: line(o.sub, TEXT_MAX.sub),
    accent: typeof o.accent === 'string' && /^#[\da-f]{6}$/i.test(o.accent) ? o.accent : '',
    font: family
      ? {
          family,
          weight: Math.round(within(f.weight, [100, 900], 700) / 100) * 100,
          web: f.web !== false,
        }
      : null,
  };
}

export const lookOf = (s: ClockSpec): Look => ({
  ...LOOKS[s.scene],
  ...(s.accent ? { accent: s.accent } : {}),
  ...(s.font ? { font: s.font } : {}),
});

/** 畫面上可能出現的字（載字型的子集用） */
export const charsOf = (s: ClockSpec): string =>
  [...new Set(`0123456789:天小時分秒現在測試中 ${s.label}${s.big}${s.sub}`)].join('');

/** Google Fonts 的樣式表；電腦字型不用載 */
export function fontSheetUrl(s: ClockSpec): string | null {
  const { font } = lookOf(s);
  if (!font.web) return null;
  const name = encodeURIComponent(font.family).replace(/%20/g, '+');
  return `https://fonts.googleapis.com/css2?family=${name}:wght@${font.weight}&display=swap`;
}
