/** 局部動態圖的文件（規格第 1 節）。座標一律是圖的寬、高的 0～1，換一張一樣比例的圖還在原位。 */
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
import { FIRST_AREA, KIND, KINDS, type Kind, PICKS, type Pick } from './kinds';
import { clamp, type Pt } from './rules';
import { SAMPLE_IDS, type SampleId, sampleSpots } from './samplePlans';

export const TOOL_ID = 'cinemagraph';
export const MAX_SPOTS = 24;
export const MAX_POINTS = 60;
export const MAX_STROKES = 80;
/** 放進來的圖最長邊；再大的縮到這裡 */
export const MAX_SIDE = 2048;

export interface Stroke {
  /** true＝擦掉、false＝補上 */
  erase: boolean;
  /** 直徑（圖的長邊＝1） */
  size: number;
  /** x0, y0, x1, y1…（0～1） */
  points: number[];
}
export interface FilmRef {
  id: string;
  name: string;
}
export interface Spot {
  id: string;
  kind: Kind;
  name: string;
  on: boolean;
  style: string;
  /** 照 kinds.ts 的 params */
  n: Record<string, number>;
  color: string;
  /** 顏色照圖自己取 */
  auto: boolean;
  color2: string;
  auto2: boolean;
  /** 圈的範圍；screen 是四個角、steam 是一條路的三個點 */
  points: Pt[];
  /** 範圍的轉角圓滑 */
  round: boolean;
  /** 邊緣柔和（圖的長邊的千分之幾） */
  soft: number;
  pick: Pick;
  pickLevel: number;
  pickColor: string;
  strokes: Stroke[];
  /** 左右相反（畫面裡的畫面） */
  flip: boolean;
  film: FilmRef | null;
  picture: AssetImageRef | null;
  /** 閉眼、半閉的圖：和原本的圖一樣大的差分 */
  shut: AssetImageRef | null;
  half: AssetImageRef | null;
  seed: number;
}
export interface CineDoc {
  image: AssetImageRef | null;
  sample: SampleId;
  /** 一圈幾秒 */
  seconds: number;
  spots: Spot[];
}

let counter = 0;
export const newId = (): string =>
  `s${Date.now().toString(36)}${(++counter).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function defaultsOf(kind: Kind): Record<string, number> {
  return Object.fromEntries(KIND[kind].params.map((v) => [v.key, v.def]));
}
export type SpotPatch = Partial<Omit<Spot, 'n'>> & { n?: Record<string, number> };
export function newSpot(kind: Kind, patch: SpotPatch = {}): Spot {
  const spec = KIND[kind];
  const { n, ...rest } = patch;
  return {
    id: newId(),
    kind,
    name: spec.name,
    on: true,
    style: spec.styles?.[0]?.value ?? '',
    n: { ...defaultsOf(kind), ...n },
    color: spec.color?.def ?? '#ffffff',
    auto: !!spec.color?.auto,
    color2: spec.color2?.def ?? '#000000',
    auto2: !!spec.color2?.auto,
    points: FIRST_AREA[spec.area].map(([x, y]) => [x, y] as Pt),
    round: kind === 'blink' || kind === 'light' || kind === 'breathe',
    soft: SOFT[kind] ?? 2,
    pick: spec.pick ?? 'all',
    pickLevel: 35,
    pickColor: '#808080',
    strokes: [],
    flip: false,
    film: null,
    picture: null,
    shut: null,
    half: null,
    seed: 1,
    ...rest,
  };
}
const SOFT: Partial<Record<Kind, number>> = {
  rain: 1,
  screen: 1,
  blink: 1,
  light: 30,
  flow: 12,
  fall: 6,
};

const asPoints = (v: unknown, area: 'shape' | 'quad' | 'path'): Pt[] => {
  const list = asArray(v)
    .filter((p): p is unknown[] => Array.isArray(p))
    .map(([x, y]): Pt => [asNumber(x, 0.5, 0, 1), asNumber(y, 0.5, 0, 1)])
    .slice(0, MAX_POINTS);
  const need = area === 'quad' ? 4 : 3;
  const ok = area === 'shape' ? list.length >= need : list.length === need;
  return ok ? list : FIRST_AREA[area].map(([x, y]) => [x, y] as Pt);
};
const asStroke = (v: unknown): Stroke | null => {
  const r = asRecord(v);
  const points = asArray(r.points)
    .slice(0, 800)
    .map((n) => asNumber(n, 0, -0.5, 1.5));
  if (points.length < 2) return null;
  if (points.length % 2) points.pop();
  return { erase: asBool(r.erase, false), size: asNumber(r.size, 0.04, 0.001, 0.6), points };
};
const asFilm = (v: unknown): FilmRef | null => {
  const r = asRecord(v);
  return typeof r.id === 'string' && r.id
    ? { id: r.id.slice(0, 80), name: asText(r.name, '影片', 200) }
    : null;
};
function normalizeSpot(raw: unknown): Spot | null {
  const r = asRecord(raw);
  if (!KINDS.includes(r.kind as Kind)) return null;
  const kind = r.kind as Kind;
  const spec = KIND[kind];
  const base = newSpot(kind);
  const n = asRecord(r.n);
  return {
    id: asText(r.id, base.id, 40) || base.id,
    kind,
    name: asText(r.name, spec.name, 30),
    on: asBool(r.on, true),
    style: asOneOf(r.style, spec.styles?.map((v) => v.value) ?? [''], base.style),
    n: Object.fromEntries(spec.params.map((v) => [v.key, asNumber(n[v.key], v.def, v.min, v.max)])),
    color: asHex(r.color, base.color),
    auto: !!spec.color?.auto && asBool(r.auto, true),
    color2: asHex(r.color2, base.color2),
    auto2: !!spec.color2?.auto && asBool(r.auto2, true),
    points: asPoints(r.points, spec.area),
    round: asBool(r.round, base.round),
    soft: asNumber(r.soft, base.soft, 0, 100),
    pick: asOneOf(r.pick, PICKS, base.pick),
    pickLevel: asNumber(r.pickLevel, base.pickLevel, 0, 100),
    pickColor: asHex(r.pickColor, base.pickColor),
    strokes: asArray(r.strokes)
      .slice(0, MAX_STROKES)
      .map(asStroke)
      .filter((v) => v !== null),
    flip: asBool(r.flip, false),
    film: asFilm(r.film),
    picture: asImageRef(r.picture),
    shut: asImageRef(r.shut),
    half: asImageRef(r.half),
    seed: asInt(r.seed, 1, 1, 99999),
  };
}

export const sampleDoc = (sample: SampleId): CineDoc => ({
  image: null,
  sample,
  seconds: 8,
  spots: sampleSpots(sample).map(({ kind, ...patch }) =>
    newSpot(kind, { ...patch, id: `sample-${patch.id}` }),
  ),
});
export const initialDoc = (): CineDoc => sampleDoc('room');
export function normalize(raw: unknown): CineDoc {
  const r = asRecord(raw);
  const base = initialDoc();
  const seen = new Set<string>();
  return {
    image: asImageRef(r.image),
    sample: asOneOf(r.sample, SAMPLE_IDS, base.sample),
    seconds: asNumber(r.seconds, base.seconds, 1, 20),
    spots: Array.isArray(r.spots)
      ? r.spots
          .slice(0, MAX_SPOTS)
          .map(normalizeSpot)
          .filter((v) => v !== null)
          .map((v) => {
            const id = seen.has(v.id) ? newId() : v.id;
            seen.add(id);
            return { ...v, id };
          })
      : base.spots,
  };
}

export const tool = createDocTool<CineDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: CineDoc): (string | undefined)[] => [
  d.image?.id,
  ...d.spots.flatMap((s) => [s.picture?.id, s.shut?.id, s.half?.id]),
];
export const fileIds = (d: CineDoc): (string | undefined)[] => [
  ...imageIds(d),
  ...d.spots.map((s) => s.film?.id),
];

/* ---------- 改一個地方 ---------- */

/** 整塊移動，不超出圖 */
export function moved(points: readonly Pt[], dx: number, dy: number): Pt[] {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const x = clamp(dx, -Math.min(...xs), 1 - Math.max(...xs));
  const y = clamp(dy, -Math.min(...ys), 1 - Math.max(...ys));
  return points.map(([a, b]) => [a + x, b + y]);
}
/** 整塊移動：塗的地方跟著走（直接改） */
export function moveSpot(s: Spot, dx: number, dy: number): void {
  const [x, y] = s.points[0]!;
  s.points = moved(s.points, dx, dy);
  const [mx, my] = [s.points[0]![0] - x, s.points[0]![1] - y];
  for (const v of s.strokes) v.points = v.points.map((q, i) => q + (i % 2 ? my : mx));
}
/** 再做一個一樣的，往旁邊移一點 */
export function twin(s: Spot): Spot {
  const xs = s.points.map((p) => p[0]);
  const wide = Math.max(...xs) - Math.min(...xs);
  const right = Math.max(...xs) + wide * 1.1 <= 1;
  const by = Math.max(0.02, wide * 1.1) * (right ? 1 : -1);
  const points = moved(s.points, by, 0);
  const real = points[0]![0] - s.points[0]![0];
  return {
    ...s,
    id: newId(),
    points,
    strokes: s.strokes.map((v) => ({
      ...v,
      points: v.points.map((q, i) => (i % 2 ? q : q + real)),
    })),
    n: { ...s.n },
  };
}
/** 玻璃上的倒影：同一個畫面左右相反、變暗、變糊 */
export function mirrored(s: Spot): Spot {
  const t = twin(s);
  return {
    ...t,
    name: `${s.name.slice(0, 26)}的倒影`,
    flip: !s.flip,
    n: { ...t.n, alpha: 35, blur: 25, bright: 80, lines: 0, spill: 0 },
  };
}
