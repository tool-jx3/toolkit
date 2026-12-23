/** 閃膜：花樣（遮罩）是向量，顏色是跟著角度移動的漸層，用「加亮」疊在卡片上 */
import { makeCanvas } from '@/core/image';
import { drawPicture, type Picture, type Shape } from '@/core/vector';
import { twinklePath } from '@/core/vector/charms';
import { createRandom, linear, num, type Pt, path, polygon, rect } from '@/core/vector/kit';
import { cutPolys } from '../panel-reveal/cuts';
import { CARD_H, CARD_PATH, CARD_W, WINDOW } from './art';
import type { CardDoc, Hue } from './model';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Layer = HTMLCanvasElement | OffscreenCanvas;
export const HUE_STOPS: Record<Hue, readonly string[]> = {
  rainbow: ['#ff5f8f', '#ffd35c', '#6dffa0', '#4fd8ff', '#9a7bff'],
  gold: ['#ffedb0', '#c98a1e', '#fff6d8', '#e0a93a', '#fff0b8'],
  silver: ['#ffffff', '#8f9bb0', '#eef4ff', '#aab6cc', '#ffffff'],
  pink: ['#ffd0e4', '#ff6fae', '#fff0f7', '#c78bff', '#ffc4de'],
};
/** 兩張輪流亮的遮罩（白的地方會閃） */
export function maskShapes(d: Pick<CardDoc, 'foil' | 'size' | 'seed'>): [Shape[], Shape[]] {
  const [W, H] = [CARD_W, CARD_H];
  const k = d.size / 100;
  const white = '#ffffff';
  const pair = (make: (n: 0 | 1) => Shape[]): [Shape[], Shape[]] => [make(0), make(1)];
  const r = createRandom(`foil-${d.foil}-${d.seed}`);
  switch (d.foil) {
    case 'none':
      return [[], []];
    case 'rainbow':
      return pair(() => [rect(0, 0, W, H, { fill: white, opacity: 0.5 })]);
    case 'stardust':
      return pair(() => {
        let small = '';
        let big = '';
        for (let i = 0; i < 520 / k; i++) {
          const s = r.range(1.2, 4.2) * k;
          small += twinklePath(r.range(0, W), r.range(0, H), s * 1.7, 0.3);
        }
        for (let i = 0; i < 46 / k; i++)
          big += twinklePath(r.range(0, W), r.range(0, H), r.range(12, 34) * k, 0.12);
        return [
          rect(0, 0, W, H, { fill: white, opacity: 0.14 }),
          path(small, { fill: white, opacity: 0.9 }),
          path(big, { fill: white }),
        ];
      });
    case 'ice': {
      const polys = cutPolys(W, H, {
        cut: 'shard',
        cols: 1,
        rows: 1,
        count: Math.round(Math.min(150, 90 / k ** 1.4)),
        angle: 0,
        seed: d.seed,
        lines: [],
      });
      const level = polys.map(() => [r.next(), r.next()] as const);
      return pair((n) =>
        polys.map((p, i) =>
          path(polygon(p), { fill: white, opacity: 0.08 + level[i]![n] ** 2 * 0.85 }),
        ),
      );
    }
    case 'stripe':
      return pair((n) => {
        let p = '';
        const step = 46 * k;
        for (let x = -H; x < W; x += step) {
          const at = x + (n ? step / 2 : 0);
          p += `M${num(at)} ${H}L${num(at + H * 0.6)} 0h${num(step * 0.36)}L${num(at + step * 0.36)} ${H}Z`;
        }
        return [
          rect(0, 0, W, H, { fill: white, opacity: 0.1 }),
          path(p, { fill: white, opacity: 0.8 }),
        ];
      });
    case 'ring':
      return pair((n) => {
        let p = '';
        const step = 34 * k;
        for (let i = 0; i * step < 1000; i++) {
          const q = i * step + (n ? step / 2 : 0) + 6;
          p += `M${num(W / 2 - q)} ${H * 0.4}a${num(q)} ${num(q)} 0 1 0 ${num(q * 2)} 0a${num(q)} ${num(q)} 0 1 0 ${num(-q * 2)} 0Z`;
        }
        return [
          rect(0, 0, W, H, { fill: white, opacity: 0.08 }),
          path(p, { stroke: white, width: step * 0.34, opacity: 0.8 }),
        ];
      });
    case 'leaf':
      return pair(() => {
        let p = '';
        for (let i = 0; i < 130 / k; i++) {
          const [x, y, s] = [r.range(0, W), r.range(0, H), r.range(4, 26) * k * r.next() + 3];
          const pts: Pt[] = Array.from({ length: 5 }, (_, j) => {
            const a = (j / 5) * Math.PI * 2 + r.next();
            return [
              x + Math.cos(a) * s * r.range(0.5, 1.4),
              y + Math.sin(a) * s * r.range(0.5, 1.2),
            ];
          });
          p += polygon(pts);
        }
        return [path(p, { fill: white })];
      });
    case 'grid': {
      const s = 24 * k;
      return pair((n) => {
        const g = createRandom(`grid-${n}-${d.seed}`);
        const out: Shape[] = [];
        const bins = ['', '', '', ''];
        for (let y = 0; y < H; y += s)
          for (let x = 0; x < W; x += s) {
            const v = g.int(0, 3);
            bins[v] += `M${num(x + 1)} ${num(y + 1)}h${num(s - 2)}v${num(s - 2)}h${num(2 - s)}Z`;
          }
        bins.forEach((b, i) => {
          if (b) out.push(path(b, { fill: white, opacity: 0.08 + i * 0.26 }));
        });
        return out;
      });
    }
    default:
      return pair((n) =>
        Array.from({ length: 5 }, (_, i) => {
          const x = r.range(-0.1, 1) * W;
          const w = r.range(120, 320) * k;
          const skew = r.range(-160, 160);
          return path(
            `M${num(x)} 0C${num(x + skew)} ${H * 0.3} ${num(x - skew)} ${H * 0.6} ${num(x + skew * 0.4)} ${H}h${num(w)}C${num(x + w - skew)} ${H * 0.6} ${num(x + w + skew)} ${H * 0.3} ${num(x + w)} 0Z`,
            {
              fill: linear(
                x,
                0,
                x + w,
                0,
                [0, '#ffffff00'],
                [0.5, i % 2 === n ? '#ffffffd0' : '#ffffff70'],
                [1, '#ffffff00'],
              ),
            },
          );
        }),
      );
  }
}
const ctxOf = (c: Layer) => c.getContext('2d') as Ctx | null;
export function maskLayers(
  d: Pick<CardDoc, 'foil' | 'size' | 'seed' | 'area' | 'frame' | 'text'>,
): Layer[] {
  const b = WINDOW[d.frame];
  const hole = `M${b.x} ${b.y}h${b.w}v${b.h}h${-b.w}Z`;
  return maskShapes(d).map((items) => {
    const c = makeCanvas(CARD_W, CARD_H);
    const g = ctxOf(c);
    if (!g) return c;
    drawPicture(g, {
      width: CARD_W,
      height: CARD_H,
      items: [
        {
          type: 'group',
          clip: CARD_PATH,
          items: d.area === 'art' ? [{ type: 'group', clip: hole, items }] : items,
        },
      ],
    });
    if (d.area === 'frame') {
      g.globalCompositeOperation = 'destination-out';
      /* 全圖的卡框沒有邊，留一圈 */
      if (d.frame === 'full') g.fillRect(24, 24, CARD_W - 48, CARD_H - 48);
      else g.fillRect(b.x, b.y, b.w, b.h);
      g.globalCompositeOperation = 'source-over';
    }
    if (d.text) {
      /* 說明文字的地方淡一點，字才看得清楚 */
      g.globalCompositeOperation = 'destination-out';
      const fade = g.createLinearGradient(0, 640, 0, 730);
      fade.addColorStop(0, '#00000000');
      fade.addColorStop(1, '#00000099');
      g.fillStyle = fade;
      g.fillRect(46, 640, CARD_W - 92, CARD_H - 690);
      g.globalCompositeOperation = 'source-over';
    }
    return c;
  });
}
/** 把閃膜畫到卡片上（座標是卡片的 px）；u：-1～1 的左右角度 */
export function paintFoil(ctx: Ctx, d: CardDoc, masks: readonly Layer[], u: number, v = 0): void {
  if (d.foil === 'none' || !d.power) return;
  const stops = HUE_STOPS[d.hue];
  masks.forEach((m, n) => {
    const c = makeCanvas(CARD_W, CARD_H);
    const g = ctxOf(c);
    if (!g) return;
    /* 斜的彩色帶子，角度一變就往旁邊跑 */
    const span = 900;
    const shift = (u * 640 + v * 260 + n * 210) % span;
    const grad = g.createLinearGradient(shift - span, -span * 0.5, shift + span * 2, span);
    for (let i = 0; i <= 15; i++) grad.addColorStop(i / 15, stops[i % stops.length]!);
    g.fillStyle = grad;
    g.fillRect(0, 0, CARD_W, CARD_H);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(m, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = 'color-dodge';
    /* 兩張輪流亮 */
    const lit = 0.5 + 0.5 * Math.sin(u * 5 + v * 3 + n * Math.PI);
    ctx.globalAlpha = (d.power / 100) * (0.2 + 0.7 * lit);
    ctx.drawImage(c, 0, 0);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha *= 0.28;
    ctx.drawImage(c, 0, 0);
    ctx.restore();
  });
  /* 一道白光 */
  ctx.save();
  ctx.clip(new Path2D(CARD_PATH));
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = (d.power / 100) * 0.55;
  const [hx, hy] = [CARD_W * (0.5 - u * 0.75), CARD_H * (0.3 - v * 0.5)];
  const glow = ctx.createRadialGradient(hx, hy, 0, hx, hy, 620);
  glow.addColorStop(0, '#ffffffb0');
  glow.addColorStop(0.4, '#ffffff38');
  glow.addColorStop(1, '#ffffff00');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.restore();
}
/** 做好的卡片（一張點陣圖） */
export function glazed(d: CardDoc, base: Layer, masks: readonly Layer[], u: number): Layer {
  const c = makeCanvas(CARD_W, CARD_H);
  const g = ctxOf(c);
  if (g) {
    g.drawImage(base, 0, 0);
    paintFoil(g, d, masks, u);
    /* 加亮會把圓角外面也弄出顏色，照卡片的形狀裁一次 */
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(base, 0, 0);
  }
  return c;
}
/** 畫成往左右轉了 deg 度的樣子（一條一條縮放，做出遠近） */
export function turned(
  ctx: Ctx,
  card: Layer,
  cx: number,
  cy: number,
  k: number,
  deg: number,
): void {
  const a = (deg * Math.PI) / 180;
  const D = 2600;
  const n = 150;
  const at = (s: number) => {
    const x = (s - 0.5) * CARD_W;
    const z = D / (D + x * Math.sin(a));
    return { x: x * Math.cos(a) * z, z };
  };
  for (let i = 0; i < n; i++) {
    const [p, q] = [at(i / n), at((i + 1) / n)];
    const h = CARD_H * ((p.z + q.z) / 2) * k;
    const sx = (i / n) * CARD_W;
    ctx.drawImage(
      card,
      sx,
      0,
      CARD_W / n,
      CARD_H,
      cx + p.x * k,
      cy - h / 2,
      (q.x - p.x) * k + 0.6,
      h,
    );
  }
}

/** 正面的點陣圖 */
export function raster(pic: Picture): Layer {
  const c = makeCanvas(pic.width, pic.height);
  const g = ctxOf(c);
  if (g) drawPicture(g, pic);
  return c;
}
export const TURN_W = 900;
export const TURN_H = 1200;
/** 左右傾斜一圈 */
export function tiltClip(d: CardDoc, base: Layer, masks: readonly Layer[]) {
  const at = (t: number) => Math.sin((t / d.time) * Math.PI * 2);
  const render = (ctx: Ctx, t: number) => {
    const u = at(t);
    turned(ctx, glazed(d, base, masks, u), TURN_W / 2, TURN_H / 2, 1, u * d.tilt * 0.55);
  };
  return {
    width: TURN_W,
    height: TURN_H,
    duration: d.time,
    loop: true,
    frame: (): Picture => ({ width: TURN_W, height: TURN_H, items: [] }),
    render,
  };
}
