/** 整個標題 → 一塊一塊的立體方塊（每個字一塊），座標已經彎好、轉好、排好。 */
import type { OutlineBook } from '@/core/fonts/outline';
import type { LayerDoc, TitleDoc } from './doc';
import { iconPicture, lettersOf, type Picture, slab } from './glyphs';
import type { Cells } from './letters';
import { paintSkin, rgb, type Side, type Skin, sideTone, type Tile } from './paint';
import { hash } from './textures';

export type Vec = readonly [number, number, number];
/** 主標題一個字的高度 */
export const TALL = 10;

export interface Quads {
  /** 每個四邊形四個點，從外面看是逆時針 */
  pos: Float32Array;
  /** 貼圖位置（像素） */
  uv: Float32Array;
  /** 明暗；正面是 1 */
  tone: Float32Array;
  /** 1＝正面，2＝背面，0＝側面 */
  kind: Uint8Array;
}
export interface Piece {
  layer: string;
  /** 第幾段、這一段的第幾個字 */
  row: number;
  index: number;
  /** 全部的字裡排第幾（動畫照這個順序） */
  order: number;
  skin: Skin;
  faces: Quads;
  /** 描邊：比字大一圈的殼，只畫看得到裡面的那幾面 */
  hull: Float32Array;
  outline: readonly [number, number, number];
  center: Vec;
}
export interface Sources {
  books: ReadonlyMap<string, OutlineBook | null>;
  /** 圖案用的圖片，已經縮成一格一格 */
  pictures: ReadonlyMap<string, Picture | null>;
  /** 當材質的圖片 */
  tiles: ReadonlyMap<string, Tile>;
}
export interface Built {
  pieces: Piece[];
  /** 全部的點（算鏡頭要拍多大） */
  low: Vec;
  high: Vec;
}

/* ---------- 彎曲 ---------- */

type Bend = Pick<
  LayerDoc,
  'arcTop' | 'arcBottom' | 'bow' | 'fan' | 'wrap' | 'ribbon' | 'jitter' | 'keep'
>;
const RAD = Math.PI / 180;
/** 每一列往上累加到哪裡（0～1）；keep＝多出來的高度只給直的筆畫 */
function stretchRows(g: Cells, keep: boolean): number[] {
  const loose: number[] = [];
  const on = (x: number, y: number) => y >= 0 && y < g.h && x < g.w && !!g.cells[y * g.w + x];
  for (let y = 0; y < g.h; y++) {
    /* 只有直的筆畫：和上面或下面那一列一模一樣，而且沒有很長的橫線 */
    const twin = [-1, 1].some((d) => {
      for (let x = 0; x < g.w; x++) if (on(x, y) !== on(x, y + d)) return false;
      return true;
    });
    let [run, most] = [0, 0];
    for (let x = 0; x < g.w; x++) {
      run = on(x, y) ? run + 1 : 0;
      most = Math.max(most, run);
    }
    loose.push(keep && twin && most <= g.h * 0.45 ? 1 : 0);
  }
  const sum = loose.reduce((a, b) => a + b, 0);
  const use = sum ? loose.map((v) => v / sum) : loose.map(() => 1 / g.h);
  const out = [0];
  for (const v of use) out.push((out.at(-1) as number) + v);
  return out;
}
/** 一個點彎到哪裡；half 是整排的一半寬，mid 是這個字的中間 */
function bender(b: Bend, half: number, mid: number, seed: number) {
  const lean = (mid / half) * b.ribbon * RAD * 0.6;
  const tip = b.jitter * RAD * 0.16 * (hash(seed, 1, 5) - 0.5);
  const lift = b.jitter * 0.03 * (hash(seed, 2, 5) - 0.5);
  const fan = (b.fan / 100) * 1.2;
  const wrap = (b.wrap / 100) * 1.4;
  return ([x0, y0, z0]: Vec): Vec => {
    let [x, y, z] = [x0, y0, z0];
    if (tip || lift) {
      const [dx, dy] = [x - mid, y - TALL / 2];
      x = mid + dx * Math.cos(tip) - dy * Math.sin(tip);
      y = TALL / 2 + dx * Math.sin(tip) + dy * Math.cos(tip) + lift;
    }
    if (lean) {
      const dy = y - TALL / 2;
      y = TALL / 2 + dy * Math.cos(lean) - z * Math.sin(lean);
      z = dy * Math.sin(lean) + z * Math.cos(lean);
    }
    const u = x0 / half;
    y += (b.bow / 100) * TALL * (1 - u * u);
    if (Math.abs(fan) > 0.001) {
      const r = half / fan;
      const a = x / r;
      x = (r + y) * Math.sin(a);
      y = (r + y) * Math.cos(a) - r;
    }
    if (Math.abs(wrap) > 0.001) {
      const r = half / wrap;
      const a = x / r;
      x = (r + z) * Math.sin(a);
      z = (r + z) * Math.cos(a) - r;
    }
    return [x, y, z];
  };
}

/* ---------- 一個字 ---------- */

const isPicture = (g: Cells | Picture): g is Picture => 'colors' in g;
class Quadder {
  pos: number[] = [];
  uv: number[] = [];
  tone: number[] = [];
  kind: number[] = [];
  add(
    p: readonly Vec[],
    uv: readonly (readonly [number, number])[],
    tone: number,
    kind: number,
    inner = tone,
  ) {
    for (const v of p) this.pos.push(v[0], v[1], v[2]);
    for (const v of uv) this.uv.push(v[0], v[1]);
    this.tone.push(tone, tone, inner, inner);
    this.kind.push(kind, kind, kind, kind);
  }
  done(): Quads {
    return {
      pos: Float32Array.from(this.pos),
      uv: Float32Array.from(this.uv),
      tone: Float32Array.from(this.tone),
      kind: Uint8Array.from(this.kind),
    };
  }
}
interface Block {
  g: Cells | Picture;
  /** 左邊在哪裡、一格多大 */
  x: number;
  y: number;
  c: number;
  deep: number;
  rim: number;
  skin: Skin;
  /** 直的方向怎麼拉長 */
  tall: (x: number, row: number) => number;
  move: (p: Vec) => Vec;
  tone: (side: Side) => number;
}
function blockQuads({ g, x: x0, c, deep, rim, skin, tall, move, tone }: Block) {
  const q = new Quadder();
  const shell: number[] = [];
  const { w, h, cells } = g;
  const { t } = skin;
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && !!cells[y * w + x];
  const X = (i: number) => x0 + i * c;
  /* 描邊超出字的部分：往外推同樣的距離 */
  const at = (i: number, j: number, z: number, dx = 0, dy = 0): Vec =>
    move([X(i) + dx, tall(X(i), j) + dy, z]);
  const [fx, fy] = skin.front;
  const own = isPicture(g);
  /* 筆畫之間的窄縫，越裡面越暗；縫越窄越暗，字才看得清楚 */
  const reach = Math.max(1, Math.round(2.4 / c));
  const slit = (side: Side, i: number, j: number) => {
    const [dx, dy] = { top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0] }[side] as [
      number,
      number,
    ];
    for (let k = 1; k <= reach; k++)
      if (on(i + dx * (k + 1), j + dy * (k + 1))) return 1 - ((k * c) / 2.4) * 0.75;
    return 0;
  };
  const wall = (side: Side, i: number, j: number) => {
    const dark = slit(side, i, j);
    const [near, far] = [1 - dark * 0.86, 1 - dark * 0.96];
    const [a, b]: [[number, number], [number, number]] =
      side === 'top'
        ? [
            [i, j],
            [i + 1, j],
          ]
        : side === 'bottom'
          ? [
              [i + 1, j + 1],
              [i, j + 1],
            ]
          : side === 'left'
            ? [
                [i, j + 1],
                [i, j],
              ]
            : [
                [i + 1, j],
                [i + 1, j + 1],
              ];
    const p = [at(...a, 0), at(...b, 0), at(...b, -deep), at(...a, -deep)];
    if (own) {
      const m: [number, number] = [fx + (i + 0.5) * t, fy + (j + 0.5) * t];
      q.add(p, [m, m, m, m], tone(side) * near, 0, tone(side) * far);
      return;
    }
    const [sx, sy] = skin.sides[side];
    const flat = side === 'top' || side === 'bottom';
    const [u, v] = [sx + (flat ? a[0] : a[1]) * t, sx + (flat ? b[0] : b[1]) * t];
    q.add(
      p,
      [
        [u, sy],
        [v, sy],
        [v, sy + skin.deep],
        [u, sy + skin.deep],
      ],
      near,
      0,
      far,
    );
  };
  const push = (...p: Vec[]) => {
    for (const v of p) shell.push(v[0], v[1], v[2]);
  };
  const back = -deep - rim;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      if (!on(i, j)) continue;
      const [u0, u1, v0, v1] = [fx + i * t, fx + (i + 1) * t, fy + j * t, fy + (j + 1) * t];
      q.add(
        [at(i, j + 1, 0), at(i + 1, j + 1, 0), at(i + 1, j, 0), at(i, j, 0)],
        [
          [u0, v1],
          [u1, v1],
          [u1, v0],
          [u0, v0],
        ],
        1,
        1,
      );
      q.add(
        [at(i + 1, j + 1, -deep), at(i, j + 1, -deep), at(i, j, -deep), at(i + 1, j, -deep)],
        [
          [u1, v1],
          [u0, v1],
          [u0, v0],
          [u1, v0],
        ],
        0.8,
        2,
      );
      const [up, down, left, right] = [!on(i, j - 1), !on(i, j + 1), !on(i - 1, j), !on(i + 1, j)];
      if (up) wall('top', i, j);
      if (down) wall('bottom', i, j);
      if (left) wall('left', i, j);
      if (right) wall('right', i, j);
      if (!rim) continue;
      const edge =
        up ||
        down ||
        left ||
        right ||
        !on(i - 1, j - 1) ||
        !on(i + 1, j - 1) ||
        !on(i - 1, j + 1) ||
        !on(i + 1, j + 1);
      if (!edge) continue;
      const k = (a: number, b: number, z: number): Vec =>
        at(i + a, j + b, z, a ? rim : -rim, b ? -rim : rim);
      const [f, r] = [0, back];
      if (up) push(k(0, 0, f), k(1, 0, f), k(1, 0, r), k(0, 0, r));
      if (down) push(k(1, 1, f), k(0, 1, f), k(0, 1, r), k(1, 1, r));
      if (left) push(k(0, 1, f), k(0, 0, f), k(0, 0, r), k(0, 1, r));
      if (right) push(k(1, 0, f), k(1, 1, f), k(1, 1, r), k(1, 0, r));
      push(k(1, 1, r), k(0, 1, r), k(0, 0, r), k(1, 0, r));
      push(k(0, 1, f), k(1, 1, f), k(1, 0, f), k(0, 0, f));
    }
  return { faces: q.done(), hull: Float32Array.from(shell) };
}

/* ---------- 位置 ---------- */

/** 先轉再移：x、y、z 三個方向的角度（度） */
export function turn([x, y, z]: Vec, rx: number, ry: number, rz: number): Vec {
  const [a, b, c] = [rx * RAD, ry * RAD, rz * RAD];
  const [y1, z1] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
  const [x2, z2] = [x * Math.cos(b) + z1 * Math.sin(b), z1 * Math.cos(b) - x * Math.sin(b)];
  return [x2 * Math.cos(c) - y1 * Math.sin(c), x2 * Math.sin(c) + y1 * Math.cos(c), z2];
}
/** 副標與小字：比主標題小、朝下傾斜 */
const PLACE = {
  main: { size: 1, tip: 0, gap: 1.1, z: 0 },
  sub: { size: 0.62, tip: 32, gap: 0.7, z: -0.4 },
  small: { size: 0.3, tip: 14, gap: 0.5, z: 1 },
  free: { size: 1, tip: 0, gap: 0, z: 0 },
} as const;

const cache = new Map<string, Skin>();
/** 只改位置、彎曲、鏡頭的時候不用重新上色 */
function skinOf(
  l: LayerDoc,
  g: Cells | Picture,
  name: string,
  offset: number,
  deep: number,
  tile: Tile | null,
) {
  const { tex, colors, pattern, seed, hue, sat, bright, contrast, finish, side, sideColor } = l;
  const key = JSON.stringify([
    name,
    offset,
    deep,
    tile ? pattern?.id : '',
    tex,
    colors,
    seed,
    hue,
    sat,
    bright,
    contrast,
    finish.map((f) => [f.kind, f.color, f.power, f.size]),
    side,
    sideColor,
    l.shade,
    l.outlineColor,
    l.own,
  ]);
  const hit = cache.get(key);
  if (hit) {
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  const made = paintSkin(l, g, offset, deep, tile, offset);
  cache.set(key, made);
  if (cache.size > 400) cache.delete(cache.keys().next().value as string);
  return made;
}
const nameOf = (g: Cells, id: string) => {
  let n = g.w * 31 + g.h;
  for (const v of g.cells) n = (Math.imul(n, 33) + v) | 0;
  return `${id}:${g.w}x${g.h}:${n}`;
};

interface Item {
  l: LayerDoc;
  g: Cells | Picture;
  x: number;
  c: number;
  index: number;
  id: string;
}
export function buildTitle(d: Pick<TitleDoc, 'layers'>, src: Sources): Built {
  const pieces: Piece[] = [];
  const shown = d.layers.filter((l) => !l.hidden);
  /* 一行一行：接在後面的和前一段同一行 */
  const lines: LayerDoc[][] = [];
  for (const l of shown) {
    const last = lines.at(-1);
    const head = last?.[0];
    if (l.kind === 'text' && l.join && head?.kind === 'text') last?.push(l);
    else lines.push([l]);
  }
  const laid = lines.map((list, row) => {
    const items: Item[] = [];
    let x = 0;
    let none = true;
    for (const l of list) {
      if (l.kind === 'shape') {
        const g =
          l.shape === 'icon'
            ? iconPicture(l.icon)
            : l.shape === 'slab'
              ? slab(l)
              : (src.pictures.get(l.id) ?? null);
        if (!g) continue;
        const c =
          l.shape === 'icon' ? TALL / 28 : l.shape === 'slab' ? 1 : TALL / Math.max(g.w, g.h);
        items.push({ l, g, x: 0, c, index: 0, id: l.shape === 'icon' ? l.icon : l.id });
        x = g.w * c;
        continue;
      }
      const gap = (l.gap / 100) * TALL;
      lettersOf(l, src.books.get(l.id) ?? null).forEach(({ char, cells: g }, index) => {
        if (!g) {
          x += char.trim() ? 0 : (l.space / 100) * TALL;
          return;
        }
        const c = TALL / g.h;
        if (!none) x += gap;
        none = false;
        items.push({ l, g, x, c, index, id: char });
        x += g.w * c;
      });
    }
    return { row, head: list[0] as LayerDoc, items, wide: x };
  });
  /* 主標題一行一行往下排，再來是副標、小字 */
  const spots = new Map<number, { y: number; z: number }>();
  const mains = laid.filter(
    (v) => v.head.kind === 'text' && v.head.place === 'main' && v.items.length,
  );
  const sizeOf = (l: LayerDoc) => (l.size / 100) * PLACE[l.place].size;
  let y = 0;
  mains.forEach((v, i) => {
    const s = sizeOf(v.head);
    y -= (i ? PLACE.main.gap : 0) + (Math.max(0, v.head.arcTop) * s) / 25 + TALL * s;
    spots.set(v.row, { y, z: 0 });
    y -= (Math.max(0, v.head.arcBottom) * s) / 25;
  });
  const middle = y / 2;
  const floor = y;
  /* 小字疊在主標題的下緣；有小字時副標往下讓一點 */
  const banner = laid.some(
    (v) => v.head.kind === 'text' && v.head.place === 'small' && v.items.length,
  );
  for (const place of ['sub', 'small'] as const) {
    const p = PLACE[place];
    const from = !mains.length ? 0 : place === 'small' ? 0.5 : banner ? -1.3 : 0;
    let [sy, sz] = [floor + from, p.z];
    for (const v of laid) {
      if (v.head.kind !== 'text' || v.head.place !== place || !v.items.length) continue;
      const s = sizeOf(v.head);
      const long = TALL * s + p.gap;
      const a = (p.tip + v.head.rx) * RAD;
      sy -= long * Math.cos(a);
      sz -= long * Math.sin(a);
      spots.set(v.row, { y: sy, z: sz });
    }
  }

  let order = 0;
  for (const { row, head, items, wide } of laid) {
    const half = Math.max(wide / 2, TALL / 2);
    const s = sizeOf(head);
    const p = PLACE[head.place];
    const spot = spots.get(row);
    for (const { l, g, x, c, index, id } of items) {
      const text = l.kind === 'text';
      const y0 = text ? 0 : (TALL - g.h * c) / 2;
      const x0 = x - wide / 2;
      const deep = (l.depth / 100) * TALL;
      const t = Math.max(1, Math.round(40 / g.h));
      const tile = l.tex === 'image' && l.pattern ? (src.tiles.get(l.pattern.id) ?? null) : null;
      const skin = skinOf(l, g, nameOf(g, id), text ? Math.round((x / c) * t) : 0, deep / c, tile);
      const mid = x0 + (g.w * c) / 2;
      const bend = bender(head, half, mid, row * 50 + index + l.seed);
      const loose = stretchRows(g, head.keep);
      const [rise, sink] = [(head.arcTop / 100) * TALL * 4, (head.arcBottom / 100) * TALL * 4];
      const tall = (px: number, j: number) => {
        const u = Math.min(1.2, Math.abs(px / half)) ** 2;
        const grow = (rise + sink) * u * 0.1;
        /* 太往內縮時留住最小的高度 */
        const more = Math.max(-0.7 * g.h * c, grow);
        return y0 + (g.h - j) * c + more * (1 - (loose[j] as number)) - sink * u * 0.1;
      };
      const move = (v: Vec): Vec => {
        const b = bend(v);
        if (text && head.place !== 'free') {
          /* 站在那一行的底線上；朝下傾斜的繞著自己的底轉 */
          const r = turn([b[0] * s, b[1] * s, b[2] * s], p.tip + head.rx, head.ry, head.rz);
          return [
            r[0] + head.x / 10,
            r[1] + (spot?.y ?? 0) + head.y / 10,
            r[2] + (spot?.z ?? 0) + head.z / 10,
          ];
        }
        const r = turn([b[0] * s, (b[1] - TALL / 2) * s, b[2] * s], head.rx, head.ry, head.rz);
        return [r[0] + head.x / 10, r[1] + middle + head.y / 10, r[2] + head.z / 10];
      };
      const { faces, hull } = blockQuads({
        g: isPicture(g) && !l.own ? { w: g.w, h: g.h, cells: g.cells } : g,
        x: x0,
        y: y0,
        c,
        deep,
        rim: (l.outline / 100) * TALL,
        skin,
        tall,
        move,
        tone: (side) => sideTone(l, side),
      });
      pieces.push({
        layer: l.id,
        row,
        index,
        order: order++,
        skin,
        faces,
        hull,
        outline: rgb(l.outlineColor),
        center: move([mid, y0 + (g.h * c) / 2, -deep / 2]),
      });
    }
  }
  const low: [number, number, number] = [0, 0, 0];
  const high: [number, number, number] = [0, 0, 0];
  let first = true;
  for (const q of pieces)
    for (const list of [q.faces.pos, q.hull])
      for (let i = 0; i < list.length; i += 3)
        for (let k = 0; k < 3; k++) {
          const v = list[i + k] as number;
          if (first || v < (low[k] as number)) low[k] = v;
          if (first || v > (high[k] as number)) high[k] = v;
          if (k === 2) first = false;
        }
  return { pieces, low, high };
}
