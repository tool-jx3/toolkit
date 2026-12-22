/**
 * 作業的資料與整理（規格第 2、3 節）。存在瀏覽器與專案檔裡的都是這個形狀；讀回來時一律經過 normalizeDoc。
 */
import type { FontValue } from '@/core/fonts';
import { DRAW_SIZES, type Drawing, type DrawSize, digitsFor, emptyDrawing } from './drawing';
import { GLYPHS } from './glyphs';
import type { Cut, Fit } from './mask';
import type { BaseShape, Favour } from './solid';
import { FACE_IDS, type FaceId, type Pose, tidyPose } from './views';

export const TOOL_ID = 'three-view';
export const DATA_VERSION = 1;

export type SourceKind = 'text' | 'glyph' | 'image' | 'draw';
export const SOURCE_KINDS: readonly SourceKind[] = ['text', 'glyph', 'image', 'draw'];

export interface FaceSource {
  /** 這一面有沒有用 */
  on: boolean;
  kind: SourceKind;
  text: string;
  /** 直排（一字一列） */
  stacked: boolean;
  font: FontValue;
  glyph: string;
  /** 資產庫的 id；沒有放圖時空字串 */
  image: string;
  imageName: string;
  cut: Cut;
  drawing: Drawing;
  fit: Fit;
  /** 加粗：邊長的百分比 */
  bold: number;
  /** 給 GM 看的備註（不放進玩家的 HTML） */
  note: string;
}

export const FINISHES = ['matte', 'gloss', 'metal', 'stone', 'wood', 'glow'] as const;
export type Finish = (typeof FINISHES)[number];

export interface Look {
  /** 三個方向各自的顏色；split 關掉時都用 front */
  split: boolean;
  colors: Record<FaceId, string>;
  baseColor: string;
  finish: Finish;
  smooth: boolean;
  /** 光從哪裡來（面對畫面：右、下為正，單位圓） */
  light: { x: number; y: number };
  /** 明暗的強度 0～100 */
  shade: number;
  backdrop: 'clear' | 'color' | 'desk';
  backdropColor: string;
}

export type MotionKind = 'spin' | 'sway' | 'tour';
export const MOTION_KINDS: readonly MotionKind[] = ['spin', 'sway', 'tour'];

export interface Motion {
  kind: MotionKind;
  seconds: number;
  /** 在答案的角度停一下 */
  hold: boolean;
}

export interface Riddle {
  /** auto：用工具找的角度；own：自己轉到的角度 */
  mode: 'auto' | 'own';
  pose: Pose;
  /** 玩家的 HTML 上方的標題與一句話 */
  title: string;
  lead: string;
  /** 答案（一行一個都算對）；空白時玩家的 HTML 沒有輸入欄 */
  answer: string;
  /** 答對時出現的文字 */
  reveal: string;
  /** 玩家轉到接近答案的角度時吸過去 */
  snap: boolean;
  /** 玩家的 HTML 寫出目前的角度 */
  showAngle: boolean;
}

export interface Doc {
  faces: Record<FaceId, FaceSource>;
  size: number;
  repair: boolean;
  favour: Favour;
  join: boolean;
  base: BaseShape;
  look: Look;
  riddle: Riddle;
  motion: Motion;
  /** 3D 檔最長邊（mm） */
  longest: number;
}

export const LIMIT = {
  size: [16, 128],
  text: 12,
  bold: [0, 12],
  note: 120,
  title: 40,
  lead: 200,
  /** 答案欄；玩家的 HTML 的輸入框也是這麼長，工具寫得進去的玩家一定打得完 */
  answer: 200,
  answers: 5,
  reveal: 600,
  seconds: [2, 20],
  longest: [10, 300],
} as const;

export const DEFAULT_FACE_FONT: FontValue = {
  source: 'google',
  family: 'Noto Sans TC',
  weight: 900,
};

export function newFace(part: Partial<FaceSource> = {}): FaceSource {
  return {
    on: true,
    kind: 'text',
    text: '',
    stacked: false,
    font: { ...DEFAULT_FACE_FONT },
    glyph: 'eye',
    image: '',
    imageName: '',
    cut: { channel: 'alpha', level: 128, invert: false },
    drawing: emptyDrawing(24),
    fit: 'fill',
    bold: 0,
    note: '',
    ...part,
  };
}

export const DEFAULT_LOOK: Look = {
  split: true,
  colors: { front: '#e4b363', side: '#c65b4e', top: '#5f8fa8' },
  baseColor: '#4a4652',
  finish: 'matte',
  smooth: false,
  light: { x: -0.35, y: -0.5 },
  shade: 50,
  backdrop: 'desk',
  backdropColor: '#1d1b22',
};

export function newDoc(part: Partial<Doc> = {}): Doc {
  return {
    faces: {
      front: newFace({ text: '真' }),
      side: newFace({ text: '相' }),
      top: newFace({ kind: 'glyph', glyph: 'eye' }),
    },
    size: 64,
    repair: true,
    favour: 'even',
    join: true,
    base: 'none',
    look: {
      ...DEFAULT_LOOK,
      colors: { ...DEFAULT_LOOK.colors },
      light: { ...DEFAULT_LOOK.light },
    },
    riddle: {
      mode: 'auto',
      pose: { yaw: 45, pitch: 30 },
      title: '',
      lead: '',
      answer: '',
      reveal: '',
      snap: true,
      showAngle: false,
    },
    motion: { kind: 'tour', seconds: 8, hold: true },
    longest: 60,
    ...part,
  };
}

/* ---------- 讀回時的整理 ---------- */

type Loose = Record<string, unknown>;
const record = (v: unknown): Loose =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Loose) : {};
const flag = (v: unknown, or: boolean) => (typeof v === 'boolean' ? v : or);
const among = <T extends string>(v: unknown, list: readonly T[], or: T): T =>
  list.includes(v as T) ? (v as T) : or;
const within = (v: unknown, [lo, hi]: readonly [number, number], or: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or;
const words = (v: unknown, max: number, or = '') =>
  typeof v === 'string' ? [...v].slice(0, max).join('') : or;
const hex = (v: unknown, or: string) =>
  typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : or;

function normalizeFont(v: unknown): FontValue {
  const f = record(v);
  if (typeof f.family !== 'string' || !f.family) return { ...DEFAULT_FACE_FONT };
  return {
    source: among(f.source, ['google', 'local', 'upload'] as const, 'google'),
    family: f.family.slice(0, 120),
    weight: within(f.weight, [100, 900], 900),
  };
}

function normalizeDrawing(v: unknown): Drawing {
  const d = record(v);
  const size = (DRAW_SIZES as readonly unknown[]).includes(d.size) ? (d.size as DrawSize) : 24;
  return typeof d.bits === 'string' &&
    d.bits.length === digitsFor(size) &&
    /^[0-9a-f]+$/.test(d.bits)
    ? { size, bits: d.bits }
    : emptyDrawing(size);
}

function normalizeFace(v: unknown, or: FaceSource): FaceSource {
  const f = record(v);
  const cut = record(f.cut);
  return {
    on: flag(f.on, or.on),
    kind: among(f.kind, SOURCE_KINDS, or.kind),
    text: words(f.text, LIMIT.text, or.text).replace(/[\r\n]/g, ''),
    stacked: flag(f.stacked, false),
    font: normalizeFont(f.font),
    glyph: among(
      f.glyph,
      GLYPHS.map((g) => g.id),
      'eye',
    ),
    image: typeof f.image === 'string' && /^[\w-]{1,80}$/.test(f.image) ? f.image : '',
    imageName: words(f.imageName, 120),
    cut: {
      channel: among(cut.channel, ['alpha', 'tone'] as const, 'alpha'),
      level: Math.round(within(cut.level, [1, 255], 128)),
      invert: flag(cut.invert, false),
    },
    drawing: normalizeDrawing(f.drawing),
    fit: among(f.fit, ['fill', 'contain'] as const, 'fill'),
    bold: within(f.bold, LIMIT.bold, 0),
    note: words(f.note, LIMIT.note),
  };
}

/** 至少要用兩面：少於兩面時把沒開的補開 */
export function keepTwoFaces(faces: Record<FaceId, FaceSource>): void {
  for (const f of FACE_IDS) {
    if (FACE_IDS.filter((k) => faces[k].on).length >= 2) return;
    faces[f].on = true;
  }
}

export function normalizeDoc(raw: unknown): Doc {
  const d = record(raw);
  const blank = newDoc();
  const faces = record(d.faces);
  const look = record(d.look);
  const colors = record(look.colors);
  const light = record(look.light);
  const riddle = record(d.riddle);
  const pose = record(riddle.pose);
  const motion = record(d.motion);
  const out: Doc = {
    faces: {
      front: normalizeFace(faces.front, blank.faces.front),
      side: normalizeFace(faces.side, blank.faces.side),
      top: normalizeFace(faces.top, blank.faces.top),
    },
    size: Math.round(within(d.size, LIMIT.size, blank.size)),
    repair: flag(d.repair, true),
    favour: among(d.favour, ['even', ...FACE_IDS] as const, 'even'),
    join: flag(d.join, true),
    base: among(d.base, ['none', 'square', 'round'] as const, 'none'),
    look: {
      split: flag(look.split, true),
      colors: {
        front: hex(colors.front, DEFAULT_LOOK.colors.front),
        side: hex(colors.side, DEFAULT_LOOK.colors.side),
        top: hex(colors.top, DEFAULT_LOOK.colors.top),
      },
      baseColor: hex(look.baseColor, DEFAULT_LOOK.baseColor),
      finish: among(look.finish, FINISHES, 'matte'),
      smooth: flag(look.smooth, false),
      light: {
        x: within(light.x, [-1, 1], DEFAULT_LOOK.light.x),
        y: within(light.y, [-1, 1], DEFAULT_LOOK.light.y),
      },
      shade: Math.round(within(look.shade, [0, 100], DEFAULT_LOOK.shade)),
      backdrop: among(look.backdrop, ['clear', 'color', 'desk'] as const, 'desk'),
      backdropColor: hex(look.backdropColor, DEFAULT_LOOK.backdropColor),
    },
    riddle: {
      mode: among(riddle.mode, ['auto', 'own'] as const, 'auto'),
      pose: tidyPose({
        yaw: within(pose.yaw, [-720, 720], 45),
        pitch: within(pose.pitch, [-90, 90], 30),
      }),
      title: words(riddle.title, LIMIT.title),
      lead: words(riddle.lead, LIMIT.lead),
      answer: words(riddle.answer, LIMIT.answer),
      reveal: words(riddle.reveal, LIMIT.reveal),
      snap: flag(riddle.snap, true),
      showAngle: flag(riddle.showAngle, false),
    },
    motion: {
      kind: among(motion.kind, MOTION_KINDS, 'tour'),
      seconds: within(motion.seconds, LIMIT.seconds, 8),
      hold: flag(motion.hold, true),
    },
    longest: within(d.longest, LIMIT.longest, 60),
  };
  keepTwoFaces(out.faces);
  return out;
}

export const usedFaces = (d: Pick<Doc, 'faces'>): FaceId[] => FACE_IDS.filter((f) => d.faces[f].on);

export const docImages = (d: Doc): string[] =>
  FACE_IDS.map((f) => d.faces[f].image).filter((id) => !!id);

/** 答案：一行一個，最多 5 個；比對前先整理（全形轉半形、去掉空白、不分大小寫） */
export const tidyAnswer = (text: string): string =>
  text.normalize('NFKC').replace(/\s+/g, '').toLowerCase();

const answersIn = (answer: string): string[] => [
  ...new Set(answer.split(/\r?\n/).map(tidyAnswer).filter(Boolean)),
];

export const answerList = (answer: string): string[] => answersIn(answer).slice(0, LIMIT.answers);

/** 答案欄放不下的：太多個（後面幾個不算）、寫滿了（再多打不進去）；沒有問題時 null */
export function answerTrouble(
  answer: string,
): { kind: 'many'; extra: number } | { kind: 'long' } | null {
  const extra = answersIn(answer).length - LIMIT.answers;
  if (extra > 0) return { kind: 'many', extra };
  return answer.length >= LIMIT.answer ? { kind: 'long' } : null;
}
