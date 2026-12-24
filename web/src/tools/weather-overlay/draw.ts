/** 把粒子畫到畫布上（背景透明） */
import { makeCanvas } from '@/core/image';
import { alpha, createRandom, mix } from '@/core/vector/kit';
import type { PictureClip } from '@/ui/PictureMotion';
import { lightPainter } from './light';
import { isLight, type WeatherDoc } from './model';
import { flash, progress, type Track, tracks } from './particles';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Sprite = HTMLCanvasElement | OffscreenCanvas;
const TAU = Math.PI * 2;
function sprite(w: number, h: number, paint: (ctx: Ctx) => void): Sprite {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d') as Ctx | null;
  if (ctx) paint(ctx);
  return c;
}
/** 柔光點：中間亮、外面淡掉 */
const glow = (color: string, core: string, hot = 0.16): Sprite =>
  sprite(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, core);
    g.addColorStop(hot, core);
    g.addColorStop(hot + 0.08, alpha(color, 0.62));
    g.addColorStop(0.5, alpha(color, 0.16));
    g.addColorStop(1, alpha(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
/** 一團霧：很多柔柔的圓疊起來 */
const puff = (color: string, seed: string): Sprite =>
  sprite(512, 300, (ctx) => {
    const r = createRandom(seed);
    for (let i = 0; i < 34; i++) {
      const a = r.range(0, TAU);
      const q = Math.sqrt(r.next());
      const [x, y, s] = [256 + Math.cos(a) * q * 165, 150 + Math.sin(a) * q * 70, r.range(46, 88)];
      const g = ctx.createRadialGradient(x, y, 0, x, y, s);
      g.addColorStop(0, alpha(color, 0.1));
      g.addColorStop(0.5, alpha(color, 0.05));
      g.addColorStop(1, alpha(color, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - s, y - s, s * 2, s * 2);
    }
  });
function petal(ctx: Ctx, s: number, light: string, dark: string): void {
  const g = ctx.createLinearGradient(0, -s / 2, 0, s / 2);
  g.addColorStop(0, light);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.52);
  ctx.bezierCurveTo(s * 0.55, s * 0.2, s * 0.42, -s * 0.42, s * 0.12, -s * 0.5);
  ctx.lineTo(0, -s * 0.36);
  ctx.lineTo(-s * 0.12, -s * 0.5);
  ctx.bezierCurveTo(-s * 0.42, -s * 0.42, -s * 0.55, s * 0.2, 0, s * 0.52);
  ctx.fill();
}
function leaf(ctx: Ctx, s: number, light: string, dark: string): void {
  const g = ctx.createLinearGradient(-s / 2, 0, s / 2, 0);
  g.addColorStop(0, light);
  g.addColorStop(0.5, light);
  g.addColorStop(0.51, dark);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.55);
  ctx.bezierCurveTo(s * 0.42, -s * 0.28, s * 0.4, s * 0.2, 0, s * 0.4);
  ctx.bezierCurveTo(-s * 0.4, s * 0.2, -s * 0.42, -s * 0.28, 0, -s * 0.55);
  ctx.fill();
  ctx.strokeStyle = mix(dark, '#2a1405', 0.4);
  ctx.lineWidth = Math.max(0.8, s * 0.035);
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.44);
  ctx.quadraticCurveTo(s * 0.03, s * 0.2, -s * 0.05, s * 0.62);
  for (const y of [-0.2, 0, 0.18]) {
    ctx.moveTo(0, s * (y + 0.1));
    ctx.lineTo(s * 0.2, s * (y - 0.06));
    ctx.moveTo(0, s * (y + 0.1));
    ctx.lineTo(-s * 0.2, s * (y - 0.06));
  }
  ctx.stroke();
}
/** 閃電：由上往下的折線與分岔 */
function bolt(d: WeatherDoc): Path2D {
  const r = createRandom(`bolt-${d.seed}`);
  const p = new Path2D();
  const run = (x: number, y: number, to: number, step: number, drift: number, deep: number) => {
    p.moveTo(x, y);
    while (y < to) {
      y += step * r.range(0.5, 1.3);
      x += step * (r.signed() * 0.85 + drift);
      p.lineTo(x, y);
      if (deep && r.next() < 0.28) {
        run(
          x,
          y,
          Math.min(to, y + d.height * r.range(0.12, 0.3)),
          step * 0.7,
          r.pick([-0.7, 0.7]),
          deep - 1,
        );
        p.moveTo(x, y);
      }
    }
  };
  run(d.width * r.range(0.25, 0.75), -10, d.height * r.range(0.6, 0.8), d.height / 17, 0, 2);
  return p;
}

function weatherPainter(d: WeatherDoc): (ctx: Ctx, t: number) => void {
  const list = tracks(d);
  const { width: W, height: H, seconds: T, kind, color } = d;
  const light = mix(color, '#ffffff', 0.55);
  const sprites: Sprite[] =
    kind === 'fog'
      ? [1, 2, 3, 4].map((i) => puff(color, `puff-${i}-${d.seed}`))
      : kind === 'embers' || kind === 'fireflies'
        ? [glow(color, light)]
        : kind === 'dust' || kind === 'snow'
          ? [glow(color, alpha(color, 0.95), 0.34), glow(color, alpha(color, 0.5), 0.05)]
          : [];
  const strike = kind === 'storm' ? bolt(d) : null;
  /** 花瓣、落葉、彩紙的顏色：以選的顏色為主，深淺與色相換一點 */
  const hues =
    kind === 'leaves'
      ? [
          color,
          mix(color, '#b8341c', 0.5),
          mix(color, '#e6b23a', 0.55),
          mix(color, '#7a4a1e', 0.45),
        ]
      : kind === 'confetti'
        ? [color, '#e2503f', '#3f8fd9', '#4fb06a', '#a864d4', '#ffffff']
        : [color, mix(color, '#ffffff', 0.35), mix(color, '#c23a6b', 0.18)];
  const each = (ctx: Ctx, t: number, fn: (k: Track, p: number, x: number, y: number) => void) => {
    for (const k of list)
      for (let j = 0; j < k.copies; j++) {
        const p = progress(k, j, t, T);
        fn(
          k,
          p,
          k.x + k.dx * p + k.sway * Math.sin(TAU * (k.waves * p + k.swayAt)),
          k.y + k.dy * p,
        );
      }
    ctx.globalAlpha = 1;
  };
  const stamp = (ctx: Ctx, s: Sprite, x: number, y: number, r: number, a: number) => {
    ctx.globalAlpha = Math.max(0, Math.min(1, a)) * (d.alpha / 100);
    ctx.drawImage(s, x - r, y - r, r * 2, r * 2);
  };
  const all = d.alpha / 100;
  return (ctx, t) => {
    ctx.save();
    if (kind === 'rain' || kind === 'storm') {
      ctx.lineCap = 'round';
      ctx.strokeStyle = color;
      each(ctx, t, (k, _p, x, y) => {
        const len = k.size;
        const h = Math.hypot(k.dx, k.dy);
        ctx.globalAlpha = (0.28 + 0.55 * k.depth) * all;
        ctx.lineWidth = (1.1 + 2.1 * k.depth) * (d.size / 100) ** 0.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - (k.dx / h) * len, y - (k.dy / h) * len);
        ctx.stroke();
      });
      const f = strike ? flash(t, T) : 0;
      if (strike && f > 0.01) {
        ctx.globalAlpha = f * 0.42 * all;
        ctx.fillStyle = '#eaf1ff';
        ctx.fillRect(0, 0, W, H);
        ctx.lineJoin = 'round';
        for (const [w, a, c] of [
          [16, 0.16, '#a9c4ff'],
          [7, 0.4, '#cfdeff'],
          [2.6, 1, '#ffffff'],
        ] as const) {
          ctx.globalAlpha = Math.min(1, f * 1.3) * a * all;
          ctx.strokeStyle = c;
          ctx.lineWidth = (w * H) / 720;
          ctx.stroke(strike);
        }
      }
    } else if (kind === 'fog')
      each(ctx, t, (k, p) => {
        /* 霧上下起伏，大小也跟著位置變，同一條路上的幾團才不會排得很整齊 */
        const s = k.size * (1 + 0.32 * Math.sin(TAU * (p * 2.3 + k.tone)));
        const x = k.x + k.dx * p;
        const y = k.y + k.sway * Math.sin(TAU * (k.waves * p + k.swayAt));
        ctx.globalAlpha = Math.min(1, Math.sin(Math.PI * p) * 2.4) * (0.3 + 0.24 * k.tone) * all;
        ctx.drawImage(
          sprites[Math.floor(k.tone * 97) % 4]!,
          x - s * 1.7,
          y - s * 0.75,
          s * 3.4,
          s * 1.5,
        );
      });
    else if (kind === 'snow')
      each(ctx, t, (k, _p, x, y) =>
        stamp(
          ctx,
          sprites[k.depth > 0.75 ? 1 : 0]!,
          x,
          y,
          k.size * (k.depth > 0.75 ? 2.5 : 1.7),
          0.5 + 0.5 * k.depth,
        ),
      );
    else if (kind === 'embers')
      each(ctx, t, (k, p, x, y) => {
        /* 越高越暗，一閃一閃 */
        const life = Math.min(1, p * 9) * (1 - p) ** 0.8;
        stamp(
          ctx,
          sprites[0]!,
          x,
          y,
          k.size * 4.2,
          life * (0.72 + 0.28 * Math.sin(TAU * (p * 17 + k.tone))),
        );
      });
    else if (kind === 'fireflies' || kind === 'dust')
      for (const k of list) {
        const a = TAU * (k.phase + (k.turns * t) / T);
        const x = k.x + Math.cos(a) * k.dx + Math.sin(a * 2 + k.tone * 6) * k.dx * k.sway;
        const y = k.y + Math.sin(a) * k.dy + Math.cos(a * 3 + k.tone * 6) * k.dy * k.sway * 0.6;
        const on = 0.5 + 0.5 * Math.sin(TAU * ((k.waves * t) / T + k.swayAt));
        if (kind === 'dust')
          stamp(ctx, sprites[k.depth > 0.6 ? 1 : 0]!, x, y, k.size * 2.6, 0.18 + 0.7 * on);
        else stamp(ctx, sprites[0]!, x, y, k.size * 6, on ** 1.6);
      }
    else if (kind === 'meteors') {
      ctx.lineCap = 'round';
      for (const k of list) {
        let x = (t / T - k.phase) * T;
        if (x < 0) x += T;
        const p = x / k.spin;
        if (p > 1) continue;
        const [hx, hy] = [k.x + k.dx * p, k.y + k.dy * p];
        const tail = Math.min(p, 0.42);
        const [tx, ty] = [hx - k.dx * tail, hy - k.dy * tail];
        const g = ctx.createLinearGradient(tx, ty, hx, hy);
        g.addColorStop(0, alpha(color, 0));
        g.addColorStop(0.8, alpha(color, 0.55));
        g.addColorStop(1, '#ffffff');
        ctx.globalAlpha = Math.sin(Math.PI * Math.min(1, p * 1.02)) ** 0.5 * all;
        ctx.strokeStyle = g;
        ctx.lineWidth = k.size;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(hx, hy);
        ctx.stroke();
      }
    } else
      each(ctx, t, (k, p, x, y) => {
        const s = k.size;
        ctx.save();
        ctx.translate(x, y);
        const turn = TAU * (k.spin * p + k.tone);
        if (kind === 'bubbles') {
          const g = ctx.createRadialGradient(-s * 0.2, -s * 0.2, s * 0.2, 0, 0, s);
          g.addColorStop(0, alpha(color, 0.02));
          g.addColorStop(0.78, alpha(color, 0.12));
          g.addColorStop(1, alpha(color, 0.5));
          ctx.globalAlpha = Math.min(1, p * 12) * (0.6 + 0.4 * k.depth) * all;
          ctx.fillStyle = g;
          ctx.strokeStyle = alpha(light, 0.8);
          ctx.lineWidth = Math.max(0.8, s * 0.055);
          ctx.beginPath();
          ctx.arc(0, 0, s, 0, TAU);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.9)';
          ctx.lineCap = 'round';
          ctx.lineWidth = Math.max(1, s * 0.12);
          ctx.beginPath();
          ctx.arc(0, 0, s * 0.68, Math.PI * 1.12, Math.PI * 1.42);
          ctx.stroke();
        } else {
          const c = hues[Math.floor(k.tone * 97) % hues.length]!;
          ctx.globalAlpha = (0.72 + 0.28 * k.depth) * all;
          ctx.rotate(turn);
          /* 翻面：壓扁再撐開 */
          const flip = Math.cos(TAU * (k.spin * 1.6 * p + k.swayAt));
          if (kind === 'confetti') {
            ctx.scale(1, flip);
            ctx.fillStyle = flip > 0 ? c : mix(c, '#000000', 0.28);
            ctx.fillRect(-s / 2, -s * 0.31, s, s * 0.62);
          } else {
            ctx.scale(Math.sign(flip || 1) * (0.3 + 0.7 * Math.abs(flip)), 1);
            if (kind === 'petals') petal(ctx, s, mix(c, '#ffffff', 0.25), c);
            else leaf(ctx, s, c, mix(c, '#000000', 0.16));
          }
        }
        ctx.restore();
      });
    ctx.restore();
  };
}

/** 底圖鋪滿畫面，多的裁掉 */
function coverWith(ctx: Ctx, img: ImageBitmap, w: number, h: number): void {
  const k = Math.max(w / img.width, h / img.height);
  const [iw, ih] = [img.width * k, img.height * k];
  ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
}
export function weatherClip(d: WeatherDoc, image: ImageBitmap | null = null): PictureClip {
  const { width, height } = d;
  /* 選了自己的圖但還沒放：先當作透明 */
  const back = d.back === 'image' && !image ? 'none' : d.back;
  const paint = isLight(d.kind) ? lightPainter(d, d.kind, back !== 'none') : weatherPainter(d);
  return {
    width,
    height,
    duration: d.seconds,
    loop: true,
    frame: () => ({ width, height, items: [] }),
    render: (ctx, t) => {
      if (back === 'image' && image) coverWith(ctx, image, width, height);
      else if (back !== 'none') {
        ctx.fillStyle = back === 'black' ? '#000000' : d.backColor;
        ctx.fillRect(0, 0, width, height);
      }
      paint(ctx, t);
    },
  };
}
