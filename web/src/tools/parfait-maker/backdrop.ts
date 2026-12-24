/** 背景：漸層、窗邊、散景、條紋、星空、布幕。畫在 2D 畫布上，兩個顏色都可以改。 */
import type { Back } from './model';
import { dice, TAU } from './mold';

const hexA = (hex: string, a: number) =>
  `${hex}${Math.round(Math.min(1, Math.max(0, a)) * 255)
    .toString(16)
    .padStart(2, '0')}`;
export function backdropCanvas(
  v: { back: Back; back1: string; back2: string },
  aspect: number,
): HTMLCanvasElement {
  const long = 1280;
  const w = Math.max(2, Math.round(aspect >= 1 ? long : long * aspect));
  const h = Math.max(2, Math.round(aspect >= 1 ? long / aspect : long));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const u = Math.min(w, h);
  const r = dice(`back-${v.back}`);
  const wash = ctx.createRadialGradient(
    w / 2,
    h * 0.42,
    0,
    w / 2,
    h * 0.45,
    Math.hypot(w, h) * 0.62,
  );
  wash.addColorStop(0, v.back1);
  wash.addColorStop(1, v.back2);
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, w, h);
  if (v.back === 'window') {
    ctx.save();
    ctx.filter = `blur(${u * 0.012}px)`;
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.7);
    sky.addColorStop(0, '#ffffff');
    sky.addColorStop(1, v.back1);
    const [x, y, ww, hh] = [w * 0.08, -h * 0.05, w * 0.84, h * 0.66];
    ctx.fillStyle = v.back2;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = sky;
    ctx.fillRect(x, y, ww, hh);
    for (let i = 0; i < 34; i++) {
      ctx.fillStyle = `hsla(${r.range(82, 128)} 34% ${r.range(48, 74)}% / ${r.range(0.12, 0.42)})`;
      ctx.beginPath();
      ctx.arc(x + r.next() * ww, y + hh * r.range(0.35, 1.02), u * r.range(0.03, 0.11), 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = v.back2;
    ctx.fillRect(0, y + hh, w, h);
    for (const k of [0, 1 / 3, 2 / 3, 1]) ctx.fillRect(x + ww * k - u * 0.012, y, u * 0.024, hh);
    ctx.fillRect(x, y + hh * 0.52, ww, u * 0.022);
    ctx.restore();
    const low = ctx.createLinearGradient(0, h * 0.58, 0, h);
    low.addColorStop(0, 'rgba(0,0,0,0)');
    low.addColorStop(0.22, 'rgba(0,0,0,.14)');
    low.addColorStop(0.6, 'rgba(0,0,0,0)');
    ctx.fillStyle = low;
    ctx.fillRect(0, h * 0.58, w, h);
  } else if (v.back === 'bokeh') {
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i++) {
      const [x, y, k] = [r.next() * w, r.next() ** 1.3 * h * 0.9, u * r.range(0.018, 0.085)];
      const c = r.next() > 0.45 ? v.back1 : '#ffd9a0';
      const a = r.range(0.06, 0.26);
      const g = ctx.createRadialGradient(x, y, 0, x, y, k);
      g.addColorStop(0, hexA(c, a * 0.7));
      g.addColorStop(0.86, hexA(c, a));
      g.addColorStop(1, hexA(c, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, k, 0, TAU);
      ctx.fill();
    }
  } else if (v.back === 'stripes') {
    ctx.fillStyle = v.back1;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = v.back2;
    const n = Math.max(6, Math.round((w / u) * 9)) * 2;
    for (let i = 0; i < n; i += 2) ctx.fillRect((i / n) * w, 0, w / n, h);
  } else if (v.back === 'stars') {
    for (let i = 0; i < 190; i++) {
      const k = u * r.range(0.0008, 0.0034) * (r.next() > 0.93 ? 2 : 1);
      const [x, y] = [r.next() * w, r.next() * h];
      ctx.fillStyle = `rgba(255,255,255,${r.range(0.25, 0.95)})`;
      ctx.beginPath();
      ctx.arc(x, y, k, 0, TAU);
      ctx.fill();
      if (k > u * 0.0042) {
        ctx.fillRect(x - k * 5, y - k * 0.13, k * 10, k * 0.26);
        ctx.fillRect(x - k * 0.13, y - k * 5, k * 0.26, k * 10);
      }
    }
  } else if (v.back === 'curtain') {
    const n = Math.round((w / u) * 13);
    for (let i = 0; i < n; i++) {
      const g = ctx.createLinearGradient((i / n) * w, 0, ((i + 1) / n) * w, 0);
      g.addColorStop(0, hexA(v.back2, 0.95));
      g.addColorStop(0.42, hexA(v.back1, 0.85));
      g.addColorStop(0.62, hexA(v.back1, 0.5));
      g.addColorStop(1, hexA(v.back2, 1));
      ctx.fillStyle = g;
      ctx.fillRect((i / n) * w, 0, w / n + 1, h);
    }
    const g = ctx.createRadialGradient(
      w / 2,
      h * 0.4,
      u * 0.1,
      w / 2,
      h * 0.5,
      Math.hypot(w, h) * 0.6,
    );
    g.addColorStop(0, 'rgba(255,255,255,.1)');
    g.addColorStop(1, 'rgba(0,0,0,.6)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  return canvas;
}
