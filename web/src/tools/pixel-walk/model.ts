/** 像素角色動畫的文件（規格第 2 節） */
import { type AssetImageRef, createAssetStore } from '@/core/assets';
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
import { asImageRef } from '@/ui/DocImage';
import * as P from './parts';
import { COLORS, LOOK, SAMPLES } from './presets';

export const TOOL_ID = 'pixel-walk';
export const MAX_CHARS = 8;
export const assets = createAssetStore(TOOL_ID);

/** 自己的連續圖：一張圖切成幾格，用其中一列 */
export interface OwnSheet {
  walk: AssetImageRef | null;
  idle: AssetImageRef | null;
  cols: number;
  rows: number;
  /** 用第幾列（從 1 開始） */
  row: number;
  /** 圖裡的人朝哪裡 */
  faces: Facing;
}
export type Facing = 'right' | 'left';
export interface Char {
  id: string;
  name: string;
  action: P.ActionId;
  look: P.Look;
  /** 有的時候不用零件，用自己的圖 */
  own: OwnSheet | null;
}
export const FRAMES = [4, 6, 8] as const;
export const RIMS = ['black', 'soft', 'none'] as const;
export type RimId = (typeof RIMS)[number];
export const CELLS = ['auto', '64', '80', '112'] as const;
export type CellId = (typeof CELLS)[number];
export const SHEETS = ['both', 'one', 'all', 'allBoth'] as const;
export type SheetId = (typeof SHEETS)[number];
export const STROLLS = ['wander', 'cross', 'follow', 'stay'] as const;
export type StrollId = (typeof STROLLS)[number];
/** 走來走去的時候，中間會做的事 */
export const ACTS = P.ACTIONS.filter((a) => a !== 'walk' && a !== 'idle');

export interface WalkDoc {
  title: string;
  chars: Char[];
  /** 一輪幾格 */
  frames: number;
  /** 速度 % */
  speed: number;
  facing: Facing;
  fx: boolean;
  /** 動畫裡放全部的人 */
  together: boolean;
  rim: RimId;
  edge: number;
  edgeColor: string;
  cell: CellId;
  /** 一點畫成幾個像素 */
  zoom: number;
  backdrop: boolean;
  back: string;
  sheet: SheetId;
  sheetZoom: number;
  sheetActions: P.ActionId[];
  stroll: {
    mode: StrollId;
    zoom: number;
    speed: number;
    acts: P.ActionId[];
    /** 腳下離底邊多高（畫面高度的 %） */
    ground: number;
    names: boolean;
    shadow: boolean;
    backdrop: boolean;
    back: string;
  };
}
export function ownSheet(): OwnSheet {
  return { walk: null, idle: null, cols: 4, rows: 2, row: 1, faces: 'right' };
}
const fromSample = (i: number, id: string): Char => {
  const s = SAMPLES[i]!;
  return { id, name: s.name, action: 'walk', look: structuredClone(s.look), own: null };
};
export const initialDoc = (): WalkDoc => ({
  title: '',
  chars: [fromSample(0, 'c1')],
  frames: 6,
  speed: 100,
  facing: 'right',
  fx: true,
  together: false,
  rim: 'black',
  edge: 0,
  edgeColor: '#ffffff',
  cell: 'auto',
  zoom: 6,
  backdrop: false,
  back: '#dfe7ec',
  sheet: 'both',
  sheetZoom: 1,
  sheetActions: ['walk', 'idle', 'run', 'jump', 'attack', 'hurt', 'down'],
  stroll: {
    mode: 'wander',
    zoom: 3,
    speed: 100,
    acts: ['jump', 'wave', 'sit'],
    ground: 6,
    names: false,
    shadow: true,
    backdrop: false,
    back: '#dfe7ec',
  },
});

export function normalizeLook(raw: unknown): P.Look {
  const r = asRecord(raw);
  const c = asRecord(r.colors);
  return {
    height: asOneOf(r.height, P.HEIGHTS, 'normal'),
    bangs: asOneOf(r.bangs, P.BANGS, LOOK.bangs),
    hair: asOneOf(r.hair, P.BACK_HAIRS, LOOK.hair),
    ahoge: asBool(r.ahoge, false),
    tips: asOneOf(r.tips, P.HAIR_TIPS, 'none'),
    eyes: asOneOf(r.eyes, P.EYES, 'round'),
    mouth: asOneOf(r.mouth, P.MOUTHS, 'small'),
    extra: asOneOf(r.extra, P.FACE_EXTRAS, 'none'),
    ears: asOneOf(r.ears, P.EARS, 'none'),
    hat: asOneOf(r.hat, P.HATS, 'none'),
    top: asOneOf(r.top, P.TOPS, LOOK.top),
    bottom: asOneOf(r.bottom, P.BOTTOMS, LOOK.bottom),
    legs: asOneOf(r.legs, P.LEGS, LOOK.legs),
    back: asOneOf(r.back, P.BACKS, 'none'),
    tail: asOneOf(r.tail, P.TAILS, 'none'),
    item: asOneOf(r.item, P.ITEMS, 'none'),
    off: asOneOf(r.off, P.OFFHANDS, 'none'),
    colors: Object.fromEntries(
      P.COLOR_KEYS.map((k) => [k, asHex(c[k], COLORS[k])]),
    ) as unknown as P.Colors,
  };
}
function normalizeOwn(raw: unknown): OwnSheet | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = asRecord(raw);
  const rows = asInt(r.rows, 2, 1, 16);
  return {
    walk: asImageRef(r.walk),
    idle: asImageRef(r.idle),
    cols: asInt(r.cols, 4, 1, 16),
    rows,
    row: asInt(r.row, 1, 1, rows),
    faces: asOneOf(r.faces, ['right', 'left'] as const, 'right'),
  };
}
/** 照固定的順序、不重複 */
const actionList = (raw: unknown, from: readonly P.ActionId[], other: P.ActionId[]) =>
  Array.isArray(raw) ? from.filter((a) => raw.includes(a)) : other;

export function normalize(raw: unknown): WalkDoc {
  const r = asRecord(raw);
  const d = initialDoc();
  const s = asRecord(r.stroll);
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
        action: asOneOf(t.action, P.ACTIONS, 'walk'),
        look: normalizeLook(t.look),
        own: normalizeOwn(t.own),
      };
    });
  const sheetActions = actionList(r.sheetActions, P.ACTIONS, d.sheetActions);
  return {
    title: asText(r.title, d.title, 40),
    chars: chars.length ? chars : d.chars,
    frames: FRAMES.find((n) => n === r.frames) ?? d.frames,
    speed: asNumber(r.speed, d.speed, 25, 250),
    facing: asOneOf(r.facing, ['right', 'left'] as const, d.facing),
    fx: asBool(r.fx, d.fx),
    together: asBool(r.together, d.together),
    rim: asOneOf(r.rim, RIMS, d.rim),
    edge: asInt(r.edge, d.edge, 0, 2),
    edgeColor: asHex(r.edgeColor, d.edgeColor),
    cell: asOneOf(r.cell, CELLS, d.cell),
    zoom: asInt(r.zoom, d.zoom, 1, 12),
    backdrop: asBool(r.backdrop, d.backdrop),
    back: asHex(r.back, d.back),
    sheet: asOneOf(r.sheet, SHEETS, d.sheet),
    sheetZoom: asInt(r.sheetZoom, d.sheetZoom, 1, 8),
    sheetActions: sheetActions.length ? sheetActions : ['walk'],
    stroll: {
      mode: asOneOf(s.mode, STROLLS, d.stroll.mode),
      zoom: asInt(s.zoom, d.stroll.zoom, 1, 8),
      speed: asNumber(s.speed, d.stroll.speed, 25, 300),
      acts: actionList(s.acts, ACTS, d.stroll.acts),
      ground: asNumber(s.ground, d.stroll.ground, 0, 80),
      names: asBool(s.names, d.stroll.names),
      shadow: asBool(s.shadow, d.stroll.shadow),
      backdrop: asBool(s.backdrop, d.stroll.backdrop),
      back: asHex(s.back, d.stroll.back),
    },
  };
}
export const tool = createDocTool<WalkDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const imageIds = (d: WalkDoc): (string | null | undefined)[] =>
  d.chars.flatMap((c) => [c.own?.walk?.id, c.own?.idle?.id]);
