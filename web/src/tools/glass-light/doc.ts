/** 玻璃光影的資料長什麼樣子、每一樣東西一開始的設定。讀回來時的檢查在 model.ts。 */
import type { AssetImageRef } from '@/core/assets';
import type { FontValue } from '@/core/fonts';
import type { EmblemId } from '@/core/vector/emblems';
import { type DrinkLook, drinkOf } from './drinks';
import { EXTRAS, extraOf } from './extras';
import { CUT_START, type CutId, type GlassLook, glassOf } from './glasses';
import { type LampId, LIGHTS, type LightId, type StudioId, TABLES, type TableId } from './rooms';
import { type CapId, shapeOf } from './shapes';

export const MAX_PROPS = 8;
export const MAX_EXTRAS = 5;

export interface ExtraDoc {
  id: string;
  kind: string;
  count: number;
  size: number;
  color: string;
  color2: string;
}
export const LABELS = [
  'none',
  'apothecary',
  'spirit',
  'crest',
  'round',
  'tag',
  'poison',
  'modern',
  'ribbon',
  'text',
  'image',
] as const;
export type LabelId = (typeof LABELS)[number];
export const INKS = ['paper', 'etch', 'gold', 'print'] as const;
export type InkId = (typeof INKS)[number];
export interface LabelDoc {
  style: LabelId;
  ink: InkId;
  title: string;
  sub: string;
  note: string;
  /** 圖案：共用的紋章代號 */
  mark: EmblemId | '';
  paper: string;
  color: string;
  size: number;
  /** 往上下、繞著瓶子轉 */
  up: number;
  turn: number;
  font: FontValue;
  image: AssetImageRef | null;
}
export interface PropDoc {
  id: string;
  name: string;
  shape: string;
  x: number;
  z: number;
  turn: number;
  /** 往旁邊倒幾度；90 是躺著 */
  lean: number;
  size: number;
  wide: number;
  tall: number;
  /** 玻璃厚度、杯底厚度（%） */
  wall: number;
  base: number;
  glass: GlassLook;
  cut: { kind: CutId; count: number; deep: number; dense: number; from: number; to: number };
  twist: number;
  cap: { kind: CapId; color: string };
  /** 杯口描金（毫米） */
  gilt: number;
  giltColor: string;
  /** 0 是空的 */
  fill: number;
  /** 液面傾斜（度） */
  slope: number;
  drink: DrinkLook;
  extras: ExtraDoc[];
  seed: number;
  label: LabelDoc;
}
export const ASPECTS = ['16:9', '4:3', '1:1', '3:4', '9:16'] as const;
export type Aspect = (typeof ASPECTS)[number];
export const aspectOf = (a: Aspect): number => {
  const [w, h] = a.split(':').map(Number);
  return w / h;
};
export const MOVES = ['drink', 'sun', 'around', 'sway'] as const;
export type Move = (typeof MOVES)[number];
export interface GlassDoc {
  title: string;
  props: PropDoc[];
  table: { kind: TableId; color: string; color2: string; gloss: number; edge: number };
  wall: { on: boolean; color: string; far: number };
  studio: {
    kind: StudioId;
    color: string;
    power: number;
    blur: number;
    image: AssetImageRef | null;
  };
  sun: {
    kind: LightId;
    az: number;
    alt: number;
    power: number;
    size: number;
    color: string;
    /** 光穿過什麼：窗格、葉子 */
    shade: LampId;
    shadeSize: number;
  };
  /** 看著哪一點（公分）、多遠、短邊看得到幾度、光圈 */
  cam: {
    yaw: number;
    pitch: number;
    dist: number;
    x: number;
    y: number;
    z: number;
    fov: number;
    lens: number;
  };
  look: { exposure: number; bloom: number; vignette: number; saturation: number; contrast: number };
  aspect: Aspect;
  move: Move;
  seconds: number;
  /** 圖片每個像素幾條光線 */
  quality: number;
}

export const FONT: FontValue = { source: 'google', family: 'Noto Serif TC', weight: 700 };
export const newId = (prefix: string): string =>
  `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 46656).toString(36)}`;
export const newSeed = (): number => 1 + Math.floor(Math.random() * 9999);

export const labelStart = (): LabelDoc => ({
  style: 'none',
  ink: 'paper',
  title: '治療藥水',
  sub: '',
  note: '',
  mark: '',
  paper: '#efe2c2',
  color: '#3a2416',
  size: 100,
  up: 0,
  turn: 0,
  font: FONT,
  image: null,
});
export const extraStart = (kind: string, id = newId('x')): ExtraDoc => {
  const e = extraOf(kind) ?? EXTRAS[0];
  return { id, kind: e.id, count: e.count, size: 100, color: e.color, color2: e.color2 };
};

/** 範本用的簡寫 */
export interface PropSeed
  extends Partial<Omit<PropDoc, 'glass' | 'drink' | 'extras' | 'label' | 'cut' | 'cap'>> {
  shape: string;
  glass?: string | (Partial<GlassLook> & { from?: string });
  drink?: string | (Partial<DrinkLook> & { from?: string });
  extras?: (string | (Partial<ExtraDoc> & { kind: string }))[];
  label?: Partial<LabelDoc>;
  cut?: CutId | Partial<PropDoc['cut']>;
  cap?: CapId | PropDoc['cap'];
}
export const CAP_COLOR: Record<CapId, string> = {
  none: '#c99a5c',
  cork: '#c99a5c',
  ball: '#ffffff',
  disc: '#ffffff',
  cut: '#ffffff',
  screw: '#d8a94e',
  tall: '#e0b050',
  crown: '#c83a2c',
  wax: '#8e1420',
};
export function propFrom(s: PropSeed): PropDoc {
  const shape = shapeOf(s.shape);
  const glass = typeof s.glass === 'object' ? s.glass : { from: s.glass };
  const drink = typeof s.drink === 'object' ? s.drink : { from: s.drink };
  const { from: gf, ...gl } = glass;
  const { from: df, ...dl } = drink;
  const cut = typeof s.cut === 'object' ? s.cut : { kind: s.cut ?? ('none' as CutId) };
  const cap =
    typeof s.cap === 'object'
      ? s.cap
      : { kind: s.cap ?? 'none', color: CAP_COLOR[s.cap ?? 'none'] };
  const empty = !s.drink || shape.solid;
  return {
    id: s.id ?? newId('g'),
    name: s.name ?? shape.name,
    shape: shape.id,
    x: s.x ?? 0,
    z: s.z ?? 0,
    turn: s.turn ?? 0,
    lean: s.lean ?? shape.lean ?? 0,
    size: s.size ?? 100,
    wide: s.wide ?? 100,
    tall: s.tall ?? 100,
    wall: s.wall ?? 100,
    base: s.base ?? 100,
    glass: { ...glassOf(gf ?? 'clear').look, ...gl },
    cut: { kind: 'none', ...CUT_START[cut.kind ?? 'none'], from: 0, to: 100, ...cut },
    twist: s.twist ?? 0,
    cap,
    gilt: s.gilt ?? 0,
    giltColor: s.giltColor ?? '#e6b450',
    fill: s.fill ?? (empty ? 0 : 72),
    slope: s.slope ?? 0,
    drink: { ...drinkOf(df ?? 'water').look, ...dl },
    extras: (s.extras ?? []).map((v, i) =>
      typeof v === 'string'
        ? extraStart(v, `x${i + 1}`)
        : { ...extraStart(v.kind, `x${i + 1}`), ...v },
    ),
    seed: s.seed ?? 7,
    label: { ...labelStart(), ...s.label },
  };
}

export const LOOK = { exposure: 88, bloom: 18, vignette: 25, saturation: 105, contrast: 80 };
export const baseDoc = (): GlassDoc => ({
  title: '',
  props: [],
  table: {
    kind: 'stone',
    color: TABLES.stone.a,
    color2: TABLES.stone.b,
    gloss: TABLES.stone.gloss,
    edge: 26,
  },
  wall: { on: false, color: '#e6b0a8', far: 22 },
  studio: { kind: 'window', color: '#8a9ab0', power: 100, blur: 30, image: null },
  sun: {
    kind: 'sun',
    az: LIGHTS.sun.az,
    alt: LIGHTS.sun.alt,
    power: 100,
    size: LIGHTS.sun.size,
    color: LIGHTS.sun.color,
    shade: 'none',
    shadeSize: 100,
  },
  cam: { yaw: 8, pitch: 16, dist: 60, x: 0, y: 5, z: 0, fov: 24, lens: 10 },
  look: LOOK,
  aspect: '16:9',
  move: 'drink',
  seconds: 4,
  quality: 160,
});

/* ---------- 換一種時，連帶的設定也換成它的 ---------- */
export function setTable(d: GlassDoc, kind: TableId): void {
  const t = TABLES[kind];
  d.table = { ...d.table, kind, color: t.a, color2: t.b, gloss: t.gloss };
}
export function setLight(d: GlassDoc, kind: LightId): void {
  const { az, alt, size, color } = LIGHTS[kind];
  d.sun = { ...d.sun, kind, az, alt, size, color };
}
