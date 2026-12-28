/** 閃膜：每一層的範圍與花樣排成一張灰階圖，交給 glaze.ts 上光 */
import { makeCanvas } from '@/core/image';
import { drawPicture, type Picture, type Shape } from '@/core/vector';
import { twinklePath } from '@/core/vector/charms';
import { createRandom, linear, mix, num, type Pt, path, polygon, rect } from '@/core/vector/kit';
import { cutPolys } from '../panel-reveal/cuts';
import { CARD_H, CARD_W } from './art';
import { foilGlaze, type Glaze, type GlazeLayer, type GlazeLight } from './glaze';
import { type CardDoc, type FoilLayer, type Hue, MATERIALS, ROOMS } from './model';
import { type Ctx, ctxOf, type Sheet } from './region';

export const HUE_STOPS: Record<Exclude<Hue, 'art' | 'own'>, readonly string[]> = {
  rainbow: ['#ff5f8f', '#ffd35c', '#6dffa0', '#4fd8ff', '#9a7bff'],
  gold: ['#ffedb0', '#c98a1e', '#fff6d8', '#e0a93a', '#fff0b8'],
  silver: ['#ffffff', '#8f9bb0', '#eef4ff', '#aab6cc', '#ffffff'],
  pink: ['#ffd0e4', '#ff6fae', '#fff0f7', '#c78bff', '#ffc4de'],
};
/** 金屬、亮粉、珍珠的主色 */
const TINTS: Record<Exclude<Hue, 'art' | 'own'>, string> = {
  rainbow: '#ffffff',
  gold: '#f4b548',
  silver: '#e4e9f2',
  pink: '#ff9cc6',
};
export const stopsOf = (l: Pick<FoilLayer, 'hue' | 'own'>): readonly string[] =>
  l.hue === 'own'
    ? [
        mix(l.own, '#ffffff', 0.45),
        l.own,
        mix(l.own, '#ffffff', 0.75),
        mix(l.own, '#000000', 0.2),
        mix(l.own, '#ffffff', 0.35),
      ]
    : HUE_STOPS[l.hue === 'art' ? 'silver' : l.hue];
/** 兩張輪流亮的遮罩（白的地方會閃） */
export function maskShapes(d: Pick<FoilLayer, 'foil' | 'size' | 'seed'>): [Shape[], Shape[]] {
  const [W, H] = [CARD_W, CARD_H];
  const k = d.size / 100;
  const white = '#ffffff';
  const pair = (make: (n: 0 | 1) => Shape[]): [Shape[], Shape[]] => [make(0), make(1)];
  const r = createRandom(`foil-${d.foil}-${d.seed}`);
  switch (d.foil) {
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
/** 範圍（region.ts 算的）＋花樣，排成一橫排的灰階圖 */
export function layerMap(l: FoilLayer, region: Sheet): Sheet {
  const patterned = l.material === 'holo';
  const c = makeCanvas(CARD_W * (patterned ? 3 : 1), CARD_H);
  const g = ctxOf(c);
  if (!g) return c;
  g.fillStyle = '#000000';
  g.fillRect(0, 0, c.width, CARD_H);
  if (patterned)
    drawPicture(g, {
      width: c.width,
      height: CARD_H,
      items: [
        rect(0, 0, c.width, CARD_H, { fill: '#000000' }),
        ...maskShapes(l).map((items, n) => ({
          type: 'group' as const,
          x: CARD_W * (n + 1),
          y: 0,
          items: [{ type: 'group' as const, clip: `M0 0H${CARD_W}V${CARD_H}H0Z`, items }],
        })),
      ],
    });
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(region, 0, 0);
  return c;
}
/** 一層膜怎麼上光；map 換成網址就是玩家 HTML 的設定 */
export const glazeLayer = <M>(l: FoilLayer, map: M): GlazeLayer<M> => ({
  map,
  tiles: l.material === 'holo' ? 3 : 1,
  kind: MATERIALS.indexOf(l.material),
  stops: stopsOf(l),
  tint: l.hue === 'own' ? l.own : l.hue === 'art' ? '#ffffff' : TINTS[l.hue],
  tone: l.hue === 'art' ? 1 : l.hue === 'rainbow' ? 2 : 0,
  power: l.power / 100,
  size: l.size / 100,
  keep: l.keep / 100,
  raise: l.raise / 100,
  seed: l.seed,
});
export const lightOf = (d: Pick<CardDoc, 'gloss' | 'glow' | 'dim' | 'room'>): GlazeLight => ({
  gloss: d.gloss / 100,
  glow: d.glow / 100,
  dim: d.dim / 100,
  room: ROOMS.indexOf(d.room),
});

/* 整頁共用一個：瀏覽器同時能開的 WebGL 不多 */
let shared: { canvas: HTMLCanvasElement; glaze: Glaze } | null = null;
let blocked = false;
function glazer() {
  if (shared && !shared.glaze.lost()) return shared;
  if (blocked) return null;
  const canvas = document.createElement('canvas');
  try {
    const glaze = foilGlaze(canvas);
    shared = glaze && { canvas, glaze };
  } catch (e) {
    console.error(e);
    shared = null;
  }
  blocked = !shared;
  return shared;
}
/** 這個瀏覽器能不能上光（不能的時候看到的是沒有閃膜的卡） */
export const canGlaze = (): boolean => !!glazer();
/** 做好的卡片（一張點陣圖）；u：-1～1 的左右角度、k：放大幾倍 */
export function glazed(
  d: Pick<CardDoc, 'gloss' | 'glow' | 'dim' | 'room'>,
  front: Sheet,
  layers: readonly GlazeLayer[],
  u: number,
  k = 1,
): Sheet {
  const c = makeCanvas(CARD_W * k, CARD_H * k);
  const g = ctxOf(c);
  if (!g) return c;
  const s = glazer();
  if (s) {
    s.glaze.load(front, layers);
    s.glaze.draw(u, 0, lightOf(d), c.width, c.height);
  }
  g.drawImage(s ? s.canvas : front, 0, 0, c.width, c.height);
  return c;
}
/** 畫成往左右轉了 deg 度的樣子（一條一條縮放，做出遠近） */
export function turned(
  ctx: Ctx,
  card: Sheet,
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

export const TURN_W = 900;
export const TURN_H = 1200;
/** 左右傾斜一圈 */
export function tiltClip(d: CardDoc, front: Sheet, layers: readonly GlazeLayer[]) {
  const at = (t: number) => Math.sin((t / d.time) * Math.PI * 2);
  const render = (ctx: Ctx, t: number) => {
    const u = at(t);
    turned(ctx, glazed(d, front, layers, u), TURN_W / 2, TURN_H / 2, 1, u * d.tilt * 0.55);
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
