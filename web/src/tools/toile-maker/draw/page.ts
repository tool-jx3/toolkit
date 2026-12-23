/** 整張畫面：底 → 花紋 → 布料 → 暗角與邊 → 星星與主角 → 字 */
import { faceFont } from '@/core/fonts/faces';
import { type DrawableImage, imageSize } from '@/core/image';
import { mix } from '@/core/vector/kit';
import { COL, makePlan, type Plan } from '../layout';
import { FONTS, sizeOf, type ToileDoc, usedParts } from '../model';
import { isOwn } from '../parts';
import { Cache, type Ctx, img, type Layer, layer, rgba, soften, tint } from './base';
import { clouds, TEX_UNIT, texture, tileFill } from './ground';
import { drawTile, type Tile } from './pattern';
import { type Source, sourceOf } from './source';
import { chain, drawStar, metalFill, textFill } from './stars';
import { subjectLayer } from './subject';

export interface Pics {
  /** 素材庫的圖 */
  art: (id: string) => DrawableImage | undefined;
  /** 自己的圖 */
  own: (id: string) => DrawableImage | undefined;
}

/* ---------- 花紋 ---------- */
export function sources(d: ToileDoc, pics: Pics): (id: string) => Source | undefined {
  return (id) => {
    const mine = isOwn(id);
    const src = mine ? pics.own(id.slice(4)) : pics.art(id);
    return src ? sourceOf(id, src, mine ? d.ownTone : undefined) : undefined;
  };
}
const plans = new Cache<{ plan: Plan | null }>(8);
/** 現在拿得到的圖；少一張就先用其他的排 */
const readyKey = (d: ToileDoc, of: ReturnType<typeof sources>): string =>
  usedParts(d)
    .filter((id) => of(id))
    .join();
export function planOf(d: ToileDoc, pics: Pics): Plan | null {
  const of = sources(d, pics);
  const key = [d.layout, d.density, d.vine, d.seed, readyKey(d, of)].join('|');
  return plans.get(key, () => ({ plan: makePlan(d, (id) => of(id)?.shape) })).plan;
}
const tiles = new Cache<Tile>(3);
function tileOf(d: ToileDoc, pics: Pics, k: number): Tile | null {
  const plan = planOf(d, pics);
  if (!plan?.pieces.length) return null;
  const of = sources(d, pics);
  const key = [
    d.layout,
    d.density,
    d.vine,
    d.seed,
    d.under,
    readyKey(d, of),
    d.parts.some(isOwn) ? d.ownTone : '',
    k.toFixed(4),
  ].join('|');
  return tiles.get(key, () => drawTile(plan, of, k, d.under, d.seed));
}
/** 一個花紋單位是畫面的幾個單位 */
export const unitOf = (d: ToileDoc): number => {
  const [w, h] = sizeOf(d);
  return (Math.min(w, h) / 720) * (d.scale / 100);
};
/** 單獨一塊的大小（畫面單位） */
export function tileSize(d: ToileDoc, pics: Pics): [number, number] {
  const p = planOf(d, pics);
  const u = unitOf(d);
  return p
    ? [Math.round(p.w * u), Math.round(p.h * u)]
    : [Math.round(660 * u), Math.round(660 * u)];
}

const inkAlpha = (d: ToileDoc): number => 0.25 + (d.strength / 100) * 0.75;
/** 花紋鋪在 w × h 像素的透明圖上，已經上色、磨損 */
function inkLayer(
  d: ToileDoc,
  tile: Tile,
  w: number,
  h: number,
  place: { sx: number; sy: number; x: number; y: number },
): Layer {
  const [out, ctx] = layer(w, h);
  const put = (c: Layer, color: string, alpha: number) => {
    const [one, oc] = layer(w, h);
    tileFill(oc, c, place.sx, place.sy, place.x, place.y);
    tint(oc, color);
    ctx.globalAlpha = alpha;
    ctx.drawImage(img(one), 0, 0);
    ctx.globalAlpha = 1;
  };
  if (d.lift > 0) put(tile.glow, mix(d.paper, '#ffffff', 0.55), d.lift / 100);
  put(tile.leaves, d.twoInk ? d.ink2 : d.ink, inkAlpha(d) * (d.twoInk ? 1 : 0.88));
  put(tile.main, d.ink, inkAlpha(d));
  return out;
}
function wearDown(d: ToileDoc, ctx: Ctx, sx: number, sy: number): void {
  if (!d.wear) return;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.globalAlpha = d.wear / 100;
  tileFill(ctx, texture(d.fabric).wear, sx, sy);
  ctx.restore();
}
/** 蓋上布料的紋路 */
function weave(d: ToileDoc, ctx: Ctx, sx: number, sy: number): void {
  if (d.fabric === 'none' || !d.grain) return;
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = Math.min(1, (d.grain / 100) * 1.15);
  tileFill(ctx, texture(d.fabric).shade, sx, sy);
  ctx.restore();
}
function fadeOut(d: ToileDoc, ctx: Ctx, w: number, h: number): void {
  if (d.fade === 'none' || !d.fadeAmount) return;
  const a = d.fadeAmount / 100;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  if (d.fade === 'patches') {
    ctx.globalAlpha = a;
    ctx.drawImage(img(clouds(w, h, d.seed + 71, '#000000')), 0, 0, w, h);
  } else if (d.fade === 'top' || d.fade === 'bottom') {
    const g =
      d.fade === 'top'
        ? ctx.createLinearGradient(0, 0, 0, h)
        : ctx.createLinearGradient(0, h, 0, 0);
    g.addColorStop(0, `rgba(0,0,0,${a})`);
    g.addColorStop(0.18, `rgba(0,0,0,${a * 0.9})`);
    g.addColorStop(0.55, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else {
    ctx.translate(w / 2, h / 2);
    ctx.scale(w / 2, h / 2);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1.25);
    const mid = d.fade === 'center';
    g.addColorStop(0, `rgba(0,0,0,${mid ? a : 0})`);
    g.addColorStop(0.35, `rgba(0,0,0,${mid ? a * 0.8 : 0})`);
    g.addColorStop(0.75, `rgba(0,0,0,${mid ? 0 : a * 0.8})`);
    g.addColorStop(1, `rgba(0,0,0,${mid ? 0 : a})`);
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
  }
  ctx.restore();
}
function vignette(d: ToileDoc, ctx: Ctx, w: number, h: number): void {
  if (!d.vignette) return;
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(w / 2, h / 2);
  const g = ctx.createRadialGradient(0, 0, 0.45, 0, 0, 1.42);
  const c = mix(d.paper2, '#000000', 0.8);
  const a = d.vignette / 100;
  g.addColorStop(0, rgba(c, 0));
  g.addColorStop(0.5, rgba(c, a * 0.32));
  g.addColorStop(1, rgba(c, a));
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}
/** 畫面的邊；拱窗連外面的牆一起 */
function edges(d: ToileDoc, ctx: Ctx, W: number, H: number): void {
  if (d.edge === 'none') return;
  const s = Math.min(W, H) / 720;
  const m = 30 * s;
  ctx.save();
  const stroke = (w: number, path: () => void) => {
    for (const [o, style] of [
      [1.6 * s, 'rgba(0,0,0,0.35)'],
      [0, metalFill(ctx, d.metal, H * 0.7)],
    ] as const) {
      ctx.save();
      ctx.translate(o, o);
      ctx.beginPath();
      path();
      ctx.lineWidth = w;
      ctx.strokeStyle = style;
      ctx.stroke();
      ctx.restore();
    }
  };
  const box = (q: number, r: number) => () => ctx.roundRect(q, q, W - q * 2, H - q * 2, r);
  if (d.edge === 'line') stroke(2.4 * s, box(m, 2 * s));
  else if (d.edge === 'double') {
    stroke(3.2 * s, box(m * 0.8, 34 * s));
    stroke(1.3 * s, box(m * 1.2, 24 * s));
  } else if (d.edge === 'beads') {
    const nx = Math.round((W - m * 2) / (15 * s));
    const ny = Math.round((H - m * 2) / (15 * s));
    for (let i = 0; i <= nx; i++)
      for (const y of [m, H - m]) bead(ctx, m + (i / nx) * (W - m * 2), y, i, s, d);
    for (let i = 1; i < ny; i++)
      for (const x of [m, W - m]) bead(ctx, x, m + (i / ny) * (H - m * 2), i, s, d);
  } else {
    const r = (W - m * 2.4) / 2;
    const spring = Math.min(H * 0.45, m * 1.2 + r * 1.15);
    const arch = (q: number) => () => {
      const l = m * 1.2 + q;
      const rr = W - l;
      ctx.moveTo(l, H - l);
      ctx.lineTo(l, spring);
      ctx.bezierCurveTo(l, spring - r * 0.75, W / 2 - r * 0.34, m * 1.9 + q, W / 2, m * 1.2 + q);
      ctx.bezierCurveTo(W / 2 + r * 0.34, m * 1.9 + q, rr, spring - r * 0.75, rr, spring);
      ctx.lineTo(rr, H - l);
      ctx.closePath();
    };
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    arch(0)();
    ctx.fillStyle = rgba(mix(d.paper2, '#000000', 0.62), 0.86);
    ctx.fill('evenodd');
    stroke(4 * s, arch(0));
    stroke(1.4 * s, arch(9 * s));
  }
  ctx.restore();
}
function bead(ctx: Ctx, x: number, y: number, i: number, s: number, d: ToileDoc): void {
  ctx.save();
  ctx.translate(x, y);
  drawStar(ctx, 'bead', (i % 5 === 0 ? 6.4 : 3.8) * s, d.metal);
  ctx.restore();
}

const bases = new Cache<Layer>(2);
const BASE_KEYS = [
  'size width height seed layout parts scale density vine paper paper2 cloud ink twoInk ink2 strength lift under',
  'fabric grain wear fade fadeAmount vignette edge offX offY ownTone',
]
  .join(' ')
  .split(' ') as (keyof ToileDoc)[];
/** 主角以外的全部（拖曳主角時不用重算） */
export function ground(d: ToileDoc, pics: Pics, k: number): Layer {
  const of = sources(d, pics);
  const key = JSON.stringify([
    BASE_KEYS.map((q) => d[q]),
    d.edge === 'none' ? '' : d.metal,
    k,
    readyKey(d, of),
  ]);
  return bases.get(key, () => {
    const [W, H] = sizeOf(d);
    const w = Math.round(W * k);
    const h = Math.round(H * k);
    const [c, ctx] = layer(w, h);
    ctx.fillStyle = d.paper;
    ctx.fillRect(0, 0, w, h);
    if (d.cloud) {
      ctx.globalAlpha = d.cloud / 100;
      ctx.drawImage(img(clouds(w, h, d.seed, d.paper2)), 0, 0, w, h);
      ctx.globalAlpha = 1;
    }
    /* 質感的粗細跟著畫面短邊 */
    const tex = (Math.min(W, H) / 720) * TEX_UNIT * k;
    const u = unitOf(d) * k;
    const tile = tileOf(d, pics, Math.min(3, u));
    if (tile) {
      const sx = (tile.w * u) / tile.main.width;
      const sy = (tile.h * u) / tile.main.height;
      const ink = inkLayer(d, tile, w, h, {
        sx,
        sy,
        /* 第一欄的主圖在畫面正中間 */
        x:
          w / 2 -
          (d.layout === 'mirror' || d.layout === 'damask' ? 0 : COL / 2) * u +
          (d.offX / 100) * tile.w * u,
        y: h / 2 - tile.h * u * 0.5 + (d.offY / 100) * tile.h * u,
      });
      const ic = ink.getContext('2d') as Ctx;
      wearDown(d, ic, tex, tex);
      fadeOut(d, ic, w, h);
      ctx.drawImage(img(ink), 0, 0);
    }
    weave(d, ctx, tex, tex);
    vignette(d, ctx, w, h);
    ctx.save();
    ctx.scale(k, k);
    edges(d, ctx, W, H);
    ctx.restore();
    return c;
  });
}
/** 無縫的一塊：布料也剛好接得起來；不要雲與暗角 */
export function drawTilePage(ctx: Ctx, d: ToileDoc, pics: Pics, k: number): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  if (!d.clearTile) {
    ctx.fillStyle = d.paper;
    ctx.fillRect(0, 0, w, h);
  }
  const base = texture(d.fabric).shade;
  const [W, H] = sizeOf(d);
  const tex = (Math.min(W, H) / 720) * TEX_UNIT * k;
  const span = (side: number, px: number) =>
    side / (Math.max(1, Math.round(side / (px * tex))) * px);
  const sx = span(w, base.width);
  const sy = span(h, base.height);
  const tile = tileOf(d, pics, Math.min(3, unitOf(d) * k));
  if (tile) {
    const ink = inkLayer(d, tile, w, h, {
      sx: w / tile.main.width,
      sy: h / tile.main.height,
      x: 0,
      y: 0,
    });
    wearDown(d, ink.getContext('2d') as Ctx, sx, sy);
    ctx.drawImage(img(ink), 0, 0);
  }
  if (!d.clearTile) weave(d, ctx, sx, sy);
  ctx.restore();
}

/* ---------- 上面的東西 ---------- */
export interface Box {
  w: number;
  h: number;
}
/** 主角在畫面上的大小（畫面單位）；圖還沒讀好時當成正方形 */
export function itemBox(d: ToileDoc, i: ToileDoc['items'][number], pics: Pics): Box {
  const [W, H] = sizeOf(d);
  const s = Math.min(W, H) * (i.size / 100);
  const src = i.image ? pics.own(i.image.id) : pics.art(i.art);
  const q = src ? imageSize(src) : { width: 1, height: 1 };
  const a = q.width / q.height;
  /* 長的那一邊＝大小，太長的東西多給一點 */
  return a >= 1 ? { w: s, h: s / a } : { w: s * a, h: s };
}
function dropShadow(ctx: Ctx, c: Layer, w: number, h: number, amount: number, s: number): void {
  if (!amount) return;
  const pad = 40;
  const q = 160 / Math.max(w, h);
  const [m, mc] = layer(w * q + pad * 2, h * q + pad * 2);
  mc.drawImage(img(c), pad, pad, w * q, h * q);
  tint(mc, '#000000');
  const draw = (blur: number, dx: number, dy: number, alpha: number) => {
    ctx.globalAlpha = alpha * (amount / 100);
    ctx.drawImage(
      img(soften(m, blur)),
      -w / 2 - pad / q + dx * s,
      -h / 2 - pad / q + dy * s,
      m.width / q,
      m.height / q,
    );
  };
  draw(8, 12, 20, 0.75);
  draw(2, 2.5, 4, 0.6);
  ctx.globalAlpha = 1;
}
function drawItem(
  ctx: Ctx,
  d: ToileDoc,
  i: ToileDoc['items'][number],
  pics: Pics,
  k: number,
): void {
  const src = i.image ? pics.own(i.image.id) : pics.art(i.art);
  if (!src) return;
  const [W, H] = sizeOf(d);
  const s = Math.min(W, H) / 720;
  const { w, h } = itemBox(d, i, pics);
  const c = subjectLayer(
    {
      id: i.image?.id ?? i.art,
      src,
      palette: i.palette,
      glitter: i.glitter,
      ink: d.ink,
      paper: d.paper,
    },
    w * k,
  );
  ctx.save();
  ctx.translate((i.x / 1000) * W, (i.y / 1000) * H);
  ctx.rotate((i.angle * Math.PI) / 180);
  if (i.flip) ctx.scale(-1, 1);
  /* 和花紋同色的是印上去的，沒有影子 */
  if (i.palette !== 'pattern') dropShadow(ctx, c, w, h, d.shadow, i.flip ? -s : s);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img(c), -w / 2, -h / 2, w, h);
  ctx.restore();
}
function drawStars(ctx: Ctx, d: ToileDoc, k: number): void {
  if (!d.stars.length) return;
  const [W, H] = sizeOf(d);
  const s = Math.min(W, H);
  const u = s / 720;
  const at = d.stars.map((q) => ({
    ...q,
    px: (q.x / 1000) * W,
    py: (q.y / 1000) * H,
    r: (q.size / 100) * s * 0.5,
  }));
  const [c, sc] = layer(W * k, H * k);
  sc.scale(k, k);
  if (d.starMode === 'hang')
    for (const q of at) chain(sc, q.px, -4, q.px, q.py - q.r * 0.9, 2.1 * u, d.metal);
  if (d.starMode === 'line') {
    /* 每顆連到前面最近的一顆，剛好是一棵樹 */
    at.forEach((q, i) => {
      const near = at
        .slice(0, i)
        .reduce<(typeof at)[number] | null>(
          (b, v) =>
            !b || Math.hypot(v.px - q.px, v.py - q.py) < Math.hypot(b.px - q.px, b.py - q.py)
              ? v
              : b,
          null,
        );
      if (near) chain(sc, q.px, q.py, near.px, near.py, 1.5 * u, d.metal);
    });
  }
  for (const q of at) {
    sc.save();
    sc.translate(q.px, q.py);
    sc.rotate((q.angle * Math.PI) / 180);
    drawStar(sc, q.shape, q.r, d.metal);
    sc.restore();
  }
  if (d.shadow) {
    const [m, mc] = layer((W * k) / 2, (H * k) / 2);
    mc.drawImage(img(c), 0, 0, m.width, m.height);
    tint(mc, '#000000');
    ctx.globalAlpha = (d.shadow / 100) * 0.75;
    ctx.drawImage(img(soften(m, Math.max(2, 2 * u * k))), 3 * u, 6 * u, W, H);
    ctx.globalAlpha = 1;
  }
  ctx.drawImage(img(c), 0, 0, W, H);
}
function drawText(ctx: Ctx, d: ToileDoc): void {
  const lines = d.text.split('\n').filter((t) => t.trim());
  if (!lines.length) return;
  const [W, H] = sizeOf(d);
  const s = Math.min(W, H) / 720;
  const [, family, weight] = FONTS[d.font];
  let size = d.textSize * s;
  const font = () => {
    ctx.font = faceFont(`${weight} ${size}px '${family}', 'Noto Serif TC', serif`);
  };
  font();
  const wide = Math.max(...lines.map((t) => ctx.measureText(t).width));
  /* 太長就縮小 */
  if (wide > W * 0.92) size *= (W * 0.92) / wide;
  font();
  ctx.save();
  ctx.translate((d.textX / 1000) * W, (d.textY / 1000) * H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((t, i) => {
    const y = (i - (lines.length - 1) / 2) * size * 1.2;
    ctx.fillStyle = `rgba(0,0,0,${0.15 + (d.shadow / 100) * 0.5})`;
    ctx.fillText(t, 1.6 * s, y + 3 * s);
    ctx.save();
    ctx.translate(0, y);
    ctx.fillStyle = textFill(ctx, d.metal, size * 0.55);
    ctx.fillText(t, 0, 0);
    ctx.restore();
  });
  ctx.restore();
}
export function drawPage(ctx: Ctx, d: ToileDoc, pics: Pics, k: number): void {
  const [W, H] = sizeOf(d);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(img(ground(d, pics, k)), 0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.scale(ctx.canvas.width / W, ctx.canvas.height / H);
  if (!d.starsFront) drawStars(ctx, d, k);
  for (const i of d.items) drawItem(ctx, d, i, pics, k);
  if (d.starsFront) drawStars(ctx, d, k);
  drawText(ctx, d);
  ctx.restore();
}
