/** 招牌的設定（自動儲存、專案檔、範本用同一份）：選項、預設值、整理讀進來的資料。 */
import type { FontSource } from '@/core/fonts';
import { type IconId, isIcon } from './icons';

export const TOOL_ID = 'retro-sign';
export const DATA_VERSION = 1;

export const KINDS = [
  'enamel',
  'lightbox',
  'side',
  'neon',
  'wood',
  'noren',
  'lantern',
  'awning',
] as const;
export type Kind = (typeof KINDS)[number];

/** 舊的痕跡：每種招牌只有其中幾種（WEAR_OF） */
export const WEARS = ['rust', 'chip', 'yellow', 'fade', 'crack', 'stain', 'patch', 'hole'] as const;
export type Wear = (typeof WEARS)[number];

export const TIMES = ['day', 'dusk', 'night'] as const;
export type Time = (typeof TIMES)[number];

export const WALLS = [
  'none',
  'boards',
  'tile',
  'plaster',
  'brick',
  'shutter',
  'corrugated',
] as const;
export type Wall = (typeof WALLS)[number];

/** 燈的狀態：沒寫的就是亮著 */
export type LampState = 'dead' | 'flicker';

export interface FontRef {
  source: FontSource;
  family: string;
  weight: number;
}

export interface Colors {
  /** 底色 */
  ground: string;
  /** 字 */
  ink: string;
  /** 第二色：邊線、小字的底、第二種燈管… */
  trim: string;
}

/** 店名的字怎麼畫：照字型、平頭粗線、粗線中間挖一條細線 */
export const LETTERINGS = ['font', 'bold', 'inline'] as const;
export type LetteringStyle = (typeof LETTERINGS)[number];

/** 筆畫粗細（0～100，平頭粗線用）、字的寬度（字身的 %） */
export const BOLD_NORMAL = 50;
export const WIDE = { min: 70, max: 160, normal: 100 } as const;

interface LookBase {
  font: FontRef;
  lettering: LetteringStyle;
  bold: number;
  wide: number;
  colors: Colors;
  vertical: boolean;
}

/** 每種招牌自己的樣子（換招牌時各自記得） */
export interface Looks {
  enamel: LookBase & { mount: 'hole' | 'rivet'; edge: 'double' | 'single' | 'none' };
  lightbox: LookBase & { band: boolean };
  side: LookBase & { face: 'light' | 'plate'; toward: 'left' | 'right' };
  neon: LookBase & { back: 'board' | 'frame'; border: boolean };
  wood: LookBase & { cut: 'carved' | 'painted'; gold: boolean; frame: boolean };
  noren: LookBase & { cloths: number; long: boolean };
  lantern: LookBase & { shape: 'tube' | 'round'; each: boolean };
  awning: LookBase & { wave: boolean };
}

export interface Doc {
  kind: Kind;
  /** 店名（可以換行） */
  name: string;
  sub: string;
  /** 小字，一行一條，最多三行 */
  notes: string;
  icon: IconId | 'none';
  smallFont: FontRef;
  looks: Looks;
  /** 舊的程度 0～100 */
  age: number;
  seed: number;
  /** 關掉的痕跡 */
  without: Wear[];
  /** 第幾盞燈（從 0 起）→ 狀態 */
  lamps: Record<string, LampState>;
  time: Time;
  /** 不會發光的招牌，上面加一盞燈 */
  spot: boolean;
  wall: Wall;
  /** 招牌四周留多少（0～100） */
  margin: number;
  /** 從旁邊看幾度（正的＝站在左邊看；側掛固定正面） */
  angle: number;
  motion: {
    seconds: number;
    /** 減少閃爍 */
    calm: boolean;
  };
}

export const NAME_MAX = 40;
export const SUB_MAX = 24;
export const NOTE_ROWS = 3;
export const NOTE_MAX = 32;
export const SEED_MAX = 9999;
export const CLOTHS_MAX = 8;
export const ANGLE_MAX = 30;

const plain = { lettering: 'font', bold: BOLD_NORMAL, wide: WIDE.normal } as const;

const g = (family: string, weight = 400): FontRef => ({ source: 'google', family, weight });

/** 哪些招牌可以選直書或橫書；其他的固定 */
export const TURNABLE: readonly Kind[] = ['enamel', 'lightbox', 'neon', 'wood'];

export const isVertical = (d: Doc): boolean =>
  TURNABLE.includes(d.kind) ? d.looks[d.kind].vertical : d.kind === 'side' || d.kind === 'lantern';

/** 會發光的招牌 */
export const glows = (d: Doc): boolean =>
  d.kind === 'lightbox' ||
  d.kind === 'neon' ||
  d.kind === 'lantern' ||
  (d.kind === 'side' && d.looks.side.face === 'light');

/** 側掛的牆在旁邊，沒有角度可以轉 */
export const angleOf = (d: Doc): number => (d.kind === 'side' ? 0 : d.angle);

export const WEAR_OF: Record<Kind, readonly Wear[]> = {
  enamel: ['rust', 'chip', 'fade', 'stain'],
  lightbox: ['yellow', 'crack', 'fade', 'stain', 'rust'],
  side: ['rust', 'yellow', 'chip', 'crack', 'fade', 'stain'],
  neon: ['rust', 'chip', 'crack', 'stain'],
  wood: ['fade', 'crack', 'chip', 'stain'],
  noren: ['fade', 'stain', 'patch', 'hole'],
  lantern: ['yellow', 'stain', 'patch', 'hole'],
  awning: ['fade', 'stain', 'hole', 'rust'],
};

/** 側掛的兩種面各有不同的痕跡 */
export const wearsOf = (d: Doc): readonly Wear[] =>
  d.kind !== 'side'
    ? WEAR_OF[d.kind]
    : WEAR_OF.side.filter((w) =>
        d.looks.side.face === 'light' ? w !== 'chip' : w !== 'yellow' && w !== 'crack',
      );

/** 店名有幾個看得見的字（燈的編號從這裡來：圖案接在最後一個字後面，其他的再接一號） */
export const letterCount = (name: string): number => Array.from(name.replace(/\s/g, '')).length;

export const newLooks = (): Looks => ({
  enamel: {
    font: g('Dela Gothic One'),
    ...plain,
    colors: { ground: '#a32a24', ink: '#f3ead3', trim: '#e3b13c' },
    vertical: false,
    mount: 'hole',
    edge: 'double',
  },
  lightbox: {
    font: g('RocknRoll One'),
    ...plain,
    colors: { ground: '#f2ead2', ink: '#b3261f', trim: '#1f4a80' },
    vertical: false,
    band: true,
  },
  side: {
    font: g('Dela Gothic One'),
    ...plain,
    colors: { ground: '#f0e8d0', ink: '#1d3c66', trim: '#b3261f' },
    vertical: true,
    face: 'light',
    toward: 'right',
  },
  neon: {
    font: g('Huninn'),
    ...plain,
    colors: { ground: '#1c2430', ink: '#ff4a5c', trim: '#4fd0ff' },
    vertical: false,
    back: 'board',
    border: true,
  },
  wood: {
    font: g('Yuji Boku'),
    ...plain,
    colors: { ground: '#6a4426', ink: '#1c1410', trim: '#c9a04a' },
    vertical: false,
    cut: 'carved',
    gold: true,
    frame: true,
  },
  noren: {
    font: g('Yuji Syuku'),
    ...plain,
    colors: { ground: '#24395a', ink: '#f1e9d6', trim: '#f1e9d6' },
    vertical: false,
    cloths: 0,
    long: false,
  },
  lantern: {
    font: g('Yuji Boku'),
    ...plain,
    colors: { ground: '#c23a26', ink: '#17110e', trim: '#1a1512' },
    vertical: true,
    shape: 'tube',
    each: false,
  },
  awning: {
    font: g('Mochiy Pop One'),
    ...plain,
    colors: { ground: '#2f6a4d', ink: '#23211c', trim: '#efe6cf' },
    vertical: false,
    wave: true,
  },
});

export const newDoc = (): Doc => ({
  kind: 'enamel',
  name: '喫茶月光',
  sub: '純喫茶',
  notes: '咖啡・輕食',
  icon: 'cup',
  smallFont: g('Noto Sans TC', 700),
  looks: newLooks(),
  age: 35,
  seed: 7,
  without: [],
  lamps: {},
  time: 'day',
  spot: false,
  wall: 'boards',
  margin: 40,
  angle: 0,
  motion: { seconds: 4, calm: false },
});

/* ---------- 整理讀進來的資料 ---------- */

type Raw = Record<string, unknown>;

const rec = (v: unknown): Raw => (v && typeof v === 'object' ? (v as Raw) : {});
const pick = <T>(v: unknown, list: readonly T[], or: T): T =>
  list.includes(v as T) ? (v as T) : or;
const num = (v: unknown, lo: number, hi: number, or: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : or;
const flag = (v: unknown, or: boolean): boolean => (typeof v === 'boolean' ? v : or);
const hex = (v: unknown, or: string): string =>
  typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : or;
const words = (v: unknown, max: number, or: string): string =>
  typeof v === 'string' ? Array.from(v).slice(0, max).join('') : or;

/** 最多三行、每行最多 32 字 */
export const tidyNotes = (v: string): string =>
  v
    .split(/\r?\n/)
    .slice(0, NOTE_ROWS)
    .map((r) => Array.from(r).slice(0, NOTE_MAX).join(''))
    .join('\n');

export function tidyFont(v: unknown, or: FontRef): FontRef {
  const r = rec(v);
  if (typeof r.family !== 'string' || !r.family.trim()) return or;
  return {
    source: pick(r.source, ['google', 'local', 'upload'] as const, 'google'),
    family: r.family.slice(0, 200),
    weight: num(r.weight, 1, 1000, 400),
  };
}

function base<T extends LookBase>(v: Raw, or: T): LookBase {
  const c = rec(v.colors);
  return {
    font: tidyFont(v.font, or.font),
    lettering: pick(v.lettering, LETTERINGS, or.lettering),
    bold: num(v.bold, 0, 100, or.bold),
    wide: num(v.wide, WIDE.min, WIDE.max, or.wide),
    colors: {
      ground: hex(c.ground, or.colors.ground),
      ink: hex(c.ink, or.colors.ink),
      trim: hex(c.trim, or.colors.trim),
    },
    vertical: flag(v.vertical, or.vertical),
  };
}

function tidyLooks(v: unknown): Looks {
  const r = rec(v);
  const d = newLooks();
  const of = (k: Kind) => rec(r[k]);
  const neon = base(of('neon'), d.neon);
  return {
    enamel: {
      ...base(of('enamel'), d.enamel),
      mount: pick(of('enamel').mount, ['hole', 'rivet'] as const, d.enamel.mount),
      edge: pick(of('enamel').edge, ['double', 'single', 'none'] as const, d.enamel.edge),
    },
    lightbox: {
      ...base(of('lightbox'), d.lightbox),
      band: flag(of('lightbox').band, d.lightbox.band),
    },
    side: {
      ...base(of('side'), d.side),
      face: pick(of('side').face, ['light', 'plate'] as const, d.side.face),
      toward: pick(of('side').toward, ['left', 'right'] as const, d.side.toward),
    },
    neon: {
      ...neon,
      back: pick(of('neon').back, ['board', 'frame'] as const, d.neon.back),
      border: flag(of('neon').border, d.neon.border),
      /* 霓虹的字中間本來就是燈管，沒有「中間挖線」 */
      lettering: of('neon').lettering === 'inline' ? 'bold' : neon.lettering,
    },
    wood: {
      ...base(of('wood'), d.wood),
      cut: pick(of('wood').cut, ['carved', 'painted'] as const, d.wood.cut),
      gold: flag(of('wood').gold, d.wood.gold),
      frame: flag(of('wood').frame, d.wood.frame),
    },
    noren: {
      ...base(of('noren'), d.noren),
      cloths: num(of('noren').cloths, 0, CLOTHS_MAX, d.noren.cloths),
      long: flag(of('noren').long, d.noren.long),
    },
    lantern: {
      ...base(of('lantern'), d.lantern),
      shape: pick(of('lantern').shape, ['tube', 'round'] as const, d.lantern.shape),
      each: flag(of('lantern').each, d.lantern.each),
    },
    awning: { ...base(of('awning'), d.awning), wave: flag(of('awning').wave, d.awning.wave) },
  };
}

export const SECONDS = [2, 3, 4, 6, 8] as const;

/** 自動儲存、專案檔：缺的補預設值，看不懂的換掉 */
export function normalizeDoc(v: unknown): Doc {
  const r = rec(v);
  const d = newDoc();
  const lamps: Record<string, LampState> = {};
  for (const [key, state] of Object.entries(rec(r.lamps)))
    if (/^\d{1,3}$/.test(key) && (state === 'dead' || state === 'flicker')) lamps[key] = state;
  const m = rec(r.motion);
  return {
    kind: pick(r.kind, KINDS, d.kind),
    name: words(r.name, NAME_MAX, d.name),
    sub: words(r.sub, SUB_MAX, d.sub),
    notes: typeof r.notes === 'string' ? tidyNotes(r.notes) : d.notes,
    icon: r.icon === 'none' ? 'none' : isIcon(r.icon) ? r.icon : d.icon,
    smallFont: tidyFont(r.smallFont, d.smallFont),
    looks: tidyLooks(r.looks),
    age: num(r.age, 0, 100, d.age),
    seed: num(r.seed, 0, SEED_MAX, d.seed),
    without: WEARS.filter((w) => Array.isArray(r.without) && r.without.includes(w)),
    lamps,
    time: pick(r.time, TIMES, d.time),
    spot: flag(r.spot, d.spot),
    wall: pick(r.wall, WALLS, d.wall),
    margin: num(r.margin, 0, 100, d.margin),
    angle: num(r.angle, -ANGLE_MAX, ANGLE_MAX, d.angle),
    motion: {
      seconds: pick<number>(m.seconds, SECONDS, d.motion.seconds),
      calm: flag(m.calm, d.motion.calm),
    },
  };
}
