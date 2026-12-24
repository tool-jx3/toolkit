/** 展示動畫（規格 3.9）：設定圖 → 灰模 → 上色 → 每個角度對照 → 轉一圈 */
import { PICTURE_FONT, type Picture } from '@/core/vector';
import { canvasOf, penFor } from '@/tools/spin-viewer/pictures';
import type { PictureClip } from '@/ui/PictureMotion';
import { engine, type Window2, windowOf } from './engine';
import type { SheetDoc, Style } from './model';
import { type Pen, shotOf } from './overlay';
import type { Plate } from './plates';
import { gapOf, HIGH, LOW, nameOfYaw } from './space';
import type { Work } from './useWork';

export const SIZE = { '16:9': [1280, 720], '1:1': [1080, 1080], '9:16': [720, 1280] } as const;
/** 每一段從哪裡到哪裡（整段的比例） */
export const PARTS = { sheet: 0.16, clay: 0.3, color: 0.42, angles: 0.66, turn: 1 } as const;

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
/** a～b 之間走到哪裡 */
const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const RATIO = HIGH - LOW;

/** n 格排進 w × h，每格 ratio（寬 ÷ 高）：幾欄最大 */
export function bestGrid(
  n: number,
  w: number,
  h: number,
  ratio: number,
): { cols: number; cell: number } {
  let best = { cols: 1, cell: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const cell = Math.min(h / rows, w / cols / ratio);
    if (cell > best.cell) best = { cols, cell };
  }
  return best;
}

export function movieOf(d: SheetDoc, work: Work): PictureClip {
  const [W, H] = SIZE[d.shape];
  const { list, frame } = work.plates;
  const { half } = frame;
  const { seconds: long, back, ink, words } = d.clip;
  const ratio = (2 * half) / RATIO;
  const win = windowOf(half);
  const front = list.find((p) => gapOf(p.view.yaw, 0) < 1) ?? list[0] ?? null;
  const small = Math.min(W, H);
  const head = words ? small * 0.1 : small * 0.03;
  const u = small / 720;
  const thumbs = new Map<string, HTMLCanvasElement>();

  const caption = (g: Pen, t: string, a: number) => {
    if (!words || a <= 0) return;
    g.save();
    g.globalAlpha = a;
    g.fillStyle = ink;
    g.font = `700 ${30 * u}px ${PICTURE_FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(t, W / 2, head * 0.62);
    g.restore();
  };
  const shoot = (
    g: Pen,
    x: number,
    y: number,
    w: number,
    h: number,
    yaw: number,
    style: Style,
    q: Window2 = win,
  ) => {
    const e = engine();
    if (e && work.subject) g.drawImage(e.shoot(shotOf(d, q, w, h, { yaw, style })), x, y, w, h);
  };
  /** 對照那一段的小圖每一格都一樣，先畫好 */
  const thumb = (p: Plate, w: number, h: number): HTMLCanvasElement => {
    const key = `${p.view.id}|${Math.round(w)}`;
    const hit = thumbs.get(key);
    if (hit) return hit;
    const c = canvasOf(w, h);
    shoot(penFor(c), 0, 0, c.width, c.height, p.view.yaw, 'look');
    thumbs.set(key, c);
    return c;
  };
  const card = (g: Pen, x: number, y: number, w: number, h: number, a = 1) => {
    g.save();
    g.globalAlpha = a;
    g.fillStyle = '#ffffff';
    g.shadowColor = 'rgba(30,30,50,.22)';
    g.shadowBlur = 10 * u;
    g.shadowOffsetY = 2 * u;
    g.beginPath();
    g.roundRect(x, y, w, h, 8 * u);
    g.fill();
    g.restore();
  };
  /** 整張設定圖排開，一張一張出現 */
  const sheet = (g: Pen, t: number, fade: number) => {
    const { cols, cell } = bestGrid(list.length, W * 0.96, H - head - small * 0.03, ratio);
    const rows = Math.ceil(list.length / cols);
    const y0 = head + (H - head - rows * cell) / 2;
    list.forEach((p, i) => {
      const a = ease(span(t, (i / list.length) * 0.6, (i / list.length) * 0.6 + 0.22)) * fade;
      if (!a) return;
      const inRow = Math.min(cols, list.length - Math.floor(i / cols) * cols);
      const x = (W - inRow * cell * ratio) / 2 + (i % cols) * cell * ratio;
      const y = y0 + Math.floor(i / cols) * cell + (1 - a) * 18 * u;
      g.save();
      g.globalAlpha = a;
      g.drawImage(p.canvas, x, y, cell * ratio, cell);
      g.restore();
    });
  };
  /** 正面放大，一條線掃過去換成下一個樣子 */
  const box = () => {
    const h = Math.min(H - head - small * 0.02, (W * 0.96) / ratio);
    return { w: h * ratio, h, x: (W - h * ratio) / 2, y: head + (H - head - h) / 2 };
  };
  const sweep = (g: Pen, k: number, before: () => void, after: () => void) => {
    const b = box();
    const x = b.x + b.w * k;
    g.save();
    g.beginPath();
    g.rect(x, 0, W - x, H);
    g.clip();
    before();
    g.restore();
    g.save();
    g.beginPath();
    g.rect(0, 0, x, H);
    g.clip();
    after();
    g.restore();
    if (k > 0 && k < 1) {
      g.fillStyle = d.line;
      g.fillRect(x - 1.5 * u, b.y, 3 * u, b.h);
    }
  };
  const bigPlate = (g: Pen) => {
    const b = box();
    if (front) g.drawImage(front.canvas, b.x, b.y, b.w, b.h);
  };
  const bigModel = (g: Pen, yaw: number, style: Style) => {
    const b = box();
    shoot(g, b.x, b.y, b.w, b.h, yaw, style);
  };

  const render = (g: Pen, time: number) => {
    const t = clamp(time / long);
    g.fillStyle = back;
    g.fillRect(0, 0, W, H);
    if (!list.length) return;
    const yaw0 = front?.view.yaw ?? 0;
    if (t < PARTS.sheet) {
      sheet(g, span(t, 0, PARTS.sheet), 1);
      caption(g, '設定圖', ease(span(t, 0, 0.03)));
    } else if (t < PARTS.clay) {
      const k = span(t, PARTS.sheet, PARTS.clay);
      const show = ease(k / 0.25);
      if (show < 1) {
        sheet(g, 1, 1 - show);
        g.save();
        g.globalAlpha = show;
        bigPlate(g);
        g.restore();
      } else
        sweep(
          g,
          ease((k - 0.25) / 0.6),
          () => bigPlate(g),
          () => bigModel(g, yaw0, 'clay'),
        );
      caption(g, k < 0.25 ? '設定圖' : '做成立體', 1);
    } else if (t < PARTS.color) {
      const k = span(t, PARTS.clay, PARTS.color);
      sweep(
        g,
        ease(k / 0.75),
        () => bigModel(g, yaw0, 'clay'),
        () => bigModel(g, yaw0, 'look'),
      );
      caption(g, '上色', 1);
    } else if (t < PARTS.angles) {
      const k = span(t, PARTS.color, PARTS.angles);
      const out = 1 - ease(span(k, 0.92, 1));
      const { cols, cell } = bestGrid(list.length, W * 0.97, H - head - small * 0.02, ratio);
      const rows = Math.ceil(list.length / cols);
      const y0 = head + (H - head - rows * cell) / 2;
      list.forEach((p, i) => {
        const a = ease(span(k, (i / list.length) * 0.5, (i / list.length) * 0.5 + 0.16)) * out;
        if (!a) return;
        const inRow = Math.min(cols, list.length - Math.floor(i / cols) * cols);
        const [w, h] = [cell * ratio, cell];
        const x = (W - inRow * w) / 2 + (i % cols) * w;
        const y = y0 + Math.floor(i / cols) * h;
        const pad = 5 * u;
        g.save();
        g.globalAlpha = a;
        card(g, x + pad, y + pad, w - 2 * pad, h - 2 * pad, a);
        g.drawImage(thumb(p, w, h), x + pad, y + pad, w - 2 * pad, h - 2 * pad);
        const s = 0.3;
        const [iw, ih] = [w * s, h * s];
        g.fillStyle = '#f0f1f4';
        g.beginPath();
        g.roundRect(x + pad * 2, y + h - ih - pad * 2, iw, ih, 5 * u);
        g.fill();
        g.drawImage(p.canvas, x + pad * 2, y + h - ih - pad * 2, iw, ih);
        if (words) {
          g.fillStyle = ink;
          g.font = `600 ${Math.max(13, 17 * u)}px ${PICTURE_FONT}`;
          g.textAlign = 'left';
          g.textBaseline = 'top';
          g.fillText(nameOfYaw(p.view.yaw), x + pad * 2.6, y + pad * 2.4);
        }
        g.restore();
      });
      caption(g, '每個角度和設定圖對照', out);
    } else {
      const k = span(t, PARTS.angles, 1);
      const turn = ease(k / 0.94) * 360;
      bigModel(g, yaw0 + turn, 'look');
      const near = list.reduce((a, b) =>
        gapOf(b.view.yaw, yaw0 + turn) < gapOf(a.view.yaw, yaw0 + turn) ? b : a,
      );
      const h = small * 0.3;
      const w = h * ratio;
      const [x, y] = [small * 0.03, H - h - small * 0.03];
      card(g, x, y, w, h);
      g.drawImage(near.canvas, x, y, w, h);
      caption(g, d.title.trim() || '轉一圈', 1);
    }
  };
  const still: Picture = {
    width: W,
    height: H,
    items: words
      ? [
          {
            type: 'text',
            x: 0,
            y: -99,
            text: `設定圖做成立體上色每個角度和對照轉一圈正面左右前側後背${d.title}`,
            size: 20,
          },
        ]
      : [],
  };
  return {
    width: W,
    height: H,
    duration: long,
    loop: false,
    heavy: true,
    frame: () => still,
    render,
  };
}
