import {
  asArray,
  asBool,
  asHex,
  asInt,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import type { GrowRequest } from '@/core/wfc/client';
import { PRESETS, type Preset, readRows } from './presets';
import { STYLES, type Style } from './render';
import { LOOK, LOOKS, type Look, type Terrain } from './terrain';

export const TOOL_ID = 'map-grow';
export const MAX_SAMPLE = 40;
export const MIN_SAMPLE = 3;
export const MAX_OUT = 96;
export const MIN_OUT = 8;
export const MAX_TERRAINS = 12;
export const SPINS = ['same', 'mirror', 'all'] as const;
export const REACHES = ['keep', 'join', 'fill'] as const;
export interface GrowDoc {
  title: string;
  palette: Terrain[];
  /** 範例 */
  w: number;
  h: number;
  cells: number[];
  /** 小塊幾格寬 */
  size: 2 | 3;
  spin: (typeof SPINS)[number];
  wrap: boolean;
  ground: boolean;
  even: number;
  /** 長出來的 */
  width: number;
  height: number;
  seed: number;
  tile: boolean;
  /** 外圍一圈和範例的左上角一樣 */
  fence: boolean;
  reach: (typeof REACHES)[number];
  /** 固定的格子：第幾格 → 第幾種地形 */
  pins: Record<string, number>;
  style: Style;
  cell: number;
  grid: boolean;
  gridColor: string;
  blank: string;
  seconds: number;
}
const SYMMETRY = { same: 1, mirror: 2, all: 8 } as const;
const samplePart = (p: Preset) => {
  const g = readRows(p.rows, p.paint)!;
  return {
    palette: g.palette,
    w: g.width,
    h: g.height,
    cells: g.cells,
    size: p.size ?? 3,
    spin: p.symmetry === 1 ? 'same' : p.symmetry === 2 ? 'mirror' : 'all',
    wrap: !!p.wrap,
    ground: !!p.ground,
    even: p.even ?? 0,
    fence: !!p.fence,
    reach: p.join ? 'join' : 'keep',
    pins: {},
  } satisfies Partial<GrowDoc>;
};
export const initialDoc = (): GrowDoc => ({
  title: '',
  ...samplePart(PRESETS[0]!),
  width: 40,
  height: 28,
  seed: 7,
  tile: false,
  style: 'map',
  cell: 32,
  grid: true,
  gridColor: '#1b1a20',
  blank: '#24222a',
  seconds: 5,
});
/** 換成內建的範例；大小、編號、畫法不變 */
export function usePreset(d: GrowDoc, p: Preset): void {
  Object.assign(d, samplePart(p));
}
export function normalize(raw: unknown): GrowDoc {
  const d = asRecord(raw);
  const b = initialDoc();
  const palette = asArray(d.palette)
    .slice(0, MAX_TERRAINS)
    .map((v): Terrain => {
      const t = asRecord(v);
      const look = asOneOf<Look>(t.look as Look, LOOKS, 'plain');
      return {
        look,
        name: asText(t.name, LOOK[look].label, 12),
        color: asHex(t.color, LOOK[look].color),
      };
    });
  const w = asInt(d.w, b.w, MIN_SAMPLE, MAX_SAMPLE);
  const h = asInt(d.h, b.h, MIN_SAMPLE, MAX_SAMPLE);
  const cells = asArray(d.cells);
  const good = palette.length > 0 && cells.length === w * h;
  const width = asInt(d.width, b.width, MIN_OUT, MAX_OUT);
  const height = asInt(d.height, b.height, MIN_OUT, MAX_OUT);
  const kinds = good ? palette.length : b.palette.length;
  const pins: GrowDoc['pins'] = {};
  for (const [k, v] of Object.entries(asRecord(d.pins))) {
    const i = Number(k);
    if (Number.isInteger(i) && i >= 0 && i < width * height && Number.isInteger(v))
      if ((v as number) >= 0 && (v as number) < kinds) pins[i] = v as number;
  }
  return {
    title: asText(d.title, b.title, 60),
    palette: good ? palette : b.palette,
    w: good ? w : b.w,
    h: good ? h : b.h,
    cells: good ? cells.map((c) => asInt(c, 0, 0, palette.length - 1)) : b.cells,
    size: asOneOf(d.size, [2, 3] as const, b.size),
    spin: asOneOf(d.spin, SPINS, b.spin),
    wrap: asBool(d.wrap, b.wrap),
    ground: asBool(d.ground, b.ground),
    even: asInt(d.even, b.even, 0, 100),
    width,
    height,
    seed: asInt(d.seed, b.seed, 1, 99999),
    tile: asBool(d.tile, b.tile),
    fence: asBool(d.fence, b.fence),
    reach: asOneOf(d.reach, REACHES, b.reach),
    pins,
    style: asOneOf(d.style, STYLES, b.style),
    cell: asInt(d.cell, b.cell, 8, 96),
    grid: asBool(d.grid, b.grid),
    gridColor: asHex(d.gridColor, b.gridColor),
    blank: asHex(d.blank, b.blank),
    seconds: asInt(d.seconds, b.seconds, 2, 12),
  };
}
export const tool = createDocTool<GrowDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

/** 固定的格子一格一格排好；外圍封起來時，邊上是範例左上角那一種 */
export function fixedOf(d: GrowDoc): Int32Array {
  const out = new Int32Array(d.width * d.height).fill(-1);
  if (d.fence && !d.tile)
    for (let y = 0; y < d.height; y++)
      for (let x = 0; x < d.width; x++)
        if (!x || !y || x === d.width - 1 || y === d.height - 1) out[x + y * d.width] = d.cells[0]!;
  for (const [k, v] of Object.entries(d.pins)) out[Number(k)] = v;
  return out;
}
export const requestOf = (d: GrowDoc): GrowRequest => ({
  sample: { width: d.w, height: d.h, cells: d.cells },
  learn: { size: d.size, symmetry: SYMMETRY[d.spin], wrap: d.wrap },
  grow: {
    width: d.width,
    height: d.height,
    seed: d.seed,
    wrap: d.tile,
    ground: d.ground,
    even: d.even / 100,
    fixed: fixedOf(d),
  },
});
/** 改大小：原本的留在左上角，多出來的用旁邊那一格補 */
export function resizeSample(d: GrowDoc, w: number, h: number): void {
  const old = d.cells;
  const at = (x: number, y: number) => old[Math.min(x, d.w - 1) + Math.min(y, d.h - 1) * d.w]!;
  d.cells = Array.from({ length: w * h }, (_, i) => at(i % w, Math.floor(i / w)));
  d.w = w;
  d.h = h;
}
export function resizeOut(d: GrowDoc, width: number, height: number): void {
  const pins: GrowDoc['pins'] = {};
  for (const [k, v] of Object.entries(d.pins)) {
    const x = Number(k) % d.width;
    const y = Math.floor(Number(k) / d.width);
    if (x < width && y < height) pins[x + y * width] = v;
  }
  d.pins = pins;
  d.width = width;
  d.height = height;
}
/** 拿掉一種地形：範例裡的換成第一種，固定的取消 */
export function dropTerrain(d: GrowDoc, i: number): void {
  if (d.palette.length < 2) return;
  d.palette.splice(i, 1);
  const shift = (c: number) => (c === i ? 0 : c > i ? c - 1 : c);
  d.cells = d.cells.map(shift);
  d.pins = Object.fromEntries(
    Object.entries(d.pins)
      .filter(([, v]) => v !== i)
      .map(([k, v]) => [k, shift(v)]),
  );
}
/** 油漆桶：上下左右連在一起、同一種的 */
export function flood(
  cells: readonly number[],
  w: number,
  h: number,
  at: number,
  to: number,
): number[] {
  const out = [...cells];
  const from = out[at]!;
  if (from === to) return out;
  const todo = [at];
  out[at] = to;
  while (todo.length) {
    const i = todo.pop()!;
    const x = i % w;
    for (const [j, ok] of [
      [i - 1, x > 0],
      [i + 1, x < w - 1],
      [i - w, i >= w],
      [i + w, i + w < w * h],
    ] as const)
      if (ok && out[j] === from) {
        out[j] = to;
        todo.push(j);
      }
  }
  return out;
}
/** 圖片（已縮成一格一個像素）→ 範例：顏色太多時合併成最接近的 */
export function sampleFromPixels(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  max = 10,
): Pick<GrowDoc, 'palette' | 'cells' | 'w' | 'h'> {
  const groups: { r: number; g: number; b: number; n: number }[] = [];
  const seen = new Map<number, number>();
  for (let i = 0; i < w * h; i++) {
    const a = data[i * 4 + 3]!;
    const key = a < 128 ? -1 : (data[i * 4]! << 16) | (data[i * 4 + 1]! << 8) | data[i * 4 + 2]!;
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  for (const [key, n] of seen)
    groups.push(
      key < 0 ? { r: 24, g: 22, b: 28, n } : { r: key >> 16, g: (key >> 8) & 255, b: key & 255, n },
    );
  const far = (a: (typeof groups)[0], b: (typeof groups)[0]) =>
    (a.r - b.r) ** 2 * 0.3 + (a.g - b.g) ** 2 * 0.59 + (a.b - b.b) ** 2 * 0.11;
  /* 先挑出現最多、彼此又夠不一樣的顏色 */
  groups.sort((a, b) => b.n - a.n);
  const picked: typeof groups = [];
  for (const near of [900, 300, 60, 0]) {
    for (const g of groups)
      if (picked.length < max && picked.every((p) => far(p, g) > near)) picked.push(g);
    if (near === 900 && picked.length > 1) break;
  }
  const hex = (g: (typeof groups)[0]) =>
    `#${((1 << 24) | (g.r << 16) | (g.g << 8) | g.b).toString(16).slice(1)}`;
  const cells = Array.from({ length: w * h }, (_, i) => {
    const a = data[i * 4 + 3]!;
    const me =
      a < 128
        ? { r: 24, g: 22, b: 28, n: 0 }
        : { r: data[i * 4]!, g: data[i * 4 + 1]!, b: data[i * 4 + 2]!, n: 0 };
    let best = 0;
    picked.forEach((p, k) => {
      if (far(p, me) < far(picked[best]!, me)) best = k;
    });
    return best;
  });
  return {
    w,
    h,
    cells,
    palette: picked.map((g, i) => ({ name: `顏色 ${i + 1}`, look: 'plain', color: hex(g) })),
  };
}
