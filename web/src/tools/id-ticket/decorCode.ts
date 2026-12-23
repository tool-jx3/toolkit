/**
 * 裝飾用的條碼（2026-12-23）：看起來像條碼的圖案，照亂數種子畫，掃不出內容。真的可以掃的條碼在 code128.ts。
 * 純函式（Node 也能跑），用 `core/vector` 的形狀，所以同一張可以存 PNG 與 SVG。
 */
import { asBool, asHex, asInt, asOneOf, asRecord, asText } from '@/core/storage';
import { PICTURE_MONO, type Picture, type Shape } from '@/core/vector';
import { circle, createRandom, num, path, rect, text } from '@/core/vector/kit';

export const CODE_KINDS = [
  'bars',
  'post',
  'stack',
  'grid',
  'dots',
  'hex',
  'ring',
  'slant',
] as const;
export type CodeKind = (typeof CODE_KINDS)[number];
/** 直條上緣的輪廓 */
export const CODE_EDGES = ['flat', 'city', 'hill', 'pulse', 'wave', 'drip'] as const;
export type CodeEdge = (typeof CODE_EDGES)[number];
export interface DecorCode {
  kind: CodeKind;
  edge: CodeEdge;
  /** 有多細（格數、條數） */
  detail: number;
  /** 黑的占多少（%） */
  density: number;
  seed: number;
  /** 寬是高的幾 %（直條與堆疊） */
  aspect: number;
  color: string;
  paper: string;
  /** 顏色對調 */
  invert: boolean;
  /** 不畫底色 */
  clear: boolean;
  /** 下面的字；{n} 換成號碼 */
  caption: string;
  count: number;
}
export const initialCode = (): DecorCode => ({
  kind: 'bars',
  edge: 'flat',
  detail: 46,
  density: 50,
  seed: 1,
  aspect: 240,
  color: '#151518',
  paper: '#ffffff',
  invert: false,
  clear: false,
  caption: '',
  count: 1,
});
export const CODE_COUNT_MAX = 50;
export function normalizeCode(raw: unknown): DecorCode {
  const d = asRecord(raw);
  const f = initialCode();
  return {
    kind: asOneOf(d.kind, CODE_KINDS, f.kind),
    edge: asOneOf(d.edge, CODE_EDGES, f.edge),
    detail: asInt(d.detail, f.detail, 8, 100),
    density: asInt(d.density, f.density, 15, 85),
    seed: asInt(d.seed, f.seed, 1, 99999),
    aspect: asInt(d.aspect, f.aspect, 60, 500),
    color: asHex(d.color, f.color),
    paper: asHex(d.paper, f.paper),
    invert: asBool(d.invert, f.invert),
    clear: asBool(d.clear, f.clear),
    caption: asText(d.caption, f.caption, 40),
    count: asInt(d.count, f.count, 1, CODE_COUNT_MAX),
  };
}
/** 一排黑白相間的條：回傳黑條的 [起點, 寬]，合起來正好 n 格 */
export function barRow(n: number, density: number, next: () => number): [number, number][] {
  const out: [number, number][] = [];
  const d = density / 100;
  /* 1～4 格；越黑，黑條越寬、空隙越窄 */
  const pick = (heavy: number) => 1 + Math.min(3, Math.floor(next() ** (1.7 - heavy) * 3.4));
  let x = 0;
  while (x < n) {
    const w = Math.min(n - x, pick(d));
    out.push([x, w]);
    x += w + pick(1 - d);
  }
  /* 右邊也要是黑條，看起來才完整 */
  const last = out.at(-1);
  if (last && last[0] + last[1] < n) out.push([n - 1, 1]);
  return out;
}
const HEIGHT = 500;
const QUIET = 40;
/** 上緣（0＝最高、1＝最低） */
function edgeOf(kind: CodeEdge, seed: number): (t: number) => number {
  const r = createRandom(`edge-${kind}-${seed}`);
  switch (kind) {
    case 'city': {
      const tops = Array.from({ length: 9 }, () => r.range(0, 0.55));
      return (t) => tops[Math.min(8, Math.floor(t * 9))]!;
    }
    case 'hill': {
      const peaks = Array.from({ length: 4 }, (_, i) => [
        (i + r.range(0.2, 0.8)) / 4,
        r.range(0.45, 1),
        r.range(0.14, 0.26),
      ]);
      return (t) =>
        0.72 - 0.72 * Math.max(0, ...peaks.map(([x, h, w]) => h! * (1 - Math.abs(t - x!) / w!)));
    }
    case 'pulse': {
      const beats = [r.range(0.16, 0.3), r.range(0.44, 0.56), r.range(0.72, 0.86)];
      return (t) => {
        const near = Math.min(...beats.map((b) => Math.abs(t - b)));
        return near < 0.022 ? 0 : near < 0.05 ? 0.3 : near < 0.075 ? 0.66 : 0.52;
      };
    }
    case 'wave': {
      const [f, p] = [r.range(1.4, 2.8), r.range(0, 6)];
      return (t) => 0.22 + 0.22 * Math.sin(t * Math.PI * 2 * f + p);
    }
    default:
      return () => 0;
  }
}
export function codePicture(raw: DecorCode, index = 0): Picture {
  const d = raw;
  const seed = d.seed + index;
  const r = createRandom(`code-${d.kind}-${seed}`);
  const next = () => r.next();
  const [ink, back] = d.invert ? [d.paper, d.color] : [d.color, d.paper];
  const H = HEIGHT;
  const square = ['grid', 'dots', 'hex', 'ring'].includes(d.kind);
  const W = square ? H : Math.round((H * d.aspect) / 100);
  const hit = () => next() * 100 < d.density;
  const items: Shape[] = [];
  let p = '';
  const box = (x: number, y: number, w: number, h: number) => {
    p += `M${num(x)} ${num(y)}h${num(w)}v${num(h)}h${num(-w)}Z`;
  };
  switch (d.kind) {
    case 'bars': {
      const n = Math.round(d.detail * 2.6);
      const k = W / n;
      const top = edgeOf(d.edge, seed);
      for (const [x, w] of barRow(n, d.density, next)) {
        const t = top((x + w / 2) / n) * H;
        const drip = d.edge === 'drip' ? next() ** 2.4 * H * 0.42 : 0;
        /* 滴下來的：上面平、下面長短不一 */
        if (d.edge === 'drip') {
          const h = H * 0.56 + drip;
          const q = (w * k) / 2;
          p += `M${num(x * k)} 0h${num(w * k)}v${num(h - q)}a${num(q)} ${num(q)} 0 0 1 ${num(-w * k)} 0Z`;
        } else box(x * k, t, w * k, H - t);
      }
      break;
    }
    case 'post': {
      const n = Math.round(d.detail * 1.2);
      const k = W / n;
      const wide = k * (0.25 + (d.density / 100) * 0.55);
      for (let i = 0; i < n; i++) {
        const kind = r.int(0, 3);
        const [a, b] = [
          [0.36, 0.64],
          [0, 0.64],
          [0.36, 1],
          [0, 1],
        ][kind] as [number, number];
        box(i * k, a * H, wide, (b - a) * H);
      }
      break;
    }
    case 'stack': {
      const rows = Math.max(3, Math.round(d.detail / 7));
      const n = Math.round(d.detail * 1.7);
      const k = W / n;
      const h = H / rows;
      const side = 5;
      for (let y = 0; y < rows; y++) {
        for (const x of [0, 3, n - 5, n - 2])
          box(x * k, y * h, (x === 3 || x === n - 5 ? 1 : 2) * k, h);
        for (const [x, w] of barRow(n - side * 2, d.density, next))
          box((x + side) * k, y * h, w * k, h - 3);
      }
      break;
    }
    case 'grid': {
      const n = Math.round(d.detail * 0.45) + 6;
      const k = W / n;
      /* 角落的記號故意和 QR code 不一樣，手機才不會想掃 */
      const mark = Math.max(3, Math.round(n * 0.2));
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const corner = (x < mark + 1 && y < mark + 1) || (x >= n - mark - 1 && y >= n - mark - 1);
          if (!corner && hit()) box(x * k, y * k, k + 0.4, k + 0.4);
        }
      for (const at of [0, (n - mark) * k]) {
        const s = mark * k;
        p += `M${num(at + s / 2)} ${num(at)}l${num(s / 2)} ${num(s / 2)}l${num(-s / 2)} ${num(s / 2)}l${num(-s / 2)} ${num(-s / 2)}Z`;
      }
      break;
    }
    case 'dots': {
      const n = Math.round(d.detail * 0.45) + 6;
      const k = W / n;
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          if (!hit()) continue;
          const q = k * r.pick([0.2, 0.32, 0.44]);
          const [cx, cy] = [(x + 0.5) * k, (y + 0.5) * k];
          p += `M${num(cx - q)} ${num(cy)}a${num(q)} ${num(q)} 0 1 0 ${num(q * 2)} 0a${num(q)} ${num(q)} 0 1 0 ${num(-q * 2)} 0Z`;
        }
      break;
    }
    case 'hex': {
      const n = Math.round(d.detail * 0.36) + 5;
      const k = W / (n + 0.5);
      const q = (k / Math.sqrt(3)) * 0.92;
      const rows = Math.floor((H - q * 2) / (k * 0.866)) + 1;
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < n; x++) {
          const [cx, cy] = [(x + 0.5 + (y % 2) / 2) * k, q + y * k * 0.866];
          if (Math.hypot(cx - W / 2, cy - H / 2) < H * 0.13 || !hit()) continue;
          p += `${Array.from({ length: 6 }, (_, i) => {
            const a = (i / 6 + 1 / 12) * Math.PI * 2;
            return `${i ? 'L' : 'M'}${num(cx + Math.cos(a) * q)} ${num(cy + Math.sin(a) * q)}`;
          }).join('')}Z`;
        }
      for (const q2 of [0.115, 0.07, 0.028])
        items.push(circle(W / 2, H / 2, H * q2, { stroke: ink, width: H * 0.02 }));
      break;
    }
    case 'ring': {
      const rows = Math.max(3, Math.round(d.detail / 9));
      const inner = H * 0.14;
      const gap = (H / 2 - inner) / rows;
      for (let y = 0; y < rows; y++) {
        const [a, b] = [inner + y * gap, inner + (y + 0.8) * gap];
        const n = Math.round(d.detail * 0.5 + y * d.detail * 0.18);
        const start = next() * Math.PI * 2;
        for (const [x, w] of barRow(n, d.density, next)) {
          if (x + w >= n) continue;
          const [s, e] = [start + (x / n) * Math.PI * 2, start + ((x + w) / n) * Math.PI * 2];
          const at = (q: number, t: number) =>
            `${num(W / 2 + Math.cos(t) * q)} ${num(H / 2 + Math.sin(t) * q)}`;
          const big = e - s > Math.PI ? 1 : 0;
          p += `M${at(a, s)}L${at(b, s)}A${num(b)} ${num(b)} 0 ${big} 1 ${at(b, e)}L${at(a, e)}A${num(a)} ${num(a)} 0 ${big} 0 ${at(a, s)}Z`;
        }
      }
      items.push(circle(W / 2, H / 2, H * 0.075, { fill: ink }));
      break;
    }
    default: {
      const n = Math.round(d.detail * 2.4);
      const k = W / n;
      const lean = H * 0.32;
      for (const [x, w] of barRow(n, d.density, next)) {
        const scale = (W - lean) / W;
        const [a, b] = [x * k * scale, w * k * scale];
        p += `M${num(a + lean)} 0h${num(b)}L${num(a + b)} ${H}h${num(-b)}Z`;
      }
    }
  }
  items.unshift(path(p, { fill: ink }));
  const words = d.caption.replaceAll('{n}', String(seed).padStart(5, '0')).trim();
  const foot = words ? 74 : 0;
  const [w, h] = [W + QUIET * 2, H + QUIET * 2 + foot];
  return {
    width: w,
    height: h,
    items: [
      ...(d.clear ? [] : [rect(0, 0, w, h, { fill: back })]),
      { type: 'group', x: QUIET, y: QUIET, items },
      ...(words
        ? [
            text(
              words,
              w / 2,
              QUIET + H + 44,
              Math.min(44, (W / Math.max(4, words.length)) * 1.4),
              {
                anchor: 'middle',
                fill: ink,
                weight: 700,
                family: PICTURE_MONO,
              },
            ),
          ]
        : []),
    ],
  };
}
