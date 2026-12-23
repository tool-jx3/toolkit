/** 寫信桌與動圖的畫面：背景、慢慢往上捲的信紙、打字的滑軌；還有拆信的過程 */
import { makeCanvas } from '@/core/image';
import { drawPicture, type Shape } from '@/core/vector';
import type { PictureClip } from '@/ui/PictureMotion';
import {
  ENV_H,
  ENV_W,
  envelopeFlap,
  envelopeFlapInside,
  envelopeInside,
  envelopePocket,
  FLAP_H,
  inkShapes,
  PAGE_W,
  type Page,
  pageOf,
  paperShapes,
  rowY,
  SEAL_R,
  type Side,
  sealShapes,
} from './art';
import { letterFx } from './fx';
import type { Letter } from './model';
import { PHOTO_FX, SH, SW, sceneOf } from './scenes';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Sheet = HTMLCanvasElement | OffscreenCanvas;

/** 圖元畫成一張透明的圖 */
export function sheet(w: number, h: number, scale: number, items: readonly Shape[]): Sheet {
  const c = makeCanvas(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)));
  const ctx = c.getContext('2d') as Ctx | null;
  if (ctx) drawPicture(ctx, { width: w, height: h, items }, scale);
  return c;
}

export interface Backdrop {
  image: Sheet;
  fx: (ctx: Ctx, t: number) => void;
}
const drawn = new Map<string, Sheet>();
/** 背景的圖（自己的圖裁成 16:10） */
export function backdropOf(l: Letter, photo: ImageBitmap | null, scale = 1): Backdrop {
  if (l.photo && photo) {
    const c = makeCanvas(SW * scale, SH * scale);
    const ctx = c.getContext('2d') as Ctx | null;
    const k = Math.max(c.width / photo.width, c.height / photo.height);
    const [w, h] = [photo.width * k, photo.height * k];
    if (ctx) {
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(photo, (c.width - w) / 2, (c.height - h) / 2, w, h);
    }
    return { image: c, fx: letterFx(PHOTO_FX, SW, SH) };
  }
  const scene = sceneOf(l.scene);
  const key = `${l.scene}@${scale}`;
  let image = drawn.get(key);
  if (!image) {
    image = sheet(SW, SH, scale, scene.items);
    drawn.set(key, image);
  }
  return { image, fx: letterFx(scene.fx, SW, SH) };
}
/** 背景填滿畫面：左邊對齊（主角在左邊），上下置中 */
export function paintBackdrop(ctx: Ctx, b: Backdrop, W: number, H: number, t: number): void {
  const k = Math.max(W / SW, H / SH);
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(0, (H - SH * k) / 2);
  ctx.scale(k, k);
  ctx.drawImage(b.image, 0, 0, SW, SH);
  b.fx(ctx, t);
  ctx.restore();
}

/* ── 寫信桌 ── */
export interface DeskPlace {
  /** 信紙左邊、寬、倍率 */
  x: number;
  w: number;
  k: number;
  rail: number;
  /** 正在打的那一行的中線 */
  row: number;
}
export function deskPlace(W: number, H: number, size: number): DeskPlace {
  const slim = W < 620;
  const w = slim ? W * 0.94 : Math.min(W * 0.68, H * 1.12);
  const k = w / PAGE_W;
  const x = slim ? W * 0.03 : (W - w) * 0.7;
  const rail = H * (slim ? 0.62 : 0.7);
  return { x, w, k, rail, row: rail - (size * 0.98 + 14) * k };
}
export interface DeskView {
  page: Page;
  paper: CanvasImageSource;
  ink: CanvasImageSource;
  /** 打到哪裡：字身的倍數、第幾行（可以有小數，移動中） */
  x: number;
  row: number;
  /** 打字桿抬起來多少，0～1 */
  strike: number;
  /** 選起來的範圍（信紙的座標） */
  marks?: readonly (readonly [x: number, y: number, w: number, h: number])[];
  /** 游標 */
  caret?: boolean;
}
export function paintDesk(ctx: Ctx, W: number, H: number, v: DeskView): void {
  const p = deskPlace(W, H, v.page.size);
  const { k } = p;
  const top = p.row - rowY(v.page, v.row) * k;
  const h = v.page.height * k;
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  /* 影子：疊幾層，不用模糊 */
  ctx.fillStyle = '#000000';
  for (let i = 1; i <= 5; i++) {
    ctx.globalAlpha = 0.05;
    ctx.fillRect(p.x - i * 3 * k, top + i * 2 * k, p.w + i * 6 * k, h + i * 4 * k);
  }
  ctx.globalAlpha = 1;
  ctx.drawImage(v.paper, p.x, top, p.w, h);
  if (v.marks) {
    ctx.fillStyle = '#5b8def';
    ctx.globalAlpha = 0.3;
    for (const [mx, my, mw, mh] of v.marks)
      ctx.fillRect(p.x + mx * k, top + my * k, mw * k, mh * k);
    ctx.globalAlpha = 1;
  }
  ctx.drawImage(v.ink, p.x, top, p.w, h);
  const cx = p.x + (v.page.left + v.x * v.page.size) * k;
  if (v.caret) {
    ctx.fillStyle = '#b3221d';
    ctx.globalAlpha = 0.85;
    ctx.fillRect(
      cx,
      p.row - v.page.size * 0.56 * k,
      Math.max(1.5, 2.6 * k),
      v.page.size * 1.12 * k,
    );
    ctx.globalAlpha = 1;
  }
  paintRail(ctx, W, p, cx + v.page.size * 0.5 * k, v.strike);
  ctx.restore();
}
function paintRail(ctx: Ctx, W: number, p: DeskPlace, x: number, strike: number): void {
  const s = Math.max(0.5, p.k) * 1.15;
  const y = p.rail;
  const bar = (yy: number, h: number, ...stops: [number, string][]) => {
    const g = ctx.createLinearGradient(0, yy, 0, yy + h);
    for (const [a, c] of stops) g.addColorStop(a, c);
    ctx.fillStyle = g;
    ctx.fillRect(-4, yy, W + 8, h);
  };
  /* 滑軌下面的影子 */
  bar(y + 12 * s, 26 * s, [0, '#00000055'], [1, '#00000000']);
  /* 壓紙的桿子：滾輪在兩邊 */
  bar(y - 12 * s, 24 * s, [0, '#0c0e10'], [0.22, '#5e6669'], [0.4, '#2a2f31'], [1, '#090a0b']);
  bar(y - 15 * s, 3 * s, [0, '#c7a768'], [1, '#7d6332']);
  /* 刻度 */
  ctx.fillStyle = '#d9c79c';
  ctx.globalAlpha = 0.55;
  const step = 14 * s;
  for (let i = 0; i * step < W; i++)
    ctx.fillRect(i * step, y + (i % 5 ? 6 : 3) * s, Math.max(1, 1.1 * s), (i % 5 ? 3 : 6) * s);
  ctx.globalAlpha = 1;
  for (const px of [p.x + p.w * 0.12, p.x + p.w * 0.88]) {
    const g = ctx.createLinearGradient(0, y - 20 * s, 0, y + 20 * s);
    g.addColorStop(0, '#1b1d1f');
    g.addColorStop(0.35, '#4c5255');
    g.addColorStop(1, '#0b0c0d');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(px - 24 * s, y - 20 * s, 48 * s, 40 * s, 8 * s);
    ctx.fill();
    ctx.fillStyle = '#ffffff14';
    for (let i = -2; i <= 2; i++) ctx.fillRect(px + i * 8 * s, y - 18 * s, 2 * s, 36 * s);
  }
  /* 打字桿 */
  const up = strike * 1;
  const reach = (p.rail - p.row) * up;
  ctx.fillStyle = '#6d7376';
  ctx.fillRect(x - 3.4 * s, y - 30 * s - reach, 6.8 * s, 30 * s + reach);
  ctx.fillStyle = '#b9bfc1';
  ctx.fillRect(x - 1.6 * s, y - 30 * s - reach, 1.6 * s, 30 * s + reach);
  ctx.fillStyle = '#33383a';
  ctx.beginPath();
  ctx.roundRect(x - 13 * s, y - 40 * s - reach, 26 * s, 13 * s, 3 * s);
  ctx.fill();
  /* 滑座 */
  ctx.fillStyle = '#00000050';
  ctx.beginPath();
  ctx.roundRect(x - 62 * s, y - 19 * s, 128 * s, 50 * s, 20 * s);
  ctx.fill();
  const g = ctx.createLinearGradient(0, y - 25 * s, 0, y + 25 * s);
  g.addColorStop(0, '#fbf3dc');
  g.addColorStop(0.35, '#e2d3ac');
  g.addColorStop(1, '#9c8656');
  ctx.fillStyle = g;
  ctx.strokeStyle = '#5d4c2a';
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.roundRect(x - 62 * s, y - 24 * s, 124 * s, 48 * s, 21 * s);
  ctx.fill();
  ctx.stroke();
  /* 色帶的兩個捲軸 */
  for (const [dx, c] of [
    [-36, '#26282b'],
    [36, '#a52320'],
  ] as const) {
    ctx.fillStyle = '#6a5732';
    ctx.beginPath();
    ctx.arc(x + dx * s, y, 13 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x + dx * s, y, 9.6 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e9dcb6';
    ctx.beginPath();
    ctx.arc(x + dx * s, y, 3 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3b3322';
  ctx.beginPath();
  ctx.moveTo(x - 13 * s, y - 24 * s);
  ctx.lineTo(x + 13 * s, y - 24 * s);
  ctx.lineTo(x + 6 * s, y + 5 * s);
  ctx.lineTo(x - 6 * s, y + 5 * s);
  ctx.fill();
}

const ease = (u: number): number => {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
};
export const CLIP_W = 960;
export const CLIP_H = 600;
/** 打字的動圖最長幾秒：信太長時自動打快一點 */
export const TYPE_MAX = 24;

/** 打字的節奏：每個字的時間（秒），換行多停一下 */
export function typeTimes(p: Page, speed: number, max = TYPE_MAX): number[] {
  const { cells } = p.layout;
  const beats: number[] = [];
  let at = 0.6 * speed;
  cells.forEach((c, i) => {
    const before = cells[i - 1];
    if (before) at += before.row === c.row ? 1 + (c.x - before.x - before.w) * 0.7 : 3.4;
    beats.push(at);
  });
  const k = Math.max(speed, at / max);
  return beats.map((b) => b / k);
}
export function typeClip(l: Letter, side: Side, back: Backdrop): PictureClip {
  const page = pageOf(l, side);
  const times = typeTimes(page, l.speed);
  const { k } = deskPlace(CLIP_W, CLIP_H, page.size);
  const scale = Math.min(1.6, k * 2);
  let paper: Sheet | null = null;
  let ink: Sheet | null = null;
  let inked = -1;
  const { cells } = page.layout;
  return {
    width: CLIP_W,
    height: CLIP_H,
    duration: (times.at(-1) ?? 1) + 2.2,
    loop: false,
    frame: () => ({ width: CLIP_W, height: CLIP_H, items: [] }),
    render(ctx, t) {
      paper ??= sheet(PAGE_W, page.height, scale, paperShapes(l, page));
      let n = 0;
      while (n < times.length && times[n]! <= t) n++;
      if (!ink || inked !== n) {
        ink = sheet(PAGE_W, page.height, scale, inkShapes(l, page, n));
        inked = n;
      }
      const last = cells[n - 1];
      const next = cells[n];
      const from = last ? { x: last.x + last.w, row: last.row } : { x: 0, row: 0 };
      const to = next ? { x: next.x, row: next.row } : from;
      const t0 = n ? times[n - 1]! : 0;
      const t1 = next ? times[n]! : t0 + 0.2;
      const u = from.row === to.row ? 1 : ease((t - t0) / Math.max(0.05, t1 - t0));
      paintBackdrop(ctx, back, CLIP_W, CLIP_H, t);
      paintDesk(ctx, CLIP_W, CLIP_H, {
        page,
        paper,
        ink,
        x: from.x + (to.x - from.x) * u,
        row: from.row + (to.row - from.row) * u,
        strike: n ? Math.max(0, 1 - (t - t0) / 0.09) : 0,
      });
    },
  };
}

export function openClip(l: Letter, back: Backdrop): PictureClip {
  const page = pageOf(l, 'front');
  let art: Record<'inside' | 'pocket' | 'flap' | 'lining' | 'seal' | 'page', Sheet> | null = null;
  const R = SEAL_R * 1.4;
  return {
    width: CLIP_W,
    height: CLIP_H,
    duration: 7,
    loop: false,
    frame: () => ({ width: CLIP_W, height: CLIP_H, items: [] }),
    render(ctx, t) {
      art ??= {
        inside: sheet(ENV_W, ENV_H, 1, envelopeInside(l)),
        pocket: sheet(ENV_W, ENV_H, 1, envelopePocket(l)),
        flap: sheet(ENV_W, FLAP_H + 10, 1, envelopeFlap(l)),
        lining: sheet(ENV_W, FLAP_H + 10, 1, envelopeFlapInside(l)),
        seal: sheet(R * 2, R * 2, 1.4, sealShapes(l, R, R)),
        page: sheet(PAGE_W, page.height, 0.9, [...paperShapes(l, page), ...inkShapes(l, page)]),
      };
      const a = art;
      paintBackdrop(ctx, back, CLIP_W, CLIP_H, t);
      const crack = ease((t - 1) / 0.35);
      const flap = ease((t - 1.25) / 0.7);
      const rise = ease((t - 1.9) / 0.9);
      const away = ease((t - 2.75) / 0.8);
      const k = 0.62;
      const [ew, eh] = [ENV_W * k, ENV_H * k];
      const ex = (CLIP_W - ew) / 2;
      const ey =
        (CLIP_H - eh) / 2 + 26 + rise * 90 + away * 420 + Math.sin(t * 1.4) * 4 * (1 - flap);
      const shade = (x: number, y: number, w: number, h: number, o: number) => {
        ctx.fillStyle = '#000000';
        for (let i = 1; i <= 5; i++) {
          ctx.globalAlpha = 0.05 * o;
          ctx.fillRect(x - i * 3, y + i * 3, w + i * 6, h + i * 2);
        }
        ctx.globalAlpha = 1;
      };
      ctx.save();
      ctx.imageSmoothingQuality = 'high';
      const o = 1 - ease(away * 1.2 - 0.2);
      shade(ex, ey, ew, eh, o);
      ctx.globalAlpha = o;
      ctx.drawImage(a.inside, ex, ey, ew, eh);
      /** 封口：c 從 1（蓋著）到 -1（翻上去） */
      const c = Math.cos(flap * Math.PI);
      const cover = () => {
        ctx.save();
        ctx.translate(ex, ey);
        ctx.scale(k, k * (Math.abs(c) < 0.02 ? 0.02 : c));
        ctx.drawImage(c > 0 ? a.flap : a.lining, 0, 0);
        ctx.restore();
      };
      if (c <= 0) cover();
      /* 信：先在信封裡（下面被口袋擋住），再放大到中間 */
      if (flap > 0.5) {
        const w0 = ew * 0.92;
        const w1 = Math.min(CLIP_W * 0.62, (CLIP_H * 0.95 * PAGE_W) / page.height);
        const w = w0 + (w1 - w0) * away;
        const h = (w * page.height) / PAGE_W;
        const y0 = ey + 16 - rise * eh * 0.86;
        const y1 = (CLIP_H - h) / 2;
        const y = y0 + (y1 - y0) * away;
        ctx.save();
        if (away < 0.02) {
          ctx.beginPath();
          ctx.rect(0, -CLIP_H, CLIP_W, CLIP_H + ey + eh - 14);
          ctx.clip();
        }
        ctx.globalAlpha = 1;
        const x = (CLIP_W - w) / 2;
        const seen = away < 0.02 ? Math.min(h, ey + eh - 14 - y) : h;
        shade(x, y, w, seen, 0.7);
        ctx.drawImage(a.page, x, y, w, h);
        ctx.restore();
      }
      if (away < 0.5) {
        ctx.globalAlpha = o;
        ctx.drawImage(a.pocket, ex, ey, ew, eh);
      }
      if (c > 0) cover();
      /* 封蠟裂成兩半 */
      if (crack <= 0) {
        ctx.drawImage(a.seal, CLIP_W / 2 - R * k, ey + (FLAP_H - 22 - R) * k, R * 2 * k, R * 2 * k);
      } else if (crack < 1) {
        const [sx, sy, r] = [CLIP_W / 2, ey + (FLAP_H - 22) * k, R * k];
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.globalAlpha = 1 - crack ** 2;
          ctx.translate(sx + side * crack * 26, sy + crack * crack * 34);
          ctx.rotate(side * crack * 0.5);
          ctx.beginPath();
          ctx.moveTo(-3, -r);
          for (const [px, py] of [
            [5, -r * 0.6],
            [-6, -r * 0.2],
            [6, r * 0.2],
            [-4, r * 0.6],
            [2, r],
          ] as const)
            ctx.lineTo(px, py);
          ctx.lineTo(side * r, r);
          ctx.lineTo(side * r, -r);
          ctx.closePath();
          ctx.clip();
          ctx.drawImage(a.seal, -r, -r, r * 2, r * 2);
          ctx.restore();
        }
      }
      ctx.restore();
    },
  };
}
