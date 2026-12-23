/**
 * 結界：剪紙拼貼，一格一格抖（定格動畫）。每張剪紙先畫成帶紙邊與影子的貼紙，每一格只換位置與角度。背景、前景各畫一層（`layerPainter`）。
 * 同一格重複要的時候用上一次畫好的，不重畫。
 */
import { tintPixels } from '@/core/artlib/make';
import { peekArt } from '@/core/artlib/sources';
import { imageSize, makeCanvas } from '@/core/image';
import { drawPicture } from '@/core/vector';
import { charmPath } from '@/core/vector/charms';
import {
  alpha,
  createRandom,
  mix,
  type Pt,
  polygon,
  type Random,
  shuffled,
  smooth,
  star,
} from '@/core/vector/kit';
import { type Ink, type PropId, propShapes } from '@/core/vector/papercuts';
import { witchGlyph } from '@/core/vector/witchGlyphs';
import type { PictureClip } from '@/ui/PictureMotion';
import { type ArtPiece, artOf, isPhoto, type PieceId } from './arts';
import { arrange, canvasSize } from './layout';
import {
  type BarrierDoc,
  type DoodleId,
  LAYERS,
  type LayerId,
  type Paper,
  type View,
  viewOf,
} from './model';
import { firstPlace } from './props';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Layer = HTMLCanvasElement | OffscreenCanvas;
const TAU = Math.PI * 2;

const layer = (w: number, h: number, paint: (ctx: Ctx) => void): Layer => {
  const c = makeCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  const ctx = c.getContext('2d') as Ctx | null;
  if (ctx) paint(ctx);
  return c;
};

/** 館藏圖：只剩兩個顏色，跟著主題；照片加白邊，像剪下來的相片 */
function paintArt(
  c: Ctx,
  id: ArtPiece,
  full: number,
  size: number,
  dark: string,
  bright: string,
  edge: string,
): void {
  const img = peekArt(artOf(id)!);
  if (!img) return;
  const s = imageSize(img);
  const k = size / Math.max(s.width, s.height);
  const [w, h] = [Math.max(1, Math.round(s.width * k)), Math.max(1, Math.round(s.height * k))];
  const art = layer(w, h, (g) => {
    g.imageSmoothingQuality = 'high';
    g.drawImage(img as CanvasImageSource, 0, 0, w, h);
    const data = g.getImageData(0, 0, w, h);
    tintPixels(data.data, dark, bright, false);
    g.putImageData(data, 0, 0);
  });
  const x = (full - w) / 2;
  /* 站著的貼齊框的下緣，寬寬的景才不會浮在半空中 */
  const y = firstPlace(id) === 'stand' ? (full + size) / 2 - h : (full - h) / 2;
  if (isPhoto(id)) {
    const m = size * 0.03;
    c.fillStyle = edge;
    c.fillRect(x - m, y - m, w + m * 2, h + m * 2);
  }
  c.drawImage(art as CanvasImageSource, x, y);
}

/** 一張貼紙：剪紙＋紙邊＋影子（正方形，中心在圖的中間） */
function sticker(id: PieceId, size: number, ink: Ink, edge: string, bright: string): Layer {
  const e = Math.max(1.5, size * 0.035);
  const full = size * 1.12 + e * 4;
  const plain = layer(full, full, (c) => {
    if (artOf(id)) {
      paintArt(c, id as ArtPiece, full, size, ink.k, bright, edge);
      return;
    }
    drawPicture(
      c,
      {
        width: full,
        height: full,
        items: [
          {
            type: 'group',
            x: full / 2,
            y: full / 2,
            scale: size / 100,
            items: propShapes(id as PropId, ink),
          },
        ],
      },
      1,
    );
  });
  const tint = (color: string) =>
    layer(full, full, (c) => {
      c.drawImage(plain, 0, 0);
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = color;
      c.fillRect(0, 0, full, full);
    });
  const around = tint(edge);
  const base = layer(full, full, (c) => {
    for (let i = 0; i < 16; i++)
      c.drawImage(around, Math.cos((TAU * i) / 16) * e, Math.sin((TAU * i) / 16) * e);
    c.drawImage(plain, 0, 0);
  });
  return layer(full, full, (c) => {
    const dark = layer(full, full, (k) => {
      k.drawImage(base, 0, 0);
      k.globalCompositeOperation = 'source-in';
      k.fillStyle = ink.k;
      k.fillRect(0, 0, full, full);
    });
    for (const [n, o] of [
      [1.5, 0.16],
      [0.9, 0.2],
    ] as const) {
      c.globalAlpha = o;
      c.drawImage(dark, e * n * 0.7, e * n);
    }
    c.globalAlpha = 1;
    c.drawImage(base, 0, 0);
  });
}

/** 花紋紙 */
export function paper(
  ctx: Ctx,
  kind: Paper,
  a: string,
  b: string,
  s: number,
): CanvasPattern | string {
  if (kind === 'plain') return a;
  const n = Math.max(4, Math.round(s));
  const tile = layer(n * 2, n * 2, (c) => {
    c.fillStyle = a;
    c.fillRect(0, 0, n * 2, n * 2);
    c.fillStyle = b;
    c.strokeStyle = b;
    if (kind === 'check') {
      c.fillRect(0, 0, n, n);
      c.fillRect(n, n, n, n);
    } else if (kind === 'stripe') c.fillRect(0, 0, n, n * 2);
    else if (kind === 'dot')
      for (const [x, y] of [
        [0.5, 0.5],
        [1.5, 1.5],
      ] as const) {
        c.beginPath();
        c.arc(x * n, y * n, n * 0.28, 0, TAU);
        c.fill();
      }
    else if (kind === 'diamond') c.fill(new Path2D(`M${n} 0L${n * 2} ${n}L${n} ${n * 2}L0 ${n}Z`));
    else if (kind === 'heart' || kind === 'star') {
      for (const [x, y] of [
        [0.5, 0.5],
        [1.5, 1.5],
      ] as const) {
        c.save();
        c.translate(x * n, y * n);
        c.scale(n * 0.0062, n * 0.0062);
        c.fill(new Path2D(charmPath(kind)));
        c.restore();
      }
    } else if (kind === 'grid') {
      c.lineWidth = Math.max(1, n * 0.07);
      for (const q of [0.25, 0.75, 1.25, 1.75]) {
        c.moveTo(q * n, 0);
        c.lineTo(q * n, n * 2);
        c.moveTo(0, q * n);
        c.lineTo(n * 2, q * n);
      }
      c.stroke();
    } else if (kind === 'plaid') {
      c.globalAlpha = 0.5;
      for (const [q, w] of [
        [0.1, 0.8],
        [1.3, 0.2],
        [1.65, 0.12],
      ] as const) {
        c.fillRect(q * n, 0, w * n, n * 2);
        c.fillRect(0, q * n, n * 2, w * n);
      }
    } else if (kind === 'wave' || kind === 'scale') {
      c.lineWidth = n * (kind === 'wave' ? 0.22 : 0.1);
      for (const [y, dx] of [
        [0, 0],
        [0.5, 0.5],
        [1, 0],
        [1.5, 0.5],
        [2, 0],
      ] as const) {
        c.beginPath();
        if (kind === 'scale')
          for (let k = -1; k < 3; k++) {
            c.moveTo((k + dx + 1) * n, y * n);
            c.arc((k + dx + 0.5) * n, y * n, n * 0.5, 0, Math.PI);
          }
        else if (!dx)
          for (let k = 0; k <= 16; k++)
            c.lineTo((k / 8) * n, y * n + Math.sin((k / 8) * TAU) * n * 0.2);
        c.stroke();
      }
    } else if (kind === 'letters') {
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `700 ${n * 0.62}px Georgia, serif`;
      for (const [i, ch] of [...'WITCHDREAMSAGNUS'].entries()) {
        c.save();
        c.translate(((i % 4) + 0.5) * n * 0.5, (Math.floor(i / 4) + 0.5) * n * 0.5);
        c.rotate(((i * 7) % 5) * 0.09 - 0.18);
        c.fillText(ch, 0, 0, n * 0.46);
        c.restore();
      }
    } else if (kind === 'eyes') {
      for (const [x, y] of [
        [0.5, 0.5],
        [1.5, 1.5],
      ] as const) {
        c.beginPath();
        c.ellipse(x * n, y * n, n * 0.42, n * 0.24, 0, 0, TAU);
        c.fill();
        c.fillStyle = a;
        c.beginPath();
        c.arc(x * n, y * n, n * 0.15, 0, TAU);
        c.fill();
        c.fillStyle = b;
        c.beginPath();
        c.arc(x * n, y * n, n * 0.07, 0, TAU);
        c.fill();
      }
    } else {
      c.lineWidth = n * 0.34;
      for (const y of [-0.5, 0.5, 1.5, 2.5]) {
        c.beginPath();
        c.moveTo(-n, y * n + n * 0.5);
        for (let k = 0; k < 4; k++) c.lineTo(k * n, y * n + (k % 2 ? n * 0.5 : 0));
        c.stroke();
      }
    }
  });
  return ctx.createPattern(tile as CanvasImageSource, 'repeat') ?? a;
}

/** 一圈的外形（半徑 1）：扇貝、星芒、歪歪的多邊形 */
function ringPath(r: Random, kind: number): string {
  if (kind === 0) {
    const n = r.int(14, 22);
    const half = Math.sin(Math.PI / n);
    let d = '';
    for (let i = 0; i <= n; i++) {
      const [x, y] = [Math.cos((TAU * i) / n), Math.sin((TAU * i) / n)];
      d += i ? `A${half} ${half} 0 0 1 ${x} ${y}` : `M${x} ${y}`;
    }
    return `${d}Z`;
  }
  if (kind === 1) return polygon(star(0, 0, 1.08, r.int(16, 26), 0.86));
  const n = r.int(7, 10);
  return polygon(
    Array.from({ length: n }, (_, i): Pt => {
      const q = r.range(0.92, 1.12);
      return [Math.cos((TAU * i) / n) * q, Math.sin((TAU * i) / n) * q];
    }),
  );
}

/** 塗鴉：一條線的點，中心 (0, 0)、大約 ±1 */
const ring = (n: number, at: (t: number) => Pt): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => at((TAU * i) / n));
export const DOODLES: Record<DoodleId, { soft: boolean; pts: (r: Random) => Pt[] }> = {
  swirl: {
    soft: true,
    pts: (r) =>
      Array.from(
        { length: 34 },
        (_, i): Pt => [
          Math.cos(i * 0.62) * (i / 34),
          Math.sin(i * 0.62) * (i / 34) * r.range(0.92, 1.08),
        ],
      ),
  },
  zigzag: {
    soft: false,
    pts: (r) =>
      Array.from(
        { length: 9 },
        (_, i): Pt => [i / 4 - 1, (i % 2 ? -0.35 : 0.35) * r.range(0.7, 1.2)],
      ),
  },
  star: {
    soft: false,
    pts: () => ring(5, (t) => [Math.cos(t * 2 - Math.PI / 2), Math.sin(t * 2 - Math.PI / 2)]),
  },
  heart: {
    soft: true,
    pts: () =>
      ring(24, (t) => [
        Math.sin(t) ** 3,
        -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17,
      ]),
  },
  loops: {
    soft: true,
    pts: () =>
      Array.from(
        { length: 30 },
        (_, i): Pt => [i / 14.5 - 1 + Math.cos(i * 1.1) * 0.16, Math.sin(i * 1.1) * 0.26],
      ),
  },
  crown: {
    soft: false,
    pts: () => [
      [-0.8, 0.55],
      [-1, -0.5],
      [-0.45, 0.05],
      [0, -0.75],
      [0.45, 0.05],
      [1, -0.5],
      [0.8, 0.55],
      [-0.8, 0.55],
    ],
  },
  flower: {
    soft: true,
    pts: () =>
      ring(50, (t) => {
        const q = 0.62 + 0.38 * Math.cos(5 * t);
        return [Math.cos(t) * q, Math.sin(t) * q];
      }),
  },
  house: {
    soft: false,
    pts: () => [
      [-0.65, 0.8],
      [-0.65, -0.1],
      [0.65, -0.1],
      [0.65, 0.8],
      [-0.65, 0.8],
      [0.65, -0.1],
      [0, -0.85],
      [-0.65, -0.1],
      [0.65, 0.8],
    ],
  },
  moon: {
    soft: true,
    pts: () => [
      ...Array.from({ length: 13 }, (_, i): Pt => {
        const t = -1.2 - ((TAU - 2.4) * i) / 12;
        return [Math.cos(t), Math.sin(t)];
      }),
      ...Array.from({ length: 9 }, (_, i): Pt => {
        const t = 1.75 + ((TAU - 3.5) * i) / 8;
        return [0.55 + Math.cos(t) * 0.95, Math.sin(t) * 0.95];
      }),
    ],
  },
  ghost: {
    soft: true,
    pts: () => [
      [-0.7, 0.9],
      [-0.7, -0.2],
      [-0.4, -0.85],
      [0, -1],
      [0.4, -0.85],
      [0.7, -0.2],
      [0.7, 0.9],
      [0.45, 0.6],
      [0.22, 0.9],
      [0, 0.6],
      [-0.22, 0.9],
      [-0.45, 0.6],
      [-0.7, 0.9],
    ],
  },
  infinity: {
    soft: true,
    pts: () => ring(32, (t) => [Math.sin(t), Math.sin(t) * Math.cos(t) * 0.9]),
  },
  arrow: {
    soft: false,
    pts: () => [
      [-1, 0.3],
      [-0.3, -0.15],
      [0.9, -0.1],
      [0.45, -0.5],
      [0.95, -0.1],
      [0.5, 0.35],
    ],
  },
};

/* ---------- 剪紙的貼紙：拖曳時每一步都要重畫，畫過的留著 ---------- */
const HOT_MAX = 120;
let hot = new Map<string, Layer>();
let cold = new Map<string, Layer>();
function stickerOf(
  id: PieceId,
  px: number,
  ink: Ink,
  edge: string,
  bright: string,
): { art: Layer; size: number } {
  /* 每 16 px 一種大小，其餘用縮放的（0.01：四捨五入過的位置算回來不要多跳一級） */
  const size = Math.max(24, Math.ceil(px / 16 - 0.01) * 16);
  const key = [id, size, edge, ink.a, ink.b, ink.c, ink.p, ink.k, bright].join();
  let art = hot.get(key) ?? cold.get(key);
  if (!art) {
    art = sticker(id, size, ink, edge, bright);
    /* 館藏圖還沒下載好：先空著，不要記住 */
    const pic = artOf(id);
    if (pic && !peekArt(pic)) return { art, size };
  }
  if (hot.size > HOT_MAX) {
    cold = hot;
    hot = new Map();
  }
  hot.set(key, art);
  return { art, size };
}

/** 一層裡剪紙以外的東西：剪紙底下的（紙、變暗、紙條）與剪紙上面的（塗鴉、紙的顆粒） */
interface Scenery {
  under: (f: number) => Layer;
  over: (g: Ctx, f: number) => void;
  j: (k: number, n: number) => number;
}
const sceneries = new Map<string, Scenery>();
/** 只動剪紙時不重畫背景：內容一樣就用上次的（最多留 4 份） */
function sceneryOf(d: BarrierDoc, which: LayerId): Scenery {
  const L = { ...d[which], pieces: null };
  const { colors, canvas, boil, rate, seconds, theme } = d;
  const own = which === 'back' ? [d.layout, d.papers, d.gloom] : [];
  const key = JSON.stringify([which, L, colors, canvas, boil, rate, seconds, theme, own]);
  const got = sceneries.get(key) ?? makeScenery(d, which);
  sceneries.delete(key);
  sceneries.set(key, got);
  for (const old of sceneries.keys()) {
    if (sceneries.size <= 4) break;
    sceneries.delete(old);
  }
  return got;
}
function makeScenery(d: BarrierDoc, which: LayerId): Scenery {
  const L = d[which];
  const { W, H, M, clear, far, center, r } = arrange(d, which);
  const [cx, cy] = center;
  const px = M / 1080;
  const [base, a, b, c, dark] = d.colors;
  const white = mix(base, '#ffffff', 0.82);
  const scene = which === 'back';
  const frames = d.boil ? d.rate * d.seconds : 1;
  const wob = d.boil / 100;
  /* 每一格各自的晃動，所有東西共用一份亂數表 */
  const shake = createRandom(`boil-${L.seed}`);
  const jig = Array.from({ length: frames * 97 }, () => shake.signed());
  const j = (k: number, n: number) => jig[(k * 97 + n * 31) % jig.length]! * wob;

  /* ---- 背景的紙 ---- */
  const tones = [
    a,
    b,
    c,
    mix(a, base, 0.5),
    mix(b, base, 0.5),
    mix(c, base, 0.45),
    mix(base, dark, 0.12),
    base,
  ];
  const sheet = () => {
    const [m, n] = shuffled(tones, r);
    return { kind: r.pick(d.papers), a: m!, b: mix(m!, n!, 0.55), s: r.range(16, 42) * px };
  };
  const rings = Array.from({ length: 8 }, (_, i) => ({
    path: new Path2D(ringPath(r, i % 3)),
    size: Math.hypot(W, H) * 0.64 * 0.7 ** i,
    turn: r.range(0, TAU),
    dx: r.signed() * M * 0.02 * i,
    dy: r.signed() * M * 0.018 * i,
    dir: i % 2 ? 1 : -1,
    ...sheet(),
  }));
  const patches = Array.from({ length: 13 }, (_, i) => {
    const s = M * r.range(0.32, 0.62);
    const n = r.int(4, 6);
    return {
      path: new Path2D(
        polygon(
          Array.from({ length: n * 3 }, (_, q): Pt => {
            const t = (TAU * q) / (n * 3);
            const e =
              (r.range(0.96, 1.04) * s) /
              Math.max(0.55, Math.abs(Math.cos(((t * n) / 2) % Math.PI)) ** 0.4 + 0.3);
            return [Math.cos(t) * e, Math.sin(t) * e * 0.8];
          }),
        ),
      ),
      x: ((i % 5) / 4) * W + r.signed() * M * 0.1,
      y: (Math.floor(i / 5) / 2) * H + r.signed() * M * 0.1,
      turn: r.signed(),
      ...sheet(),
    };
  });
  const walls = Array.from({ length: 9 }, () => ({ ...sheet(), lean: r.signed() * 0.05 }));
  const moon = sheet();
  const horizon = H * 0.72;

  /* ---- 塗鴉與文字 ---- */
  const doodles = Array.from(
    { length: L.doodles.length ? Math.round((26 * L.scribble) / 100) : 0 },
    (_, i) => {
      let [x, y] = [0, 0];
      for (let n = 0; n < 30; n++) {
        [x, y] = [r.range(0.02, 0.98) * W, r.range(0.04, 0.96) * H];
        if (far(x, y) > clear + 0.06) break;
      }
      const kind = DOODLES[L.doodles[i % L.doodles.length]!];
      return {
        pts: kind.pts(r),
        soft: kind.soft,
        x,
        y,
        s: r.range(24, 74) * px,
        turn: r.signed() * 0.6,
        color: r.pick([white, a, b, c, dark, white]),
        w: r.range(2.4, 5) * px,
      };
    },
  );
  const glyphs = [...L.runes.toUpperCase()]
    .map((ch) => (ch === ' ' ? null : witchGlyph('archaic', ch)))
    .filter((g, i, all) => g || (i > 0 && all[i - 1]));
  const runePaths = glyphs.map((g) => (g ? new Path2D(g.d) : null));
  const strips = runePaths.some(Boolean)
    ? [
        { y: H * r.range(0.14, 0.2), turn: r.range(-0.09, -0.04), from: r.int(0, 40), tone: 0 },
        { y: H * r.range(0.78, 0.84), turn: r.range(0.03, 0.08), from: r.int(0, 40), tone: 1 },
      ]
    : [];

  const grain = scene
    ? layer(256, 256, (g) => {
        const n = createRandom('grain');
        for (let i = 0; i < 2600; i++) {
          g.fillStyle = n.next() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.07)';
          g.fillRect(n.range(0, 256), n.range(0, 256), n.range(1, 3), 1);
        }
      })
    : null;

  const cut = (g: Ctx, p: Path2D, fill: string | CanvasPattern, lift: number, scale = 1) => {
    g.fillStyle = alpha(dark, 0.18);
    for (const n of [1, 0.55]) {
      g.save();
      g.translate((lift * 0.5 * n) / scale, (lift * n) / scale);
      g.fill(p);
      g.restore();
    }
    g.fillStyle = fill;
    g.fill(p);
    g.strokeStyle = white;
    g.lineWidth = (3.4 * px) / scale;
    g.stroke(p);
  };

  const paint = (g: Ctx, f: number): void => {
    g.clearRect(0, 0, W, H);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    if (scene) {
      g.fillStyle = base;
      g.fillRect(0, 0, W, H);
      if (d.layout === 'tunnel')
        rings.forEach((q, i) => {
          g.save();
          g.translate(cx + q.dx + j(f, i) * 5 * px, cy + q.dy + j(f, i + 20) * 5 * px);
          g.rotate(q.turn + j(f, i + 40) * 0.02);
          g.scale(q.size, q.size);
          const fill = paper(g, q.kind, q.a, q.b, q.s);
          /* 花紋照畫面的大小，不跟著圈放大 */
          if (typeof fill !== 'string') fill.setTransform?.(new DOMMatrix().scale(1 / q.size));
          cut(g, q.path, fill, 12 * px, q.size);
          g.restore();
        });
      else if (d.layout === 'float')
        patches.forEach((q, i) => {
          g.save();
          g.translate(q.x + j(f, i) * 5 * px, q.y + j(f, i + 20) * 5 * px);
          g.rotate(q.turn + j(f, i + 40) * 0.015);
          cut(g, q.path, paper(g, q.kind, q.a, q.b, q.s), 12 * px);
          g.restore();
        });
      else {
        const w = W / (walls.length - 2);
        walls.forEach((q, i) => {
          g.save();
          g.translate((i - 0.5) * w + j(f, i) * 4 * px, 0);
          g.rotate(q.lean + j(f, i + 40) * 0.006);
          const p = new Path2D();
          p.rect(-w * 0.62, -H * 0.1, w * 1.24, H);
          cut(g, p, paper(g, q.kind, q.a, q.b, q.s), 9 * px);
          g.restore();
        });
        /* 牆上的大圓窗：三層紙 */
        for (const [n, q] of [rings[0]!, rings[1]!, rings[3]!].entries()) {
          const R = M * 0.34 * 0.76 ** n;
          g.save();
          g.translate(cx + j(f, n + 3) * 5 * px, cy + j(f, n + 6) * 5 * px);
          g.rotate(q.turn + j(f, n + 9) * 0.02);
          g.scale(R, R);
          cut(g, q.path, mix([moon.a, base, moon.b][n]!, white, 0.45), 12 * px, R);
          g.restore();
        }
        /* 往遠處縮小的棋盤地板 */
        const rows = 7;
        const yAt = (n: number) => horizon + (H * 1.02 - horizon) * (n / rows) ** 1.8;
        const xAt = (n: number, y: number) =>
          cx + (n * W * 0.055 * (y - horizon + H * 0.13)) / (H * 0.13);
        g.fillStyle = alpha(dark, 0.3);
        g.fillRect(0, horizon - 9 * px, W, 12 * px);
        for (let n = 0; n < rows; n++)
          for (let m = -16; m < 16; m++) {
            const [t, u] = [yAt(n), yAt(n + 1) + 1];
            g.fillStyle = (n + m) % 2 ? dark : mix(base, white, 0.5);
            g.fill(
              new Path2D(
                polygon([
                  [xAt(m, t), t],
                  [xAt(m + 1, t), t],
                  [xAt(m + 1, u), u],
                  [xAt(m, u), u],
                ]),
              ),
            );
          }
      }
      if (d.gloom) {
        const v = g.createRadialGradient(
          W / 2,
          H / 2,
          M * 0.25,
          W / 2,
          H / 2,
          Math.hypot(W, H) * 0.56,
        );
        v.addColorStop(0, alpha(dark, 0));
        v.addColorStop(1, alpha(dark, (d.gloom / 100) * 0.8));
        g.fillStyle = v;
        g.fillRect(0, 0, W, H);
      }
    }
    /* 文字帶：從左到右寫滿 */
    for (const [n, s] of strips.entries()) {
      const tall = 58 * px;
      g.save();
      g.translate(W / 2 + j(f, n + 7) * 4 * px, s.y + j(f, n + 9) * 4 * px);
      g.rotate(s.turn + j(f, n + 11) * 0.006);
      const L = W * 0.62;
      const band = new Path2D();
      band.rect(-L, -tall / 2, L * 2, tall);
      const spans: [number, number][] = [];
      if (scene) spans.push([-L, L]);
      else spans.push([-L, -W * clear * 0.42], [W * clear * 0.42, L]);
      for (const [from, to] of spans) {
        g.save();
        g.beginPath();
        g.rect(from, -tall, to - from, tall * 2);
        g.clip();
        cut(g, band, s.tone ? dark : white, 7 * px);
        g.fillStyle = s.tone ? white : dark;
        const step = tall * 0.8;
        for (let x = -L, i = s.from; x < L; x += step, i++) {
          const p = runePaths[i % runePaths.length];
          if (!p) continue;
          g.save();
          g.translate(x, j(f, i) * 2 * px);
          g.scale((tall * 0.66) / 100, (tall * 0.66) / 100);
          g.fill(p);
          g.restore();
        }
        g.restore();
      }
      g.restore();
    }
  };
  const store = makeCanvas(W, H);
  const sctx = store.getContext('2d') as Ctx | null;
  let last = -1;
  return {
    j,
    under: (f) => {
      if (sctx && f !== last) {
        paint(sctx, f);
        last = f;
      }
      return store;
    },
    over: (g, f) => {
      /* 蠟筆塗鴉：同一條線畫三次，每次歪一點 */
      doodles.forEach((q, i) => {
        g.save();
        g.translate(q.x, q.y);
        g.rotate(q.turn);
        g.strokeStyle = q.color;
        for (let n = 0; n < 3; n++) {
          g.globalAlpha = 0.55 + n * 0.15;
          g.lineWidth = q.w * (1 - n * 0.2);
          const pts = q.pts.map(
            ([x, y], m): Pt => [
              x * q.s +
                (jig[(m * 13 + n * 7 + i) % jig.length]! * 1.6 + j(f, m + n * 11 + i)) * 2 * px,
              y * q.s +
                (jig[(m * 17 + n * 5 + i) % jig.length]! * 1.6 + j(f, m + n * 19 + i)) * 2 * px,
            ],
          );
          g.stroke(new Path2D(q.soft ? smooth(pts) : polygon(pts, false)));
        }
        g.restore();
      });
      if (grain) {
        const p = g.createPattern(grain as CanvasImageSource, 'repeat');
        if (p) {
          g.save();
          g.translate((f * 83) % 256, (f * 47) % 256);
          g.fillStyle = p;
          g.fillRect(-256, -256, W + 512, H + 512);
          g.restore();
        }
      }
    },
  };
}

/** 一層的畫法：第 f 格畫到 g 上（疊上去，不清空） */
function layerPainter(d: BarrierDoc, which: LayerId): (g: Ctx, f: number) => void {
  const L = d[which];
  const { W, H, M } = canvasSize(d);
  const px = M / 1080;
  const [base, a, b, c, dark] = d.colors;
  const white = mix(base, '#ffffff', 0.82);
  const frames = d.boil ? d.rate * d.seconds : 1;
  const wob = d.boil / 100;
  const { under, over, j } = sceneryOf(d, which);
  const ink: Ink = { a, b, c, p: white, k: dark };
  const inks: Ink[] = [ink, { ...ink, a: b, b: c, c: a }, { ...ink, a: c, b: a, c: b }];
  const pieces = (L.pieces ?? arrange(d, which).pieces).map((p) => {
    const size = (p.size / 100) * M;
    const tone = inks[p.tone]!;
    /* 館藏圖亮的地方：三種配色是紙的白色、淡淡的主色、淡淡的點綴 */
    const bright = p.tone ? mix(tone.a, white, 0.38) : white;
    const { art, size: made } = stickerOf(p.id, size, tone, p.dark ? dark : white, bright);
    return {
      art,
      half: (art.width * size) / made / 2,
      x: (p.x / 100) * W,
      y: (p.y / 100) * H,
      size,
      turn: (p.turn * Math.PI) / 180,
      flip: p.flip ? -1 : 1,
      hang: p.hang,
      /* 齒輪會慢慢轉 */
      spin: /gear/.test(p.id) ? (p.flip ? -1 : 1) : 0,
    };
  });
  return (g, f) => {
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.drawImage(under(f) as CanvasImageSource, 0, 0);
    pieces.forEach((q, i) => {
      const u = f / frames;
      const swing = q.hang ? Math.sin(TAU * (u + i * 0.29)) * 0.05 * wob : 0;
      g.save();
      if (q.hang) {
        g.translate(q.x, 0);
        g.rotate(swing + j(f, i) * 0.01);
        g.strokeStyle = which === 'back' ? white : dark;
        g.lineWidth = 3 * px;
        g.beginPath();
        g.moveTo(0, -4);
        g.lineTo(0, q.y - q.size * 0.36);
        g.stroke();
        g.translate(0, q.y);
      } else g.translate(q.x + j(f, i + 5) * 5 * px, q.y + j(f, i + 17) * 5 * px);
      g.rotate(q.turn + j(f, i + 29) * 0.045 + q.spin * u * (TAU / 5) * (wob ? 1 : 0));
      g.scale(q.flip, 1);
      g.drawImage(q.art as CanvasImageSource, -q.half, -q.half, q.half * 2, q.half * 2);
      g.restore();
    });
    over(g, f);
  };
}

/** view 不給就是現在看到的；still＝停住不抖（擺剪紙的時候） */
export function barrierClip(doc: BarrierDoc, view: View = viewOf(doc), still = false): PictureClip {
  const d = still ? { ...doc, boil: 0 } : doc;
  const { W, H } = canvasSize(d);
  const frames = d.boil ? d.rate * d.seconds : 1;
  const views = LAYERS.filter((v) => view === 'both' || view === v);
  /* 要畫了才準備：擺剪紙時會動的那一份一直換、卻用不到 */
  let made: { layers: ((g: Ctx, f: number) => void)[]; store: Layer; ctx: Ctx | null } | null =
    null;
  const prepare = () => {
    const store = makeCanvas(W, H);
    const layers = views.map((v) => layerPainter(d, v));
    made = { layers, store, ctx: store.getContext('2d') as Ctx | null };
    return made;
  };
  let last = -1;
  return {
    width: W,
    height: H,
    duration: doc.boil ? d.seconds : 0.1,
    loop: true,
    frame: () => ({ width: W, height: H, items: [] }),
    render: (ctx: Ctx, t: number) => {
      const f =
        Math.min(frames - 1, Math.max(0, Math.floor((t / d.seconds) * frames + 1e-6))) % frames;
      const { layers, store, ctx: g } = made ?? prepare();
      if (g && f !== last) {
        g.clearRect(0, 0, W, H);
        for (const paint of layers) paint(g, f);
        last = f;
      }
      ctx.drawImage(store as CanvasImageSource, 0, 0);
    },
  };
}
