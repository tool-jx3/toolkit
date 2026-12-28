/**
 * 把一份設定畫成某一刻的畫面：圖（或內建圖案、文字）→ 貼在圖上的效果 → 登場退場的加工 → 套姿勢（位移、旋轉、立體翻面、
 * 水波）→ 四周的效果。同一段程式給預覽、縮圖、量範圍與匯出用。
 */
import { fontCss } from '@/core/fonts';
import { makeCanvas, opaqueBounds } from '@/core/image';
import { drawPicture } from '@/core/vector';
import { charm, METAL_TONE } from '@/core/vector/charms';
import { linear } from '@/core/vector/kit';
import type { PictureClip } from '@/ui/PictureMotion';
import { AROUND, type AroundEnv } from './around';
import { type Ctx, ctxOf, type Layer, Pool } from './canvas';
import { applyEntry, changesPixels } from './entry';
import { easeOf, entryColor, type MotionDoc } from './model';
import {
  addPose,
  clamp01,
  type EntryId,
  entryPose,
  isAround,
  isOpenPath,
  type Moment,
  momentAt,
  type Plan,
  type Pose,
  phaseWeight,
  plan,
  poseAt,
} from './rules';
import { SKINS } from './skin';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
export type Bitmap = ImageBitmap | HTMLCanvasElement | OffscreenCanvas;
export interface Art {
  front: Bitmap | null;
  back: Bitmap | null;
}

/* ---------- 內容：圖加文字 ---------- */

interface TextBox {
  lines: string[];
  size: number;
  w: number;
  h: number;
  font: string;
}
let ruler: Ctx | null = null;
function textBox(d: MotionDoc): TextBox | null {
  const lines = d.text.replace(/\s+$/, '').split('\n');
  if (!lines.some((v) => v.trim())) return null;
  ruler ??= ctxOf(makeCanvas(1, 1));
  const size = (d.side * d.textSize) / 100;
  const font = fontCss(d.font, size);
  ruler.font = font;
  const edge = (size * d.textStrokeWidth) / 100;
  const w = Math.max(...lines.map((v) => ruler!.measureText(v).width)) + edge * 2 + size * 0.1;
  return { lines, size, w, h: lines.length * size * 1.25 + edge * 2, font };
}
function paintText(c: Ctx, d: MotionDoc, b: TextBox, x: number, y: number): void {
  c.save();
  c.font = b.font;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = (b.size * d.textStrokeWidth * 2) / 100;
  c.strokeStyle = d.textStroke;
  c.fillStyle = d.textColor;
  const at = (i: number) => y + (i - (b.lines.length - 1) / 2) * b.size * 1.25;
  if (d.textStrokeWidth > 0) for (const [i, v] of b.lines.entries()) c.strokeText(v, x, at(i));
  for (const [i, v] of b.lines.entries()) c.fillText(v, x, at(i));
  c.restore();
}
/** 圖（不含文字）多大，長邊＝side */
function pictureSize(d: MotionDoc, art: Art): { w: number; h: number } | null {
  if (d.source === 'text') return null;
  const img = d.source === 'image' ? art.front : null;
  if (!img) return { w: d.side, h: d.side };
  const k = d.side / Math.max(img.width, img.height);
  return { w: Math.max(1, img.width * k), h: Math.max(1, img.height * k) };
}
function paintPicture(c: Ctx, d: MotionDoc, img: Bitmap | null, w: number, h: number): void {
  if (img) {
    /* 背面的圖比例不同時整張放進去 */
    const k = Math.min(w / img.width, h / img.height);
    c.imageSmoothingQuality = 'high';
    c.drawImage(img, (-img.width * k) / 2, (-img.height * k) / 2, img.width * k, img.height * k);
    return;
  }
  const s = d.side;
  const tone = METAL_TONE[d.metal];
  const k = c.getTransform().a;
  const big = makeCanvas(s * k, s * k);
  drawPicture(
    ctxOf(big) as CanvasRenderingContext2D,
    {
      width: s,
      height: s,
      items: [
        charm(d.charm, s / 2, s / 2, s * 0.9, {
          fill: linear(
            -30,
            -50,
            30,
            50,
            [0, tone.light],
            [0.35, tone.mid],
            [0.6, tone.mid],
            [1, tone.deep],
          ),
          stroke: tone.deep,
          width: 3,
        }),
      ],
    },
    k,
  );
  c.drawImage(big, -s / 2, -s / 2, s, s);
}

interface Content {
  /** 跟著動的部分：寬高、長邊 */
  w: number;
  h: number;
  u: number;
  paint: (c: Ctx, back: boolean) => void;
  /** 不跟著動的文字（以圖的中心為準） */
  still: ((c: Ctx) => void) | null;
}
function contentOf(d: MotionDoc, art: Art): Content {
  const pic = pictureSize(d, art);
  const box = textBox(d);
  const front = d.source === 'image' ? art.front : null;
  if (!pic) {
    const b = box ?? { lines: ['　'], size: 1, w: 1, h: 1, font: '1px sans-serif' };
    return {
      w: b.w,
      h: b.h,
      u: Math.max(b.w, b.h),
      paint: (c) => paintText(c, d, b, 0, 0),
      still: null,
    };
  }
  const draw = (c: Ctx, back: boolean) =>
    paintPicture(c, d, (back && art.back) || front, pic.w, pic.h);
  if (!box) return { ...pic, u: d.side, paint: draw, still: null };
  const off = pic.h / 2 + (d.side * d.textGap) / 100 + box.h / 2;
  const y = d.textSpot === 'center' ? 0 : d.textSpot === 'above' ? -off : off;
  if (!d.textMoves)
    return { ...pic, u: d.side, paint: draw, still: (c) => paintText(c, d, box, 0, y) };
  const top = Math.min(-pic.h / 2, y - box.h / 2);
  const bottom = Math.max(pic.h / 2, y + box.h / 2);
  const mid = (top + bottom) / 2;
  return {
    w: Math.max(pic.w, box.w),
    h: bottom - top,
    u: d.side,
    paint: (c, back) => {
      c.save();
      c.translate(0, -mid);
      draw(c, back);
      paintText(c, d, box, 0, y);
      c.restore();
    },
    still: null,
  };
}

/* ---------- 一刻 ---------- */

/** 四周要留多少（長邊＝1），發光、碎片才不會被切掉 */
const PAD_SKIN = 0.28;
const PAD_LOOSE = 0.45;
const WIDE_SKIN = new Set([
  'glow',
  'orbit',
  'shadow',
  'bloom',
  'outline',
  'chroma',
  'glitch',
  'dropout',
  'holo',
  'focus',
  'echo',
  'vhs',
  'corrupt',
  'wave',
  'heat',
  'edges',
  'flame',
  'aura',
]);
const WIDE_ENTRY = new Set<EntryId>([
  'blur',
  'white',
  'warp',
  'glitch',
  'melt',
  'sand',
  'shards',
  'swirl',
  'peel',
  'gather',
  'split',
  'slash',
  'trace',
  'vhs',
  'corrupt',
  'jpeg',
  'smoke',
  'motif',
]);

interface Entering {
  side: 'in' | 'out';
  id: EntryId;
  k: number;
  raw: number;
}
export class Renderer {
  private readonly pool = new Pool();
  private readonly plan: Plan;
  private readonly content: Content;
  private readonly tall: number;
  private readonly wide: number;
  private readonly skins: MotionDoc['effects'];
  private readonly around: MotionDoc['effects'];
  private readonly faces = new Map<string, Layer>();
  constructor(
    readonly d: MotionDoc,
    readonly art: Art,
  ) {
    this.plan = timingOf(d);
    this.content = contentOf(d, art);
    this.tall = this.content.h / this.content.u;
    this.wide = this.content.w / this.content.u;
    const on = d.effects.filter((e) => e.on && e.strength > 0);
    this.skins = on.filter((e) => !isAround(e.id));
    this.around = on.filter((e) => isAround(e.id));
  }
  get total(): number {
    return this.plan.total;
  }
  get size(): { w: number; h: number; u: number } {
    return this.content;
  }

  private face(back: boolean, k: number): Layer {
    const key = `${back}:${k}`;
    let c = this.faces.get(key);
    if (!c) {
      const { w, h } = this.content;
      c = makeCanvas(w * k, h * k);
      const x = ctxOf(c);
      x.setTransform(k, 0, 0, k, c.width / 2, c.height / 2);
      this.content.paint(x, back);
      if (this.faces.size > 6) this.faces.clear();
      this.faces.set(key, c);
    }
    return c;
  }
  /** 正在登場或退場時：哪一種、走到哪裡（1＝到位） */
  private entry(m: Moment): Entering | null {
    const { d } = this;
    if (d.inKind !== 'none' && m.entered < 1)
      return { side: 'in', id: d.inKind, k: easeOf(d.inEase)(m.entered), raw: m.entered };
    if (d.outKind !== 'none' && m.left > 0)
      return { side: 'out', id: d.outKind, k: 1 - easeOf(d.outEase)(m.left), raw: 1 - m.left };
    return null;
  }
  pose(t: number): Pose {
    const m = momentAt(this.d, this.plan, t);
    const p = poseAt(this.d, m.motion, this.tall, this.wide);
    const e = this.entry(m);
    return e ? addPose(p, entryPose(e.id, e.k, e.raw, this.tall)) : p;
  }

  /** 畫在 out 上：k 是放大倍率，(X, Y) 是圖平常的中心（像素） */
  draw(out: Ctx, t: number, k: number, X: number, Y: number): void {
    const { d, content } = this;
    const m = momentAt(d, this.plan, t);
    if (m.blank) return;
    const entry = this.entry(m);
    if (entry && entry.raw <= 0.0005) return;
    const presence = entry ? clamp01(entry.raw * 1.4) : 1;
    const U = content.u * k;
    const pose = this.pose(t);
    const env = (e: MotionDoc['effects'][number]) => ({
      u: U,
      p: m.effect,
      strength: (e.strength / 100) * phaseWeight(e.phases, this.plan, t),
      times: e.times,
      random: e.random / 100,
      color: e.color,
      seed: d.seed,
    });
    const around = (e: MotionDoc['effects'][number]): AroundEnv => ({
      ...env(e),
      x: X + pose.x * U,
      y: Y + pose.y * U,
      w: content.w * k,
      h: content.h * k,
      presence: presence * clamp01(pose.alpha),
    });
    /* 翻到背面 */
    const facing = Math.cos(pose.yaw * DEG) * Math.cos(pose.pitch * DEG);
    const back = facing < 0 && !!this.art.back && d.source === 'image';
    const turned = back
      ? Math.cos(pose.yaw * DEG) < 0
        ? { ...pose, yaw: pose.yaw + 180 }
        : { ...pose, pitch: pose.pitch + 180 }
      : pose;
    const op = entry && changesPixels(entry.id) ? entry : null;
    const layer = this.skin(this.face(back, k), U, op, env);

    for (const e of this.around) {
      out.save();
      AROUND[e.id as keyof typeof AROUND].back?.(out, around(e));
      out.restore();
    }
    const trail = this.around.find((e) => e.id === 'after');
    if (trail) {
      const n = 5;
      for (let i = n; i >= 1; i--) {
        const p = this.pose(t - i * 0.045);
        const a = env(trail).strength * 0.55 * (1 - i / (n + 1)) * presence;
        posed(this.pool, out, layer, { ...p, alpha: p.alpha * a }, X, Y, U);
      }
    }
    const blur = this.around.find((e) => e.id === 'mblur');
    if (blur) this.smear(out, layer, turned, t, env(blur).strength, X, Y, U);
    else posed(this.pool, out, layer, turned, X, Y, U);
    if (content.still) {
      out.save();
      out.translate(X, Y);
      out.scale(k, k);
      out.globalAlpha = presence;
      content.still(out);
      out.restore();
    }
    for (const e of this.around) {
      out.save();
      AROUND[e.id as keyof typeof AROUND].front?.(out, around(e));
      out.restore();
    }
  }
  /** 動態模糊：快門打開的那一小段時間裡，圖在每個位置各疊一點；沒在動時和平常一樣 */
  private smear(
    out: Ctx,
    layer: Layer,
    now: Pose,
    t: number,
    strength: number,
    X: number,
    Y: number,
    U: number,
  ): void {
    const open = 0.18 * strength;
    const here = this.pose(t);
    const at = (s: number): Pose => {
      const p = this.pose(Math.min(this.plan.total, Math.max(0, t + s * open)));
      /* 翻到背面時 now 已經轉過 180 度，照差多少加上去 */
      return { ...p, yaw: now.yaw + p.yaw - here.yaw, pitch: now.pitch + p.pitch - here.pitch };
    };
    const [a, b] = [at(-0.5), at(0.5)];
    const gap =
      Math.hypot(a.x - b.x, a.y - b.y) * U +
      ((Math.abs(a.rot - b.rot) + Math.abs(a.yaw - b.yaw) + Math.abs(a.pitch - b.pitch)) *
        DEG *
        U) /
        2 +
      (Math.abs(a.sx - b.sx) + Math.abs(a.sy - b.sy)) * U * 0.5;
    if (gap < 1.5) {
      posed(this.pool, out, layer, now, X, Y, U);
      return;
    }
    const n = Math.min(15, Math.max(5, Math.ceil(gap / 3)));
    const { width, height } = out.canvas;
    const mix = ctxOf(this.pool.get('smear', width, height));
    mix.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const p = at(i / (n - 1) - 0.5);
      posed(this.pool, mix, layer, { ...p, alpha: (now.alpha * 1.02) / n }, X, Y, U);
    }
    out.save();
    out.setTransform(1, 0, 0, 1, 0, 0);
    out.drawImage(mix.canvas, 0, 0);
    out.restore();
  }
  /** 圖加上貼在圖上的效果；四周有留白 */
  private skin(
    face: Layer,
    U: number,
    entry: Entering | null,
    env: (e: MotionDoc['effects'][number]) => {
      u: number;
      p: number;
      strength: number;
      times: number;
      random: number;
      color: string;
      seed: number;
    },
  ): Layer {
    const wide = this.skins.some((e) => WIDE_SKIN.has(e.id)) ? PAD_SKIN : 0.02;
    const pad = Math.ceil(U * Math.max(wide, entry && WIDE_ENTRY.has(entry.id) ? PAD_LOOSE : 0));
    const layer = this.pool.get('layer', face.width + pad * 2, face.height + pad * 2);
    ctxOf(layer).drawImage(face, pad, pad);
    for (const e of this.skins) {
      const v = env(e);
      if (v.strength > 0) SKINS[e.id as keyof typeof SKINS](layer, { ...v, pool: this.pool, pad });
    }
    if (entry) {
      const { d } = this;
      const own = entry.side === 'in' ? d.inColor : d.outColor;
      applyEntry(entry.id, layer, entry.k, {
        pool: this.pool,
        u: U,
        pad,
        seed: this.d.seed,
        raw: entry.raw,
        color: entryColor(entry.id, own) ?? '#ffffff',
        motif: entry.side === 'in' ? d.inMotif : d.outMotif,
      });
    }
    return layer;
  }

  /** 一整格：循環接縫的地方把第一格疊上來 */
  frame(out: Ctx, t: number, k: number, X: number, Y: number): void {
    const { seam, total } = this.plan;
    const w = seam > 0 ? (t - (total - seam)) / seam : 0;
    if (w <= 0) {
      this.draw(out, t, k, X, Y);
      return;
    }
    const { width, height } = out.canvas;
    const [mix, one] = [
      this.pool.get('seam', width, height),
      this.pool.get('seam-one', width, height),
    ];
    const x = ctxOf(mix);
    this.draw(ctxOf(one), t, k, X, Y);
    x.globalAlpha = clamp01(1 - w);
    x.drawImage(one, 0, 0);
    one.width = width;
    this.draw(ctxOf(one), 0, k, X, Y);
    /* 兩張各佔幾成，加起來剛好一張 */
    x.globalCompositeOperation = 'lighter';
    x.globalAlpha = clamp01(w);
    x.drawImage(one, 0, 0);
    out.drawImage(mix, 0, 0);
  }
}
export const timingOf = (d: MotionDoc): Plan => plan(d, isOpenPath(d));

/* ---------- 套上姿勢 ---------- */

/** 視點離多遠（長邊＝1）；越小越立體 */
const EYE = 2.4;
/** 繞直的（或橫的）軸轉：一排一排像素算回原圖的哪裡，近的一邊大、遠的一邊小 */
function turned(
  pool: Pool,
  name: string,
  src: Layer,
  deg: number,
  U: number,
  across: boolean,
): Layer {
  const [c, s] = [Math.cos(deg * DEG), Math.sin(deg * DEG)];
  const D = EYE * U;
  const long = across ? src.width : src.height;
  const wide = across ? src.height : src.width;
  const grow = D / Math.max(D * 0.3, D - Math.abs(s) * (long / 2));
  const L = Math.ceil(long * Math.min(1.5, grow));
  const W = Math.ceil(wide * Math.min(1.5, grow));
  const out = across ? pool.get(name, L, W) : pool.get(name, W, L);
  if (Math.abs(c) < 0.01) return out;
  const x = ctxOf(out);
  x.imageSmoothingQuality = 'high';
  /* 畫面上的位置 → 圖上的位置 */
  const at = (v: number) => (v * D) / (D * c - v * s);
  for (let i = 0; i < L; i++) {
    const v = i + 0.5 - L / 2;
    const [a, b] = [at(v - 0.5), at(v + 0.5)];
    const from = Math.max(0, Math.min(a, b) + long / 2);
    const to = Math.min(long, Math.max(a, b) + long / 2);
    if (to - from < 0.01 || Math.abs(a - b) > long) continue;
    const size = (wide * D) / (D + at(v) * s);
    if (across) x.drawImage(src, from, 0, to - from, wide, i, (W - size) / 2, 1, size);
    else x.drawImage(src, 0, from, wide, to - from, (W - size) / 2, i, size, 1);
  }
  return out;
}
/** 水波：一排一排左右錯開；旗子：一直條一直條上下起伏，左邊固定 */
function rippled(pool: Pool, src: Layer, pose: Pose, U: number): Layer {
  let from = src;
  if (pose.ripple > 0) {
    const far = pose.ripple * U;
    const out = pool.get('ripple', src.width + far * 2, src.height);
    const x = ctxOf(out);
    const step = Math.max(1, Math.round(U / 400));
    for (let y = 0; y < src.height; y += step) {
      const v = y / U;
      const dx = Math.sin((v * 2.6 + pose.ripplePhase) * TAU) * far;
      x.drawImage(src, 0, y, src.width, step, far + dx, y, src.width, step);
    }
    from = out;
  }
  if (pose.flag > 0) {
    const far = pose.flag * U;
    const src2 = from;
    const out = pool.get('flag', src2.width, src2.height + far * 2);
    const x = ctxOf(out);
    const step = Math.max(1, Math.round(U / 400));
    for (let i = 0; i < src2.width; i += step) {
      const v = i / src2.width;
      const dy = Math.sin((v * 1.3 - pose.flagPhase) * TAU) * far * Math.min(1, 0.15 + v);
      x.drawImage(src2, i, 0, step, src2.height, i, far + dy, step, src2.height);
    }
    from = out;
  }
  if (pose.wind) {
    /* 被風吹：固定的那一邊不動，越遠的地方彎得越多，最遠的地方晚一點到 */
    const far = Math.abs(pose.wind) * U;
    const src3 = from;
    const out = pool.get('wind', src3.width + far * 3, src3.height);
    const x = ctxOf(out);
    const step = Math.max(1, Math.round(U / 400));
    for (let y = 0; y < src3.height; y += step) {
      const v = pose.wind > 0 ? 1 - y / src3.height : y / src3.height;
      const lean =
        Math.sin((pose.windPhase - v * 0.22) * TAU) +
        0.25 * Math.sin((pose.windPhase * 2 - v * 0.6) * TAU);
      const dx = lean * far * v ** 1.6;
      x.drawImage(src3, 0, y, src3.width, step, far * 1.5 + dx, y, src3.width, step);
    }
    from = out;
  }
  return from;
}
function posed(
  pool: Pool,
  out: Ctx,
  layer: Layer,
  pose: Pose,
  X: number,
  Y: number,
  U: number,
): void {
  if (pose.alpha <= 0.003 || Math.abs(pose.sx) < 0.002 || Math.abs(pose.sy) < 0.002) return;
  let img = rippled(pool, layer, pose, U);
  const small = (v: number) => Math.abs(((((v + 180) % 360) + 360) % 360) - 180) < 0.05;
  if (!small(pose.yaw)) img = turned(pool, 'yaw', img, pose.yaw, U, true);
  if (!small(pose.pitch)) img = turned(pool, 'pitch', img, pose.pitch, U, false);
  out.save();
  out.translate(X + pose.x * U, Y + pose.y * U);
  out.rotate(pose.rot * DEG);
  if (pose.skew) out.transform(1, 0, Math.tan(pose.skew * DEG), 1, 0, 0);
  out.scale(pose.sx, pose.sy);
  out.globalAlpha = clamp01(pose.alpha);
  out.imageSmoothingQuality = 'high';
  out.drawImage(img, -img.width / 2, -img.height / 2);
  out.restore();
}

/* ---------- 畫面多大 ---------- */

export interface Frame {
  width: number;
  height: number;
  /** 圖平常的中心 */
  x: number;
  y: number;
  /** 有東西碰到邊、會被切掉 */
  cut: boolean;
}
export const MAX_SIDE = 2048;
interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
/** 整段動畫裡有畫到東西的範圍（以圖的中心為 0，單位是原尺寸的像素）：縮小畫幾十格來量 */
export function measure(d: MotionDoc, art: Art): Box {
  /* 「砸下來」一開始特別大，照它留邊會太空，讓它超出畫面 */
  const calm: MotionDoc = {
    ...d,
    inKind: d.inKind === 'slam' ? 'none' : d.inKind,
    outKind: d.outKind === 'slam' ? 'none' : d.outKind,
  };
  const r = new Renderer(calm, art);
  const { w, h, u } = r.size;
  const k = 60 / u;
  const bends = d.pathBends.flat().map(Math.abs);
  const far = 1.35 + Math.max(Math.abs(d.pathX), Math.abs(d.pathY), ...bends) / 100;
  const still =
    d.text && !d.textMoves
      ? (d.textGap + d.textSize * 1.4 * d.text.split('\n').length) / 100 + 0.2
      : 0;
  const W = Math.ceil((w / u + far * 2) * 60) + (still ? 120 : 0);
  const H = Math.ceil((h / u + (far + still) * 2) * 60);
  const c = makeCanvas(W, H);
  const x = c.getContext('2d', { willReadFrequently: true }) as Ctx;
  const n = 40;
  let box: Box | null = null;
  for (let i = 0; i <= n; i++) {
    x.clearRect(0, 0, W, H);
    r.draw(x, (r.total * i) / n, k, W / 2, H / 2);
    const b = opaqueBounds(x.getImageData(0, 0, W, H), 3);
    if (!b) continue;
    const next = { left: b.x, right: b.x + b.width, top: b.y, bottom: b.y + b.height };
    box = box
      ? {
          left: Math.min(box.left, next.left),
          right: Math.max(box.right, next.right),
          top: Math.min(box.top, next.top),
          bottom: Math.max(box.bottom, next.bottom),
        }
      : next;
  }
  if (!box) return { left: -w / 2, right: w / 2, top: -h / 2, bottom: h / 2 };
  return {
    left: (box.left - W / 2) / k,
    right: (box.right - W / 2) / k,
    top: (box.top - H / 2) / k,
    bottom: (box.bottom - H / 2) / k,
  };
}
export function frameOf(d: MotionDoc, art: Art): Frame {
  const { w, h, u } = contentOf(d, art);
  const box = measure(d, art);
  /* 量的時候一格約長邊的 1/60 */
  const slack = u / 60;
  if (d.fit === 'auto') {
    const limit = (a: number, b: number): [number, number] => {
      const size = b - a + slack * 2;
      return size <= MAX_SIDE ? [a - slack, size] : [-MAX_SIDE / 2, MAX_SIDE];
    };
    const [left, width] = limit(box.left, box.right);
    const [top, height] = limit(box.top, box.bottom);
    return { width: even(width), height: even(height), x: -left, y: -top, cut: false };
  }
  const [width, height] = d.fit === 'image' ? [even(w), even(h)] : [d.width, d.height];
  const x = width * (0.5 + d.shiftX / 100);
  const y = height * (0.5 + d.shiftY / 100);
  const cut =
    x + box.left < -slack * 1.5 ||
    x + box.right > width + slack * 1.5 ||
    y + box.top < -slack * 1.5 ||
    y + box.bottom > height + slack * 1.5;
  return { width, height, x, y, cut };
}
const even = (v: number): number => Math.max(2, Math.ceil(v / 2 - 0.01) * 2);

export interface MotionClip extends PictureClip {
  cut: boolean;
}
export function motionClip(d: MotionDoc, art: Art, backdrop: Bitmap | null = null): MotionClip {
  const r = new Renderer(d, art);
  const f = frameOf(d, art);
  return {
    width: f.width,
    height: f.height,
    duration: r.total,
    loop: d.loop,
    cut: f.cut,
    frame: () => ({ width: f.width, height: f.height, items: [] }),
    render(ctx, t) {
      const m = ctx.getTransform();
      const k = m.a;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, m.e, m.f);
      const [W, H] = [f.width * k, f.height * k];
      if (d.backdrop !== 'none') {
        ctx.fillStyle = d.backdropColor;
        ctx.fillRect(0, 0, W, H);
      }
      if (d.backdrop === 'image' && backdrop) {
        /* 填滿畫面，多的切掉 */
        const s = Math.max(W / backdrop.width, H / backdrop.height);
        const [w, h] = [backdrop.width * s, backdrop.height * s];
        ctx.imageSmoothingQuality = 'high';
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W, H);
        ctx.clip();
        ctx.drawImage(backdrop, (W - w) / 2, (H - h) / 2, w, h);
        ctx.restore();
      }
      r.frame(ctx as Ctx, t, k, f.x * k, f.y * k);
      ctx.restore();
    },
  };
}

/* ---------- 選項的縮圖 ---------- */

/** 把圖縮成小張，縮圖才不用每次縮一張大圖 */
export function tiny(img: Bitmap | null, side: number): Bitmap | null {
  if (!img) return null;
  const k = Math.min(1, side / Math.max(img.width, img.height));
  const c = makeCanvas(img.width * k, img.height * k);
  const x = ctxOf(c);
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
export type ThumbPaint<V extends string> = (ctx: CanvasRenderingContext2D, v: V, t: number) => void;
/** 每個選項一段小動畫，用現在的圖示範；patch 給這個選項要改的設定 */
export function thumbPainter<V extends string>(
  base: MotionDoc,
  art: Art,
  patch: (v: V) => Partial<MotionDoc>,
): ThumbPaint<V> {
  const made = new Map<V, Renderer>();
  return (ctx, v, t) => {
    let r = made.get(v);
    if (!r) {
      const d: MotionDoc = {
        ...base,
        source: base.source === 'text' ? 'charm' : base.source,
        side: 100,
        text: '',
        motions: [],
        effects: [],
        inKind: 'none',
        outKind: 'none',
        holdIn: 0,
        holdOut: 0,
        gap: 0,
        loop: true,
        seam: false,
        ease: 'linear',
        reverse: false,
        pivot: 'center',
        pathBends: [],
        backdrop: 'none',
        ...patch(v),
      };
      r = new Renderer(d, art);
      made.set(v, r);
    }
    const { width, height } = ctx.canvas;
    const k = (Math.min(width, height) * 0.56) / 100;
    r.frame(ctx, t * r.total, k, width / 2, height / 2);
  };
}
