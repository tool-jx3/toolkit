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
import type { RingLabel } from './art';
import { BAND_IDS } from './bands';
import {
  FONTS,
  GROUNDS,
  keysOf,
  LABELS,
  ORNAMENTS,
  type OrnamentId,
  PRESETS,
  type RingLook,
  SPREADS,
} from './looks';
import { MATTES, type Matte } from './opening';

export const TOOL_ID = 'icon-ring';
export const MAX_FACES = 12;
export const SIZES = [400, 512, 1024, 2048] as const;

/** 擺在哪裡：x、y 是離中心多遠（邊長的 %），zoom 100 是剛好蓋滿（頭像）或整張放得下（外框） */
export interface Place {
  x: number;
  y: number;
  zoom: number;
  angle: number;
  flip: boolean;
}
export const LIMIT = { move: 100, zoomMin: 10, zoomMax: 800 } as const;
export const home = (): Place => ({ x: 0, y: 0, zoom: 100, angle: 0, flip: false });
export interface Face {
  id: string;
  image: AssetImageRef;
  place: Place;
}
export interface IconRingDoc extends RingLook, RingLabel {
  name: string;
  faces: Face[];
  /** 正在調的那一張 */
  face: string;
  /** made：站內的外框；own：自己放的圖 */
  source: 'made' | 'own';
  own: AssetImageRef | null;
  matte: Matte;
  ring: Place;
  /** 自動照外框的洞裁頭像 */
  autoMask: boolean;
  mask: number;
  /** 去背的頭像後面墊的顏色 */
  hasBack: boolean;
  back: string;
  shape: 'round' | 'square';
  size: number;
  seed: number;
}

export const initialDoc = (): IconRingDoc => ({
  name: '頭像',
  faces: [],
  face: '',
  source: 'made',
  own: null,
  matte: 'normal',
  ring: home(),
  autoMask: true,
  mask: 100,
  hasBack: false,
  back: '#dfe5ee',
  shape: 'round',
  size: 1024,
  seed: 1,
  ...PRESETS[0]!.look,
  label: 'none',
  labelText: '',
  labelFont: 'sans',
  labelSize: 60,
});

const asPlace = (raw: unknown): Place => {
  const p = asRecord(raw);
  const far = (v: unknown) => Math.round(asNumber(v, 0, -LIMIT.move, LIMIT.move) * 100) / 100;
  return {
    x: far(p.x),
    y: far(p.y),
    zoom: asInt(p.zoom, 100, LIMIT.zoomMin, LIMIT.zoomMax),
    angle: asInt(p.angle, 0, -180, 180),
    flip: asBool(p.flip, false),
  };
};
const ORNAMENT_IDS: readonly OrnamentId[] = ['none', ...ORNAMENTS];
export function normalize(raw: unknown): IconRingDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const orn = (v: unknown, or: OrnamentId) => asOneOf(v, ORNAMENT_IDS, or);
  const seen = new Set<string>();
  const faces = asArray(d.faces)
    .map((v): Face | null => {
      const r = asRecord(v);
      const image = asImageRef(r.image);
      const id = asText(r.id, '', 40);
      if (!image || !id || seen.has(id)) return null;
      seen.add(id);
      return { id, image, place: asPlace(r.place) };
    })
    .filter((v) => v !== null)
    .slice(0, MAX_FACES);
  return {
    name: asText(d.name, f.name, 30),
    faces,
    face: faces.find((v) => v.id === d.face)?.id ?? faces[0]?.id ?? '',
    source: asOneOf(d.source, ['made', 'own'] as const, f.source),
    own: asImageRef(d.own),
    matte: asOneOf(d.matte, keysOf(MATTES), f.matte),
    ring: asPlace(d.ring),
    autoMask: asBool(d.autoMask, f.autoMask),
    mask: asInt(d.mask, f.mask, 10, 100),
    hasBack: asBool(d.hasBack, f.hasBack),
    back: asHex(d.back, f.back),
    shape: asOneOf(d.shape, ['round', 'square'] as const, f.shape),
    size: SIZES.find((v) => v === d.size) ?? f.size,
    seed: asInt(d.seed, 1, 1, 99999),
    main: asHex(d.main, f.main),
    sub: asHex(d.sub, f.sub),
    accent: asHex(d.accent, f.accent),
    leaf: asHex(d.leaf, f.leaf),
    groundColor: asHex(d.groundColor, f.groundColor),
    ground: asOneOf(d.ground, keysOf(GROUNDS), f.ground),
    band: asOneOf(d.band, BAND_IDS, f.band),
    width: asInt(d.width, f.width, 20, 170),
    inset: asInt(d.inset, f.inset, 0, 120),
    spread: asOneOf(d.spread, keysOf(SPREADS), f.spread),
    one: orn(d.one, f.one),
    two: orn(d.two, f.two),
    ornSize: asInt(d.ornSize, f.ornSize, 50, 260),
    leaves: asBool(d.leaves, f.leaves),
    turn: asInt(d.turn, f.turn, -180, 180),
    drift: orn(d.drift, f.drift),
    driftCount: asInt(d.driftCount, f.driftCount, 1, 24),
    glitter: asInt(d.glitter, f.glitter, 0, 100),
    label: asOneOf(d.label, keysOf(LABELS), f.label),
    labelText: asText(d.labelText, f.labelText, 24),
    labelFont: asOneOf(d.labelFont, keysOf(FONTS), f.labelFont),
    labelSize: asInt(d.labelSize, f.labelSize, 30, 90),
  };
}

export const tool = createDocTool<IconRingDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: IconRingDoc) => [...d.faces.map((f) => f.image.id), d.own?.id];
export const currentFace = (d: IconRingDoc): Face | undefined =>
  d.faces.find((f) => f.id === d.face) ?? d.faces[0];

/** 加頭像；第一次放的直接選起來 */
export function addFaces(d: IconRingDoc, images: readonly AssetImageRef[]): void {
  let n = Math.max(0, ...d.faces.map((f) => Number(f.id.slice(1)) || 0));
  const added = images
    .slice(0, MAX_FACES - d.faces.length)
    .map((image): Face => ({ id: `f${++n}`, image, place: home() }));
  d.faces.push(...added);
  if (added[0]) d.face = added[0].id;
}
export function removeFace(d: IconRingDoc, id: string): void {
  const i = d.faces.findIndex((f) => f.id === id);
  if (i < 0) return;
  d.faces.splice(i, 1);
  if (d.face === id) d.face = (d.faces[i] ?? d.faces[i - 1])?.id ?? '';
}

export type Layer = 'face' | 'ring';
export const placeOf = (d: IconRingDoc, layer: Layer): Place | undefined =>
  layer === 'ring' ? d.ring : currentFace(d)?.place;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const cent = (v: number) => Math.round(clamp(v, -LIMIT.move, LIMIT.move) * 100) / 100;
export function moveTo(p: Place, x: number, y: number): void {
  p.x = cent(x);
  p.y = cent(y);
}
/** 縮放時讓 (px, py) 底下的東西留在原地（邊長的 %，從中心算） */
export function zoomAround(p: Place, from: Place, zoom: number, px: number, py: number): void {
  p.zoom = Math.round(clamp(zoom, LIMIT.zoomMin, LIMIT.zoomMax));
  const k = p.zoom / from.zoom;
  moveTo(p, px - (px - from.x) * k, py - (py - from.y) * k);
}
