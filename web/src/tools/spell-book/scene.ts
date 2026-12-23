/** 打開、翻頁、發光（動畫的每一格）。書平放、從斜上方看，不算遠近，所以一頁切成直條就能畫 */
import { makeCanvas } from '@/core/image';
import { drawPicture, type Shape } from '@/core/vector';
import { type CHARM_IDS, charmPath, twinklePath } from '@/core/vector/charms';
import { type Bitmap, createRandom } from '@/core/vector/kit';
import {
  BH,
  BW,
  coverShapes,
  insideShapes,
  markShapes,
  PH,
  PW,
  pageShapes,
  spellShapes,
} from './art';
import type { BookDoc } from './model';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Layer = HTMLCanvasElement | OffscreenCanvas;
export const W = 1200;
export const H = 1000;
const TILT = (32 * Math.PI) / 180;
const [CY, SY] = [Math.cos(TILT), Math.sin(TILT)];
/** 書有多厚（px） */
const THICK = 46;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => {
  const x = clamp(v);
  return x * x * (3 - 2 * x);
};
const layer = (w: number, h: number, items: Shape[]): Layer => {
  const c = makeCanvas(w, h);
  const g = c.getContext('2d') as Ctx | null;
  if (g) drawPicture(g, { width: w, height: h, items });
  return c;
};
/** 發光的樣子：同一張糊過疊幾次 */
function glowing(src: Layer, color: string): Layer {
  const pad = 40;
  const c = makeCanvas(src.width + pad * 2, src.height + pad * 2);
  const g = c.getContext('2d') as Ctx | null;
  if (!g) return c;
  g.shadowColor = color;
  for (const b of [34, 16, 7]) {
    g.shadowBlur = b;
    g.drawImage(src, pad, pad);
  }
  return c;
}
export interface Parts {
  cover: Layer;
  inside: Layer;
  sheets: { front: Layer; back: Layer }[];
  left: Layer;
  right: Layer;
  mark: Layer | null;
  halo: Layer | null;
  name: Layer;
  nameGlow: Layer;
  rest: Layer;
}
export function makeParts(d: BookDoc, img: Bitmap | null): Parts {
  const middle = (color: string): Shape[] => [
    { type: 'group', x: PW / 2 - 8, y: PH / 2, items: markShapes(d, img, color) },
  ];
  const has = d.show !== 'none';
  const name = layer(PW, PH, spellShapes(d, 'name'));
  const lit = has
    ? layer(400, 440, [{ type: 'group', x: 200, y: 220, items: markShapes(d, img, '#fffdf4') }])
    : null;
  return {
    cover: layer(BW, BH, coverShapes(d)),
    inside: layer(BW, BH, insideShapes(d)),
    sheets: Array.from({ length: Math.min(d.pages, 12) }, (_, i) => ({
      front: layer(PW, PH, pageShapes(d, 'right', i * 2)),
      back: layer(PW, PH, pageShapes(d, 'left', i === d.pages - 1 ? null : i * 2 + 1)),
    })),
    left: layer(PW, PH, pageShapes(d, 'left', 99)),
    right: layer(PW, PH, pageShapes(d, 'right', null)),
    mark: has ? layer(PW, PH, middle(d.ink)) : null,
    halo: lit ? glowing(lit, d.light) : null,
    name,
    nameGlow: glowing(name, d.light),
    rest: layer(PW, PH, spellShapes(d, 'rest')),
  };
}
export interface Plan {
  open: number;
  flip: number;
  each: number;
  gap: number;
  show: number;
  done: number;
  close: number;
  total: number;
}
/** 每一段從幾秒開始 */
export function planOf(d: BookDoc): Plan {
  const k = 100 / d.speed;
  const open = 0.5 * k;
  const flip = open + 0.75 * k;
  const each = 0.75 * k;
  const gap = Math.min(0.24, 1.6 / d.pages) * k;
  const show = flip + gap * (d.pages - 1) + each * 0.85;
  const done = show + 1.5 * k;
  const close = done + d.hold;
  return {
    open,
    flip,
    each,
    gap,
    show,
    done,
    close,
    total: d.end === 'close' ? close + 1.5 * k : close,
  };
}
/** 一頁（或書皮）繞著書脊轉到 a（0＝平放在右邊、π＝平放在左邊）。座標：書脊中點是 (0, 0)、往上是 z */
function leaf(
  ctx: Ctx,
  front: Layer,
  back: Layer,
  a: number,
  z: number,
  o: { bend: number; hump: number; alpha?: number },
): void {
  const [w, h] = [front.width, front.height];
  /* 立起來的時候切細一點，邊才不會變成樓梯 */
  const n = Math.abs(Math.sin(a)) > 0.02 ? 110 : 44;
  const ds = w / n;
  let [x, up] = [0, z];
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  const strips: [number, number, number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) / n;
    const at = a + o.bend * Math.sin(a) * (0.5 - s) * 1.5;
    const [nx, nz] = [x + Math.cos(at) * ds, up + Math.sin(at) * ds];
    const lift = o.hump * Math.abs(Math.cos(a)) * Math.sin(Math.PI * Math.min(1, s * 1.15)) ** 0.8;
    strips.push([i, x, nx, (up + nz) / 2 + lift, at]);
    [x, up] = [nx, nz];
  }
  /* 後面的先畫 */
  strips.sort((p, q) => p[3] - q[3]);
  for (const [i, x0, x1, lift, at] of strips) {
    const under = x1 < x0;
    const src = under ? back : front;
    const sx = under ? w - (i + 1) * ds : i * ds;
    const left = Math.round(Math.min(x0, x1));
    const wide = Math.round(Math.max(x0, x1)) - left;
    if (wide < 1) continue;
    const top = (-h / 2) * CY - lift * SY;
    ctx.drawImage(src, sx, 0, ds, h, left, top, wide, h * CY);
    const dark = Math.abs(Math.sin(at)) * (under ? 0.22 : 0.34);
    if (dark > 0.02 && o.alpha === undefined) {
      ctx.fillStyle = `rgba(30,14,20,${dark.toFixed(3)})`;
      ctx.fillRect(left, top, wide, h * CY);
    }
  }
}
/** 紙堆的側面 */
function block(ctx: Ctx, d: BookDoc, side: 1 | -1, thick: number): void {
  if (thick < 1) return;
  const x = side > 0 ? 0 : -PW;
  const bottom = (PH / 2) * CY;
  ctx.fillStyle = d.paper;
  ctx.fillRect(x, bottom - thick * SY - 9, PW, thick * SY + 9);
  ctx.fillStyle = 'rgba(70,40,20,.34)';
  for (let y = 0; y < thick * SY; y += 3.4) ctx.fillRect(x, bottom - y - 1.2, PW, 1.2);
}
const charmPaths = new Map<string, Path2D>();
const symbol = (id: (typeof CHARM_IDS)[number]) => {
  let p = charmPaths.get(id);
  if (!p) {
    p = new Path2D(charmPath(id));
    charmPaths.set(id, p);
  }
  return p;
};
function sparks(ctx: Ctx, d: BookDoc, t: number, from: number, until: number, by: number): void {
  const r = createRandom(`spark-${d.seed}`);
  const shapes = ['star', 'moon', 'heart', 'note', 'flower'] as const;
  for (let i = 0; i < d.amount; i++) {
    const life = r.range(1.1, 2.4);
    const begin = from + r.range(0, 1) * 1.6;
    const [ang, speed, size] = [r.range(-1, 1), r.range(230, 560), r.range(6, 21)];
    const [phase, start] = [r.range(0, 7), r.range(-0.8, 0.8)];
    const id = r.pick(shapes);
    if (t < begin) continue;
    const n = Math.floor((t - begin) / (life + 0.5));
    const born = begin + n * (life + 0.5);
    const k = (t - born) / life;
    if (k > 1 || born > until) continue;
    const x = start * PW * 0.8 + ang * 190 * k + Math.sin(k * 7 + phase) * 26;
    const y = by - speed * (1 - (1 - k) ** 2);
    const o = Math.sin(Math.PI * Math.min(1, k * 1.05)) * (0.7 + 0.3 * Math.sin(t * 11 + phase));
    const s = size * (1 - k * 0.45);
    ctx.save();
    ctx.globalAlpha *= clamp(o);
    ctx.translate(x, y);
    const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 1.9);
    halo.addColorStop(0, `${d.light}aa`);
    halo.addColorStop(1, `${d.light}00`);
    ctx.fillStyle = halo;
    ctx.fillRect(-s * 2, -s * 2, s * 4, s * 4);
    ctx.fillStyle = d.spark === 'charm' ? d.light : '#fffdf2';
    if (d.spark === 'star') ctx.fill(new Path2D(twinklePath(0, 0, s * 1.35)));
    else if (d.spark === 'dust') {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.34, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.rotate(Math.sin(k * 5 + phase) * 0.6);
      ctx.scale(s / 46, s / 46);
      ctx.fill(symbol(id));
    }
    ctx.restore();
  }
}
export function drawBook(ctx: Ctx, d: BookDoc, p: Parts, t: number, plan = planOf(d)): void {
  const shut = d.end === 'close' ? ease((t - plan.close) / (plan.total - plan.close)) : 0;
  const back = d.end === 'close' ? clamp((t - plan.close) / ((plan.total - plan.close) * 0.55)) : 0;
  const open =
    ease((t - plan.open) / (plan.flip - plan.open + 0.2)) * (1 - ease((shut - 0.25) / 0.75));
  const shown = clamp((t - plan.show) / (plan.done - plan.show)) * (1 - ease(back * 1.6));
  const power = ease((t - plan.open - 0.15) / 0.8) * (1 - ease(back));
  if (!d.clear) {
    ctx.fillStyle = d.bg;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.save();
  const cy = d.float && d.show !== 'none' ? 690 : 540;
  ctx.translate(W / 2 - (1 - open) * (PW / 2), cy + Math.sin((t / plan.total) * Math.PI * 2) * 7);
  /* 書後面的光 */
  if (power > 0) {
    ctx.save();
    ctx.globalAlpha = power * (0.75 + 0.15 * Math.sin(t * 3));
    ctx.scale(1, 0.72);
    const g = ctx.createRadialGradient(0, -40, 60, 0, -40, 590);
    g.addColorStop(0, `${d.light}ee`);
    g.addColorStop(0.45, `${d.light}55`);
    g.addColorStop(1, `${d.light}00`);
    ctx.fillStyle = g;
    ctx.fillRect(-600, -640, 1200, 1200);
    ctx.restore();
  }
  /* 底下的書皮（右邊）；打開後左邊是封面的裡面 */
  const angle = open * Math.PI;
  const edge = (side: 1 | -1) => {
    ctx.fillStyle = d.metal;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(side > 0 ? 0 : -BW, (BH / 2) * CY, BW, 5);
    ctx.globalAlpha = 1;
  };
  ctx.drawImage(p.inside, 0, (-BH / 2) * CY, BW, BH * CY);
  edge(1);
  const n = p.sheets.length;
  const leftShare =
    ease((t - plan.flip) / Math.max(0.1, plan.show - plan.flip)) * 0.5 * (1 - ease(shut * 2));
  const thickR = THICK * (1 - leftShare);
  const thickL = THICK * leftShare;
  block(ctx, d, 1, thickR);
  if (open > 0.5) {
    leaf(ctx, p.cover, mirrored(p.inside), angle, 0, { bend: 0, hump: 0 });
    if (open > 0.98) edge(-1);
    block(ctx, d, -1, thickL);
  }
  const hump = 12;
  leaf(ctx, p.right, p.right, 0, thickR, { bend: 0, hump });
  /* 右頁的字 */
  const ink = (l: Layer, alpha: number, side: 1 | -1) => {
    if (alpha <= 0) return;
    ctx.save();
    if (side > 0) leaf(ctx, l, l, 0, thickR, { bend: 0, hump, alpha });
    else leaf(ctx, l, l, Math.PI, thickL, { bend: 0, hump, alpha });
    ctx.restore();
  };
  const turn = (i: number) => {
    const go = ease((t - plan.flip - i * plan.gap) / plan.each);
    /* 闔上時整疊一起翻回來 */
    return go * (1 - ease(shut * 1.7 - (n - 1 - i) * 0.03)) * Math.PI;
  };
  const turns = p.sheets.map((_, i) => turn(i));
  const sheet = (i: number) => {
    const s = p.sheets[i]!;
    const a = turns[i]!;
    leaf(ctx, s.front, s.back, a, thickR + (thickL - thickR) * (a / Math.PI), { bend: 0.9, hump });
  };
  for (let i = n - 1; i >= 0; i--) if (turns[i]! < Math.PI / 2 && turns[i]! >= 0) sheet(i);
  if (shown > 0 && turns.every((a) => a > 3)) {
    /* 名字從左到右寫出來 */
    const wipe = ease(shown * 1.7);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, -500, 40 + (PW - 40) * wipe, 1000);
    ctx.clip();
    ctx.save();
    ctx.globalAlpha = 0.9 * (1 - ease((shown - 0.55) / 0.45));
    ctx.drawImage(
      p.nameGlow,
      -40,
      (-PH / 2) * CY - thickR * SY - 40 * CY - 4,
      PW + 80,
      (PH + 80) * CY,
    );
    ctx.restore();
    ink(p.name, 1, 1);
    ctx.restore();
    ink(p.rest, ease((shown - 0.35) / 0.65), 1);
  }
  for (let i = 0; i < n; i++) if (turns[i]! >= Math.PI / 2) sheet(i);
  if (p.mark && shown > 0) ink(p.mark, ease(shown * 1.4) * (d.float ? 0.5 : 1), -1);
  if (open <= 0.5)
    leaf(ctx, p.cover, mirrored(p.inside), angle, THICK * (1 - open * 2), { bend: 0, hump: 0 });
  /* 書縫冒出來的光 */
  if (power > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const burst = Math.exp(-(((t - plan.flip - 0.3) / 0.7) ** 2)) * 0.75 + 0.2;
    /* 咒文出現後淡下來，字才看得清楚 */
    ctx.globalAlpha = power * burst * (1 - 0.6 * shown);
    const beam = ctx.createLinearGradient(0, 180, 0, -560);
    beam.addColorStop(0, `${d.light}00`);
    beam.addColorStop(0.3, `${d.light}cc`);
    beam.addColorStop(1, `${d.light}00`);
    ctx.fillStyle = beam;
    for (const k of [1, 0.6, 0.3]) {
      ctx.beginPath();
      ctx.moveTo(-26 * k, 200);
      ctx.lineTo(26 * k, 200);
      ctx.lineTo(330 * k, -560);
      ctx.lineTo(-330 * k, -560);
      ctx.fill();
    }
    ctx.restore();
  }
  if (d.float && p.halo && shown > 0) {
    ctx.save();
    const k = ease(shown * 1.3);
    ctx.globalAlpha = k * (0.9 + 0.1 * Math.sin(t * 4));
    ctx.translate(0, -130 - 300 * k + Math.sin(t * 1.7) * 8);
    ctx.scale(0.55 + 0.45 * k, 0.55 + 0.45 * k);
    /* 魔法陣自己慢慢轉 */
    if (d.show === 'circle') ctx.rotate((1 - k) * -1.2 + t * 0.12);
    ctx.drawImage(p.halo, -p.halo.width / 2, -p.halo.height / 2);
    ctx.restore();
  }
  if (d.amount) sparks(ctx, d, t, plan.open + 0.35, plan.close, 40);
  ctx.restore();
}
const flipped = new WeakMap<Layer, Layer>();
function mirrored(src: Layer): Layer {
  let c = flipped.get(src);
  if (!c) {
    c = makeCanvas(src.width, src.height);
    const g = c.getContext('2d') as Ctx | null;
    if (g) {
      g.translate(src.width, 0);
      g.scale(-1, 1);
      g.drawImage(src, 0, 0);
    }
    flipped.set(src, c);
  }
  return c;
}
export function bookClip(d: BookDoc, p: Parts) {
  const plan = planOf(d);
  return {
    width: W,
    height: H,
    duration: plan.total,
    loop: d.end === 'close',
    frame: () => ({ width: W, height: H, items: [] }),
    render: (ctx: Ctx, t: number) => drawBook(ctx, d, p, t, plan),
  };
}
/** 某一刻的一張圖 */
export function momentPicture(d: BookDoc, p: Parts, t: number) {
  const c = makeCanvas(W, H);
  const g = c.getContext('2d') as Ctx | null;
  if (g) drawBook(g, d, p, t);
  return {
    width: W,
    height: H,
    items: [{ type: 'image' as const, source: c, x: 0, y: 0, w: W, h: H }],
  };
}
