/** 方塊立體標題的資料。讀檔整理在 model.ts。規格 docs/refactor/specs/block-title.md */
import type { AssetImageRef } from '@/core/assets';
import type { FontValue } from '@/core/fonts';
import { FINISH, type FinishId } from './finish';
import { TEXTURES, type TextureId } from './textures';

export const MAX_LAYERS = 12;
export const MAX_TEXT = 24;
export const MAX_FINISH = 5;

export const PLACES = ['main', 'sub', 'small', 'free'] as const;
export type Place = (typeof PLACES)[number];
export const SIDE_MODES = ['same', 'color', 'fade'] as const;
export type SideMode = (typeof SIDE_MODES)[number];
export const SHAPES = ['icon', 'slab', 'image'] as const;
export type ShapeKind = (typeof SHAPES)[number];

export interface FinishDoc {
  id: string;
  kind: FinishId;
  color: string;
  power: number;
  size: number;
}

export interface LayerDoc {
  id: string;
  kind: 'text' | 'shape';
  hidden: boolean;
  text: string;
  /** block＝英數用厚磚體；font＝全部用選的字型 */
  face: 'block' | 'font';
  font: FontValue;
  /** 字型切成幾格高 */
  grid: number;
  /** 加粗幾格 */
  bold: number;
  /** 自己改過的字形：字 → 每一列一個字串 */
  edits: Record<string, string[]>;
  place: Place;
  /** 接在上一段字的右邊 */
  join: boolean;
  /** 字與字的距離、空白多寬（字高的 %） */
  gap: number;
  space: number;
  shape: ShapeKind;
  icon: string;
  image: AssetImageRef | null;
  /** 圖片切成幾格 */
  res: number;
  /** 板子的寬與高（字高的 %） */
  slabW: number;
  slabH: number;
  /** 圖示、圖片用自己的顏色（關掉就用材質） */
  own: boolean;
  tex: TextureId;
  /** 亮、中、暗、點綴 */
  colors: [string, string, string, string];
  pattern: AssetImageRef | null;
  seed: number;
  hue: number;
  sat: number;
  bright: number;
  contrast: number;
  finish: FinishDoc[];
  side: SideMode;
  sideColor: string;
  /** 側面多暗 */
  shade: number;
  outline: number;
  outlineColor: string;
  depth: number;
  arcTop: number;
  arcBottom: number;
  bow: number;
  /** 拉高時只拉直的筆畫 */
  keep: boolean;
  fan: number;
  wrap: number;
  ribbon: number;
  jitter: number;
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  size: number;
}

export const ASPECTS = ['fit', '1:1', '16:9', '4:3', '3:1', '9:16'] as const;
export type Aspect = (typeof ASPECTS)[number];
export const MOVES = ['shine', 'swing', 'float', 'drop', 'slam', 'spin'] as const;
export type Move = (typeof MOVES)[number];

export interface TitleDoc {
  name: string;
  layers: LayerDoc[];
  cam: { pitch: number; yaw: number; roll: number; tilt: number; fov: number };
  aspect: Aspect;
  pad: number;
  back: boolean;
  backColor: string;
  /** 整個標題外面再一圈（標題寬的 0.1%） */
  ring: number;
  ringColor: string;
  glow: number;
  glowColor: string;
  shadow: number;
  move: Move;
  seconds: number;
}

/** 本站附帶的像素字型：不用連網，切出來最像積木 */
export const FONT: FontValue = { source: 'upload', family: 'Cubic 11', weight: 400 };

let count = 0;
export const newId = (prefix: string): string =>
  `${prefix}${Date.now().toString(36)}${(count++).toString(36)}`;
export const newSeed = (): number => 1 + Math.floor(Math.random() * 9999);

export const finishFrom = (kind: FinishId, seed: Partial<FinishDoc> = {}): FinishDoc => {
  const { color, power, size } = FINISH[kind];
  return { id: newId('f'), kind, color, power, size, ...seed };
};

/** 換材質：顏色、描邊、光澤一起換成這種材質適合的 */
export function setTexture(l: LayerDoc, id: TextureId): void {
  const t = TEXTURES[id];
  l.tex = id;
  l.colors = [...t.colors];
  l.outlineColor = t.outline;
  l.finish = (t.finish ?? []).map((k) => finishFrom(k));
  Object.assign(l, { hue: 0, sat: 100, bright: 100, contrast: 100 });
}

export type LayerSeed = Partial<Omit<LayerDoc, 'finish'>> & {
  /** 光澤：種類，或種類加上顏色等 */
  finish?: readonly (FinishId | (Partial<FinishDoc> & { kind: FinishId }))[];
};
export function layerFrom({ finish, ...rest }: LayerSeed = {}): LayerDoc {
  const l: LayerDoc = {
    id: newId('l'),
    kind: 'text',
    hidden: false,
    text: '',
    face: 'block',
    font: FONT,
    grid: 28,
    bold: 2,
    edits: {},
    place: rest.kind === 'shape' ? 'free' : 'main',
    join: false,
    gap: 5,
    space: 40,
    shape: 'icon',
    icon: 'heart',
    image: null,
    res: 32,
    slabW: 300,
    slabH: 60,
    own: true,
    tex: 'stone',
    colors: ['#ffffff', '#ffffff', '#ffffff', '#ffffff'],
    pattern: null,
    seed: 7,
    hue: 0,
    sat: 100,
    bright: 100,
    contrast: 100,
    finish: [],
    side: 'same',
    sideColor: '#3a3330',
    shade: 60,
    outline: 5,
    outlineColor: '#000000',
    depth: rest.place === 'small' ? 25 : 50,
    arcTop: 0,
    arcBottom: 0,
    bow: 0,
    keep: true,
    fan: 0,
    wrap: 0,
    ribbon: 0,
    jitter: 0,
    x: 0,
    y: 0,
    z: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    size: 100,
  };
  setTexture(l, rest.tex ?? 'stone');
  Object.assign(l, rest);
  if (finish)
    l.finish = finish.map((v) => (typeof v === 'string' ? finishFrom(v) : finishFrom(v.kind, v)));
  return l;
}

export const CAMERAS = {
  hero: { name: '經典仰視', pitch: 28, yaw: 0, roll: 0, tilt: 6, fov: 45 },
  low: { name: '輕輕仰視', pitch: 14, yaw: 0, roll: 0, tilt: 0, fov: 40 },
  front: { name: '正面', pitch: 0, yaw: 0, roll: 0, tilt: 0, fov: 1 },
  top: { name: '俯視', pitch: -26, yaw: 0, roll: 0, tilt: -4, fov: 40 },
  left: { name: '從左邊看', pitch: 16, yaw: -28, roll: -3, tilt: 0, fov: 40 },
  right: { name: '從右邊看', pitch: 16, yaw: 28, roll: 3, tilt: 0, fov: 40 },
} as const;
export type CameraId = keyof typeof CAMERAS;
export const cameraOf = (id: CameraId): TitleDoc['cam'] => {
  const { pitch, yaw, roll, tilt, fov } = CAMERAS[id];
  return { pitch, yaw, roll, tilt, fov };
};

export const baseDoc = (): TitleDoc => ({
  name: '',
  layers: [],
  cam: cameraOf('hero'),
  aspect: 'fit',
  pad: 4,
  back: false,
  backColor: '#1d2430',
  ring: 0,
  ringColor: '#ffffff',
  glow: 0,
  glowColor: '#7fd4ff',
  shadow: 0,
  move: 'shine',
  seconds: 3,
});
