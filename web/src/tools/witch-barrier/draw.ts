/**
 * 結界：剪紙拼貼，一格一格抖（定格動畫）。每張剪紙先畫成帶紙邊與影子的貼紙，每一格只換位置與角度。背景、前景各畫一層（`layerPainter`）。
 * 同一格重複要的時候用上一次畫好的，不重畫。
 */
import { tintPixels } from '@/core/artlib/make';
import { peekArt } from '@/core/artlib/sources';
import { imageSize, makeCanvas } from '@/core/image';
import { drawPicture } from '@/core/vector';
import { charmPath } from '@/core/vector/charms';
import { alpha, createRandom, mix, type Pt, polygon, smooth } from '@/core/vector/kit';
import { type Ink, type PropId, propShapes } from '@/core/vector/papercuts';
import type { PictureClip } from '@/ui/PictureMotion';
import { type ArtPiece, artOf, isPhoto, type PieceId } from './arts';
import { arrange, canvasSize } from './layout';
import {
  type BarrierDoc,
  LAYERS,
  type LayerId,
  type Paper,
  type Part,
  type View,
  viewOf,
} from './model';
import { firstPlace } from './props';
import {
  DOODLES,
  replay,
  runeGlyphs,
  type Scenery,
  SHAPE_PATH,
  sceneryItems,
  sheetTones,
} from './scenery';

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

/** 畫一層要用到的尺寸、顏色與晃動 */
interface Kit {
  d: BarrierDoc;
  which: LayerId;
  W: number;
  H: number;
  M: number;
  /** 1080 高時的 1 像素 */
  px: number;
  white: string;
  /** 每一格各自的晃動，所有東西共用一份亂數表 */
  jig: number[];
  j: (k: number, n: number) => number;
  shown: (p: Part) => boolean;
}
function kitOf(d: BarrierDoc, which: LayerId): Kit {
  const { W, H, M } = canvasSize(d);
  const frames = d.boil ? d.rate * d.seconds : 1;
  const wob = d.boil / 100;
  const shake = createRandom(`boil-${d[which].seed}`);
  const jig = Array.from({ length: frames * 97 }, () => shake.signed());
  return {
    d,
    which,
    W,
    H,
    M,
    px: M / 1080,
    white: mix(d.colors[0], '#ffffff', 0.82),
    jig,
    j: (k, n) => jig[(k * 97 + n * 31) % jig.length]! * wob,
    shown: (p) => !d[which].hide.includes(p),
  };
}
const rad = (v: number) => (v * Math.PI) / 180;

/** 剪紙底下的（花紋紙、地板、變暗、紙條），一格一格畫在自己的畫布上 */
const unders = new Map<string, (f: number) => Layer>();
/** 內容一樣就用上次的（最多留 4 份）：拖曳剪紙、塗鴉時不重畫背景 */
function underOf(kit: Kit, items: Scenery): (f: number) => Layer {
  const { d, which } = kit;
  const L = d[which];
  const key = JSON.stringify([
    [which, d.canvas, d.colors, d.boil, d.rate, d.seconds, L.seed, L.hide],
    [items.sheets, items.strips, L.runes, L.clear],
    which === 'back' ? [d.layout, d.gloom] : [],
  ]);
  const got = unders.get(key) ?? makeUnder(kit, items);
  unders.delete(key);
  unders.set(key, got);
  for (const old of unders.keys()) {
    if (unders.size <= 4) break;
    unders.delete(old);
  }
  return got;
}
function makeUnder(kit: Kit, items: Scenery): (f: number) => Layer {
  const { d, which, W, H, M, px, white, j, shown } = kit;
  const [base, , , , dark] = d.colors;
  const scene = which === 'back';
  const tones = sheetTones(d.colors);
  const { clear } = arrange(d, which);

  const sheets = items.sheets
    .map((q, i) => {
      const [a, b] = [tones[q.a]!, tones[q.b]!];
      const panel = q.shape === 'panel';
      return {
        i,
        q,
        panel,
        path: new Path2D(SHAPE_PATH[q.shape](replay(q.rough), q.ratio)),
        R: (q.size / 200) * M,
        fill: (g: Ctx) =>
          q.pale
            ? mix(q.pale === 2 ? mix(a, b, 0.55) : a, white, 0.45)
            : paper(g, q.paper, a, mix(a, b, 0.55), q.grain * px),
        /* 晃多少：長條只左右晃一點 */
        sway: panel ? 4 : 5,
        spin: panel ? 0.006 : q.shape === 'scrap' ? 0.015 : 0.02,
      };
    })
    .filter(({ q }) => shown(q.pale ? 'window' : 'sheets'));

  const glyphs = runeGlyphs(d[which].runes);
  const runePaths = glyphs.map((g) => (g ? new Path2D(g.d) : null));
  const strips = shown('strips') && runePaths.some(Boolean) ? items.strips : [];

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
  /** 往遠處縮小的棋盤地板 */
  const floor = (g: Ctx) => {
    const cx = arrange(d, which).center[0];
    const horizon = H * 0.72;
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
  };

  const paint = (g: Ctx, f: number): void => {
    g.clearRect(0, 0, W, H);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    if (scene) {
      g.fillStyle = base;
      g.fillRect(0, 0, W, H);
    }
    for (const { i, q, panel, path, R, fill, sway, spin } of sheets) {
      g.save();
      g.translate(
        (q.x / 100) * W + j(f, i) * sway * px,
        (q.y / 100) * H + (panel ? 0 : j(f, i + 20) * sway * px),
      );
      g.rotate(rad(q.turn) + j(f, i + 40) * spin);
      g.scale(R, R);
      const ink = fill(g);
      /* 花紋照畫面的大小，不跟著紙放大；長條的花紋從上面算起 */
      if (typeof ink !== 'string')
        ink.setTransform?.(new DOMMatrix().translate(0, panel ? -0.8 * q.ratio : 0).scale(1 / R));
      cut(g, path, ink, (panel ? 9 : 12) * px, R);
      g.restore();
    }
    if (scene && d.layout === 'stage' && shown('floor')) floor(g);
    if (scene && d.gloom && shown('gloom')) {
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
    /* 文字帶：從左到右寫滿 */
    for (const [n, s] of strips.entries()) {
      const tall = (s.size / 100) * M;
      g.save();
      g.translate((s.x / 100) * W + j(f, n + 7) * 4 * px, (s.y / 100) * H + j(f, n + 9) * 4 * px);
      g.rotate(rad(s.turn) + j(f, n + 11) * 0.006);
      const half = (W * s.long) / 200;
      const band = new Path2D();
      band.rect(-half, -tall / 2, half * 2, tall);
      const hole = W * clear * 0.42;
      const spans: [number, number][] = s.gap
        ? [
            [-half, -hole],
            [hole, half],
          ]
        : [[-half - tall, half + tall]];
      for (const [from, to] of spans) {
        if (to <= from) continue;
        g.save();
        g.beginPath();
        g.rect(from, -tall, to - from, tall * 2);
        g.clip();
        cut(g, band, s.dark ? dark : white, 7 * px);
        g.fillStyle = s.dark ? white : dark;
        g.clip(band);
        const step = tall * 0.8;
        for (let x = -half, i = s.from; x < half; x += step, i++) {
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
  return (f) => {
    if (sctx && f !== last) {
      paint(sctx, f);
      last = f;
    }
    return store;
  };
}
/** 紙的顆粒（全部共用一張） */
let grainTile: Layer | null = null;
const grainLayer = (): Layer => {
  grainTile ??= layer(256, 256, (g) => {
    const n = createRandom('grain');
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = n.next() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.07)';
      g.fillRect(n.range(0, 256), n.range(0, 256), n.range(1, 3), 1);
    }
  });
  return grainTile;
};
/** 剪紙上面的：蠟筆塗鴉、紙的顆粒 */
function paintOver(kit: Kit, items: Scenery): (g: Ctx, f: number) => void {
  const { d, which, W, H, M, px, white, jig, j, shown } = kit;
  const [, a, b, c, dark] = d.colors;
  const doodles = (shown('scribbles') ? items.scribbles : []).map((q) => ({
    pts: DOODLES[q.id].pts(replay(q.rough)),
    soft: DOODLES[q.id].soft,
    x: (q.x / 100) * W,
    y: (q.y / 100) * H,
    s: (q.size / 200) * M,
    turn: rad(q.turn),
    color: [white, a, b, c, dark][q.color]!,
    w: q.thick * px,
  }));
  const grain = which === 'back' && shown('grain') ? grainLayer() : null;
  return (g, f) => {
    /* 同一條線畫三次，每次歪一點 */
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
    const p = grain && g.createPattern(grain as CanvasImageSource, 'repeat');
    if (p) {
      g.save();
      g.translate((f * 83) % 256, (f * 47) % 256);
      g.fillStyle = p;
      g.fillRect(-256, -256, W + 512, H + 512);
      g.restore();
    }
  };
}

/** 一層的畫法：第 f 格畫到 g 上（疊上去，不清空） */
function layerPainter(d: BarrierDoc, which: LayerId): (g: Ctx, f: number) => void {
  const kit = kitOf(d, which);
  const { W, H, M, px, white, j } = kit;
  const [, a, b, c, dark] = d.colors;
  const frames = d.boil ? d.rate * d.seconds : 1;
  const wob = d.boil / 100;
  const items = sceneryItems(d, which);
  const under = underOf(kit, items);
  const over = paintOver(kit, items);
  const ink: Ink = { a, b, c, p: white, k: dark };
  const inks: Ink[] = [ink, { ...ink, a: b, b: c, c: a }, { ...ink, a: c, b: a, c: b }];
  const list = d[which].pieces ?? arrange(d, which).pieces;
  const pieces = (kit.shown('pieces') ? list : []).map((p) => {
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
