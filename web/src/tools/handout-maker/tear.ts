/**
 * 撕碎與碎紙機拼圖（2026-12-07，規格 F63～F67、3.17；做法本站自己設計）。
 *
 * 裂口是一條條「切線」：直的（x 是 y 的函數）或橫的（y 是 x 的函數），由一條斜直線加上起伏（低頻的波＋高頻的鋸齒）組成。
 * 每個像素依「像素中心在每條切線的哪一側」決定屬於哪一片（不做反鋸齒）：相鄰的碎片共用同一條裂口，
 * 照位置拼回去和整張逐像素相同，沒有縫也沒有重疊。
 *
 * 座標是畫面 px；切成碎片時依輸出的倍率逐像素判斷。
 */
import { createRandom, type Random } from '@/core/timeline';
import type { TearSettings } from './evidence';

export interface Cut {
  /** 'v'：x＝f(y)（直的裂口）；'h'：y＝f(x)（橫的裂口） */
  dir: 'v' | 'h';
  /** 起點、終點（沿著另一軸的 0 與全長處）的位置 */
  from: number;
  to: number;
  /** 起伏的幅度（畫面 px） */
  amp: number;
  /** 起伏（t＝沿著裂口的位置，回傳 −1～1） */
  wave: (t: number) => number;
}

export interface TearGeometry {
  cuts: Cut[];
  /** 'seq'：切線不交叉，碎片＝在幾條切線的正側；'grid'：一橫一直，四片 */
  layout: 'seq' | 'grid';
  count: number;
}

/** 起伏：兩個低頻的波（波長 70～220 px）＋每 5 px 一個亂數的鋸齒（線性內插） */
function makeWave(r: Random, jagged: number): (t: number) => number {
  const f1 = (Math.PI * 2) / (70 + r.next() * 80);
  const f2 = (Math.PI * 2) / (140 + r.next() * 80);
  const p1 = r.next() * Math.PI * 2;
  const p2 = r.next() * Math.PI * 2;
  const n = 512;
  const jag = Array.from({ length: n + 1 }, () => r.signed());
  return (t) => {
    const low = 0.6 * Math.sin(t * f1 + p1) + 0.4 * Math.sin(t * f2 + p2);
    const u = Math.abs(t) / 5;
    const i = Math.floor(u) % n;
    const f = u - Math.floor(u);
    const hi = jag[i] * (1 - f) + jag[i + 1] * f;
    return low * (1 - jagged) + hi * jagged;
  };
}

/** 依設定產生切線（同一組設定與大小每次一樣） */
export function tearGeometry(t: TearSettings, W: number, H: number): TearGeometry {
  const r = createRandom(t.seed * 4049 + 17);
  const k = t.rough / 100;
  const tearAmp = k * Math.min(W, H) * 0.035;
  const cut = (dir: 'v' | 'h', from: number, to: number, amp: number, jag = 0.4): Cut => ({
    dir,
    from,
    to,
    amp,
    wave: makeWave(r, jag),
  });
  switch (t.mode) {
    case 'h2': {
      const a = H * (0.5 + r.signed() * 0.08);
      return { cuts: [cut('h', a, a + r.signed() * H * 0.08, tearAmp)], layout: 'seq', count: 2 };
    }
    case 'v2': {
      const a = W * (0.5 + r.signed() * 0.08);
      return { cuts: [cut('v', a, a + r.signed() * W * 0.08, tearAmp)], layout: 'seq', count: 2 };
    }
    case 'diag3': {
      const slant = W * (0.1 + r.next() * 0.08) * (r.next() < 0.5 ? -1 : 1);
      const a = W * (0.3 + r.signed() * 0.04) - slant / 2;
      const b = W * (0.68 + r.signed() * 0.04) - slant / 2;
      return {
        cuts: [
          cut('v', a, a + slant, tearAmp),
          cut('v', b, b + slant * (0.8 + r.next() * 0.4), tearAmp),
        ],
        layout: 'seq',
        count: 3,
      };
    }
    case 'cross4': {
      const a = H * (0.5 + r.signed() * 0.06);
      const b = W * (0.5 + r.signed() * 0.06);
      return {
        cuts: [
          cut('h', a, a + r.signed() * H * 0.05, tearAmp),
          cut('v', b, b + r.signed() * W * 0.05, tearAmp),
        ],
        layout: 'grid',
        count: 4,
      };
    }
    case 'shred': {
      const n = t.strips;
      const amp = 0.3 + k * 1.2;
      const cuts: Cut[] = [];
      for (let i = 1; i < n; i++) {
        const a = (W * i) / n + r.signed() * 0.6;
        cuts.push(cut('v', a, a + r.signed() * 0.8, amp, 0.7));
      }
      return { cuts, layout: 'seq', count: n };
    }
    default:
      return { cuts: [], layout: 'seq', count: 1 };
  }
}

/** 切線在 t（沿著它的位置）處的位置（畫面 px） */
export function cutAt(c: Cut, t: number, len: number): number {
  return c.from + ((c.to - c.from) * t) / Math.max(1, len) + c.amp * c.wave(t);
}

/**
 * 每個像素屬於哪一片：pw × ph 的輸出（倍率 scale），以像素中心判斷。
 */
export function labelPixels(
  g: TearGeometry,
  W: number,
  H: number,
  pw: number,
  ph: number,
  scale: number,
): Uint8Array {
  const job = labelJob(g, W, H, pw, ph, scale);
  job.rows(0, ph);
  return job.out;
}

/** 分段標記（2026-12-07 修正輪：大張的碎片 ZIP 可以分批做、顯示進度、取消）：`rows(j0, j1)` 標記第 j0～j1 − 1 列 */
export interface LabelJob {
  out: Uint8Array;
  rows: (j0: number, j1: number) => void;
}

export function labelJob(
  g: TearGeometry,
  W: number,
  H: number,
  pw: number,
  ph: number,
  scale: number,
): LabelJob {
  const out = new Uint8Array(pw * ph);
  /* 直的裂口：每一列（y）一個位置；橫的：每一行（x）一個位置 */
  const rowPos = g.cuts.map((c) =>
    c.dir === 'v'
      ? Float64Array.from({ length: ph }, (_, j) => cutAt(c, (j + 0.5) / scale, H))
      : null,
  );
  const colPos = g.cuts.map((c) =>
    c.dir === 'h'
      ? Float64Array.from({ length: pw }, (_, i) => cutAt(c, (i + 0.5) / scale, W))
      : null,
  );
  const rows = (j0: number, j1: number): void => {
    for (let j = j0; j < Math.min(j1, ph); j++) {
      const y = (j + 0.5) / scale;
      for (let i = 0; i < pw; i++) {
        const x = (i + 0.5) / scale;
        let k = 0;
        if (g.layout === 'grid') {
          const below = y >= (colPos[0] as Float64Array)[i] ? 1 : 0;
          const right = x >= (rowPos[1] as Float64Array)[j] ? 1 : 0;
          k = below * 2 + right;
        } else
          for (let c = 0; c < g.cuts.length; c++) {
            const rp = rowPos[c];
            const cp = colPos[c];
            if (rp ? x >= rp[j] : y >= (cp as Float64Array)[i]) k++;
          }
        out[j * pw + i] = k;
      }
    }
  };
  return { out, rows };
}

export interface Piece {
  /** 第幾片（0 起） */
  index: number;
  /** 裁掉透明的空白之後的範圍（輸出像素） */
  x: number;
  y: number;
  width: number;
  height: number;
  /** 這一片的像素（RGBA，width × height；別片的地方透明） */
  data: Uint8ClampedArray;
}

/**
 * 把整張（RGBA、pw × ph）切成碎片：每片只留自己的像素、裁掉透明的空白（沒有任何不透明像素的碎片不輸出）。
 */
export function cutPieces(
  rgba: Uint8ClampedArray,
  labels: Uint8Array,
  pw: number,
  ph: number,
  count: number,
): Piece[] {
  const box = pieceBoxes(count, pw, ph);
  growBoxes(box, rgba, labels, pw, 0, ph);
  const out: Piece[] = [];
  box.forEach((b, k) => {
    const p = cutPiece(rgba, labels, pw, b, k);
    if (p) out.push(p);
  });
  return out;
}

/** 每片的範圍（還沒有像素時 x1 < 0） */
export interface PieceBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export const pieceBoxes = (count: number, pw: number, ph: number): PieceBox[] =>
  Array.from({ length: count }, () => ({ x0: pw, y0: ph, x1: -1, y1: -1 }));

/** 第 j0～j1 − 1 列不透明的像素撐開所屬那片的範圍 */
export function growBoxes(
  box: PieceBox[],
  rgba: Uint8ClampedArray,
  labels: Uint8Array,
  pw: number,
  j0: number,
  j1: number,
): void {
  for (let j = j0; j < j1; j++)
    for (let i = 0; i < pw; i++) {
      const p = j * pw + i;
      if (!rgba[p * 4 + 3]) continue;
      const b = box[labels[p]];
      if (!b) continue;
      if (i < b.x0) b.x0 = i;
      if (i > b.x1) b.x1 = i;
      if (j < b.y0) b.y0 = j;
      if (j > b.y1) b.y1 = j;
    }
}

/** 第 k 片：範圍裡屬於這片的像素（別片的地方透明）；沒有像素時 null */
export function cutPiece(
  rgba: Uint8ClampedArray,
  labels: Uint8Array,
  pw: number,
  b: PieceBox,
  k: number,
): Piece | null {
  if (b.x1 < 0) return null;
  const w = b.x1 - b.x0 + 1;
  const h = b.y1 - b.y0 + 1;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const p = (b.y0 + j) * pw + (b.x0 + i);
      if (labels[p] !== k) continue;
      const s = p * 4;
      const d = (j * w + i) * 4;
      data[d] = rgba[s];
      data[d + 1] = rgba[s + 1];
      data[d + 2] = rgba[s + 2];
      data[d + 3] = rgba[s + 3];
    }
  return { index: k, x: b.x0, y: b.y0, width: w, height: h, data };
}

export interface ScatterPlace {
  /** 位移（畫面 px） */
  dx: number;
  dy: number;
  /** 傾斜（度） */
  rot: number;
}

/** 散開時每一片的位移與傾斜（間距、傾斜、種子決定） */
export function scatterPlaces(t: TearSettings, g: TearGeometry): ScatterPlace[] {
  const r = createRandom(t.seed * 7349 + 3);
  const n = g.count;
  const tiltMax = t.mode === 'shred' ? 2 : 4;
  const vertical = g.cuts[0]?.dir === 'h' && g.layout === 'seq';
  return Array.from({ length: n }, (_, k) => {
    let dx = 0;
    let dy = 0;
    if (g.layout === 'grid') {
      dx = ((k % 2) - 0.5) * t.gap;
      dy = (Math.floor(k / 2) - 0.5) * t.gap;
    } else if (vertical) dy = (k - (n - 1) / 2) * t.gap;
    else dx = (k - (n - 1) / 2) * t.gap;
    const rot = t.tilt ? r.signed() * tiltMax : 0;
    return { dx, dy, rot };
  });
}

/** 散開時整張要多留的邊（畫面 px）：左右、上下 */
export function scatterPad(
  t: TearSettings,
  g: TearGeometry,
  W: number,
  H: number,
): { x: number; y: number } {
  const tilt = t.tilt ? Math.ceil(Math.max(W, H) * 0.05) : 0;
  const shadow = 8;
  const cols = g.layout === 'grid' ? 2 : g.cuts[0]?.dir === 'h' ? 1 : g.count;
  const rows = g.layout === 'grid' ? 2 : g.cuts[0]?.dir === 'h' ? g.count : 1;
  return {
    x: ((cols - 1) * t.gap) / 2 + tilt + shadow,
    y: ((rows - 1) * t.gap) / 2 + tilt + shadow,
  };
}
