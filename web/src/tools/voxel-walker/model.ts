/** 會轉身的像素小人的文件（規格第 2 節）。 */
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import {
  BACKS,
  BOTTOMS,
  BUILDS,
  COLOR_KEYS,
  type Colors,
  EARS,
  FACES,
  HAIRS,
  HATS,
  HOLDS,
  type Look,
  TOPS,
} from './look';
import { ACTIONS, type Action } from './rig';

export const TOOL_ID = 'voxel-walker';
export const MAX_CHARS = 6;
export interface Char {
  id: string;
  name: string;
  look: Look;
  action: Action;
}
export const FORMS = ['row', 'ring', 'vee'] as const;
export type Form = (typeof FORMS)[number];
export const TURNS = ['still', 'sway', 'spin'] as const;
export type Turn = (typeof TURNS)[number];
export const SHEETS = ['dirs', 'maker', 'single'] as const;
export const SHEET_DIRS = [4, 8, 16] as const;
export type Sheet = (typeof SHEETS)[number];

export interface WalkerDoc {
  title: string;
  chars: Char[];
  form: Form;
  gap: number;
  /** 朝哪裡（度；0 面對你，90 往畫面右邊） */
  heading: number;
  turn: Turn;
  /** 轉一圈（或繞一圈）用幾輪 */
  loops: number;
  /** 從多高看（度） */
  tilt: number;
  speed: number;
  /** 一顆方塊幾個像素 */
  grain: number;
  edge: boolean;
  edgeColor: string;
  inner: boolean;
  shadow: number;
  backdrop: boolean;
  back: string;
  sheet: Sheet;
  sheetDirs: number;
  sheetFrames: number;
  sheetZoom: number;
}

export const COLORS: Colors = {
  skin: '#f4cfae',
  hair: '#6b4028',
  eye: '#2b2a33',
  top: '#3f6fb0',
  trim: '#f0c04c',
  bottom: '#565d70',
  shoe: '#7a4a2c',
  hat: '#b03a3a',
  back: '#b03a3a',
  item: '#5ac8e8',
};
export const LOOK: Look = {
  build: 'normal',
  hair: 'spiky',
  hat: 'none',
  ears: 'none',
  face: 'dot',
  top: 'leather',
  bottom: 'pants',
  back: 'cape',
  right: 'sword',
  left: 'shield',
  colors: COLORS,
};
export const initialDoc = (): WalkerDoc => ({
  title: '',
  chars: [{ id: 'c1', name: '勇者', look: { ...LOOK, colors: { ...COLORS } }, action: 'walk' }],
  form: 'row',
  gap: 24,
  heading: 30,
  turn: 'spin',
  loops: 4,
  tilt: 28,
  speed: 100,
  grain: 4,
  edge: true,
  edgeColor: '#1b1722',
  inner: true,
  shadow: 45,
  backdrop: false,
  back: '#dfe7ec',
  sheet: 'dirs',
  sheetDirs: 8,
  sheetFrames: 8,
  sheetZoom: 1,
});

export function lookOf(raw: unknown): Look {
  const r = asRecord(raw);
  const c = asRecord(r.colors);
  return {
    build: asOneOf(r.build, BUILDS, LOOK.build),
    hair: asOneOf(r.hair, HAIRS, 'short'),
    hat: asOneOf(r.hat, HATS, 'none'),
    ears: asOneOf(r.ears, EARS, 'none'),
    face: asOneOf(r.face, FACES, 'dot'),
    top: asOneOf(r.top, TOPS, 'tee'),
    bottom: asOneOf(r.bottom, BOTTOMS, 'pants'),
    back: asOneOf(r.back, BACKS, 'none'),
    right: asOneOf(r.right, HOLDS, 'none'),
    left: asOneOf(r.left, HOLDS, 'none'),
    colors: Object.fromEntries(
      COLOR_KEYS.map((k) => [k, asHex(c[k], COLORS[k])]),
    ) as unknown as Colors,
  };
}
export function normalizeDoc(raw: unknown): WalkerDoc {
  const r = asRecord(raw);
  const d = initialDoc();
  const num = (key: keyof WalkerDoc, min: number, max: number) =>
    asNumber(r[key], d[key] as number, min, max);
  const seen = new Set<string>();
  const chars = asArray(r.chars)
    .slice(0, MAX_CHARS)
    .map((v, i): Char => {
      const t = asRecord(v);
      let id = asText(t.id, '', 40);
      while (!id || seen.has(id)) id = `c${i}-${seen.size}`;
      seen.add(id);
      return {
        id,
        name: asText(t.name, '', 20),
        look: lookOf(t.look),
        action: asOneOf(t.action, ACTIONS, 'walk'),
      };
    });
  return {
    title: asText(r.title, d.title, 40),
    chars: chars.length ? chars : d.chars,
    form: asOneOf(r.form, FORMS, d.form),
    gap: num('gap', 14, 50),
    heading: num('heading', 0, 360),
    turn: asOneOf(r.turn, TURNS, d.turn),
    loops: asInt(r.loops, d.loops, 1, 12),
    tilt: num('tilt', 0, 80),
    speed: num('speed', 40, 220),
    grain: asInt(r.grain, d.grain, 1, 8),
    edge: asBool(r.edge, d.edge),
    edgeColor: asHex(r.edgeColor, d.edgeColor),
    inner: asBool(r.inner, d.inner),
    shadow: num('shadow', 0, 100),
    backdrop: asBool(r.backdrop, d.backdrop),
    back: asHex(r.back, d.back),
    sheet: asOneOf(r.sheet, SHEETS, d.sheet),
    sheetDirs: SHEET_DIRS.find((n) => n === r.sheetDirs) ?? d.sheetDirs,
    sheetFrames: asInt(r.sheetFrames, d.sheetFrames, 1, 16),
    sheetZoom: asInt(r.sheetZoom, d.sheetZoom, 1, 8),
  };
}
export const tool = createDocTool<WalkerDoc>({
  id: TOOL_ID,
  initial: initialDoc,
  normalize: normalizeDoc,
});
