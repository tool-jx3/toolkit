/**
 * 和別的地圖編輯器交換（純資料，不依賴瀏覽器）：
 * - 讀 Tiled（.tmj／.json、.tmx；圖塊組 .tsj、.tsx）與 LDtk（.ldtk、.ldtkl），變成同一種中間格式 `Incoming`；
 * - 本站的地圖寫成 Tiled 的 .tmj（`tiledJson`）。
 * 只收方格地圖的圖塊圖層；物件、實體、整數格這些沒有圖塊的略過並說明。
 */
import { gunzipSync, unzlibSync } from 'fflate';
import { newInstanceId, placed, placeParts, turnedSpan } from './large';
import {
  type Cell,
  type Layer,
  LIMITS,
  OPACITIES,
  type TileDef,
  type TileMap,
  type Turn,
} from './types';
import { readXml, type XmlNode } from './xml';

/** 一格：第幾組圖塊、第幾個、轉向、翻轉 */
export interface InCell {
  s: number;
  n: number;
  r: Turn;
  f: boolean;
}
export interface InLayer {
  name: string;
  visible: boolean;
  opacity: number;
  cells: (InCell | null)[];
}
export interface InTileset {
  name: string;
  /** 一整張圖塊表的檔名；一張圖一個圖塊時是空的 */
  image: string;
  cw: number;
  ch: number;
  gap: number;
  margin: number;
  /** 圖塊表的欄數（0＝照圖的寬度算） */
  cols: number;
  /** 一張圖一個圖塊：編號 → 檔名 */
  singles: Record<number, string>;
  /** 一個圖塊在地圖上佔幾格 */
  span: [number, number];
}
export interface Incoming {
  name: string;
  width: number;
  height: number;
  background: string | null;
  tilesets: InTileset[];
  /** 由下到上 */
  layers: InLayer[];
  notes: InNote[];
  /** 大圖塊從左下角往右上長（Tiled）；不然從左上角往右下長（LDtk） */
  up: boolean;
}
export type InNote = 'objects' | 'images' | 'intgrid' | 'cropped' | 'layers' | 'grids';
export type ExchangeProblem = 'format' | 'shape' | 'empty' | 'zstd';
export class ExchangeError extends Error {
  constructor(readonly code: ExchangeProblem) {
    super(code);
    this.name = 'ExchangeError';
  }
}
/** 還缺的檔案（只有檔名） */
export class MissingFiles extends Error {
  constructor(readonly names: string[]) {
    super('missing');
    this.name = 'MissingFiles';
  }
}

type Json = Record<string, unknown>;
const obj = (v: unknown): Json =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Json) : {};
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const num = (v: unknown, d = 0): number => {
  const n = Number(v ?? d);
  return Number.isFinite(n) ? n : d;
};
const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);
/** 路徑只留檔名（檔案是一起選進來的，不管原本在哪個資料夾） */
export const baseName = (p: string): string => p.replace(/\\/g, '/').split('/').pop() ?? p;
const stem = (p: string): string => baseName(p).replace(/\.[^.]+$/, '');
const color = (v: unknown): string | null => {
  const s = str(v).replace('#', '').toLowerCase();
  /* Tiled 的 8 碼是 #AARRGGBB */
  return /^[0-9a-f]{6}$/.test(s) ? `#${s}` : /^[0-9a-f]{8}$/.test(s) ? `#${s.slice(2)}` : null;
};
/** 左右翻、上下翻、沿對角線翻 → 本站的「先左右翻、再順時針轉」 */
export function turnOf(h: boolean, v: boolean, d: boolean): { r: Turn; f: boolean } {
  /* 三個角落走一遍，和本站八種放法比 */
  const go = (x: number, y: number) => {
    let [a, b] = d ? [y, x] : [x, y];
    if (h) a = -a;
    if (v) b = -b;
    return `${a + 0},${b + 0}`;
  };
  for (const f of [false, true])
    for (const r of [0, 1, 2, 3] as const) {
      const same = (
        [
          [1, 2],
          [-1, 2],
        ] as const
      ).every(([x, y]) => {
        let [a, b] = [f ? -x : x, y] as [number, number];
        for (let i = 0; i < r; i++) [a, b] = [-b, a];
        return `${a + 0},${b + 0}` === go(x, y);
      });
      if (same) return { r, f };
    }
  return { r: 0, f: false };
}
/** 反過來：本站的轉向與翻轉 → Tiled 的三個旗標 */
const FLAGS = new Map<string, number>();
for (const h of [false, true])
  for (const v of [false, true])
    for (const d of [false, true]) {
      const t = turnOf(h, v, d);
      FLAGS.set(
        `${t.r}${t.f ? 1 : 0}`,
        (h ? 0x80000000 : 0) + (v ? 0x40000000 : 0) + (d ? 0x20000000 : 0),
      );
    }

/* ---------- 共用 ---------- */

/** 夾在本站的上限裡（每邊 4～200 格） */
function fitSize(w: number, h: number): { width: number; height: number; cropped: boolean } {
  let width = Math.max(LIMITS.minSide, Math.min(LIMITS.maxSide, w));
  const height = Math.max(LIMITS.minSide, Math.min(LIMITS.maxSide, h));
  if (width * height > LIMITS.maxCells) width = Math.floor(LIMITS.maxCells / height);
  return { width, height, cropped: width < w || height < h };
}
function finish(o: Incoming): Incoming {
  o.layers = o.layers.filter((l) => l.cells.some(Boolean));
  if (!o.layers.length) throw new ExchangeError('empty');
  if (o.layers.length > LIMITS.maxLayers) {
    o.layers = o.layers.slice(0, LIMITS.maxLayers);
    o.notes.push('layers');
  }
  o.notes = [...new Set(o.notes)];
  return o;
}
const TEXT = new TextDecoder();
/** 名字和要找的一樣（不分大小寫）的檔案 */
export type FileLookup = (name: string) => Uint8Array | undefined;

/* ---------- Tiled ---------- */

const numeric = (a: Record<string, string>): Json =>
  Object.fromEntries(
    Object.entries(a).map(([k, v]) => [k, v !== '' && Number.isFinite(Number(v)) ? Number(v) : v]),
  );
function xmlTileset(n: XmlNode): Json {
  const image = n.children.find((c) => c.tag === 'image');
  const space = n.children.find((c) => c.tag === 'tileoffset');
  return {
    ...numeric(n.attrs),
    name: n.attrs.name,
    ...(space ? { tileoffset: numeric(space.attrs) } : {}),
    ...(image ? { image: image.attrs.source, imagewidth: num(image.attrs.width) } : {}),
    tiles: n.children
      .filter((c) => c.tag === 'tile')
      .map((c) => ({
        id: num(c.attrs.id),
        image: c.children.find((i) => i.tag === 'image')?.attrs.source,
      })),
  };
}
function xmlLayer(n: XmlNode): Json | null {
  const base = {
    ...numeric(n.attrs),
    name: n.attrs.name ?? '',
    visible: n.attrs.visible !== '0',
    opacity: num(n.attrs.opacity, 1),
  };
  if (n.tag === 'group')
    return { ...base, type: 'group', layers: n.children.map(xmlLayer).filter(Boolean) };
  if (n.tag === 'objectgroup') return { ...base, type: 'objectgroup' };
  if (n.tag === 'imagelayer') return { ...base, type: 'imagelayer' };
  if (n.tag !== 'layer') return null;
  const data = n.children.find((c) => c.tag === 'data');
  const encoding = data?.attrs.encoding;
  const read = (c: XmlNode): unknown =>
    encoding === 'csv'
      ? c.text
          .split(',')
          .map((s) => Number(s.trim() || 0))
          .filter(Number.isFinite)
      : encoding === 'base64'
        ? c.text.trim()
        : c.children.filter((t) => t.tag === 'tile').map((t) => num(t.attrs.gid));
  const chunks = data?.children.filter((c) => c.tag === 'chunk') ?? [];
  return {
    ...base,
    type: 'tilelayer',
    encoding,
    compression: data?.attrs.compression,
    ...(chunks.length
      ? { chunks: chunks.map((c) => ({ ...numeric(c.attrs), data: read(c) })) }
      : { data: data ? read(data) : [] }),
  };
}
function xmlMap(n: XmlNode): Json {
  return {
    ...numeric(n.attrs),
    backgroundcolor: n.attrs.backgroundcolor,
    tilesets: n.children.filter((c) => c.tag === 'tileset').map(xmlTileset),
    layers: n.children.map(xmlLayer).filter(Boolean),
  };
}
/** 圖層的一串編號：陣列，或 base64（可以再壓縮） */
function gids(data: unknown, compression: unknown): number[] {
  if (Array.isArray(data)) return data.map((v) => num(v));
  if (typeof data !== 'string' || !data) return [];
  if (compression === 'zstd') throw new ExchangeError('zstd');
  let bytes: Uint8Array;
  try {
    bytes = Uint8Array.from(atob(data.replace(/\s/g, '')), (c) => c.charCodeAt(0));
    if (compression === 'gzip') bytes = gunzipSync(bytes);
    else if (compression === 'zlib') bytes = unzlibSync(bytes);
  } catch {
    throw new ExchangeError('format');
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return Array.from({ length: Math.floor(bytes.length / 4) }, (_, i) =>
    view.getUint32(i * 4, true),
  );
}
function readTiled(raw: Json, name: string, file: FileLookup): Incoming {
  if (raw.orientation && raw.orientation !== 'orthogonal') throw new ExchangeError('shape');
  const tw = num(raw.tilewidth);
  const th = num(raw.tileheight);
  if (tw < 1 || th < 1) throw new ExchangeError('format');
  const missing: string[] = [];
  const notes: InNote[] = [];
  const sets = list(raw.tilesets)
    .map(obj)
    .map((t) => {
      const first = num(t.firstgid, 1);
      let def = t;
      if (t.source) {
        const want = baseName(str(t.source));
        const bytes = file(want);
        if (!bytes) {
          missing.push(want);
          return null;
        }
        const text = TEXT.decode(bytes);
        const x = text.trimStart().startsWith('<') ? readXml(text) : null;
        try {
          def = x ? xmlTileset(x) : obj(JSON.parse(text));
        } catch {
          throw new ExchangeError('format');
        }
      }
      const singles: Record<number, string> = {};
      if (!def.image)
        for (const v of list(def.tiles).map(obj))
          if (v.image) singles[num(v.id)] = baseName(str(v.image));
      const cw = num(def.tilewidth, tw);
      const ch = num(def.tileheight, th);
      const set: InTileset = {
        name: str(def.name) || stem(str(t.source, str(def.image))),
        image: def.image ? baseName(str(def.image)) : '',
        cw,
        ch,
        gap: num(def.spacing),
        margin: num(def.margin),
        cols: num(def.columns),
        singles,
        span: def.image
          ? [Math.max(1, Math.round(cw / tw)), Math.max(1, Math.round(ch / th))]
          : [1, 1],
      };
      return { first, set };
    })
    .filter((v): v is { first: number; set: InTileset } => !!v);
  if (missing.length) throw new MissingFiles(missing);
  const tilesets = sets.map((s) => s.set);
  const starts = sets.map((s, i) => ({ first: s.first, i })).sort((a, b) => b.first - a.first);
  interface Flat {
    name: string;
    visible: boolean;
    opacity: number;
    parts: { x: number; y: number; w: number; data: number[] }[];
  }
  const flat: Flat[] = [];
  const walk = (layers: unknown, visible: boolean, opacity: number) => {
    for (const l of list(layers).map(obj)) {
      const seen = visible && l.visible !== false;
      const op = opacity * num(l.opacity, 1);
      if (l.type === 'group') walk(l.layers, seen, op);
      else if (l.type === 'objectgroup') notes.push('objects');
      else if (l.type === 'imagelayer') notes.push('images');
      else if (l.type === 'tilelayer' || l.data || l.chunks)
        flat.push({
          name: str(l.name),
          visible: seen,
          opacity: op,
          parts: l.chunks
            ? list(l.chunks)
                .map(obj)
                .map((c) => ({
                  x: num(c.x),
                  y: num(c.y),
                  w: num(c.width, 1),
                  data: gids(c.data, l.compression),
                }))
            : [
                {
                  x: num(l.x),
                  y: num(l.y),
                  w: num(l.width, num(raw.width, 1)),
                  data: gids(l.data, l.compression),
                },
              ],
        });
    }
  };
  walk(raw.layers, true, 1);
  /* 沒有邊界的地圖：照有放東西的範圍 */
  let [x0, y0, x1, y1] = [0, 0, num(raw.width), num(raw.height)];
  if (raw.infinite === true || raw.infinite === 1) {
    [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const l of flat)
      for (const p of l.parts)
        p.data.forEach((g, i) => {
          if (!g) return;
          const x = p.x + (i % p.w);
          const y = p.y + Math.floor(i / p.w);
          x0 = Math.min(x0, x);
          y0 = Math.min(y0, y);
          x1 = Math.max(x1, x + 1);
          y1 = Math.max(y1, y + 1);
        });
    if (x1 < x0) throw new ExchangeError('empty');
  }
  const { width, height, cropped } = fitSize(x1 - x0, y1 - y0);
  if (cropped) notes.push('cropped');
  const layers = flat.map((l): InLayer => {
    const cells = new Array<InCell | null>(width * height).fill(null);
    for (const p of l.parts)
      p.data.forEach((g, i) => {
        const x = p.x + (i % p.w) - x0;
        const y = p.y + Math.floor(i / p.w) - y0;
        if (!g || x < 0 || y < 0 || x >= width || y >= height) return;
        /* 最上面三個位元是翻轉，第四個是六角格的轉向（方格用不到） */
        const top = Math.floor(g / 0x10000000);
        const id = g % 0x10000000;
        const s = starts.find((v) => id >= v.first);
        if (!s) return;
        cells[y * width + x] = {
          s: s.i,
          n: id - s.first,
          ...turnOf((top & 8) > 0, (top & 4) > 0, (top & 2) > 0),
        };
      });
    return { name: l.name, visible: l.visible, opacity: l.opacity, cells };
  });
  return finish({
    name,
    width,
    height,
    background: color(raw.backgroundcolor),
    tilesets,
    layers,
    notes,
    up: true,
  });
}

/* ---------- LDtk ---------- */

const ldtkLevels = (raw: Json): Json[] => [
  ...list(raw.levels).map(obj),
  ...list(raw.worlds)
    .map(obj)
    .flatMap((w) => list(w.levels).map(obj)),
];
function readLdtk(raw: Json, at: number, file: FileLookup): Incoming {
  const levels = ldtkLevels(raw);
  let level = levels[at] ?? levels[0];
  if (!level) throw new ExchangeError('empty');
  if (!Array.isArray(level.layerInstances)) {
    const want = baseName(str(level.externalRelPath));
    const bytes = want ? file(want) : undefined;
    if (!bytes) throw want ? new MissingFiles([want]) : new ExchangeError('empty');
    try {
      level = obj(JSON.parse(TEXT.decode(bytes)));
    } catch {
      throw new ExchangeError('format');
    }
  }
  const notes: InNote[] = [];
  const all = list(level.layerInstances).map(obj);
  const tilesOf = (l: Json) => [...list(l.autoLayerTiles), ...list(l.gridTiles)].map(obj);
  const used = all.filter((l) => tilesOf(l).length);
  if (all.some((l) => l.__type === 'Entities' && list(l.entityInstances).length))
    notes.push('objects');
  if (all.some((l) => l.__type === 'IntGrid' && !tilesOf(l).length)) notes.push('intgrid');
  if (!used.length) throw new ExchangeError('empty');
  const grid = Math.min(...used.map((l) => num(l.__gridSize, 16)));
  const pxW = num(level.pxWid, grid);
  const pxH = num(level.pxHei, grid);
  const { width, height, cropped } = fitSize(Math.ceil(pxW / grid), Math.ceil(pxH / grid));
  if (cropped) notes.push('cropped');
  const defs = list(obj(raw.defs).tilesets).map(obj);
  const tilesets: InTileset[] = [];
  const index = new Map<number, number>();
  const setOf = (uid: number): number => {
    const known = index.get(uid);
    if (known !== undefined) return known;
    const d = defs.find((t) => num(t.uid) === uid);
    if (!d?.relPath) {
      if (d) notes.push('images');
      index.set(uid, -1);
      return -1;
    }
    const size = num(d.tileGridSize, grid);
    const span = Math.max(1, Math.round(size / grid));
    tilesets.push({
      name: str(d.identifier) || stem(str(d.relPath)),
      image: baseName(str(d.relPath)),
      cw: size,
      ch: size,
      gap: num(d.spacing),
      margin: num(d.padding),
      cols: num(d.__cWid),
      singles: {},
      span: [span, span],
    });
    index.set(uid, tilesets.length - 1);
    return tilesets.length - 1;
  };
  const layers: InLayer[] = [];
  /* 檔案裡最上面的圖層排在最前面 */
  for (const l of [...used].reverse()) {
    const own = num(l.__gridSize, grid);
    if (own % grid) notes.push('grids');
    const s = setOf(num(l.overrideTilesetUid, num(l.__tilesetDefUid, -1)));
    if (s < 0) continue;
    /* 同一格疊了好幾張：往上再開一層 */
    const stack: (InCell | null)[][] = [];
    for (const t of tilesOf(l)) {
      const [px, py] = list(t.px).map((v) => num(v)) as [number, number];
      const x = Math.floor((px + num(l.__pxTotalOffsetX)) / grid);
      const y = Math.floor((py + num(l.__pxTotalOffsetY)) / grid);
      if (!(x >= 0 && y >= 0 && x < width && y < height)) continue;
      const i = y * width + x;
      let k = stack.findIndex((c) => !c[i]);
      if (k < 0) k = stack.push(new Array<InCell | null>(width * height).fill(null)) - 1;
      const f = num(t.f);
      stack[k]![i] = { s, n: num(t.t), ...turnOf((f & 1) > 0, (f & 2) > 0, false) };
    }
    stack.forEach((cells, k) => {
      layers.push({
        name: `${str(l.__identifier)}${k ? ` ${k + 1}` : ''}`,
        visible: l.visible !== false,
        opacity: num(l.__opacity, 1),
        cells,
      });
    });
  }
  return finish({
    name: str(level.identifier),
    width,
    height,
    background: color(level.__bgColor),
    tilesets,
    layers,
    notes,
    up: false,
  });
}

/* ---------- 讀入 ---------- */

export type MapKind = 'tiled' | 'ldtk';
/** 看內容是哪一種地圖檔；不是地圖回傳 null（圖塊組、圖片…） */
export function mapKind(bytes: Uint8Array): MapKind | null {
  const head = TEXT.decode(bytes.subarray(0, 4096)).trimStart();
  if (head.startsWith('<')) return /<map[\s>]/.test(head) ? 'tiled' : null;
  if (!head.startsWith('{')) return null;
  try {
    const j = obj(JSON.parse(TEXT.decode(bytes)));
    if (obj(j.__header__).app === 'LDtk' && j.defs) return 'ldtk';
    if (Array.isArray(j.layers) && Array.isArray(j.tilesets) && j.tilewidth) return 'tiled';
  } catch {
    /* 不是 JSON */
  }
  return null;
}
/** LDtk 一個檔案有好幾個關卡：它們的名字 */
export function levelNames(bytes: Uint8Array): string[] {
  try {
    return ldtkLevels(obj(JSON.parse(TEXT.decode(bytes)))).map((l) => str(l.identifier));
  } catch {
    return [];
  }
}
/** 讀一個地圖檔；缺圖塊組、關卡的檔案時丟 MissingFiles，讀不了丟 ExchangeError */
export function readMap(
  bytes: Uint8Array,
  fileName: string,
  file: FileLookup,
  level = 0,
): Incoming {
  const kind = mapKind(bytes);
  if (!kind) throw new ExchangeError('format');
  const text = TEXT.decode(bytes);
  if (text.trimStart().startsWith('<')) {
    const x = readXml(text);
    if (x?.tag !== 'map') throw new ExchangeError('format');
    return readTiled(xmlMap(x), stem(fileName), file);
  }
  const raw = obj(JSON.parse(text));
  return kind === 'ldtk' ? readLdtk(raw, level, file) : readTiled(raw, stem(fileName), file);
}
/** 要用到的圖片檔名 */
export const imagesOf = (m: Incoming): string[] => [
  ...new Set(
    m.tilesets.flatMap((t, s) => {
      const used = m.layers.some((l) => l.cells.some((c) => c?.s === s));
      if (!used) return [];
      if (t.image) return [t.image];
      const ids = new Set(m.layers.flatMap((l) => l.cells.map((c) => (c?.s === s ? c.n : -1))));
      return Object.entries(t.singles)
        .filter(([n]) => ids.has(Number(n)))
        .map(([, v]) => v);
    }),
  ),
];
/** 中間格式＋每個圖塊的定義 → 本站的地圖；`defOf` 找不到（完全透明、圖不在）時那一格是空的 */
export function buildMap(
  m: Incoming,
  defOf: (s: number, n: number) => TileDef | undefined,
  fallback: { name: string; background: string },
): TileMap {
  const { width, height } = m;
  const defs: Record<string, TileDef> = {};
  const layers = m.layers.map((l, li): Layer => {
    const cells = new Array<Cell>(width * height).fill(null);
    l.cells.forEach((c, i) => {
      const def = c && defOf(c.s, c.n);
      if (!c || !def) return;
      defs[def.id] = def;
      if (!def.span) {
        cells[i] = placed(def.id, c.r, c.f);
        return;
      }
      const h = turnedSpan(def.span, c.r)[1];
      const x0 = i % width;
      const y0 = Math.floor(i / width) - (m.up ? h - 1 : 0);
      const id = newInstanceId();
      for (const [sx, sy, px, py] of placeParts(def.span, c.r, c.f)) {
        const x = x0 + px;
        const y = y0 + py;
        if (x >= 0 && y >= 0 && x < width && y < height)
          cells[y * width + x] = { t: def.id, r: c.r, f: c.f, i: id, p: [sx, sy] };
      }
    });
    return {
      id: `layer-${li}`,
      name: Array.from(l.name.trim() || `圖層 ${li + 1}`)
        .slice(0, LIMITS.maxName)
        .join(''),
      visible: l.visible,
      locked: false,
      opacity: OPACITIES.reduce((a, b) =>
        Math.abs(b - l.opacity) < Math.abs(a - l.opacity) ? b : a,
      ),
      cells,
    };
  });
  return {
    name: Array.from(m.name || fallback.name)
      .slice(0, LIMITS.maxName)
      .join(''),
    width,
    height,
    background: m.background ?? fallback.background,
    layers,
    defs,
  };
}

/* ---------- 寫出 ---------- */

/** 用到的每一種小格（圖塊、大圖塊的哪一塊），照第一次出現的順序 */
export interface AtlasPart {
  t: string;
  p?: readonly [number, number];
}
export function atlasParts(map: Pick<TileMap, 'layers'>): AtlasPart[] {
  const seen = new Map<string, AtlasPart>();
  for (const l of map.layers)
    for (const c of l.cells) if (c) seen.set(partKey(c), c.p ? { t: c.t, p: c.p } : { t: c.t });
  return [...seen.values()];
}
const partKey = (c: AtlasPart): string => `${c.t}|${c.p ? c.p.join() : ''}`;
/** 圖塊表排幾欄（接近正方形） */
export const atlasCols = (n: number): number => Math.max(1, Math.ceil(Math.sqrt(n)));

/** 本站的地圖 → Tiled 的 .tmj（圖塊組寫在裡面，圖塊表是 `image`） */
export function tiledJson(map: TileMap, image: string, px: number): string {
  const parts = atlasParts(map);
  const ids = new Map(parts.map((p, i) => [partKey(p), i + 1]));
  const cols = atlasCols(parts.length);
  const rows = Math.max(1, Math.ceil(parts.length / cols));
  return JSON.stringify({
    type: 'map',
    version: '1.10',
    tiledversion: '1.11.0',
    orientation: 'orthogonal',
    renderorder: 'right-down',
    infinite: false,
    compressionlevel: -1,
    width: map.width,
    height: map.height,
    tilewidth: px,
    tileheight: px,
    backgroundcolor: map.background,
    nextlayerid: map.layers.length + 1,
    nextobjectid: 1,
    tilesets: [
      {
        firstgid: 1,
        name: stem(image),
        image,
        imagewidth: cols * px,
        imageheight: rows * px,
        tilewidth: px,
        tileheight: px,
        columns: cols,
        tilecount: cols * rows,
        margin: 0,
        spacing: 0,
      },
    ],
    layers: map.layers.map((l, i) => ({
      type: 'tilelayer',
      id: i + 1,
      name: l.name,
      visible: l.visible,
      opacity: l.opacity,
      x: 0,
      y: 0,
      width: map.width,
      height: map.height,
      data: l.cells.map((c) =>
        c ? ids.get(partKey(c))! + (FLAGS.get(`${c.r}${c.f ? 1 : 0}`) ?? 0) : 0,
      ),
    })),
  });
}
