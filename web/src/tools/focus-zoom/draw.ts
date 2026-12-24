/** 把一格畫出來：底、圖、集中線、閃光、字 */
import { formatHex } from '@/core/color';
import { fontCss } from '@/core/fonts';
import { verticalOrient } from '@/core/richtext/vertical';
import { type Layer, layer } from '@/core/vector/stage';
import type { PictureClip } from '@/ui/PictureMotion';
import { type LineSpec, linePolys, type Poly } from './lines';
import { type FocusZoomDoc, frameSize } from './model';
import { type Camera, cameraOf, captionAt, planOf, type Shot, shotAt } from './motion';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Source = ImageBitmap | HTMLCanvasElement;
type Tone = 'plain' | 'gray' | 'negative';

/** 黑白、負片的圖：每張圖各做一次 */
const toned = new WeakMap<Source, Partial<Record<Tone, Layer>>>();
function toneOf(src: Source, tone: Tone): Source | Layer {
  if (tone === 'plain') return src;
  const known = toned.get(src) ?? {};
  toned.set(src, known);
  known[tone] ??= layer(src.width, src.height, (c) => {
    c.drawImage(src, 0, 0);
    c.globalCompositeOperation = tone === 'gray' ? 'saturation' : 'difference';
    c.fillStyle = tone === 'gray' ? '#808080' : '#ffffff';
    c.fillRect(0, 0, src.width, src.height);
    /* 透明的地方還是透明 */
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(src, 0, 0);
  });
  return known[tone];
}
function toneColor(hex: string, tone: Tone): string {
  if (tone === 'plain') return hex;
  const n = Number.parseInt(hex.slice(1, 7), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255];
  if (tone === 'negative') return formatHex({ r: 255 - r, g: 255 - g, b: 255 - b, a: 1 });
  const v = Math.round(0.3 * r + 0.59 * g + 0.11 * b);
  return formatHex({ r: v, g: v, b: v, a: 1 });
}

/** 圖放在畫面的哪裡（還沒拉近時） */
export function placeImage(
  d: Pick<FocusZoomDoc, 'fit' | 'scale' | 'shiftX' | 'shiftY'>,
  src: { width: number; height: number },
  w: number,
  h: number,
): { x: number; y: number; w: number; h: number } {
  const by = [w / src.width, h / src.height] as const;
  const k = (d.fit === 'cover' ? Math.max(...by) : Math.min(...by)) * (d.scale / 100);
  const [iw, ih] = [src.width * k, src.height * k];
  return {
    w: iw,
    h: ih,
    x: (w - iw) / 2 + (d.shiftX / 100) * w,
    y: (h - ih) / 2 + (d.shiftY / 100) * h,
  };
}

function trace(ctx: Ctx, polys: readonly Poly[]): void {
  ctx.beginPath();
  for (const p of polys) {
    ctx.moveTo(p[0]!, p[1]!);
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i]!, p[i + 1]!);
    ctx.closePath();
  }
}
export function paintLines(ctx: Ctx, spec: LineSpec, color: string, alpha: number): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  trace(ctx, linePolys(spec));
  ctx.fill(spec.kind === 'teeth' ? 'evenodd' : 'nonzero');
  ctx.restore();
}

/* ---------- 字 ---------- */
function paintCaption(
  ctx: Ctx,
  d: FocusZoomDoc,
  text: string,
  since: number,
  beat: number,
  w: number,
  h: number,
): void {
  const rows = text.split('\n').map((r) => [...r.trimEnd()]);
  const upright = d.spot === 'left' || d.spot === 'right';
  const small = Math.min(w, h);
  const measure = (s: number) => {
    ctx.font = fontCss(d.font, s);
    return Math.max(1, ...rows.map((r) => ctx.measureText(r.join('')).width));
  };
  const pitch = 1.16;
  const pad = small * 0.035;
  /* 字少的時候大一點 */
  const longest = Math.max(1, ...rows.map((r) => r.length));
  let size = small * (0.13 + 0.013 * Math.max(0, 7 - longest)) * (d.textSize / 100);
  const rim = (d.rim / 100) * 0.2;
  /* 放不下就縮小 */
  if (upright) {
    const tall = Math.max(1, ...rows.map((r) => columnOf(ctx, d, r, size).length));
    size *= Math.min(1, (h - pad * 2) / (tall + size * rim), (w * 0.8) / (rows.length * size));
  } else {
    size *= Math.min(
      1,
      (w - pad * 2) / (measure(size) + size * rim),
      (h * 0.86) / (rows.length * size * pitch),
    );
  }
  const block = rows.length * size * pitch;
  const edge = pad + (size * rim) / 2;
  const x = upright ? (d.spot === 'right' ? w - edge - block / 2 : edge + block / 2) : w / 2;
  const y =
    d.spot === 'bottom' ? h - edge - block / 2 : d.spot === 'top' ? edge + block / 2 : h / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((d.textTilt * Math.PI) / 180);
  /* 剛出現：從大的砸下來；一直在的：每一下跟著跳一下 */
  const land = Math.min(1, since / 0.14);
  const k = 1 + 0.9 * (1 - land) ** 2 + 0.07 * beat;
  ctx.scale(k, k);
  ctx.globalAlpha *= Math.min(1, 0.25 + land * 1.2);
  ctx.font = fontCss(d.font, size);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * rim;
  ctx.strokeStyle = d.rimColor;
  ctx.fillStyle = d.textColor;
  const put = (paint: 'strokeText' | 'fillText') => {
    rows.forEach((row, i) => {
      const off = (i - (rows.length - 1) / 2) * size * pitch;
      if (!upright) {
        /* 中文字的視覺中心比基線的中線低一點點 */
        ctx[paint](row.join(''), 0, off + size * 0.04);
        return;
      }
      const col = columnOf(ctx, d, row, size);
      for (const c of col.cells) {
        ctx.save();
        ctx.translate(-off, c.at - col.length / 2);
        if (c.turned) ctx.rotate(Math.PI / 2);
        ctx[paint](c.text, 0, size * 0.04);
        ctx.restore();
      }
    });
  };
  /* 先畫全部的外框，字才不會被旁邊的框蓋到 */
  if (rim > 0) put('strokeText');
  put('fillText');
  ctx.restore();
}
/** 直書的一行：英數、括號、刪節號轉 90°，其他的正立 */
function columnOf(
  ctx: Ctx,
  d: FocusZoomDoc,
  row: readonly string[],
  size: number,
): { cells: { text: string; at: number; turned: boolean }[]; length: number } {
  ctx.font = fontCss(d.font, size);
  const cells: { text: string; at: number; turned: boolean }[] = [];
  let y = 0;
  for (const text of row) {
    const turned = verticalOrient(text) === 'rotate';
    const long = turned ? ctx.measureText(text).width : size * 1.04;
    cells.push({ text, at: y + long / 2, turned });
    y += long;
  }
  return { cells, length: y };
}

/* ---------- 一格 ---------- */
export interface Scene {
  d: FocusZoomDoc;
  image: Source | null;
  w: number;
  h: number;
}
const aimOf = ({ d, w, h }: Scene) => ({ x: (d.aimX / 100) * w, y: (d.aimY / 100) * h });

function paintShot(ctx: Ctx, scene: Scene, s: Shot, cam: Camera, slot: number): void {
  const { d, image, w, h } = scene;
  const clear = d.back === 'clear';
  const tone: Tone =
    d.flash === 'negative' && s.flash > 0.35 ? 'negative' : s.gray ? 'gray' : 'plain';
  if (!clear) {
    if (d.back === 'glow') {
      const g = ctx.createRadialGradient(
        cam.focusX,
        cam.focusY,
        0,
        cam.focusX,
        cam.focusY,
        Math.hypot(w, h) * 0.62,
      );
      g.addColorStop(0.1, toneColor(d.backColor, tone));
      g.addColorStop(1, toneColor(d.backEdge, tone));
      ctx.fillStyle = g;
    } else ctx.fillStyle = toneColor(d.backColor, tone);
    ctx.fillRect(0, 0, w, h);
  }
  const lines = () => {
    if (s.lines > 0)
      paintLines(
        ctx,
        {
          kind: d.line,
          w,
          h,
          x: cam.focusX,
          y: cam.focusY,
          amount: (d.amount / 100) * s.lines,
          width: d.width / 100,
          hole: (d.hole / 100) * (1 - 0.2 * s.squeeze),
          seed: `${d.seed}:${slot}`,
        },
        tone === 'negative' ? toneColor(d.lineColor, tone) : d.lineColor,
        d.alpha / 100,
      );
  };
  if (d.behind) lines();
  if (image) {
    const at = placeImage(d, image, w, h);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.translate(w / 2, h / 2);
    ctx.rotate(cam.tilt);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);
    ctx.drawImage(toneOf(image, tone), at.x, at.y, at.w, at.h);
    ctx.restore();
  }
  if (!d.behind) lines();
  if ((d.flash === 'white' || d.flash === 'black') && s.flash > 0) {
    ctx.save();
    /* 透明的底：只閃有東西的地方 */
    if (clear) ctx.globalCompositeOperation = 'source-atop';
    ctx.globalAlpha *= 0.9 * s.flash ** 1.4;
    ctx.fillStyle = d.flash === 'white' ? '#ffffff' : '#000000';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}
/** 集中線第幾種排法：每秒換幾次，打中的那一刻一定換 */
const slotOf = (d: FocusZoomDoc, t: number, hit: number): number => {
  const n = Number(d.redraw);
  return n ? Math.floor(t * n + 1e-6) * 10 + hit : 0;
};
export function paintFrame(ctx: Ctx, scene: Scene, t: number): void {
  const { d, w, h } = scene;
  const plan = planOf(d);
  const s = shotAt(d, plan, t, Math.min(w, h));
  const cam = cameraOf(w, h, aimOf(scene), s);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  paintShot(ctx, scene, s, cam, slotOf(d, t, s.hit));
  const said = captionAt(d, plan, t);
  if (said) paintCaption(ctx, d, said.text, said.since, s.squeeze, w, h);
  ctx.restore();
}
/** 還沒拉近的樣子：選「對準哪裡」時看的 */
export function paintAim(ctx: Ctx, scene: Scene): void {
  const { d, w, h } = scene;
  const s: Shot = {
    ...shotAt({ ...d, move: 'still', tilt: 0, gray: false }, planOf(d), 0, Math.min(w, h)),
  };
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  paintShot(ctx, scene, s, cameraOf(w, h, aimOf(scene), s), 0);
  ctx.restore();
}
/** 最後拉近到的範圍（還沒拉近的畫面的 %），選「對準哪裡」時畫的框 */
export function finalView(d: FocusZoomDoc, w: number, h: number) {
  const flat = { tilt: 0, shakeX: 0, shakeY: 0 };
  const zoom = d.move === 'still' ? 1 : d.zoom / 100;
  const cam = cameraOf(w, h, aimOf({ d, w, h, image: null }), { zoom, ...flat });
  const size = 100 / cam.zoom;
  return { left: (cam.x / w) * 100 - size / 2, top: (cam.y / h) * 100 - size / 2, size };
}

const NO_FRAME = { width: 1, height: 1, items: [] };
export function focusClip(d: FocusZoomDoc, image: Source | null): PictureClip {
  const { width, height } = frameSize(d);
  const scene: Scene = { d, image, w: width, h: height };
  return {
    width,
    height,
    duration: planOf(d).duration,
    loop: true,
    frame: () => NO_FRAME,
    render: (ctx, t) => paintFrame(ctx, scene, t),
  };
}
/** 連播幾次：影片太短時用 */
export const repeated = (clip: PictureClip, times: number): PictureClip => ({
  ...clip,
  duration: clip.duration * times,
  render: (ctx, t) => clip.render!(ctx, (t + 1e-6) % clip.duration),
});
/** 看得出效果的那一刻（縮圖停住的地方，0～1） */
export const stillAt = (d: FocusZoomDoc): number => {
  const p = planOf(d);
  return Math.min(0.97, ((p.hits.at(-1) ?? p.duration * 0.7) + 0.45) / p.duration);
};
