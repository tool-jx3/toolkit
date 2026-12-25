/** 動態圖形編排：把一份設定變成「給時間、畫一格」的動畫。同樣的時間一定畫出同樣的圖。 */
import { frameAt } from '@/core/assets';
import { fontCss } from '@/core/fonts';
import { makeCanvas } from '@/core/image';
import { canvasFilterSupported } from '@/core/scene';
import type { Ctx2D } from '@/core/timeline';
import { type EmblemId, emblemShapes } from '@/core/vector/emblems';
import { mix } from '@/core/vector/kit';
import type { PictureClip } from '@/ui/PictureMotion';
import { FLOW_PIXELS, paintFlow } from './flow';
import type { LottieFilm } from './lottie';
import type { Layer, MotionDoc } from './model';
import { morph, type Outline, ringLength } from './outlines';
import {
  clamp01,
  type Look,
  lookAt,
  type Pose,
  poseAt,
  ranks,
  type Slot,
  type Step,
  slots,
  sortedSteps,
} from './rules';

export interface Art {
  images: ReadonlyMap<string, ImageBitmap>;
  films: ReadonlyMap<string, LottieFilm>;
}
export const NO_ART: Art = { images: new Map(), films: new Map() };

const RAD = Math.PI / 180;

type Canvas = ReturnType<typeof makeCanvas>;
const ctxOf = (c: Canvas): Ctx2D => {
  const x = c.getContext('2d') as Ctx2D | null;
  if (!x) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return x;
};

/* ---------- 零件 ---------- */

interface Part extends Slot {
  text: string;
  w: number;
  h: number;
  /** 位移的單位（px） */
  span: number;
}
interface Prepared {
  layer: Layer;
  seed: number;
  steps: Step[];
  parts: Part[];
  delays: number[];
  last: number;
  /** 沒有變大變小時的大小（px） */
  px: number;
  /** 整層的寬高（給拖曳的框、漸層用） */
  w: number;
  h: number;
  font: string;
}
let ruler: Ctx2D | null = null;
function measure(text: string, font: string): number {
  ruler ??= ctxOf(makeCanvas(1, 1));
  ruler.font = font;
  return ruler.measureText(text).width;
}
function textParts(l: Layer, px: number, font: string): { parts: Part[]; w: number; h: number } {
  const lines = (l.text || ' ').split('\n');
  const gap = (l.spacing / 100) * px;
  const step = (l.leading / 100) * px;
  const rows = lines.map((line) => {
    const chars = [...line];
    const widths = chars.map((c) => measure(c, font));
    return {
      chars,
      widths,
      w: widths.reduce((a, b) => a + b, 0) + gap * Math.max(0, chars.length - 1),
    };
  });
  const w = Math.max(px * 0.5, ...rows.map((r) => r.w));
  const h = step * (rows.length - 1) + px * 1.1;
  const parts: Part[] = [];
  const base = { turn: 0, scale: 1, span: px };
  rows.forEach((r, i) => {
    const y = (i - (rows.length - 1) / 2) * step;
    let x = l.align === 'left' ? -w / 2 : l.align === 'right' ? w / 2 - r.w : -r.w / 2;
    if (l.unit !== 'char') {
      parts.push({ ...base, text: lines[i]!, x: x + r.w / 2, y, w: r.w, h: px * 1.1 });
      return;
    }
    r.chars.forEach((c, k) => {
      const cw = r.widths[k]!;
      if (c.trim()) parts.push({ ...base, text: c, x: x + cw / 2, y, w: cw, h: px * 1.1 });
      x += cw + gap;
    });
  });
  return { parts, w, h };
}
function prepare(l: Layer, d: MotionDoc, art: Art, index: number): Prepared {
  const seed = d.seed * 101 + index * 13;
  const px = Math.max(1, (l.size / 100) * Math.min(d.width, d.height));
  const font = fontCss(l.font, px);
  let parts: Part[];
  let w = px;
  let h = px;
  if (l.kind === 'text') ({ parts, w, h } = textParts(l, px, font));
  else {
    const img = l.kind === 'image' && l.image ? art.images.get(l.image.id) : null;
    if (img) h = (px * img.height) / img.width;
    else if (l.kind === 'image' && l.image) h = (px * l.image.height) / l.image.width;
    else if (l.kind === 'lottie' && l.lottie) h = (px * l.lottie.height) / l.lottie.width;
    else if (l.kind === 'shape' || l.kind === 'flow') h = (px * l.ratio) / 100;
    const span = Math.sqrt(w * Math.max(h, w * 0.05));
    const spots = slots(l.copies, l.arrange, l.gap / 100, l.face, seed);
    parts = spots.map((s) => ({
      ...s,
      x: s.x * w,
      y: s.y * (l.arrange === 'ring' || l.arrange === 'random' ? w : h),
      w,
      h,
      span,
      text: '',
    }));
    const reach = (f: (p: Part) => number) => Math.max(...parts.map((p) => Math.abs(f(p))));
    if (parts.length > 1) {
      w += reach((p) => p.x) * 2;
      h += reach((p) => p.y) * 2;
    }
  }
  /* 「整段」：全部的字一起動 */
  const together = l.kind === 'text' && l.unit === 'all';
  const rank = ranks(parts.length, l.order, seed);
  const delays = rank.map((r) => (together ? 0 : r * l.cascade));
  return {
    layer: l,
    seed,
    steps: sortedSteps(l.steps),
    parts,
    delays,
    last: Math.max(0, ...delays),
    px,
    w,
    h,
    font,
  };
}

/* ---------- 畫一個零件 ---------- */

/** 描到 part（0～1）為止的虛線；有虛線時描出來的也是虛線 */
function dashUpTo(length: number, part: number, dash: number): number[] {
  const upto = length * part;
  if (!dash) return [upto, length + 1];
  const out: number[] = [];
  let at = 0;
  while (at < upto && out.length < 400) {
    out.push(Math.min(dash, upto - at), dash);
    at += dash * 2;
  }
  if (!out.length) return [0, length + 1];
  out[out.length - 1] = length + 1;
  return out;
}
interface ShapePaths {
  whole: Path2D;
  rings: { path: Path2D; length: number }[];
  closed: number;
}
function shapePaths(o: Outline, w: number, h: number): ShapePaths {
  const whole = new Path2D();
  const shut = o.closed > 0.999;
  const rings = o.rings.map((r) => {
    const path = new Path2D();
    path.moveTo(r[0]! * w, r[1]! * h);
    for (let i = 2; i < r.length; i += 2) path.lineTo(r[i]! * w, r[i + 1]! * h);
    if (shut) path.closePath();
    whole.addPath(path);
    return { path, length: ringLength(r, w, h, shut) };
  });
  return { whole, rings, closed: o.closed };
}
function gradientOf(ctx: Ctx2D, l: Layer, color: string, w: number, h: number, dx = 0, dy = 0) {
  if (!l.gradient) return color;
  const a = l.gradientTurn * RAD;
  const r = (Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * h) / 2;
  const x = Math.cos(a) * r;
  const y = Math.sin(a) * r;
  const g = ctx.createLinearGradient(-x - dx, -y - dy, x - dx, y - dy);
  g.addColorStop(0, color);
  g.addColorStop(1, l.color2);
  return g;
}
type Fill = string | CanvasGradient;
/** 描線時，填色從六成的地方開始浮現 */
const fillIn = (draw: number) => (draw >= 1 ? 1 : clamp01((draw - 0.6) / 0.4));

function paintShape(ctx: Ctx2D, l: Layer, paths: ShapePaths, pose: Pose, color: Fill): void {
  const { closed } = paths;
  const alpha = ctx.globalAlpha;
  const shown = fillIn(pose.draw);
  const fill = l.paint === 'line' || pose.trace ? 0 : closed * shown;
  if (fill > 0) {
    ctx.globalAlpha = alpha * fill;
    ctx.fillStyle = color;
    ctx.fill(paths.whole, 'evenodd');
  }
  /* 只有填色的圖形，描線時先描再淡掉；線條類的圖形本來就只有線 */
  const line = l.paint !== 'fill' ? 1 : Math.max(1 - closed, pose.draw < 1 ? 1 - shown : 0);
  if (line <= 0) return;
  ctx.globalAlpha = alpha * line;
  ctx.strokeStyle = l.paint === 'both' && closed > 0.5 ? l.lineColor : color;
  const unit = paths.rings.length ? l.lineWidth : 0;
  ctx.lineWidth = Math.max(0.2, unit);
  ctx.lineCap = closed < 1 && !l.dash ? 'round' : 'butt';
  ctx.lineJoin = closed < 1 ? 'round' : 'miter';
  ctx.miterLimit = 6;
  for (const r of paths.rings) {
    if (pose.trace) {
      const [part, at] = pose.trace;
      ctx.setLineDash([r.length * part, r.length * (1 - part)]);
      ctx.lineDashOffset = -at * r.length;
      ctx.lineCap = 'round';
    } else if (pose.draw < 1) {
      ctx.setLineDash(dashUpTo(r.length, pose.draw, l.dash));
      ctx.lineDashOffset = 0;
    } else {
      ctx.setLineDash(l.dash ? [l.dash, l.dash] : []);
      ctx.lineDashOffset = -pose.march * l.dash * 2;
    }
    ctx.stroke(r.path);
  }
}
function paintText(ctx: Ctx2D, l: Layer, p: Part, px: number, pose: Pose, color: Fill): void {
  const alpha = ctx.globalAlpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (l.unit !== 'char' && 'letterSpacing' in ctx)
    ctx.letterSpacing = `${(l.spacing / 100) * px}px`;
  const shown = fillIn(pose.draw);
  const line = l.paint !== 'fill' ? 1 : pose.draw < 1 ? 1 - shown : 0;
  const y = px * 0.03;
  if (line > 0) {
    ctx.globalAlpha = alpha * line;
    ctx.strokeStyle = l.paint === 'both' ? l.lineColor : color;
    ctx.lineWidth = l.paint === 'both' ? l.lineWidth * 2 : l.lineWidth;
    ctx.lineJoin = 'round';
    /* 字的一圈有多長量不到：用字高估，複雜的字先描完 */
    ctx.setLineDash(pose.draw < 1 ? [px * 5 * pose.draw, px * 40] : l.dash ? [l.dash, l.dash] : []);
    ctx.lineDashOffset = pose.draw < 1 ? 0 : -pose.march * l.dash * 2;
    ctx.strokeText(p.text, 0, y);
  }
  if (l.paint !== 'line' && shown > 0) {
    ctx.globalAlpha = alpha * shown;
    ctx.fillStyle = color;
    ctx.fillText(p.text, 0, y);
  }
}
interface EmblemPaths {
  body: { path: Path2D; width: number }[];
  line: { path: Path2D; width: number }[];
}
const emblemCache = new Map<EmblemId, EmblemPaths>();
function emblemPaths(id: EmblemId): EmblemPaths {
  let e = emblemCache.get(id);
  if (!e) {
    e = { body: [], line: [] };
    for (const s of emblemShapes(id, { fill: '#a', line: '#b' })) {
      if (s.type !== 'path') continue;
      const item = { path: new Path2D(s.d), width: s.fill ? 0 : (s.width ?? 1) };
      (s.stroke === '#b' ? e.line : e.body).push(item);
    }
    emblemCache.set(id, e);
  }
  return e;
}
function paintEmblem(ctx: Ctx2D, l: Layer, w: number, pose: Pose, color: Fill, flat: string): void {
  const e = emblemPaths(l.emblem);
  const alpha = ctx.globalAlpha;
  const shown = l.paint === 'line' ? 0 : fillIn(pose.draw);
  const k = w / 100;
  ctx.scale(k, k);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const line = l.paint !== 'fill' ? 1 : pose.draw < 1 ? 1 - shown : 0;
  const lw = l.lineWidth / k;
  if (line > 0) {
    ctx.globalAlpha = alpha * line;
    ctx.strokeStyle = l.paint === 'both' ? l.lineColor : color;
    ctx.setLineDash(pose.draw < 1 ? [600 * pose.draw, 9999] : []);
    for (const b of e.body) {
      ctx.lineWidth = l.paint === 'both' ? b.width + lw * 2 : b.width || lw;
      ctx.stroke(b.path);
    }
    ctx.setLineDash([]);
  }
  if (shown <= 0) return;
  ctx.globalAlpha = alpha * shown;
  for (const b of e.body) {
    if (b.width) {
      ctx.lineWidth = b.width;
      ctx.strokeStyle = color;
      ctx.stroke(b.path);
    } else {
      ctx.fillStyle = color;
      ctx.fill(b.path);
    }
  }
  ctx.strokeStyle = mix(flat, '#000000', 0.45);
  ctx.lineWidth = 2.4;
  for (const b of e.line) ctx.stroke(b.path);
}

/* ---------- 整份 ---------- */

/** 發光只畫影子：本體推到畫面外，影子推回來 */
const AWAY = 20000;

export interface MotionScene {
  clip: PictureClip;
  /** 某一層在某一刻的中心與大小（拖曳的框；畫面的 px） */
  boxAt: (index: number, t: number) => { x: number; y: number; w: number; h: number };
}

export function buildScene(d: MotionDoc, art: Art): MotionScene {
  const list = d.layers.map((l, i) => prepare(l, d, art, i));
  const short = Math.min(d.width, d.height);
  const aspect = d.width / d.height;
  const blurs = canvasFilterSupported();
  const spare = new Map<string, Canvas>();
  const blank = (name: string, w: number, h: number): Ctx2D => {
    let c = spare.get(name);
    if (!c) {
      c = makeCanvas(w, h);
      spare.set(name, c);
    } else {
      c.width = w;
      c.height = h;
    }
    return ctxOf(c);
  };
  const flows = new Map<number, { phase: number; color: string; canvas: Canvas }>();
  /** 流光的那一張（同一格裡好幾個零件共用） */
  const flowOf = (p: Prepared, i: number, look: Look, t: number): Canvas => {
    const { layer: l } = p;
    const phase = (t / d.duration) * l.flowTimes;
    const hit = flows.get(i);
    if (hit?.phase === phase && hit.color === look.color) return hit.canvas;
    const h0 = (p.px * l.ratio) / 100;
    const k = Math.min(1, Math.sqrt(FLOW_PIXELS[l.flow] / (p.px * h0)));
    const w = Math.max(2, Math.round(p.px * k));
    const h = Math.max(2, Math.round(h0 * k));
    const canvas = hit?.canvas ?? makeCanvas(w, h);
    const x = ctxOf(canvas);
    const data = x.createImageData(w, h);
    paintFlow(
      data.data,
      w,
      h,
      p.px / h0,
      {
        id: l.flow,
        colors: [look.color, l.color2, l.color3],
        cells: l.cells,
        shine: l.shine / 100,
        seed: d.seed + i * 5,
      },
      phase,
    );
    x.putImageData(data, 0, 0);
    flows.set(i, { phase, color: look.color, canvas });
    return canvas;
  };

  function drawLayer(ctx: Ctx2D, i: number, t: number, fade: number): void {
    const p = list[i]!;
    const { layer } = p;
    const look = lookAt(layer, p.steps, t, aspect);
    const k = look.size / layer.size;
    const alpha = (look.alpha / 100) * fade;
    if (k <= 0.0005 || alpha <= 0.002) return;
    /* 粗細、虛線是大小的 %：換成 px 之後和畫的人說 */
    const l: Layer = {
      ...layer,
      lineWidth: (layer.lineWidth / 100) * p.px,
      dash: (layer.dash / 100) * p.px,
    };
    const poses = p.parts.map((_, n) =>
      poseAt(l, t, d.duration, n, p.parts.length, p.delays[n]!, p.last, p.seed),
    );
    if (poses.every((v) => !v)) return;
    let paths: ShapePaths | null = null;
    const pathsOf = () => {
      const v = p.parts[0]!;
      paths ??= shapePaths(morph(look.shape, look.toShape, look.shapeK), v.w, v.h);
      return paths;
    };
    const device = ctx.getTransform().a || 1;
    const paint = (n: number, pose: Pose) => {
      const part = p.parts[n]!;
      ctx.rotate((part.turn + pose.rot) * RAD);
      if (pose.skew) ctx.transform(1, 0, Math.tan(-pose.skew * RAD), 1, 0, 0);
      ctx.scale(part.scale * pose.sx, part.scale * pose.sy);
      const pad = p.px * 0.3;
      if (pose.wipe < 1) {
        const mask = new Path2D();
        mask.rect(
          -part.w / 2 - pad,
          -part.h / 2 - pad,
          (part.w + pad * 2) * pose.wipe,
          part.h + pad * 2,
        );
        ctx.clip(mask);
      }
      if (pose.iris < 1) {
        const mask = new Path2D();
        mask.arc(0, 0, (Math.hypot(part.w, part.h) / 2 + pad * 0.3) * pose.iris, 0, Math.PI * 2);
        ctx.clip(mask);
      }
      if (l.kind === 'text') {
        ctx.font = p.font;
        paintText(
          ctx,
          l,
          part,
          p.px,
          pose,
          gradientOf(ctx, l, look.color, p.w, p.h, part.x, part.y),
        );
      } else if (l.kind === 'shape')
        paintShape(ctx, l, pathsOf(), pose, gradientOf(ctx, l, look.color, part.w, part.h));
      else if (l.kind === 'emblem')
        paintEmblem(ctx, l, part.w, pose, gradientOf(ctx, l, look.color, 100, 100), look.color);
      else {
        let src: CanvasImageSource | undefined;
        const played = (Math.max(0, t - l.start) * l.speed) / 100;
        if (l.kind === 'flow') {
          ctx.clip(pathsOf().whole, 'evenodd');
          src = flowOf(p, i, look, t);
        } else if (l.kind === 'image') {
          const img = l.image && art.images.get(l.image.id);
          if (img) src = frameAt(img, played, l.again);
        } else {
          const film = l.lottie ? art.films.get(l.lottie.id) : undefined;
          if (film)
            src = film.at(
              l.again ? played % film.seconds : played,
              Math.max(part.w, part.h) * k * device,
            );
        }
        ctx.imageSmoothingQuality = 'high';
        if (src) ctx.drawImage(src, -part.w / 2, -part.h / 2, part.w, part.h);
        else {
          ctx.globalAlpha *= 0.35;
          ctx.fillStyle = '#8b86a3';
          ctx.fillRect(-part.w / 2, -part.h / 2, part.w, part.h);
        }
      }
    };
    const each = (glowing: boolean) => {
      poses.forEach((pose, n) => {
        if (!pose || pose.alpha <= 0.002) return;
        const part = p.parts[n]!;
        if (Math.abs(pose.sx * part.scale) < 0.001 || Math.abs(pose.sy * part.scale) < 0.001)
          return;
        ctx.save();
        ctx.translate((look.x / 100) * d.width, (look.y / 100) * d.height);
        ctx.rotate(look.turn * RAD);
        ctx.scale(k, k);
        ctx.translate(part.x + pose.dx * part.span, part.y + pose.dy * part.span);
        ctx.globalAlpha *= pose.alpha * alpha;
        const soft = pose.blur * p.px * k * device;
        if (glowing) {
          const m = ctx.getTransform();
          ctx.setTransform(m.a, m.b, m.c, m.d, m.e - AWAY, m.f);
          ctx.shadowOffsetX = AWAY;
          ctx.shadowColor = l.glowColor;
          ctx.shadowBlur =
            Math.min(160, (l.glow / 100) * Math.min(short * 0.2, p.px * 0.7) * k) * device;
        } else if (soft > 0.3 && blurs) ctx.filter = `blur(${soft.toFixed(2)}px)`;
        else if (soft > 0.3) ctx.globalAlpha *= Math.max(0, 1 - pose.blur * 3);
        if (pose.glitch > 0.02 && !glowing) {
          /* 橫著切成幾條，左右錯開 */
          const slot = Math.floor(t * 18);
          const bands = 5;
          for (let b = 0; b < bands; b++) {
            const r = Math.sin(slot * 12.9 + b * 78.2 + n * 3.7) * 43758.5;
            const off = (r - Math.floor(r) - 0.5) * pose.glitch * part.span * 0.9;
            ctx.save();
            const band = new Path2D();
            const top = -part.h * 0.6 + (part.h * 1.2 * b) / bands;
            band.rect(-part.w * 1.5, top, part.w * 3, (part.h * 1.2) / bands);
            ctx.translate(off, 0);
            ctx.clip(band);
            paint(n, pose);
            ctx.restore();
          }
        } else paint(n, pose);
        ctx.restore();
      });
    };
    if (l.glow > 0) each(true);
    each(false);
  }
  /** 一層加上殘影 */
  function drawWithEcho(ctx: Ctx2D, i: number, t: number): void {
    const { layer: l } = list[i]!;
    for (let n = l.echo; n >= 1; n--) {
      let at = t - n * l.echoGap;
      if (at < 0) {
        if (!d.loop) continue;
        at += d.duration;
      }
      drawLayer(ctx, i, at, 0.55 * (1 - n / (l.echo + 1)));
    }
    drawLayer(ctx, i, t, 1);
  }
  const under = (i: number): number => {
    let n = i - 1;
    while (n >= 0 && list[n]!.layer.clip) n--;
    return n;
  };
  const MODE = {
    normal: 'source-over',
    add: 'lighter',
    screen: 'screen',
    multiply: 'multiply',
    erase: 'destination-out',
  } as const;

  const render = (ctx: Ctx2D, t: number): void => {
    if (d.backOn) {
      ctx.fillStyle = d.back;
      ctx.fillRect(0, 0, d.width, d.height);
    }
    const { width: W, height: H } = ctx.canvas;
    list.forEach(({ layer: l }, i) => {
      if (!l.on) return;
      const base = l.clip ? under(i) : -1;
      if (l.blend === 'normal' && base < 0) {
        drawWithEcho(ctx, i, t);
        return;
      }
      const m = ctx.getTransform();
      const sheet = blank('sheet', W, H);
      sheet.setTransform(m);
      drawWithEcho(sheet, i, t);
      if (base >= 0) {
        const mask = blank('mask', W, H);
        mask.setTransform(m);
        drawWithEcho(mask, base, t);
        sheet.setTransform(1, 0, 0, 1, 0, 0);
        sheet.globalCompositeOperation = 'destination-in';
        sheet.drawImage(mask.canvas, 0, 0);
        sheet.globalCompositeOperation = 'source-over';
      }
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = MODE[l.blend];
      ctx.drawImage(sheet.canvas, 0, 0);
      ctx.restore();
    });
  };
  return {
    clip: {
      width: d.width,
      height: d.height,
      duration: d.duration,
      loop: d.loop,
      frame: () => ({ width: d.width, height: d.height, items: [] }),
      render,
    },
    boxAt: (i, t) => {
      const p = list[i]!;
      const look = lookAt(p.layer, p.steps, t, aspect);
      const k = look.size / p.layer.size;
      return {
        x: (look.x / 100) * d.width,
        y: (look.y / 100) * d.height,
        w: p.w * k,
        h: Math.max(p.h * k, 12),
      };
    },
  };
}
