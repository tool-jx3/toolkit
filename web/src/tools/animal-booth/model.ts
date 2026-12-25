/** 文件：玩偶、每一格、相紙、畫上去的東西 */
import { type AssetImageRef, createAssetStore } from '@/core/assets';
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
import { asImageRef } from '@/ui/DocImage';
import { ANIMAL_LIST, ANIMALS, COATS, EARS, FUR_MARKS, HORNS, MUZZLES, TAILS } from './animals';
import { BACKS } from './backdrop';
import { itemOf } from './catalog';
import { DECOS, EYES, MOODS, newDeco } from './face';
import { MAX_MARKS, MAX_POINTS, type Mark, PENS, TEXT_LOOK, type TextLook } from './marks';
import { PRINTS } from './materials';
import { isPose } from './poses';
import { type BoothContent, makeSample, newId, newPaper, SAMPLES, type SampleId } from './scripts';
import { newAct, newBack, newCut, newDoll } from './sets';
import {
  type CellShape,
  FILTER_LABEL,
  type FilterId,
  LAYOUTS,
  MAX_CUTS,
  type PaperDoc,
  SHAPE_LABEL,
  TRIM_LABEL,
  type Trim,
} from './sheet';
import { STICKERS } from './stickers';
import {
  type Act,
  type Back,
  type CutDoc,
  type DollDoc,
  FRAMES,
  GAZES,
  GROUPS,
  LIGHTS,
  MAX_DOLLS,
  SLOTS,
  type Wear,
} from './types';

export const TOOL_ID = 'animal-booth';
export const assets = createAssetStore(TOOL_ID);
export const MAX_KEPT = 24;

/** 背景編號 image 用的圖 */
export interface BoothDoc {
  dolls: DollDoc[];
  cuts: CutDoc[];
  paper: PaperDoc;
  marks: Mark[];
  /** 字型：相紙的字、文字貼紙、告示牌 */
  font: FontValue;
  /** 用到的自己的圖（背景、貼紙），編號 → 名稱與大小 */
  images: AssetImageRef[];
  kept: { doll: DollDoc; prop: Wear | null }[];
  /** 動圖幾秒 */
  seconds: number;
}
const FONT: FontValue = { source: 'google', family: 'Huninn', weight: 400 };
export const fromSample = (id: SampleId, old?: BoothDoc): BoothDoc => {
  const s: BoothContent = makeSample(id);
  return {
    font: { ...FONT },
    seconds: 3,
    images: [],
    ...(old ? { font: old.font, seconds: old.seconds } : null),
    kept: old?.kept ?? [],
    ...s,
  };
};
const initial = () => fromSample(SAMPLES[0] as SampleId);

/* ---------- 讀回 ---------- */
const asWear = (slot: string, v: unknown): Wear | null => {
  const r = asRecord(v);
  const id = asText(r.id, '', 40);
  const it = itemOf(slot, id);
  if (!it) return null;
  return {
    id,
    a: asHex(r.a, it.ink[0]),
    b: asHex(r.b, it.ink[1]),
    c: asHex(r.c, it.ink[2]),
    print: asOneOf(r.print, PRINTS, 'plain'),
    size: asNumber(r.size, 1, 0.4, 2.5),
  };
};
function asDoll(v: unknown): DollDoc {
  const r = asRecord(v);
  const d = newDoll(asOneOf(r.animal, ANIMALS, 'cat'), asText(r.name, '', 20));
  const parts = asRecord(r.parts);
  const fur = asRecord(r.fur);
  const f = asRecord(r.face);
  const wear = asRecord(r.wear);
  const own = ANIMAL_LIST[d.animal as keyof typeof ANIMAL_LIST];
  d.parts = {
    ears: asOneOf(parts.ears, EARS, own.ears),
    horns: asOneOf(parts.horns, HORNS, own.horns),
    coat: asOneOf(parts.coat, COATS, own.coat),
    muzzle: asOneOf(parts.muzzle, MUZZLES, own.muzzle),
    tail: asOneOf(parts.tail, TAILS, own.tail),
    mark: asOneOf(parts.mark, FUR_MARKS, own.mark),
  };
  for (const k of ['a', 'b', 'c', 'd', 'e'] as const) d.fur[k] = asHex(fur[k], own.fur[k]);
  d.face = {
    eye: asOneOf(f.eye, EYES, 'bead'),
    left: asHex(f.left, d.face.left),
    right: asHex(f.right, d.face.right),
    eyeSize: asNumber(f.eyeSize, 1, 0.5, 1.7),
    gap: asNumber(f.gap, 1, 0.6, 1.5),
    lift: asNumber(f.lift, 0, -1.5, 2),
    blush: asBool(f.blush, true),
    decos: asArray(f.decos)
      .slice(0, 12)
      .map((x) => {
        const q = asRecord(x);
        const n = newDeco(asOneOf(q.id, DECOS, 'heart'));
        return {
          ...n,
          x: asNumber(q.x, n.x, -6, 6),
          y: asNumber(q.y, n.y, -1, 10),
          size: asNumber(q.size, 1, 0.3, 3),
          turn: asNumber(q.turn, 0, -180, 180),
          both: asBool(q.both, n.both),
          color: asHex(q.color, n.color),
        };
      }),
  };
  d.size = asNumber(r.size, 1, 0.6, 1.4);
  for (const s of SLOTS) d.wear[s] = asWear(s, wear[s]);
  return d;
}
function asAct(v: unknown): Act {
  const r = asRecord(v);
  const n = newAct();
  const pose = asText(r.pose, 'stand', 30);
  return {
    pose: isPose(pose) ? pose : 'stand',
    flip: asBool(r.flip, false),
    moment: asNumber(r.moment, 0.25, 0, 1),
    mood: asOneOf(r.mood, MOODS, 'calm'),
    gaze: asOneOf(r.gaze, GAZES, 'front'),
    turn: asNumber(r.turn, 0, -180, 180),
    x: asNumber(r.x, 0, -20, 20),
    y: asNumber(r.y, 0, -10, 20),
    z: asNumber(r.z, 0, -20, 20),
    prop: asWear('prop', r.prop),
    low: asBool(r.low, false),
    text: asText(r.text, n.text, 40),
    ink: asHex(r.ink, n.ink),
  };
}
function asBack(v: unknown, images: readonly AssetImageRef[], base = newBack('plain')): Back {
  const r = asRecord(v);
  const image =
    typeof r.image === 'string' && images.some((i) => i.id === r.image) ? r.image : null;
  const id = r.id === 'image' && image ? 'image' : asOneOf(r.id, BACKS, 'plain');
  return {
    id,
    a: asHex(r.a, base.a),
    b: asHex(r.b, base.b),
    image,
    blur: asNumber(r.blur, 0, 0, 10),
  };
}
function asCut(v: unknown, images: readonly AssetImageRef[]): CutDoc {
  const r = asRecord(v);
  const s = asRecord(r.shot);
  const acts = asArray(r.acts);
  return newCut(
    Array.from({ length: MAX_DOLLS }, (_, i) => asAct(acts[i])),
    asBack(r.back, images),
    {
      group: asOneOf(r.group, GROUPS, 'row'),
      light: asOneOf(r.light, LIGHTS, 'soft'),
      shot: {
        frame: asOneOf(s.frame, FRAMES, 'full'),
        yaw: asNumber(s.yaw, 0, -180, 180),
        pitch: asNumber(s.pitch, 4, -20, 70),
        roll: asNumber(s.roll, 0, -45, 45),
        zoom: asNumber(s.zoom, 1, 0.4, 3),
        x: asNumber(s.x, 0, -1.5, 1.5),
        y: asNumber(s.y, 0, -1.5, 1.5),
        wide: asBool(s.wide, false),
      },
    },
  );
}
function asMark(v: unknown): Mark | null {
  const r = asRecord(v);
  const on = asInt(r.on, -1, -1, MAX_CUTS - 1);
  const id = asText(r.id, '', 20) || newId();
  if (r.kind === 'pen') {
    const p = asArray(r.p)
      .slice(0, MAX_POINTS * 2)
      .map((n) => asNumber(n, 0, -4000, 4000));
    if (p.length < 2) return null;
    return {
      kind: 'pen',
      id,
      on,
      pen: asOneOf(r.pen, PENS, 'pen'),
      c: asHex(r.c, '#ff6f91'),
      w: asNumber(r.w, 14, 1, 120),
      p: p.slice(0, p.length - (p.length % 2)),
    };
  }
  const at = {
    id,
    on,
    x: asNumber(r.x, 0, -3000, 3000),
    y: asNumber(r.y, 0, -3000, 3000),
    size: asNumber(r.size, 200, 20, 1600),
    turn: asNumber(r.turn, 0, -180, 180),
    flip: asBool(r.flip, false),
    c: asHex(r.c, '#ff6f91'),
  };
  if (r.kind === 'text') {
    const text = asText(r.text, '', 80);
    return {
      kind: 'text',
      ...at,
      text,
      look: asOneOf(r.look, Object.keys(TEXT_LOOK) as TextLook[], 'outline'),
    };
  }
  if (r.kind === 'pic') {
    const image = r.pic === 'image' ? asImageRef(r.image) : null;
    if (r.pic === 'image' && !image) return null;
    return { kind: 'pic', ...at, pic: image ? 'image' : asOneOf(r.pic, STICKERS, 'heart'), image };
  }
  return null;
}
function asPaper(v: unknown, images: readonly AssetImageRef[]): PaperDoc {
  const r = asRecord(v);
  const n = newPaper();
  return {
    layout: asOneOf(r.layout, LAYOUTS, n.layout),
    back: asBack(r.back, images, n.back as ReturnType<typeof newBack>),
    shape: asOneOf(r.shape, Object.keys(SHAPE_LABEL) as CellShape[], n.shape),
    corner: asNumber(r.corner, n.corner, 0, 100),
    thick: asNumber(r.thick, 0, -16, 40),
    trim: asOneOf(r.trim, Object.keys(TRIM_LABEL) as Trim[], 'none'),
    trimInk: asHex(r.trimInk, n.trimInk),
    filter: asOneOf(r.filter, Object.keys(FILTER_LABEL) as FilterId[], 'none'),
    caption: asText(r.caption, '', 60),
    note: asText(r.note, '', 60),
    ink: asHex(r.ink, n.ink),
    size: asNumber(r.size, 1, 0.4, 2),
  };
}
export function normalize(raw: unknown): BoothDoc {
  const r = asRecord(raw);
  if (!Array.isArray(r.dolls)) return initial();
  const images = asArray(r.images)
    .map(asImageRef)
    .filter((x): x is AssetImageRef => !!x)
    .slice(0, 40);
  const dolls = asArray(r.dolls).slice(0, MAX_DOLLS).map(asDoll);
  const cuts = asArray(r.cuts);
  const f = asRecord(r.font);
  const out: BoothDoc = {
    dolls: dolls.length ? dolls : [newDoll('cat')],
    cuts: Array.from({ length: MAX_CUTS }, (_, i) => asCut(cuts[i], images)),
    paper: asPaper(r.paper, images),
    marks: asArray(r.marks)
      .slice(0, MAX_MARKS)
      .map(asMark)
      .filter((x): x is Mark => !!x),
    font: {
      source: asOneOf(f.source, ['google', 'local', 'upload'] as const, FONT.source),
      family: asText(f.family, FONT.family, 100) || FONT.family,
      weight: asInt(f.weight, FONT.weight, 100, 900),
    },
    images,
    kept: asArray(r.kept)
      .slice(0, MAX_KEPT)
      .map((k) => ({ doll: asDoll(asRecord(k).doll), prop: asWear('prop', asRecord(k).prop) })),
    seconds: asNumber(r.seconds, 3, 1, 8),
  };
  /* 沒用到的圖不留 */
  const used = new Set(imageIds(out));
  out.images = images.filter((i) => used.has(i.id));
  return out;
}
export const tool = createDocTool<BoothDoc>({ id: TOOL_ID, initial, normalize });

/** 文件用到的圖（背景、貼紙） */
export function imageIds(d: BoothDoc): (string | null)[] {
  return [
    d.paper.back.id === 'image' ? d.paper.back.image : null,
    ...d.cuts.map((c) => (c.back.id === 'image' ? c.back.image : null)),
    ...d.marks.map((m) => (m.kind === 'pic' && m.image ? m.image.id : null)),
  ];
}
