/**
 * 背景會動的部分：給時間就畫出那一刻，同樣的時間一定畫出同樣的樣子（預覽、動圖、收信的網頁共用）。
 * 座標是背景圖的座標（1600 × 1000）。
 */

export type Fx =
  /** 飄的東西：雪、花瓣、灰、火星、泡泡（vy 是負的就往上） */
  | {
      k: 'fall';
      n: number;
      size: readonly [number, number];
      vy: number;
      vx: number;
      sway: number;
      color: string;
      shape: 'dot' | 'petal' | 'ring' | 'ember';
      area?: readonly [x: number, y: number, w: number, h: number];
    }
  /** 一明一滅的光 */
  | {
      k: 'glow';
      at: readonly (readonly [x: number, y: number, r: number])[];
      color: string;
      speed: number;
      low: number;
    }
  | { k: 'fly'; n: number; area: readonly [number, number, number, number]; color: string }
  | { k: 'meteor'; every: number; area: readonly [number, number, number, number]; color: string }
  | { k: 'beam'; x: number; y: number; len: number; color: string; speed: number }
  | {
      k: 'rain';
      n: number;
      lean: number;
      len: number;
      color: string;
      /** 只下在這幾塊裡（窗玻璃） */
      panes?: readonly (readonly [number, number, number, number])[];
    }
  | {
      k: 'drops';
      n: number;
      area: readonly [number, number, number, number];
      color: string;
      panes?: readonly (readonly [number, number, number, number])[];
    }
  | {
      k: 'walk';
      path: readonly (readonly [number, number])[];
      at: readonly number[];
      seconds: number;
      size: number;
      colors: readonly string[];
      rope: string;
    }
  | { k: 'mist'; y: number; h: number; color: string; speed: number }
  | { k: 'glint'; area: readonly [number, number, number, number]; n: number; color: string }
  | { k: 'fire'; x: number; y: number; w: number; h: number }
  | { k: 'curtain'; y: number; h: number; colors: readonly string[] };

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** 自給自足：收信的網頁用 `toString()` 放進 HTML，不可以用到函式外面的東西 */
export function letterFx(list: readonly Fx[], W: number, H: number): (ctx: Ctx, t: number) => void {
  const hash = (i: number, s: number) => {
    const v = Math.sin(i * 127.1 + s * 311.7 + 74.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const mod = (a: number, b: number) => ((a % b) + b) % b;
  const TAU = Math.PI * 2;
  /** 極光分成幾條 */
  const COLS = 180;
  const inside = (ctx: Ctx, panes?: readonly (readonly [number, number, number, number])[]) => {
    if (!panes) return;
    ctx.beginPath();
    for (const [x, y, w, h] of panes) ctx.rect(x, y, w, h);
    ctx.clip();
  };
  const glow = (ctx: Ctx, x: number, y: number, r: number, color: string, a: number) => {
    if (a <= 0.004 || r <= 0) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(0.25, `${color}88`);
    g.addColorStop(1, `${color}00`);
    ctx.globalAlpha = Math.min(1, a);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const one = (ctx: Ctx, f: Fx, t: number, s: number) => {
    switch (f.k) {
      case 'fall': {
        const [ax, ay, aw, ah] = f.area ?? [0, 0, W, H];
        for (let i = 0; i < f.n; i++) {
          const d = hash(i, s);
          const near = 0.45 + d * 0.55;
          const r = f.size[0] + (f.size[1] - f.size[0]) * d ** 2;
          const y = ay - 30 + mod(hash(i, s + 1) * (ah + 60) + t * f.vy * near, ah + 60);
          const x =
            ax -
            30 +
            mod(
              hash(i, s + 2) * (aw + 60) +
                t * f.vx * near +
                Math.sin(t * (0.5 + hash(i, s + 3)) + i) * f.sway,
              aw + 60,
            );
          const edge = f.area ? Math.sin((Math.min(1, Math.max(0, (y - ay) / ah)) * TAU) / 2) : 1;
          ctx.globalAlpha = (0.35 + near * 0.6) * edge;
          if (f.shape === 'petal') {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(t * (0.6 + hash(i, s + 4)) + i);
            ctx.scale(1, 0.35 + Math.abs(Math.sin(t * 1.3 + i)) * 0.6);
            ctx.fillStyle = f.color;
            ctx.beginPath();
            ctx.moveTo(0, -r);
            ctx.quadraticCurveTo(r * 1.1, -r * 0.4, 0, r);
            ctx.quadraticCurveTo(-r * 1.1, -r * 0.4, 0, -r);
            ctx.fill();
            ctx.restore();
          } else if (f.shape === 'ring') {
            ctx.strokeStyle = f.color;
            ctx.lineWidth = Math.max(1, r * 0.14);
            ctx.beginPath();
            ctx.arc(x, y, r, 0, TAU);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(x, y, r * 0.62, 3.5, 4.5);
            ctx.stroke();
          } else {
            if (f.shape === 'ember') {
              const a = edge * (0.5 + 0.5 * Math.sin(t * 9 + i * 3));
              glow(ctx, x, y, r * 4.5, f.color, a * 0.6);
              ctx.globalAlpha = edge * 0.95;
            }
            ctx.fillStyle = f.color;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, TAU);
            ctx.fill();
          }
        }
        break;
      }
      case 'glow':
        f.at.forEach(([x, y, r], i) => {
          const a =
            0.5 + 0.5 * Math.sin(t * f.speed * (0.7 + hash(i, s) * 0.7) + hash(i, s + 1) * 9);
          glow(ctx, x, y, r * (0.86 + a * 0.2), f.color, f.low + (1 - f.low) * a);
        });
        break;
      case 'fly': {
        const [x0, y0, w, h] = f.area;
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < f.n; i++) {
          const q = 0.2 + hash(i, s) * 0.35;
          const x = x0 + hash(i, s + 1) * w + Math.sin(t * q + i) * 60 + Math.sin(t * q * 2.3) * 20;
          const y = y0 + hash(i, s + 2) * h + Math.cos(t * q * 1.3 + i * 2) * 42;
          const a = Math.max(0, Math.sin(t * (0.7 + hash(i, s + 3)) + i * 1.7)) ** 1.6;
          const r = 14 + hash(i, s + 4) * 22;
          glow(ctx, x, y, r, f.color, a);
          ctx.globalAlpha = a;
          ctx.fillStyle = '#fffbe0';
          ctx.beginPath();
          ctx.arc(x, y, r * 0.11, 0, TAU);
          ctx.fill();
        }
        break;
      }
      case 'meteor': {
        const [x0, y0, w, h] = f.area;
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 3; i++) {
          const local = t / f.every + i / 3 + 0.21;
          const n = Math.floor(local);
          const u = (local - n) * 3.2;
          if (u > 1) continue;
          const len = 240 + hash(n, s + i) * 190;
          const x = x0 + hash(n, s + i + 5) * w + u * len * 1.5;
          const y = y0 + hash(n, s + i + 9) * h + u * len * 0.62;
          const a = Math.sin(u * Math.PI);
          const g = ctx.createLinearGradient(x, y, x - len, y - len * 0.41);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.12, f.color);
          g.addColorStop(1, `${f.color}00`);
          ctx.globalAlpha = a;
          ctx.strokeStyle = g;
          ctx.lineWidth = 3.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - len, y - len * 0.41);
          ctx.stroke();
          glow(ctx, x, y, 22, f.color, a);
        }
        break;
      }
      case 'beam': {
        ctx.globalCompositeOperation = 'lighter';
        const a = t * f.speed;
        for (const side of [0, Math.PI]) {
          /* 水平轉的燈：往外看時長、往自己照過來時短而亮 */
          const c = Math.cos(a + side);
          const face = Math.sin(a + side);
          const x = f.x + c * f.len;
          const wide = 34 + Math.abs(c) * 130;
          const g = ctx.createLinearGradient(f.x, f.y, x, f.y);
          g.addColorStop(0, `${f.color}d0`);
          g.addColorStop(1, `${f.color}00`);
          ctx.globalAlpha = 0.3 + 0.45 * Math.abs(c);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(f.x, f.y - 7);
          ctx.lineTo(x, f.y - wide - 20);
          ctx.lineTo(x, f.y + wide);
          ctx.lineTo(f.x, f.y + 7);
          ctx.fill();
          if (face > 0) glow(ctx, f.x, f.y, 60 + face ** 5 * 170, f.color, 0.35 + face ** 5 * 0.65);
        }
        break;
      }
      case 'rain': {
        inside(ctx, f.panes);
        ctx.strokeStyle = f.color;
        ctx.lineWidth = 1.6;
        for (let i = 0; i < f.n; i++) {
          const q = 0.6 + hash(i, s) * 0.4;
          const y = mod(hash(i, s + 1) * (H + 200) + t * 1500 * q, H + 200) - 100;
          const x = mod(hash(i, s + 2) * (W + 300) + y * f.lean, W + 300) - 150;
          ctx.globalAlpha = q * 0.5;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - f.len * f.lean, y - f.len);
          ctx.stroke();
        }
        break;
      }
      case 'drops': {
        inside(ctx, f.panes);
        const [x0, y0, w, h] = f.area;
        for (let i = 0; i < f.n; i++) {
          const speed = 0.02 + hash(i, s) ** 3 * 0.14;
          const p = mod(hash(i, s + 1) + t * speed, 1);
          /* 停一下、滑一段 */
          const step = Math.floor(p * 6);
          const e = p * 6 - step;
          const y = y0 + ((step + e ** 4) / 6) * h;
          const x = x0 + hash(i, s + 2) * w + Math.sin(step * 2.2 + i) * 9;
          const r = 2.4 + hash(i, s + 3) * 5;
          ctx.globalAlpha = 0.22;
          ctx.strokeStyle = f.color;
          ctx.lineWidth = r * 0.7;
          ctx.beginPath();
          ctx.moveTo(x, Math.max(y0, y - 34 - r * 13 * e));
          ctx.lineTo(x, y);
          ctx.stroke();
          ctx.globalAlpha = 0.62;
          ctx.fillStyle = f.color;
          ctx.beginPath();
          ctx.ellipse(x, y, r * 0.8, r * 1.15, 0, 0, TAU);
          ctx.fill();
          ctx.globalAlpha = 0.9;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(x - r * 0.25, y - r * 0.4, r * 0.24, 0, TAU);
          ctx.fill();
        }
        break;
      }
      case 'walk': {
        const n = f.path.length - 1;
        const at = (u: number) => {
          const v = Math.min(0.9999, Math.max(0, u)) * n;
          const i = Math.floor(v);
          const [a, b] = [f.path[i]!, f.path[i + 1]!];
          const q = v - i;
          return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q] as const;
        };
        const go = mod(t / f.seconds, 1) * 1.3 - 0.15;
        const who = f.at.map((o, i) => {
          const u = go - o;
          const [x, y] = at(u);
          const swing = Math.sin(t * 4.2 + i * 1.6);
          return { x, y: y - Math.abs(swing) * f.size * 0.03, swing, show: u > 0 && u < 1 };
        });
        ctx.globalAlpha = 1;
        ctx.strokeStyle = f.rope;
        ctx.lineWidth = f.size * 0.035;
        ctx.beginPath();
        who.forEach((p, i) => {
          const q = who[i + 1];
          if (!q || !p.show || !q.show) return;
          ctx.moveTo(p.x, p.y - f.size * 0.5);
          ctx.quadraticCurveTo(
            (p.x + q.x) / 2,
            (p.y + q.y) / 2 - f.size * 0.2,
            q.x,
            q.y - f.size * 0.5,
          );
        });
        ctx.stroke();
        who.forEach((p, i) => {
          if (!p.show) return;
          const z = f.size;
          const c = f.colors[i % f.colors.length]!;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.lineCap = 'round';
          ctx.strokeStyle = '#27304a';
          ctx.lineWidth = z * 0.1;
          ctx.beginPath();
          ctx.moveTo(0, -z * 0.36);
          ctx.lineTo(p.swing * z * 0.16, 0);
          ctx.moveTo(0, -z * 0.36);
          ctx.lineTo(-p.swing * z * 0.16, 0);
          ctx.stroke();
          ctx.lineWidth = z * 0.035;
          ctx.beginPath();
          ctx.moveTo(z * 0.12, -z * 0.55);
          ctx.lineTo(z * 0.3 + p.swing * z * 0.05, 0);
          ctx.stroke();
          ctx.fillStyle = '#5b3d2c';
          ctx.beginPath();
          ctx.roundRect(-z * 0.27, -z * 0.8, z * 0.2, z * 0.38, z * 0.06);
          ctx.fill();
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.roundRect(-z * 0.13, -z * 0.8, z * 0.27, z * 0.5, z * 0.1);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(z * 0.02, -z * 0.92, z * 0.13, 0, TAU);
          ctx.fill();
          ctx.fillStyle = '#f1d3b8';
          ctx.beginPath();
          ctx.arc(z * 0.07, -z * 0.91, z * 0.075, 0, TAU);
          ctx.fill();
          ctx.restore();
        });
        break;
      }
      case 'mist':
        for (let i = 0; i < 6; i++) {
          const w = 640 + hash(i, s) * 520;
          const x =
            mod(hash(i, s + 1) * (W + w * 2) + t * f.speed * (0.6 + hash(i, s + 2)), W + w * 2) - w;
          const y = f.y + hash(i, s + 3) * f.h;
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(1, 0.2);
          glow(ctx, 0, 0, w / 2, f.color, 0.42);
          ctx.restore();
        }
        break;
      case 'glint': {
        const [x0, y0, w, h] = f.area;
        ctx.fillStyle = f.color;
        for (let i = 0; i < f.n; i++) {
          const d = hash(i, s) ** 1.4;
          const a = Math.max(0, Math.sin(t * (0.8 + hash(i, s + 1)) + i * 2.1));
          const len = (10 + d * 90) * (0.5 + hash(i, s + 2));
          ctx.globalAlpha = a * 0.55;
          ctx.fillRect(
            x0 + hash(i, s + 3) * w + Math.sin(t * 0.5 + i) * 8 - len / 2,
            y0 + d * h,
            len,
            1.2 + d * 3,
          );
        }
        break;
      }
      case 'fire': {
        const lick = (n: number, k: number, color: string, wide: number) => {
          ctx.fillStyle = color;
          for (let i = 0; i < n; i++) {
            const u = (i + 0.5) / n;
            const x = f.x + (u - 0.5) * f.w * wide;
            const mid = 1 - Math.abs(u - 0.5) * 1.5;
            const h =
              f.h *
              k *
              mid *
              (0.72 + 0.2 * Math.sin(t * 7 + i * 2.4) + 0.13 * Math.sin(t * 12.7 + i));
            const b = (f.w * wide * 0.78) / n;
            const lean = Math.sin(t * 5 + i * 1.7) * b * 0.45;
            ctx.beginPath();
            ctx.moveTo(x - b, f.y);
            ctx.bezierCurveTo(
              x - b * 1.25,
              f.y - h * 0.5,
              x - b * 0.1 + lean,
              f.y - h * 0.55,
              x + lean,
              f.y - h,
            );
            ctx.bezierCurveTo(
              x + b * 0.4 + lean,
              f.y - h * 0.5,
              x + b * 1.25,
              f.y - h * 0.45,
              x + b,
              f.y,
            );
            ctx.fill();
          }
        };
        ctx.globalAlpha = 0.95;
        lick(5, 1, '#d8451a', 1);
        lick(4, 0.74, '#f58a1f', 0.84);
        lick(3, 0.48, '#ffd45a', 0.62);
        ctx.globalCompositeOperation = 'lighter';
        const a = 0.42 + 0.08 * Math.sin(t * 9) + 0.06 * Math.sin(t * 23.1);
        glow(ctx, f.x, f.y - f.h * 0.4, f.w * 2.6, '#ff8a30', a);
        break;
      }
      case 'curtain':
        ctx.globalCompositeOperation = 'lighter';
        f.colors.forEach((c, j) => {
          const top = f.y + j * f.h * 0.16;
          for (let i = 0; i < COLS; i++) {
            const u = i / (COLS - 1);
            const x = Math.round(u * W);
            const w1 = Math.sin(u * 5.2 + t * 0.22 + j * 1.9) + Math.sin(u * 11 - t * 0.31 + j);
            const y = top + w1 * f.h * 0.16;
            const h = f.h * (0.62 + 0.3 * Math.sin(u * 17 + t * 0.7 + j * 2.3));
            const a = 0.24 + 0.2 * (0.5 + 0.5 * Math.sin(u * 23 - t * 0.9 + j * 4));
            const g = ctx.createLinearGradient(0, y, 0, y + h);
            g.addColorStop(0, `${c}00`);
            g.addColorStop(0.72, c);
            g.addColorStop(1, `${c}00`);
            ctx.globalAlpha = a;
            ctx.fillStyle = g;
            ctx.fillRect(x, y, Math.round((i + 1) * (W / (COLS - 1))) - x, h);
          }
        });
        break;
    }
  };
  return (ctx, t) => {
    list.forEach((f, i) => {
      ctx.save();
      one(ctx, f, t, i * 17 + 3);
      ctx.restore();
    });
  };
}
