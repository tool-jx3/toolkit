/** 方塊立體標題的存檔：讀回來的資料整理成可以用的。規格 docs/refactor/specs/block-title.md */
import { createAssetStore } from '@/core/assets';
import type { FontValue } from '@/core/fonts';
import { isIcon } from '@/core/pixelicon/catalog';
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
import {
  ASPECTS,
  baseDoc,
  finishFrom,
  type LayerDoc,
  layerFrom,
  MAX_FINISH,
  MAX_LAYERS,
  MAX_TEXT,
  MOVES,
  PLACES,
  SHAPES,
  SIDE_MODES,
  type TitleDoc,
} from './doc';
import { FINISH_IDS } from './finish';
import { SAMPLES } from './samples';
import { TEXTURE_IDS } from './textures';

export * from './doc';
export const TOOL_ID = 'block-title';
export const initialDoc = (): TitleDoc => normalizeDoc(SAMPLES[0]?.data());

/** 數字欄位的範圍；欄位（App）與讀檔用同一份 */
export const RANGE = {
  grid: [8, 40],
  bold: [0, 3],
  gap: [-10, 60],
  space: [10, 150],
  res: [8, 64],
  slabW: [10, 1200],
  slabH: [10, 600],
  hue: [-180, 180],
  sat: [0, 200],
  bright: [30, 200],
  contrast: [30, 200],
  shade: [0, 100],
  outline: [0, 25],
  depth: [2, 400],
  arcTop: [-100, 200],
  arcBottom: [-100, 200],
  bow: [-150, 150],
  fan: [-100, 100],
  wrap: [-100, 100],
  ribbon: [-100, 100],
  jitter: [0, 100],
  x: [-300, 300],
  y: [-300, 300],
  z: [-300, 300],
  rx: [-180, 180],
  ry: [-180, 180],
  rz: [-180, 180],
  size: [10, 400],
} as const satisfies Partial<Record<keyof LayerDoc, readonly [number, number]>>;
export type NumberKey = keyof typeof RANGE;

const fontOf = (raw: unknown, base: FontValue): FontValue => {
  const f = asRecord(raw);
  return typeof f.family === 'string' && typeof f.source === 'string'
    ? ({ ...base, ...f } as FontValue)
    : base;
};
export const EDIT_MAX = 40;
const editsOf = (raw: unknown): LayerDoc['edits'] => {
  const out: LayerDoc['edits'] = {};
  for (const [c, rows] of Object.entries(asRecord(raw)).slice(0, MAX_TEXT * 2)) {
    const list = asArray(rows)
      .slice(0, EDIT_MAX)
      .filter((r): r is string => typeof r === 'string' && /^[#.]+$/.test(r))
      .map((r) => r.slice(0, EDIT_MAX));
    if ([...c].length === 1 && list.some((r) => r.includes('#'))) out[c] = list;
  }
  return out;
};
export function normalizeLayer(raw: unknown, seen: Set<string>): LayerDoc {
  const r = asRecord(raw);
  const kind = asOneOf(r.kind, ['text', 'shape'] as const, 'text');
  const place = asOneOf(r.place, PLACES, kind === 'shape' ? 'free' : 'main');
  const b = layerFrom({ kind, place, tex: asOneOf(r.tex, TEXTURE_IDS, 'stone') });
  const l = { ...b };
  for (const [k, [min, max]] of Object.entries(RANGE) as [NumberKey, readonly [number, number]][])
    l[k] = asNumber(r[k], b[k], min, max);
  let id = asText(r.id, '', 40);
  for (let n = 1; !id || seen.has(id); n++) id = `l${n}`;
  seen.add(id);
  const icon = asText(r.icon, 'heart', 40);
  const colors = asArray(r.colors);
  return {
    ...l,
    id,
    hidden: asBool(r.hidden, false),
    text: [...asText(r.text, '', MAX_TEXT * 2).replace(/\s/g, ' ')].slice(0, MAX_TEXT).join(''),
    face: asOneOf(r.face, ['block', 'font'] as const, 'block'),
    font: fontOf(r.font, b.font),
    grid: Math.round(l.grid),
    bold: Math.round(l.bold),
    edits: editsOf(r.edits),
    join: asBool(r.join, false),
    shape: asOneOf(r.shape, SHAPES, 'icon'),
    icon: isIcon(icon) ? icon : 'heart',
    image: asImageRef(r.image),
    res: Math.round(l.res),
    own: asBool(r.own, true),
    colors: b.colors.map((c, i) => asHex(colors[i], c)) as LayerDoc['colors'],
    pattern: asImageRef(r.pattern),
    seed: asInt(r.seed, 7, 1, 99999),
    finish: Array.isArray(r.finish)
      ? r.finish.slice(0, MAX_FINISH).map((v, i) => {
          const f = asRecord(v);
          const base = finishFrom(asOneOf(f.kind, FINISH_IDS, 'shine'));
          return {
            id: asText(f.id, `f${i}`, 40),
            kind: base.kind,
            color: asHex(f.color, base.color),
            power: asNumber(f.power, base.power, 0, 100),
            size: asNumber(f.size, base.size, 1, 10),
          };
        })
      : b.finish,
    side: asOneOf(r.side, SIDE_MODES, 'same'),
    sideColor: asHex(r.sideColor, b.sideColor),
    outlineColor: asHex(r.outlineColor, b.outlineColor),
    keep: asBool(r.keep, true),
  };
}
export function normalizeDoc(raw: unknown): TitleDoc {
  const r = asRecord(raw);
  const b = baseDoc();
  const seen = new Set<string>();
  const cam = asRecord(r.cam);
  const layers = asArray(r.layers)
    .slice(0, MAX_LAYERS)
    .map((v) => normalizeLayer(v, seen));
  if (!layers.length) layers.push(layerFrom({ id: 'l1', text: 'TITLE' }));
  return {
    name: asText(r.name, '', 40),
    layers,
    cam: {
      pitch: asNumber(cam.pitch, b.cam.pitch, -80, 80),
      yaw: asNumber(cam.yaw, 0, -180, 180),
      roll: asNumber(cam.roll, 0, -90, 90),
      tilt: asNumber(cam.tilt, 0, -25, 25),
      fov: asNumber(cam.fov, b.cam.fov, 1, 100),
    },
    aspect: asOneOf(r.aspect, ASPECTS, 'fit'),
    pad: asNumber(r.pad, b.pad, 0, 40),
    back: asBool(r.back, false),
    backColor: asHex(r.backColor, b.backColor),
    ring: asNumber(r.ring, 0, 0, 30),
    ringColor: asHex(r.ringColor, b.ringColor),
    glow: asNumber(r.glow, 0, 0, 100),
    glowColor: asHex(r.glowColor, b.glowColor),
    shadow: asNumber(r.shadow, 0, 0, 100),
    move: asOneOf(r.move, MOVES, 'shine'),
    seconds: asNumber(r.seconds, 3, 1, 10),
  };
}

export const tool = createDocTool<TitleDoc>({
  id: TOOL_ID,
  initial: initialDoc,
  normalize: normalizeDoc,
});
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: TitleDoc): string[] =>
  d.layers.flatMap((l) => [l.image, l.pattern].flatMap((v) => (v ? [v.id] : [])));
