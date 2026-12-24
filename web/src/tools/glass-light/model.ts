/** 玻璃光影的存檔：讀回來的資料整理成可以用的。規格 docs/refactor/specs/glass-light.md */
import { createAssetStore } from '@/core/assets';
import type { FontValue } from '@/core/fonts';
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
import { EMBLEM_IDS } from '@/core/vector/emblems';
import { asImageRef } from '@/ui/DocImage';
import {
  ASPECTS,
  baseDoc,
  CAP_COLOR,
  extraStart,
  FONT,
  type GlassDoc,
  INKS,
  LABELS,
  LOOK,
  labelStart,
  MAX_EXTRAS,
  MAX_PROPS,
  MOVES,
  type PropDoc,
  propFrom,
} from './doc';
import type { DrinkLook } from './drinks';
import { EXTRAS } from './extras';
import { CUT_START, CUTS, type GlassLook } from './glasses';
import {
  LAMPS,
  type LampId,
  LIGHTS,
  type LightId,
  STUDIOS,
  type StudioId,
  TABLES,
  type TableId,
} from './rooms';
import { SAMPLES } from './samples';
import { CAPS, SHAPES } from './shapes';

export * from './doc';
export const TOOL_ID = 'glass-light';

export const initialDoc = (): GlassDoc => normalizeDoc(SAMPLES[0].data());

/* ---------- 讀回來 ---------- */

const glassLook = (raw: unknown, base: GlassLook): GlassLook => {
  const r = asRecord(raw);
  return {
    color: asHex(r.color, base.color),
    color2: asHex(r.color2, base.color2),
    mix: asOneOf(r.mix, ['none', 'up', 'cloud'] as const, base.mix),
    depth: asNumber(r.depth, base.depth, 0, 300),
    frost: asNumber(r.frost, base.frost, 0, 100),
    bend: asNumber(r.bend, base.bend, 1.05, 2.5),
    rainbow: asNumber(r.rainbow, base.rainbow, 0, 100),
    film: asNumber(r.film, base.film, 0, 100),
    crackle: asNumber(r.crackle, base.crackle, 0, 100),
    glow: asNumber(r.glow, base.glow, 0, 100),
    stuff: asOneOf(r.stuff, ['glass', 'metal', 'ceramic', 'wood'] as const, base.stuff),
  };
};
const drinkLook = (raw: unknown, b: DrinkLook): DrinkLook => {
  const r = asRecord(raw);
  const n = (k: keyof DrinkLook, max = 100) => asNumber(r[k], b[k] as number, 0, max);
  const c = (k: keyof DrinkLook) => asHex(r[k], b[k] as string);
  return {
    bottom: c('bottom'),
    middle: c('middle'),
    top: c('top'),
    mid: n('mid'),
    soft: n('soft'),
    depth: n('depth', 300),
    cloud: n('cloud'),
    glow: n('glow'),
    fizz: n('fizz'),
    foam: n('foam', 6),
    foamColor: c('foamColor'),
    swirl: n('swirl'),
    glitter: n('glitter'),
    accent: c('accent'),
  };
};
const fontOf = (raw: unknown): FontValue => {
  const f = asRecord(raw);
  return typeof f.family === 'string' && typeof f.source === 'string'
    ? ({ ...FONT, ...f } as FontValue)
    : FONT;
};
const unique = (seen: Set<string>, id: string, prefix: string): string => {
  let v = id;
  for (let n = 1; !v || seen.has(v); n++) v = `${prefix}${n}`;
  seen.add(v);
  return v;
};
const SHAPE_IDS = SHAPES.map((s) => s.id);
const EXTRA_IDS = EXTRAS.map((e) => e.id);

export function normalizeProp(raw: unknown, seen: Set<string>): PropDoc {
  const r = asRecord(raw);
  const shape = asOneOf(r.shape, SHAPE_IDS, 'rocks');
  const b = propFrom({ shape });
  const n = (k: keyof PropDoc, min: number, max: number) =>
    asNumber(r[k], b[k] as number, min, max);
  const cut = asRecord(r.cut);
  const cutKind = asOneOf(cut.kind, CUTS, 'none');
  const cs = CUT_START[cutKind];
  const cap = asRecord(r.cap);
  const capKind = asOneOf(cap.kind, CAPS, 'none');
  const label = asRecord(r.label);
  const ls = labelStart();
  const ids = new Set<string>();
  return {
    id: unique(seen, asText(r.id, '', 40), 'g'),
    name: asText(r.name, b.name, 20),
    shape,
    x: n('x', -40, 40),
    z: n('z', -40, 40),
    turn: n('turn', -180, 180),
    lean: n('lean', -90, 90),
    size: n('size', 40, 200),
    wide: n('wide', 60, 160),
    tall: n('tall', 60, 160),
    wall: n('wall', 40, 300),
    base: n('base', 40, 300),
    glass: glassLook(r.glass, b.glass),
    cut: {
      kind: cutKind,
      count: asInt(cut.count, cs.count, 3, 60),
      deep: asNumber(cut.deep, cs.deep, 0.2, 6),
      dense: asNumber(cut.dense, cs.dense, 5, 100),
      from: asNumber(cut.from, 0, 0, 100),
      to: asNumber(cut.to, 100, 0, 100),
    },
    twist: n('twist', -100, 100),
    cap: { kind: capKind, color: asHex(cap.color, CAP_COLOR[capKind]) },
    gilt: n('gilt', 0, 20),
    giltColor: asHex(r.giltColor, b.giltColor),
    fill: n('fill', 0, 100),
    slope: n('slope', -40, 40),
    drink: drinkLook(r.drink, b.drink),
    extras: asArray(r.extras)
      .slice(0, MAX_EXTRAS)
      .map((v) => {
        const x = asRecord(v);
        const base = extraStart(asOneOf(x.kind, EXTRA_IDS, 'ice'));
        return {
          id: unique(ids, asText(x.id, '', 40), 'x'),
          kind: base.kind,
          count: asInt(x.count, base.count, 1, 24),
          size: asNumber(x.size, 100, 30, 250),
          color: asHex(x.color, base.color),
          color2: asHex(x.color2, base.color2),
        };
      }),
    seed: asInt(r.seed, 7, 1, 99999),
    label: {
      style: asOneOf(label.style, LABELS, 'none'),
      ink: asOneOf(label.ink, INKS, 'paper'),
      title: asText(label.title, ls.title, 24),
      sub: asText(label.sub, '', 40),
      note: asText(label.note, '', 80),
      mark: asOneOf(label.mark, ['', ...EMBLEM_IDS] as const, ''),
      paper: asHex(label.paper, ls.paper),
      color: asHex(label.color, ls.color),
      size: asNumber(label.size, 100, 40, 200),
      up: asNumber(label.up, 0, -100, 100),
      turn: asNumber(label.turn, 0, -180, 180),
      font: fontOf(label.font),
      image: asImageRef(label.image),
    },
  };
}
export function normalizeDoc(raw: unknown): GlassDoc {
  const r = asRecord(raw);
  const b = baseDoc();
  const seen = new Set<string>();
  const props = asArray(r.props)
    .slice(0, MAX_PROPS)
    .map((p) => normalizeProp(p, seen));
  if (!props.length) props.push(propFrom({ id: 'g1', shape: 'rocks', drink: 'whisky' }));
  const table = asRecord(r.table);
  const kind = asOneOf(table.kind, Object.keys(TABLES) as TableId[], b.table.kind);
  const wall = asRecord(r.wall);
  const studio = asRecord(r.studio);
  const sun = asRecord(r.sun);
  const light = asOneOf(sun.kind, Object.keys(LIGHTS) as LightId[], b.sun.kind);
  const cam = asRecord(r.cam);
  const look = asRecord(r.look);
  const num = (o: Record<string, unknown>, k: string, v: number, min: number, max: number) =>
    asNumber(o[k], v, min, max);
  return {
    title: asText(r.title, '', 40),
    props,
    table: {
      kind,
      color: asHex(table.color, TABLES[kind].a),
      color2: asHex(table.color2, TABLES[kind].b),
      gloss: num(table, 'gloss', TABLES[kind].gloss, 0, 100),
      edge: num(table, 'edge', b.table.edge, 8, 80),
    },
    wall: {
      on: asBool(wall.on, false),
      color: asHex(wall.color, b.wall.color),
      far: num(wall, 'far', b.wall.far, 6, 60),
    },
    studio: {
      kind: asOneOf(studio.kind, Object.keys(STUDIOS) as StudioId[], b.studio.kind),
      color: asHex(studio.color, b.studio.color),
      power: num(studio, 'power', 100, 0, 300),
      blur: num(studio, 'blur', 30, 0, 100),
      image: asImageRef(studio.image),
    },
    sun: {
      kind: light,
      az: num(sun, 'az', LIGHTS[light].az, -180, 180),
      alt: num(sun, 'alt', LIGHTS[light].alt, 10, 88),
      power: num(sun, 'power', 100, 0, 300),
      size: num(sun, 'size', LIGHTS[light].size, 0, 100),
      color: asHex(sun.color, LIGHTS[light].color),
      shade: asOneOf(sun.shade, Object.keys(LAMPS) as LampId[], 'none'),
      shadeSize: num(sun, 'shadeSize', 100, 40, 250),
    },
    cam: {
      yaw: num(cam, 'yaw', b.cam.yaw, -180, 180),
      pitch: num(cam, 'pitch', b.cam.pitch, 1, 89),
      dist: num(cam, 'dist', b.cam.dist, 8, 400),
      x: num(cam, 'x', 0, -60, 60),
      y: num(cam, 'y', b.cam.y, 0, 60),
      z: num(cam, 'z', 0, -60, 60),
      fov: num(cam, 'fov', b.cam.fov, 8, 60),
      lens: num(cam, 'lens', b.cam.lens, 0, 100),
    },
    look: {
      exposure: num(look, 'exposure', LOOK.exposure, 20, 300),
      bloom: num(look, 'bloom', LOOK.bloom, 0, 100),
      vignette: num(look, 'vignette', LOOK.vignette, 0, 100),
      saturation: num(look, 'saturation', LOOK.saturation, 0, 200),
      contrast: num(look, 'contrast', LOOK.contrast, 0, 100),
    },
    aspect: asOneOf(r.aspect, ASPECTS, '16:9'),
    move: asOneOf(r.move, MOVES, 'drink'),
    seconds: num(r, 'seconds', 4, 2, 12),
    quality: asInt(r.quality, 160, 32, 600),
  };
}

export const tool = createDocTool<GlassDoc>({
  id: TOOL_ID,
  initial: initialDoc,
  normalize: normalizeDoc,
});
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: GlassDoc): string[] => [
  ...(d.studio.image ? [d.studio.image.id] : []),
  ...d.props.flatMap((p) => (p.label.image ? [p.label.image.id] : [])),
];
