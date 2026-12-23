/** 把變身畫到畫布上 */
import { makeCanvas } from '@/core/image';
import { drawPicture, PICTURE_FONT, type Picture } from '@/core/vector';
import { charmPath, twinklePath } from '@/core/vector/charms';
import { HEROINE_BOX, heroine } from '@/core/vector/heroine';
import { alpha, createRandom, mix, type Pt } from '@/core/vector/kit';
import type { PictureClip } from '@/ui/PictureMotion';
import type { HenshinDoc } from './model';
import {
  burst,
  clamp01,
  easeInOut,
  easeOut,
  flashAt,
  helix,
  PHASE,
  revealed,
  span,
  turnAt,
} from './timeline';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Layer = HTMLCanvasElement | OffscreenCanvas;
const TAU = Math.PI * 2;
export const TITLE_FONT = 'Huninn';
const FONT = `"${TITLE_FONT}", ${PICTURE_FONT}`;

const layer = (w: number, h: number, paint: (ctx: Ctx) => void): Layer => {
  const c = makeCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  const ctx = c.getContext('2d') as Ctx | null;
  if (ctx) paint(ctx);
  return c;
};
/** 縮得很小再放大：不靠濾鏡的柔光 */
function blurred(src: Layer, by: number): Layer {
  const step = (from: Layer, k: number) =>
    layer(from.width * k, from.height * k, (c) => {
      c.imageSmoothingQuality = 'high';
      c.drawImage(from, 0, 0, Math.round(from.width * k), Math.round(from.height * k));
    });
  let s = src;
  for (let k = by; k > 1; k /= 2) s = step(s, 0.5);
  /* 一次放大一倍，邊緣才不會一格一格 */
  for (let k = by; k > 4; k /= 2) s = step(s, 2);
  return s;
}

/** 人物：立繪或內建的小人。圖裡 foot 是腳底、head 是頭頂（圖高的比例），mid 是身體中間（圖寬的比例） */
interface Actor {
  body: Layer;
  shape: Layer;
  glow: Layer;
  w: number;
  h: number;
  mid: number;
  top: number;
}
function actor(d: HenshinDoc, image: ImageBitmap | null, H: number): Actor {
  const tall = H * 0.84 * (d.scale / 100);
  let pic: { w: number; h: number; mid: number; top: number; paint: (c: Ctx) => void };
  if (image) {
    const k = tall / image.height;
    pic = {
      w: image.width * k,
      h: tall,
      mid: 0.5,
      top: 0,
      paint: (c) => {
        c.imageSmoothingQuality = 'high';
        c.drawImage(image, 0, 0, image.width * k, tall);
      },
    };
  } else {
    const b = HEROINE_BOX;
    /* 武器舉得比頭高：只用身體算大小 */
    const k = tall / 690;
    const [w, h] = [(b.right - b.left) * k, (b.bottom - b.top) * k];
    const p: Picture = {
      width: b.right - b.left,
      height: b.bottom - b.top,
      items: [
        {
          type: 'group',
          x: -b.left,
          y: -b.top,
          items: heroine({
            hair: d.hair,
            hairColor: d.hairColor,
            main: d.main,
            sub: d.sub,
            charm: d.charm,
            weapon: d.weapon,
          }),
        },
      ],
    };
    pic = {
      w,
      h,
      mid: -b.left / (b.right - b.left),
      top: (b.bottom - b.top - 602) / (b.bottom - b.top),
      paint: (c) => drawPicture(c, p, k),
    };
  }
  /* 四周留一點，光暈才不會被切掉 */
  const pad = H * 0.09;
  const [w, h] = [pic.w + pad * 2, pic.h + pad * 2];
  const plain = layer(pic.w, pic.h, pic.paint);
  const body = layer(w, h, (c) => c.drawImage(plain, pad, pad));
  const shape = layer(w, h, (c) => {
    c.drawImage(body, 0, 0);
    c.globalCompositeOperation = 'source-in';
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.55, mix(d.main, '#ffffff', 0.72));
    g.addColorStop(1, mix(d.sub, '#ffffff', 0.55));
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  return {
    body,
    shape,
    glow: blurred(shape, 16),
    w,
    h,
    mid: (pad + pic.w * pic.mid) / w,
    top: (pad + pic.h * pic.top) / h,
  };
}

const hexed = (d: HenshinDoc) =>
  d.backdrop === 'galaxy'
    ? { a: '#120c33', b: mix(d.sub, '#1a1048', 0.55), light: mix(d.main, '#ffffff', 0.25) }
    : d.backdrop === 'petal'
      ? { a: mix(d.main, '#ffffff', 0.62), b: mix(d.sub, '#ffffff', 0.7), light: '#ffffff' }
      : { a: mix(d.main, '#ffffff', 0.28), b: mix(d.sub, '#ffffff', 0.3), light: '#ffffff' };

/** 不會動的底 */
function backdrop(d: HenshinDoc, W: number, H: number): Layer | null {
  if (d.backdrop === 'none') return null;
  const c = hexed(d);
  return layer(W, H, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, c.a);
    g.addColorStop(1, c.b);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    if (d.backdrop === 'galaxy') {
      const r = createRandom(`nebula-${d.seed}`);
      for (let i = 0; i < 9; i++) {
        const [x, y, s] = [r.range(0, W), r.range(0, H), r.range(0.2, 0.5) * H];
        const n = ctx.createRadialGradient(x, y, 0, x, y, s);
        const k = r.pick([d.main, d.sub, mix(d.main, d.sub, 0.5)]);
        n.addColorStop(0, alpha(k, 0.34));
        n.addColorStop(1, alpha(k, 0));
        ctx.fillStyle = n;
        ctx.fillRect(x - s, y - s, s * 2, s * 2);
      }
    }
  });
}

export function henshinClip(d: HenshinDoc, image: ImageBitmap | null): PictureClip {
  const [W, H] = d.size.split('x').map(Number) as [number, number];
  const T = d.seconds;
  const px = Math.min(W, H) / 720;
  const cx = W / 2;
  const a = actor(d, image, H);
  const back = backdrop(d, W, H);
  const mark = new Path2D(charmPath(d.charm));
  const spark = new Path2D(twinklePath(0, 0, 1, 0.13));
  const tone = hexed(d);
  const pale = mix(d.main, '#ffffff', 0.55);
  const r = createRandom(`henshin-${d.seed}`);
  /* 往上飛的象徵、光線 */
  const floats = Array.from({ length: Math.round(34 * Math.max(0.25, d.sparkle / 100)) }, () => ({
    x: r.range(-0.05, 1.05) * W,
    phase: r.next(),
    laps: r.int(1, 3),
    size: r.range(14, 58) * px,
    turn: r.signed() * 1.2,
    hue: r.next(),
    dim: r.range(0.3, 0.85),
  }));
  const rays = Array.from({ length: 26 }, () => ({
    x: r.range(0, 1) * W,
    phase: r.next(),
    laps: r.int(3, 6),
    len: r.range(0.15, 0.5) * H,
    w: r.range(1.2, 5) * px,
  }));
  const sparks = Array.from({ length: Math.round(46 * (d.sparkle / 100)) }, () => ({
    a: r.range(0, TAU),
    q: r.range(0.35, 1),
    size: r.range(7, 26) * px,
    at: r.next(),
    hue: r.next(),
  }));
  const bandLines = [0, 1, 2, 3].map((i) => ({
    y: (0.12 + i * 0.26) * H,
    w: r.range(46, 104) * px,
    amp: r.range(0.06, 0.13) * H,
    waves: r.range(0.8, 1.4),
    laps: i % 2 ? 1 : -1,
    color: [mix(d.main, '#ffffff', 0.45), mix(d.sub, '#ffffff', 0.4), '#ffffff'][i % 3]!,
  }));
  const floorY = H * 0.95 + (d.offset / 100) * H;

  const star = (ctx: Ctx, x: number, y: number, s: number, color: string, o: number) => {
    if (o <= 0.01 || s <= 0.1) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, o);
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = color;
    ctx.fill(spark);
    ctx.restore();
  };
  const emblem = (
    ctx: Ctx,
    x: number,
    y: number,
    s: number,
    turn: number,
    fill: string,
    o: number,
    edge?: string,
  ) => {
    ctx.save();
    ctx.globalAlpha *= clamp01(o);
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.scale(s / 100, s / 100);
    if (edge) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = 12;
      ctx.strokeStyle = edge;
      ctx.stroke(mark);
    }
    ctx.fillStyle = fill;
    ctx.fill(mark);
    ctx.restore();
  };
  const light = (ctx: Ctx, x: number, y: number, s: number, color: string, o: number) => {
    if (o <= 0.004) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, s);
    g.addColorStop(0, alpha(color, o));
    g.addColorStop(0.35, alpha(color, o * 0.5));
    g.addColorStop(1, alpha(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - s, y - s, s * 2, s * 2);
  };
  const wave = (b: (typeof bandLines)[number], u: number): Path2D => {
    const p = new Path2D();
    const N = 40;
    const at = (k: number, side: number): Pt => {
      const q = k / N;
      const t = TAU * (q * b.waves + u * b.laps);
      const half = (b.w / 2) * (0.35 + 0.65 * Math.abs(Math.cos(t * 0.5 + b.y)));
      return [q * W * 1.1 - W * 0.05, b.y + Math.sin(t) * b.amp + side * half];
    };
    for (let k = 0; k <= N; k++) p.lineTo(...(at(k, -1) as [number, number]));
    for (let k = N; k >= 0; k--) p.lineTo(...(at(k, 1) as [number, number]));
    p.closePath();
    return p;
  };
  const words = (
    ctx: Ctx,
    t: string,
    x: number,
    y: number,
    size: number,
    fill: string | CanvasGradient,
    edges: readonly [string, number][],
    max: number,
  ) => {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.font = `700 ${size}px ${FONT}`;
    const w = ctx.measureText(t).width;
    const k = Math.min(1, max / Math.max(1, w));
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(k, k);
    for (const [c, e] of edges) {
      ctx.strokeStyle = c;
      ctx.lineWidth = e;
      ctx.strokeText(t, 0, 0);
    }
    ctx.fillStyle = fill;
    ctx.fillText(t, 0, 0);
    ctx.restore();
  };

  const render = (ctx: Ctx, t: number): void => {
    const u = clamp01(t / T);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
    /* ---- 背景 ---- */
    const go = easeInOut(span(u, 0.04, 0.2));
    if (back) {
      ctx.drawImage(back, 0, 0, W, H);
      if (d.backdrop === 'ribbon')
        for (const [i, b] of bandLines.entries()) {
          ctx.globalAlpha = 0.5;
          ctx.fillStyle = b.color;
          ctx.fill(wave(b, u + i * 0.21));
        }
      ctx.globalAlpha = 1;
      light(ctx, cx, H * 0.5, H * 0.75, tone.light, d.backdrop === 'galaxy' ? 0.42 : 0.75);
      /* 往上衝的光線：最後定格時停下來 */
      const rush = (1 - span(u, PHASE.pose, PHASE.pose + 0.08)) * go;
      ctx.lineCap = 'round';
      for (const k of rays) {
        const p = (k.phase + u * k.laps) % 1;
        const y = H * 1.3 - p * H * 1.8;
        ctx.globalAlpha = rush * 0.55;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = k.w;
        ctx.beginPath();
        ctx.moveTo(k.x, y);
        ctx.lineTo(k.x, y + k.len);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (const k of floats) {
        const p = (k.phase + u * k.laps) % 1;
        const color =
          k.hue < 0.4
            ? '#ffffff'
            : k.hue < 0.7
              ? mix(d.main, '#ffffff', 0.3)
              : mix(d.sub, '#ffffff', 0.3);
        emblem(ctx, k.x, H * 1.1 - p * H * 1.2, k.size, k.turn + p * k.turn * 3, color, k.dim * go);
      }
    }
    /* ---- 開頭：象徵發光 ---- */
    const mid = floorY - H * 0.42 * (d.scale / 100);
    const intro = 1 - span(u, PHASE.spin, PHASE.spin + 0.06);
    if (intro > 0) {
      const pop = easeOut(span(u, 0.005, 0.07));
      const beat = 1 + 0.08 * Math.sin(span(u, 0.05, PHASE.spin) * TAU * 1.5);
      const s = 200 * px * pop * beat * (1 + (1 - intro) * 2.4);
      light(ctx, cx, mid, 330 * px * pop, '#ffffff', 0.85 * intro);
      for (const k of [0, 1]) {
        const p = span(u, 0.03 + k * 0.045, 0.12 + k * 0.045);
        if (p <= 0 || p >= 1) continue;
        ctx.globalAlpha = (1 - p) * intro;
        ctx.strokeStyle = k ? d.sub : d.main;
        ctx.lineWidth = 9 * px * (1 - p) + 1;
        ctx.beginPath();
        ctx.arc(cx, mid, (90 + 330 * easeOut(p)) * px, 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.save();
      ctx.globalAlpha = intro;
      emblem(ctx, cx, mid, s, (1 - pop) * -2.4, d.main, 1, '#ffffff');
      ctx.restore();
    }
    /* ---- 人物 ---- */
    const show = easeOut(span(u, PHASE.spin - 0.02, PHASE.spin + 0.07));
    const pose = span(u, PHASE.pose, 1);
    const up = revealed(u);
    const turn = turnAt(u, d.spin);
    const zoom = u >= PHASE.pose ? 1 + 0.07 * (1 - easeOut(pose * 2.2)) : 0.96;
    const lift = (1 - show) * H * 0.12 + Math.sin(u * TAU * 1.6) * H * 0.008 * (1 - pose);
    const h = a.h * zoom;
    const w = a.w * zoom;
    const pad = H * 0.09 * zoom;
    const top = floorY - h + pad + lift;
    const box = {
      x: cx,
      top: top + a.top * h - H * 0.02,
      bottom: floorY + lift,
      radius: Math.min(W * 0.4, H * 0.27 * (d.scale / 100)),
    };
    const put = (c: Layer) => ctx.drawImage(c, cx - w * a.mid, top, w, h);
    const ribbons = (front: boolean) => {
      for (let i = 0; i < d.ribbons; i++) {
        const { pts, depth } = helix(i, d.ribbons, u, box);
        const paths = [new Path2D(), new Path2D()];
        const wide = 30 * px;
        for (let k = 0; k + 1 < pts.length; k++) {
          if ((depth[k]! + depth[k + 1]!) / 2 >= 0 !== front) continue;
          const [p, q] = [pts[k]!, pts[k + 1]!];
          /* 兩端收尖 */
          const e = (n: number) =>
            wide *
            Math.min(1, n / 9, (pts.length - 1 - n) / 9) *
            (0.2 + 0.8 * Math.sqrt(Math.abs(depth[n]!)));
          const into = paths[front ? 0 : 1]!;
          into.moveTo(p[0], p[1] - e(k) / 2);
          into.lineTo(q[0], q[1] - e(k + 1) / 2);
          into.lineTo(q[0], q[1] + e(k + 1) / 2);
          into.lineTo(p[0], p[1] + e(k) / 2);
          into.closePath();
        }
        const base = [d.main, d.sub, '#ffffff', pale, mix(d.sub, '#ffffff', 0.5)][i % 5]!;
        const p = paths[front ? 0 : 1]!;
        ctx.globalAlpha = front ? 0.95 : 0.7;
        ctx.fillStyle = front ? base : mix(base, '#4a2a60', 0.25);
        ctx.fill(p);
        /* 補滿每一小段之間的縫 */
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = 0.8;
        ctx.stroke(p);
        ctx.globalAlpha = 1;
      }
    };
    /* 定格：後面的大象徵與放射光 */
    if (pose > 0) {
      const o = easeOut(pose * 2.6);
      ctx.save();
      ctx.translate(cx, H * 0.46);
      ctx.rotate(pose * 0.16);
      const spokes = 20;
      ctx.beginPath();
      for (let i = 0; i < spokes; i++) {
        const s = (TAU * i) / spokes;
        const far = Math.hypot(W, H) * 0.62;
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(s) * far, Math.sin(s) * far);
        ctx.lineTo(Math.cos(s + 0.15) * far, Math.sin(s + 0.15) * far);
        ctx.closePath();
      }
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.hypot(W, H) * 0.6);
      g.addColorStop(0, alpha('#ffffff', 0.8 * o));
      g.addColorStop(1, alpha('#ffffff', d.backdrop === 'none' ? 0 : 0.12 * o));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.rotate(-pose * 0.16);
      emblem(
        ctx,
        0,
        0,
        Math.min(W, H) * 0.98 * (0.7 + 0.3 * o),
        (1 - o) * -0.5,
        pale,
        0.85 * o,
        '#ffffff',
      );
      ctx.restore();
    }
    ribbons(false);
    if (show > 0) {
      ctx.save();
      ctx.globalAlpha = show;
      ctx.translate(cx, 0);
      ctx.scale(turn, 1);
      ctx.translate(-cx, 0);
      const shine = 1 - easeOut(pose * 1.6) * 0.75;
      ctx.globalAlpha = show * shine;
      for (let k = 0; k < 2; k++) put(a.glow);
      ctx.globalAlpha = show;
      const lineY = floorY + lift - (floorY + lift - (top + a.top * h)) * up;
      if (up <= 0) put(a.shape);
      else if (up >= 1) put(a.body);
      else {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-W, -H, W * 3, H + lineY);
        ctx.clip();
        put(a.shape);
        ctx.restore();
        ctx.save();
        ctx.beginPath();
        ctx.rect(-W, lineY, W * 3, H * 3);
        ctx.clip();
        put(a.body);
        ctx.restore();
      }
      ctx.restore();
      /* 現身的那一圈光 */
      const b = burst(u);
      if (b) {
        const o = (1 - b.at) ** 1.4;
        const q = easeOut(b.at * 1.5);
        ctx.save();
        ctx.translate(cx, lineY);
        ctx.scale(1, 0.22);
        light(ctx, 0, 0, box.radius * 1.9, '#ffffff', 0.95 * o);
        ctx.globalAlpha = o;
        ctx.lineWidth = 16 * px * o + 2;
        ctx.strokeStyle = b.step % 2 ? d.sub : d.main;
        ctx.beginPath();
        ctx.arc(0, 0, box.radius * (0.5 + 1.1 * q), 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 7 * px * o + 1;
        ctx.stroke();
        ctx.restore();
        for (let i = 0; i < sparks.length; i++) {
          const k = sparks[i]!;
          if (i % 3 !== b.step) continue;
          const far = box.radius * (0.5 + 1.5 * k.q * q);
          star(
            ctx,
            cx + Math.cos(k.a) * far,
            lineY + Math.sin(k.a) * far * 0.6,
            k.size * 1.5 * o + 1,
            k.hue < 0.5 ? '#ffffff' : pale,
            o * 1.4,
          );
        }
      }
    }
    ribbons(true);
    /* ---- 一閃一閃 ---- */
    for (const k of sparks) {
      const p = (k.at + u * 5) % 1;
      const o = Math.sin(Math.PI * p) ** 2 * show;
      const far = Math.min(W * 0.46, H * (0.2 + 0.34 * k.q));
      star(
        ctx,
        cx + Math.cos(k.a) * far * (W > H ? 1.35 : 1),
        H * 0.48 + Math.sin(k.a) * far,
        k.size * (0.5 + 0.6 * o),
        k.hue < 0.6 ? '#ffffff' : k.hue < 0.8 ? '#fff0a8' : pale,
        o,
      );
    }
    /* ---- 閃白 ---- */
    const f = flashAt(u) * (d.flash ? 0.92 : 0.25);
    if (f > 0.01) {
      ctx.globalAlpha = Math.min(1, f);
      if (d.backdrop === 'none') light(ctx, cx, H * 0.5, H * 0.7, '#ffffff', 1);
      else {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, W, H);
      }
      ctx.globalAlpha = 1;
    }
    /* ---- 字 ---- */
    const deep = mix(d.sub, '#2a0f45', 0.55);
    if (d.shout.trim()) {
      const o = Math.min(span(u, 0.03, 0.08), 1 - span(u, 0.36, 0.42));
      if (o > 0) {
        ctx.save();
        ctx.globalAlpha = o;
        words(
          ctx,
          d.shout.trim(),
          cx,
          H * 0.9 + (1 - easeOut(span(u, 0.03, 0.1))) * 16 * px,
          44 * px,
          '#ffffff',
          [[deep, 11 * px]],
          W * 0.9,
        );
        ctx.restore();
      }
    }
    const q = easeOut(span(u, PHASE.pose + 0.03, PHASE.pose + 0.1));
    if (q > 0 && (d.name.trim() || d.title.trim())) {
      ctx.save();
      ctx.globalAlpha = q;
      const y = H * 0.85;
      const size = 104 * px;
      const g = ctx.createLinearGradient(0, -size / 2, 0, size / 2);
      g.addColorStop(0, mix(d.main, '#ffffff', 0.35));
      g.addColorStop(0.5, d.main);
      g.addColorStop(1, mix(d.main, d.sub, 0.6));
      if (d.name.trim())
        words(
          ctx,
          d.name.trim(),
          cx,
          y,
          size * (1.25 - 0.25 * q),
          g,
          [
            [deep, 30 * px],
            ['#ffffff', 19 * px],
          ],
          W * 0.86,
        );
      if (d.title.trim())
        words(
          ctx,
          d.title.trim(),
          cx + (1 - q) * -60 * px,
          y - (d.name.trim() ? 76 : 0) * px,
          36 * px,
          '#ffffff',
          [[deep, 11 * px]],
          W * 0.8,
        );
      ctx.restore();
    }
    ctx.restore();
  };
  return {
    width: W,
    height: H,
    duration: T,
    loop: false,
    frame: () => ({ width: W, height: H, items: [] }),
    render,
  };
}
