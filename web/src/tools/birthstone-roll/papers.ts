/**
 * 底下的紙：全部用畫布畫。花樣集中在四周，中間留給寶石。
 * 每一種給兩個顏色（紙、圖案），圖案濃淡可以調；紙的纖維由著色器加。
 */
import { createRandom } from '@/core/timeline';

type C = CanvasRenderingContext2D;
interface Pen {
  c: C;
  w: number;
  h: number;
  /** 短邊 */
  s: number;
  color: string;
  ink: string;
  rnd: ReturnType<typeof createRandom>;
}
export interface PaperDef {
  id: string;
  name: string;
  group: '素色與紙感' | '花草與季節' | '天空與占卜' | '文具與圖紙' | '花紋' | '華麗';
  color: string;
  ink: string;
  draw: (p: Pen) => void;
}
const TAU = Math.PI * 2;
const rgba = (hex: string, a: number) => {
  const n = Number.parseInt(hex.slice(1, 7), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const blob = ({ c }: Pen, x: number, y: number, r: number, color: string, a: number) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, a));
  g.addColorStop(0.55, rgba(color, a * 0.5));
  g.addColorStop(1, rgba(color, 0));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
};
const ring = (c: C, x: number, y: number, r: number) => {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
};
const star = (c: C, x: number, y: number, r: number, n = 4, inner = 0.18, turn = 0) => {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = turn + (i / (n * 2)) * TAU - Math.PI / 2;
    const k = i % 2 ? r * inner : r;
    c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  c.closePath();
};
const poly = (c: C, x: number, y: number, r: number, n: number, turn = 0) => {
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * TAU - Math.PI / 2;
    c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  c.closePath();
};
/** 靠邊的位置：離中間越遠越容易出現 */
const edgy = ({ w, h, s, rnd }: Pen, clear = 0.36): [number, number] => {
  for (let i = 0; i < 40; i++) {
    const [x, y] = [rnd.range(-0.02, 1.02) * w, rnd.range(-0.02, 1.02) * h];
    if (Math.hypot((x - w / 2) / Math.max(1, w / s), (y - h / 2) / Math.max(1, h / s)) > clear * s)
      return [x, y];
  }
  return [0, 0];
};
/** 四個角各畫一次：原點在角上，往裡面是正的 */
const corners = ({ c, w, h }: Pen, draw: (i: number) => void) => {
  for (const [i, [x, y, a, b]] of (
    [
      [0, 0, 1, 1],
      [w, 0, -1, 1],
      [0, h, 1, -1],
      [w, h, -1, -1],
    ] as const
  ).entries()) {
    c.save();
    c.translate(x, y);
    c.scale(a, b);
    draw(i);
    c.restore();
  }
};
/** 一片葉子、花瓣：從原點往上長 */
const leaf = (c: C, len: number, wide: number, tip = 0) => {
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(-wide, -len * 0.35, -wide * 0.7, -len * 0.8, tip, -len);
  c.bezierCurveTo(wide * 0.7, -len * 0.8, wide, -len * 0.35, 0, 0);
};
const flower = (p: Pen, x: number, y: number, r: number, n: number, notch: boolean, a: number) => {
  const { c, ink, rnd } = p;
  c.save();
  c.translate(x, y);
  c.rotate(rnd.range(0, TAU));
  const squash = rnd.range(0.62, 1);
  c.scale(1, squash);
  for (let i = 0; i < n; i++) {
    c.save();
    c.rotate((i / n) * TAU);
    const g = c.createLinearGradient(0, 0, 0, -r);
    g.addColorStop(0, rgba(ink, a));
    g.addColorStop(1, rgba(ink, a * 0.42));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-r * 0.62, -r * 0.3, -r * 0.5, -r * 0.95, notch ? -r * 0.12 : 0, -r);
    if (notch) c.lineTo(0, -r * 0.84);
    c.bezierCurveTo(notch ? r * 0.12 : 0, -r, r * 0.62, -r * 0.9, 0, 0);
    c.fill();
    c.restore();
  }
  c.fillStyle = rgba(ink, Math.min(1, a * 1.6));
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * TAU;
    ring(c, Math.cos(t) * r * 0.2, Math.sin(t) * r * 0.2, r * 0.04);
    c.fill();
  }
  c.restore();
};
const tiles = (
  { w, h }: Pen,
  dx: number,
  dy: number,
  draw: (x: number, y: number, i: number, j: number) => void,
) => {
  const [nx, ny] = [Math.ceil(w / dx) + 2, Math.ceil(h / dy) + 2];
  const [ox, oy] = [(w - (nx - 1) * dx) / 2, (h - (ny - 1) * dy) / 2];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) draw(ox + i * dx, oy + j * dy, i, j);
};
/** 平滑的起伏，給等高線、大理石用 */
const field = (rnd: Pen['rnd']) => {
  const waves = Array.from({ length: 7 }, (_, i) => {
    const f = 1.1 + i * 0.75;
    const a = rnd.range(0, TAU);
    return [Math.cos(a) * f, Math.sin(a) * f, rnd.range(0, TAU), 1 / (1 + i * 0.7)] as const;
  });
  return (x: number, y: number) =>
    waves.reduce((n, [a, b, c, k]) => n + Math.sin(x * a * 3 + y * b * 3 + c) * k, 0) / 3;
};
/** 描出 field＝level 的線 */
const contours = (p: Pen, f: (x: number, y: number) => number, levels: number[], cell: number) => {
  const { c, w, h, s } = p;
  const [nx, ny] = [Math.ceil(w / cell), Math.ceil(h / cell)];
  const v = new Float32Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) v[j * (nx + 1) + i] = f((i * cell) / s, (j * cell) / s);
  for (const [n, level] of levels.entries()) {
    c.lineWidth = (n % 5 === 0 ? 2.4 : 1.2) * (s / 1000);
    c.beginPath();
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const k = j * (nx + 1) + i;
        const q = [v[k], v[k + 1], v[k + nx + 2], v[k + nx + 1]] as [
          number,
          number,
          number,
          number,
        ];
        const at: [number, number][] = [];
        const corner = [
          [i, j],
          [i + 1, j],
          [i + 1, j + 1],
          [i, j + 1],
        ] as const;
        for (let e = 0; e < 4; e++) {
          const [a, b] = [q[e] as number, q[(e + 1) % 4] as number];
          if (a > level !== b > level) {
            const t = (level - a) / (b - a);
            const [A, B] = [corner[e], corner[(e + 1) % 4]] as [
              readonly [number, number],
              readonly [number, number],
            ];
            at.push([(A[0] + (B[0] - A[0]) * t) * cell, (A[1] + (B[1] - A[1]) * t) * cell]);
          }
        }
        for (let e = 0; e + 1 < at.length; e += 2) {
          c.moveTo(...(at[e] as [number, number]));
          c.lineTo(...(at[e + 1] as [number, number]));
        }
      }
    c.stroke();
  }
};
const frame = ({ c, w, h }: Pen, m: number, cut = 0) => {
  c.beginPath();
  c.moveTo(m + cut, m);
  c.lineTo(w - m - cut, m);
  c.quadraticCurveTo(w - m - cut, m + cut, w - m, m + cut);
  c.lineTo(w - m, h - m - cut);
  c.quadraticCurveTo(w - m - cut, h - m - cut, w - m - cut, h - m);
  c.lineTo(m + cut, h - m);
  c.quadraticCurveTo(m + cut, h - m - cut, m, h - m - cut);
  c.lineTo(m, m + cut);
  c.quadraticCurveTo(m + cut, m + cut, m + cut, m);
  c.closePath();
};
const moon = (c: C, x: number, y: number, r: number, k: number) => {
  /* k：0 新月、0.5 上弦、1 滿月、1.5 下弦 */
  const right = k <= 1;
  const v = Math.cos((right ? k : 2 - k) * Math.PI);
  c.beginPath();
  c.arc(x, y, r, -Math.PI / 2, Math.PI / 2, !right);
  c.ellipse(x, y, Math.abs(v) * r, r, 0, Math.PI / 2, -Math.PI / 2, right ? v > 0 : v < 0);
  c.closePath();
};
const paperDef = (
  id: string,
  name: string,
  group: PaperDef['group'],
  color: string,
  ink: string,
  draw: PaperDef['draw'],
): PaperDef => ({ id, name, group, color, ink, draw });

export const PAPERS: readonly PaperDef[] = [
  paperDef('plain', '素紙', '素色與紙感', '#f3eee4', '#d8cbb4', (p) => {
    blob(p, p.w * 0.25, p.h * 0.2, p.s * 0.9, '#ffffff', 0.35);
    blob(p, p.w * 0.9, p.h * 0.95, p.s * 0.9, p.ink, 0.22);
  }),
  paperDef('wash', '水彩暈染', '素色與紙感', '#faf6f0', '#e8b7c8', (p) => {
    const { rnd, ink, w, h, s } = p;
    const list = [ink, '#b9cdee', '#f3dcae', '#c9e2d4', ink];
    for (let i = 0; i < 26; i++) {
      const [x, y] = edgy(p, 0.3);
      blob(
        p,
        x,
        y,
        s * rnd.range(0.16, 0.5),
        list[i % list.length] as string,
        rnd.range(0.12, 0.34),
      );
    }
    blob(p, w / 2, h / 2, s * 0.55, '#ffffff', 0.4);
  }),
  paperDef('dawn', '漸層霞光', '素色與紙感', '#fdeee6', '#a9b8e6', ({ c, w, h, color, ink }) => {
    const g = c.createLinearGradient(0, 0, w * 0.6, h);
    g.addColorStop(0, rgba(ink, 0.85));
    g.addColorStop(0.45, rgba(color, 0));
    g.addColorStop(1, rgba('#f7b8a4', 0.7));
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }),
  paperDef('kraft', '牛皮紙', '素色與紙感', '#c8a57a', '#7c5836', ({ c, w, h, s, ink, rnd }) => {
    for (let i = 0; i < 1500; i++) {
      const [x, y, a] = [rnd.range(0, w), rnd.range(0, h), rnd.range(0, TAU)];
      const l = rnd.range(0.003, 0.016) * s;
      c.strokeStyle = rnd.next() < 0.5 ? rgba(ink, 0.28) : 'rgba(255,240,214,.3)';
      c.lineWidth = rnd.range(0.6, 1.8) * (s / 1000);
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(
        x + l * Math.cos(a + 0.7),
        y + l * Math.sin(a + 0.7),
        x + l * 1.6 * Math.cos(a),
        y + l * 1.6 * Math.sin(a),
      );
      c.stroke();
    }
  }),
  paperDef('parchment', '羊皮紙', '素色與紙感', '#ead6ae', '#8a5a24', (p) => {
    const { c, w, h, s, ink, rnd } = p;
    for (let i = 0; i < 60; i++)
      blob(
        p,
        rnd.range(0, w),
        rnd.range(0, h),
        s * rnd.range(0.04, 0.3),
        ink,
        rnd.range(0.03, 0.09),
      );
    for (let i = 0; i < 90; i++) {
      const t = rnd.range(0, 1);
      const [x, y] = [
        [t * w, 0],
        [t * w, h],
        [0, t * h],
        [w, t * h],
      ][i % 4] as [number, number];
      blob(p, x, y, s * rnd.range(0.05, 0.17), ink, rnd.range(0.12, 0.32));
    }
    c.fillStyle = rgba(ink, 0.35);
    for (let i = 0; i < 80; i++) {
      ring(c, rnd.range(0, w), rnd.range(0, h), (rnd.range(0.4, 2.2) * s) / 1000);
      c.fill();
    }
  }),
  paperDef('marble', '大理石', '素色與紙感', '#f4f2ef', '#8f8a90', (p) => {
    const { c, w, h, ink, rnd, s } = p;
    for (let i = 0; i < 14; i++)
      blob(p, rnd.range(0, w), rnd.range(0, h), s * rnd.range(0.2, 0.5), ink, 0.13);
    /* 一條主脈一路抖著走，沿路分出細的 */
    const vein = (x: number, y: number, a: number, size: number, left: number) => {
      const at: [number, number][] = [[x, y]];
      let [px, py, q] = [x, y, a];
      for (let i = 0; i < left; i++) {
        q += rnd.range(-0.5, 0.5) + (a - q) * 0.25;
        const l = s * rnd.range(0.012, 0.04);
        px += Math.cos(q) * l;
        py += Math.sin(q) * l;
        at.push([px, py]);
        if (size > 0.9 && rnd.next() < 0.07)
          vein(
            px,
            py,
            q + rnd.range(0.4, 1) * (rnd.next() < 0.5 ? -1 : 1),
            size * 0.45,
            Math.round(left * 0.5),
          );
      }
      for (const [k, o, soft] of [
        [14, 0.13, 9],
        [3.4, 0.2, 2.4],
        [0.8, 0.42, 0.4],
      ] as const) {
        c.save();
        if (soft) c.filter = `blur(${(soft * s) / 1000}px)`;
        c.strokeStyle = rgba(ink, o);
        c.lineWidth = (k * size * s) / 1000;
        c.beginPath();
        for (const v of at) c.lineTo(...v);
        c.stroke();
        c.restore();
      }
    };
    const lean = rnd.range(0.55, 0.95);
    for (let i = 0; i < 3; i++)
      vein(
        w * (i * 0.42 - 0.2 + rnd.range(-0.06, 0.06)),
        -h * 0.02,
        lean + rnd.range(-0.1, 0.1),
        rnd.range(0.95, 1.7),
        90,
      );
  }),
  paperDef('velvet', '黑絲絨', '素色與紙感', '#17131d', '#4b3b63', (p) => {
    const { w, h, s, ink } = p;
    blob(p, w * 0.3, h * 0.24, s * 0.95, ink, 0.6);
    blob(p, w * 0.82, h * 0.9, s * 0.7, ink, 0.34);
  }),

  paperDef('petal', '櫻花飄落', '花草與季節', '#fbf1f0', '#ef9db4', (p) => {
    const { c, s, ink, rnd } = p;
    for (let i = 0; i < 13; i++) {
      const [x, y] = edgy(p, 0.42);
      flower(p, x, y, s * rnd.range(0.045, 0.1), 5, true, rnd.range(0.35, 0.75));
    }
    for (let i = 0; i < 46; i++) {
      const [x, y] = edgy(p, 0.3);
      c.save();
      c.translate(x, y);
      c.rotate(rnd.range(0, TAU));
      c.scale(rnd.range(0.4, 1), 1);
      c.fillStyle = rgba(ink, rnd.range(0.25, 0.6));
      const r = s * rnd.range(0.018, 0.034);
      leaf(c, r, r * 0.5);
      c.fill();
      c.restore();
    }
  }),
  paperDef('herb', '押花標本', '花草與季節', '#f5efdf', '#6f8a5a', (p) => {
    const { c, s, ink, rnd } = p;
    corners(p, (i) => {
      for (let k = 0; k < 5; k++) {
        c.save();
        c.translate(s * rnd.range(-0.02, 0.1), s * rnd.range(-0.02, 0.1));
        c.rotate(Math.PI * (0.55 + k * 0.1) + rnd.range(-0.06, 0.06));
        const long = s * rnd.range(0.2, 0.4);
        const bend = rnd.range(-0.12, 0.12) * long;
        c.strokeStyle = rgba(ink, 0.8);
        c.lineWidth = (2.2 * s) / 1000;
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(bend, -long * 0.5, 0, -long);
        c.stroke();
        const n = 9 + ((i + k) % 4) * 2;
        for (let j = 1; j <= n; j++) {
          const t = j / n;
          c.save();
          c.translate(2 * bend * t * (1 - t), -long * t);
          c.rotate((j % 2 ? 1 : -1) * (1 - t * 0.6));
          c.fillStyle = rgba(ink, 0.32 + 0.3 * rnd.next());
          const l = long * 0.24 * (1.1 - t * 0.7);
          leaf(c, l, l * (k % 2 ? 0.2 : 0.36));
          c.fill();
          c.restore();
        }
        c.restore();
      }
    });
    for (let i = 0; i < 7; i++) {
      const [x, y] = edgy(p, 0.46);
      c.save();
      flower({ ...p, ink: '#c98f7a' }, x, y, s * rnd.range(0.026, 0.05), 6, false, 0.62);
      c.restore();
    }
  }),
  paperDef('rose', '玫瑰線描', '花草與季節', '#f8efe9', '#b5706f', (p) => {
    const { c, s, ink, rnd } = p;
    c.lineJoin = 'round';
    for (let i = 0; i < 10; i++) {
      const [x, y] = edgy(p, 0.45);
      const r = s * rnd.range(0.06, 0.11);
      c.save();
      c.translate(x, y);
      c.rotate(rnd.range(0, TAU));
      c.strokeStyle = rgba(ink, 0.8);
      c.lineWidth = (2.4 * s) / 1000;
      for (let k = 0; k < 3; k++) {
        c.save();
        c.rotate((k / 3) * TAU + 0.5);
        c.translate(0, -r * 0.8);
        c.fillStyle = rgba('#8aa07d', 0.42);
        leaf(c, r * 0.95, r * 0.4);
        c.fill();
        c.stroke();
        c.restore();
      }
      for (let k = 5; k > 0; k--) {
        const q = (r * k) / 5;
        c.beginPath();
        for (let a = 0; a <= 40; a++) {
          const t = (a / 40) * TAU;
          const v = q * (1 + 0.09 * Math.sin(t * 5 + k * 2.1));
          c.lineTo(Math.cos(t) * v, Math.sin(t) * v);
        }
        c.closePath();
        c.fillStyle = rgba(k % 2 ? '#e8a9a6' : '#f2c8c2', 0.7);
        c.fill();
        c.stroke();
      }
      c.beginPath();
      for (let a = 0; a < 40; a++)
        c.lineTo(Math.cos(a * 0.35) * a * r * 0.005, Math.sin(a * 0.35) * a * r * 0.005);
      c.stroke();
      c.restore();
    }
  }),
  paperDef('fern', '森林葉影', '花草與季節', '#e4ebdc', '#4f7050', (p) => {
    const { c, s, ink, rnd } = p;
    for (const [n, blur, a] of [
      [16, 9, 0.24],
      [12, 1.2, 0.4],
    ] as const) {
      c.save();
      c.filter = `blur(${(blur * s) / 1000}px)`;
      for (let i = 0; i < n; i++) {
        const [x, y] = edgy(p, 0.46);
        c.save();
        c.translate(x, y);
        c.rotate(rnd.range(0, TAU));
        const long = s * rnd.range(0.2, 0.36);
        c.fillStyle = rgba(ink, a);
        for (let j = 0; j < 15; j++)
          for (const side of [-1, 1]) {
            c.save();
            c.translate(0, (-long * j) / 15);
            c.rotate(side * 1.1);
            const l = long * 0.34 * Math.sin(((j + 2) / 18) * Math.PI);
            leaf(c, l, l * 0.16);
            c.fill();
            c.restore();
          }
        c.restore();
      }
      c.restore();
    }
  }),
  paperDef('maple', '秋葉', '花草與季節', '#f7ead5', '#cf6a32', (p) => {
    const { c, s, ink, rnd } = p;
    const colors = [ink, '#d99a3a', '#a8432b', '#b98a44'];
    for (let i = 0; i < 22; i++) {
      const [x, y] = edgy(p, 0.4);
      const r = s * rnd.range(0.035, 0.085);
      c.save();
      c.translate(x, y);
      c.rotate(rnd.range(0, TAU));
      c.fillStyle = rgba(colors[i % 4] as string, rnd.range(0.4, 0.78));
      c.beginPath();
      for (let k = 0; k <= 10; k++) {
        const a = -2.3 + (k / 10) * 4.6;
        const v = k % 2 ? 0.42 : 1 - Math.abs(k - 5) * 0.09;
        c.lineTo(Math.sin(a) * r * v, -Math.cos(a) * r * v);
      }
      c.closePath();
      c.fill();
      c.lineWidth = r * 0.06;
      c.strokeStyle = c.fillStyle;
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(r * 0.1, r * 0.4, 0, r * 0.75);
      c.stroke();
      c.restore();
    }
  }),
  paperDef('snow', '雪花', '花草與季節', '#dfe9f3', '#ffffff', (p) => {
    const { c, s, ink, rnd } = p;
    for (let i = 0; i < 70; i++)
      blob(p, ...edgy(p, 0.1), s * rnd.range(0.006, 0.03), '#ffffff', 0.8);
    c.lineCap = 'round';
    for (let i = 0; i < 20; i++) {
      const [x, y] = edgy(p, 0.38);
      const r = s * rnd.range(0.03, 0.09);
      const at = [rnd.range(0.3, 0.5), rnd.range(0.62, 0.8)];
      c.save();
      c.translate(x, y);
      c.rotate(rnd.range(0, 1));
      c.strokeStyle = rgba(ink, rnd.range(0.6, 0.95));
      c.lineWidth = Math.max(1, r * 0.055);
      for (let k = 0; k < 6; k++) {
        c.rotate(TAU / 6);
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(0, -r);
        for (const v of at)
          for (const q of [-1, 1]) {
            c.moveTo(0, -r * v);
            c.lineTo(q * r * 0.24, -r * (v + 0.17));
          }
        c.stroke();
      }
      c.restore();
    }
  }),

  paperDef('wave', '金線流星', '天空與占卜', '#f6f0ec', '#c9a35c', (p) => {
    const { c, w, h, s, ink, rnd } = p;
    blob(p, w * 0.1, h * 0.1, s * 0.6, '#f2d2c0', 0.4);
    blob(p, w * 0.95, h * 0.85, s * 0.7, '#cfd3ee', 0.5);
    c.strokeStyle = rgba(ink, 0.75);
    c.lineWidth = (1.6 * s) / 1000;
    for (const [oy, side] of [
      [h * 0.02, 1],
      [h * 0.98, -1],
    ] as const)
      for (let k = 0; k < 8; k++) {
        c.beginPath();
        for (let i = 0; i <= 80; i++) {
          const x = (i / 80) * w;
          const a = side > 0 ? 1 - i / 80 : i / 80;
          const y =
            oy +
            side *
              (s * 0.025 * k +
                s * 0.09 * a +
                Math.sin(i * 0.12 + k * 0.17 + (side > 0 ? 0 : 2)) * s * 0.045 * (0.3 + a));
          if (i) c.lineTo(x, y);
          else c.moveTo(x, y);
        }
        c.stroke();
      }
    c.fillStyle = rgba(ink, 0.9);
    for (let i = 0; i < 16; i++) {
      star(c, ...edgy(p, 0.4), s * rnd.range(0.008, 0.026));
      c.fill();
    }
  }),
  paperDef('chart', '星座圖', '天空與占卜', '#1c2748', '#e8d9a8', (p) => {
    const { c, w, h, s, ink, rnd } = p;
    blob(p, w * 0.5, h * 0.45, s * 0.9, '#3b4f8c', 0.6);
    c.strokeStyle = rgba(ink, 0.38);
    c.lineWidth = (1.4 * s) / 1000;
    for (const r of [0.3, 0.46, 0.475, 0.62, 0.8]) {
      ring(c, w / 2, h / 2, s * r);
      c.stroke();
    }
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * TAU;
      const [r0, r1] = [0.475, i % 6 ? 0.488 : 0.62];
      c.beginPath();
      c.moveTo(w / 2 + Math.cos(a) * s * r0, h / 2 + Math.sin(a) * s * r0);
      c.lineTo(w / 2 + Math.cos(a) * s * r1, h / 2 + Math.sin(a) * s * r1);
      c.stroke();
    }
    for (let i = 0; i < 240; i++) {
      c.fillStyle = rgba('#ffffff', rnd.range(0.2, 0.8));
      ring(c, rnd.range(0, w), rnd.range(0, h), (rnd.range(0.5, 1.9) * s) / 1000);
      c.fill();
    }
    for (let k = 0; k < 9; k++) {
      let [x, y] = edgy(p, 0.44);
      let a = rnd.range(0, TAU);
      c.beginPath();
      const at: [number, number][] = [[x, y]];
      c.moveTo(x, y);
      for (let i = 0; i < 4 + (k % 3); i++) {
        a += rnd.range(-1.1, 1.1);
        const l = s * rnd.range(0.05, 0.11);
        x += Math.cos(a) * l;
        y += Math.sin(a) * l;
        c.lineTo(x, y);
        at.push([x, y]);
      }
      c.strokeStyle = rgba(ink, 0.6);
      c.stroke();
      c.fillStyle = ink;
      for (const [i, [a0, b0]] of at.entries()) {
        star(c, a0, b0, s * (i % 3 ? 0.007 : 0.013), 4, 0.3);
        c.fill();
      }
    }
  }),
  paperDef('moons', '月相', '天空與占卜', '#ece6f2', '#6b5b95', (p) => {
    const { c, w, h, s, ink } = p;
    const wide = w >= h;
    const long = wide ? w : h;
    const n = 9;
    for (const side of [0, 1])
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const u = side ? 1 - 0.09 * (s / (wide ? h : w)) : 0.09 * (s / (wide ? h : w));
        const [x, y] = wide ? [t * w, u * h] : [u * w, t * h];
        const r = Math.min((long / n) * 0.3, s * 0.045) * (1 - Math.abs(t - 0.5) * 0.5);
        c.strokeStyle = rgba(ink, 0.55);
        c.lineWidth = (1.6 * s) / 1000;
        ring(c, x, y, r);
        c.stroke();
        c.fillStyle = rgba(ink, 0.72);
        moon(c, x, y, r, Math.min(1.94, Math.max(0.06, (i / (n - 1)) * 2)));
        c.fill();
      }
    c.strokeStyle = rgba(ink, 0.22);
    ring(c, w / 2, h / 2, s * 0.36);
    c.stroke();
    c.setLineDash([s * 0.004, s * 0.014]);
    ring(c, w / 2, h / 2, s * 0.385);
    c.stroke();
    c.setLineDash([]);
  }),
  paperDef('zodiac', '占星盤', '天空與占卜', '#f1e6cf', '#7a4a2c', (p) => {
    const { c, w, h, s, ink } = p;
    c.translate(w / 2, h / 2);
    c.strokeStyle = rgba(ink, 0.66);
    const line = (r: number, k = 1.6) => {
      c.lineWidth = (k * s) / 1000;
      ring(c, 0, 0, s * r);
      c.stroke();
    };
    line(0.485, 3);
    line(0.472);
    line(0.37);
    line(0.36, 1);
    line(0.61, 1);
    for (let i = 0; i < 360; i += 5) {
      c.save();
      c.rotate((i / 360) * TAU);
      c.beginPath();
      c.moveTo(s * 0.472, 0);
      c.lineTo(s * (i % 30 ? 0.458 : 0.37), 0);
      c.stroke();
      c.restore();
    }
    c.fillStyle = rgba(ink, 0.8);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `${s * 0.058}px "Segoe UI Symbol", "Noto Sans Symbols", "Noto Sans Symbols 2", serif`;
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * TAU;
      c.save();
      c.translate(Math.cos(a) * s * 0.415, Math.sin(a) * s * 0.415);
      c.rotate(a + Math.PI / 2);
      c.fillText(`${String.fromCodePoint(0x2648 + i)}\uFE0E`, 0, 0);
      c.restore();
    }
    for (let i = 0; i < 24; i++) {
      c.save();
      c.rotate((i / 24) * TAU);
      c.beginPath();
      c.moveTo(s * 0.5, 0);
      c.lineTo(s * (i % 2 ? 0.55 : 0.6), s * 0.012);
      c.lineTo(s * (i % 2 ? 0.55 : 0.6), -s * 0.012);
      c.closePath();
      c.fill();
      c.restore();
    }
  }),
  paperDef('circle', '魔法陣', '天空與占卜', '#241a38', '#c9a8ff', (p) => {
    const { c, w, h, s, ink } = p;
    blob(p, w / 2, h / 2, s * 0.7, '#5b3f96', 0.6);
    c.translate(w / 2, h / 2);
    c.strokeStyle = rgba(ink, 0.8);
    c.lineWidth = (2 * s) / 1000;
    c.shadowColor = ink;
    c.shadowBlur = s * 0.012;
    for (const r of [0.47, 0.455, 0.36, 0.2]) {
      ring(c, 0, 0, s * r);
      c.stroke();
    }
    for (const t of [0, Math.PI / 6]) {
      poly(c, 0, 0, s * 0.455, 3, t);
      c.stroke();
      poly(c, 0, 0, s * 0.455, 3, t + Math.PI);
      c.stroke();
    }
    for (let i = 0; i < 36; i++) {
      c.save();
      c.rotate((i / 36) * TAU);
      c.translate(0, -s * 0.408);
      const k = s * 0.013;
      c.beginPath();
      c.moveTo(0, -k * 1.5);
      c.lineTo(0, k * 1.5);
      if (i % 2) c.lineTo(k, k * 0.4);
      if (i % 3) {
        c.moveTo(0, -k * 1.5);
        c.lineTo(i % 4 ? k : -k, -k * 0.5);
      }
      if (i % 5 === 0) {
        c.moveTo(-k, 0);
        c.lineTo(k, 0);
      }
      c.stroke();
      c.restore();
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      ring(c, Math.sin(a) * s * 0.455, -Math.cos(a) * s * 0.455, s * 0.034);
      c.fillStyle = '#2f2150';
      c.fill();
      c.stroke();
      star(c, Math.sin(a) * s * 0.455, -Math.cos(a) * s * 0.455, s * 0.022, 4, 0.3);
      c.stroke();
    }
  }),
  paperDef('night', '夜空', '天空與占卜', '#10142b', '#8fa6ff', (p) => {
    const { c, w, h, s, ink, rnd } = p;
    for (let i = 0; i < 18; i++) {
      const t = i / 18;
      blob(
        p,
        t * w * 1.1,
        h * (0.95 - t * 0.9) + rnd.range(-0.08, 0.08) * s,
        s * rnd.range(0.14, 0.34),
        i % 3 ? ink : '#c58be8',
        0.2,
      );
    }
    for (let i = 0; i < 520; i++) {
      const [x, y] = [rnd.range(0, w), rnd.range(0, h)];
      c.fillStyle = rgba(i % 7 ? '#ffffff' : '#ffe2b0', rnd.range(0.2, 0.95));
      ring(c, x, y, (rnd.next() ** 4 * 2.6 + 0.5) * (s / 1000));
      c.fill();
    }
    c.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 12; i++) {
      star(c, ...edgy(p, 0.36), s * rnd.range(0.008, 0.022), 4, 0.1);
      c.fill();
    }
  }),

  paperDef('letter', '信紙', '文具與圖紙', '#f7f1e6', '#8c9bb5', ({ c, w, h, s, ink }) => {
    c.strokeStyle = rgba(ink, 0.55);
    c.lineWidth = (1.6 * s) / 1000;
    const gap = s * 0.058;
    for (let y = h * 0.5 - Math.floor((h * 0.38) / gap) * gap; y < h * 0.9; y += gap) {
      c.beginPath();
      c.moveTo(w * 0.09, y);
      c.lineTo(w * 0.91, y);
      c.stroke();
    }
    c.strokeStyle = rgba('#c46a5e', 0.5);
    c.beginPath();
    c.moveTo(w * 0.15, 0);
    c.lineTo(w * 0.15, h);
    c.stroke();
  }),
  paperDef('grid', '方格紙', '文具與圖紙', '#f8f7f1', '#8fb3c9', (p) => {
    const { c, w, h, s, ink } = p;
    const d = s / 40;
    for (let k = 0; k < 2; k++) {
      c.strokeStyle = rgba(ink, k ? 0.7 : 0.36);
      c.lineWidth = ((k ? 1.8 : 1) * s) / 1000;
      const step = k ? d * 5 : d;
      c.beginPath();
      for (let x = (w / 2) % step; x < w; x += step) {
        c.moveTo(x, 0);
        c.lineTo(x, h);
      }
      for (let y = (h / 2) % step; y < h; y += step) {
        c.moveTo(0, y);
        c.lineTo(w, y);
      }
      c.stroke();
    }
  }),
  paperDef('dots', '點格筆記', '文具與圖紙', '#fbf8f3', '#a79a8c', (p) => {
    p.c.fillStyle = rgba(p.ink, 0.7);
    tiles(p, p.s / 26, p.s / 26, (x, y) => {
      ring(p.c, x, y, p.s / 620);
      p.c.fill();
    });
  }),
  paperDef('score', '樂譜', '文具與圖紙', '#f6eedd', '#4a3b30', (p) => {
    const { c, w, h, s, ink, rnd } = p;
    const gap = s * 0.013;
    const rows = Math.max(4, Math.round(h / (s * 0.165)));
    for (let r = 0; r < rows; r++) {
      const y = ((r + 0.5) / rows) * h - gap * 2;
      c.strokeStyle = rgba(ink, 0.5);
      c.lineWidth = (1.2 * s) / 1000;
      c.beginPath();
      for (let i = 0; i < 5; i++) {
        c.moveTo(w * 0.05, y + i * gap);
        c.lineTo(w * 0.95, y + i * gap);
      }
      const bars = Math.max(3, Math.round(w / (s * 0.3)));
      for (let i = 0; i <= bars; i++) {
        const x = w * (0.05 + (0.9 * i) / bars);
        c.moveTo(x, y);
        c.lineTo(x, y + gap * 4);
      }
      c.stroke();
      c.fillStyle = rgba(ink, 0.72);
      c.strokeStyle = c.fillStyle;
      c.lineWidth = (2.2 * s) / 1000;
      for (let x = w * 0.09; x < w * 0.93; x += s * rnd.range(0.035, 0.07)) {
        const v = Math.floor(rnd.range(0, 9));
        const ny = y + v * gap * 0.5;
        c.beginPath();
        c.ellipse(x, ny, gap * 0.66, gap * 0.48, -0.35, 0, TAU);
        c.fill();
        const up = v > 3 ? -1 : 1;
        c.beginPath();
        c.moveTo(x - up * gap * 0.58, ny);
        c.lineTo(x - up * gap * 0.58, ny + up * gap * 3.2);
        if (rnd.next() < 0.4)
          c.quadraticCurveTo(
            x - up * gap * 0.4 + gap,
            ny + up * gap * 2.6,
            x - up * gap * 0.58 + gap * 1.1,
            ny + up * gap * 1.8,
          );
        c.stroke();
      }
    }
  }),
  paperDef('blueprint', '藍圖', '文具與圖紙', '#1f4f86', '#dcebfb', (p) => {
    const { c, w, h, s, ink } = p;
    c.strokeStyle = rgba(ink, 0.16);
    c.lineWidth = s / 1000;
    c.beginPath();
    for (let x = (w / 2) % (s / 24); x < w; x += s / 24) {
      c.moveTo(x, 0);
      c.lineTo(x, h);
    }
    for (let y = (h / 2) % (s / 24); y < h; y += s / 24) {
      c.moveTo(0, y);
      c.lineTo(w, y);
    }
    c.stroke();
    /* 一顆明亮式切工的俯視圖，跟角落的側面圖 */
    c.strokeStyle = rgba(ink, 0.72);
    c.lineWidth = (1.7 * s) / 1000;
    c.save();
    c.translate(w / 2, h / 2);
    const R = s * 0.43;
    ring(c, 0, 0, R);
    c.stroke();
    poly(c, 0, 0, R * 0.52, 8, Math.PI / 8);
    c.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const at = (r: number, t: number) => [Math.cos(t) * r, Math.sin(t) * r] as const;
      c.beginPath();
      c.moveTo(...at(R * 0.52, a - TAU / 16));
      c.lineTo(...at(R * 0.76, a));
      c.lineTo(...at(R * 0.52, a + TAU / 16));
      c.moveTo(...at(R, a - TAU / 16));
      c.lineTo(...at(R * 0.76, a));
      c.lineTo(...at(R, a + TAU / 16));
      c.moveTo(...at(R * 0.76, a));
      c.lineTo(...at(R, a));
      c.stroke();
    }
    c.setLineDash([s * 0.012, s * 0.008]);
    c.beginPath();
    c.moveTo(-R * 1.1, 0);
    c.lineTo(R * 1.1, 0);
    c.moveTo(0, -R * 1.1);
    c.lineTo(0, R * 1.1);
    c.stroke();
    c.restore();
    c.save();
    c.translate(w - s * 0.13, h - s * 0.1);
    const k = s * 0.085;
    c.beginPath();
    c.moveTo(-k * 0.55, -k * 0.36);
    c.lineTo(k * 0.55, -k * 0.36);
    c.lineTo(k, 0);
    c.lineTo(0, k * 0.8);
    c.lineTo(-k, 0);
    c.closePath();
    c.moveTo(-k, 0);
    c.lineTo(k, 0);
    c.moveTo(-k * 0.35, 0);
    c.lineTo(0, k * 0.8);
    c.lineTo(k * 0.35, 0);
    c.stroke();
    c.restore();
  }),
  paperDef('topo', '等高線地圖', '文具與圖紙', '#eef0e2', '#7f9a6b', (p) => {
    const f = field(p.rnd);
    p.c.strokeStyle = rgba(p.ink, 0.75);
    contours(
      p,
      (x, y) => f(x * 0.9, y * 0.9),
      Array.from({ length: 18 }, (_, i) => -0.9 + i * 0.1),
      p.s / 110,
    );
  }),
  paperDef('compass', '航海圖', '文具與圖紙', '#ecdfc0', '#5d6f78', (p) => {
    const { c, w, h, s, ink, rnd } = p;
    const f = field(rnd);
    c.strokeStyle = rgba('#9a6b3c', 0.6);
    contours(p, (x, y) => f(x * 0.6, y * 0.6), [0.42, 0.45, 0.48], s / 110);
    const [x, y] = [w * 0.5, h * 0.5];
    c.strokeStyle = rgba(ink, 0.3);
    c.lineWidth = s / 1000;
    c.beginPath();
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * TAU;
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * w, y + Math.sin(a) * w);
    }
    c.stroke();
    c.strokeStyle = rgba(ink, 0.8);
    c.lineWidth = (2 * s) / 1000;
    for (const r of [0.4, 0.385]) {
      ring(c, x, y, s * r);
      c.stroke();
    }
    for (const [n, r, t, a] of [
      [4, 0.33, Math.PI / 4, 0.4],
      [4, 0.44, 0, 0.75],
    ] as const) {
      star(c, x, y, s * r, n, 0.2, t);
      c.fillStyle = rgba('#efe4c8', 1);
      c.fill();
      c.stroke();
      c.fillStyle = rgba(ink, a);
      for (let i = 0; i < n; i++) {
        const q = t + (i / n) * TAU - Math.PI / 2;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(q) * s * r, y + Math.sin(q) * s * r);
        const b = q + TAU / n / 2;
        c.lineTo(x + Math.cos(b) * s * r * 0.2, y + Math.sin(b) * s * r * 0.2);
        c.fill();
      }
    }
  }),

  paperDef('seigaiha', '青海波', '花紋', '#e9f0f2', '#5f8fae', (p) => {
    const { c, s, ink, color } = p;
    const r = s / 13;
    tiles(p, r * 2, r * 0.5, (x0, y, _, j) => {
      const x = x0 + (j % 2 ? r : 0);
      for (const [i, k] of [1, 0.78, 0.56, 0.34].entries()) {
        ring(c, x, y + r, r * k);
        c.fillStyle = i % 2 ? color : rgba(ink, 1);
        c.globalAlpha = i % 2 ? 1 : 0.55;
        c.fillStyle = i % 2 ? color : ink;
        c.fill();
        c.globalAlpha = 1;
      }
    });
  }),
  paperDef('asanoha', '麻葉', '花紋', '#f3ece0', '#a4636b', (p) => {
    const { c, s, ink } = p;
    const r = s / 9;
    const dx = r * Math.sqrt(3);
    c.strokeStyle = rgba(ink, 0.6);
    c.lineWidth = (2 * s) / 1000;
    tiles(p, dx, r * 1.5, (x0, y, _, j) => {
      const x = x0 + (j % 2 ? dx / 2 : 0);
      c.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU + Math.PI / 6;
        const b = a + TAU / 12;
        const [px, py] = [x + Math.cos(a) * r, y + Math.sin(a) * r];
        const [qx, qy] = [x + Math.cos(b) * r * 0.577, y + Math.sin(b) * r * 0.577];
        const e = a + TAU / 6;
        c.moveTo(x, y);
        c.lineTo(px, py);
        c.lineTo(x + Math.cos(e) * r, y + Math.sin(e) * r);
        c.moveTo(x, y);
        c.lineTo(qx, qy);
        c.lineTo(px, py);
        c.moveTo(qx, qy);
        c.lineTo(x + Math.cos(e) * r, y + Math.sin(e) * r);
      }
      c.stroke();
    });
  }),
  paperDef('plaid', '格子布', '花紋', '#f5ebe4', '#b9606b', ({ c, w, h, s, ink }) => {
    const d = s / 5;
    for (const [k, off, a] of [
      [0.34, 0, 0.26],
      [0.07, 0.5, 0.4],
      [0.03, 0.66, 0.4],
    ] as const) {
      c.fillStyle = rgba(ink, a);
      for (let x = ((w / 2) % d) - d + off * d; x < w; x += d) c.fillRect(x, 0, d * k, h);
      for (let y = ((h / 2) % d) - d + off * d; y < h; y += d) c.fillRect(0, y, w, d * k);
    }
  }),
  paperDef('stripe', '緞帶條紋', '花紋', '#fbf4ee', '#e6b8c2', ({ c, w, h, s, ink }) => {
    const d = s / 11;
    c.save();
    c.translate(w / 2, h / 2);
    c.rotate(Math.PI / 5);
    const L = Math.hypot(w, h);
    for (let x = -Math.ceil(L / d / 2) * d; x < L / 2; x += d) {
      c.fillStyle = rgba(ink, 0.6);
      c.fillRect(x - d * 0.25, -L / 2, d * 0.5, L);
      c.fillStyle = rgba(ink, 0.9);
      c.fillRect(x + d * 0.33, -L / 2, d * 0.035, L);
      c.fillRect(x - d * 0.36, -L / 2, d * 0.035, L);
    }
    c.restore();
  }),
  paperDef('deco', '裝飾藝術扇形', '花紋', '#16302f', '#d6b36a', (p) => {
    const { c, s, ink, color } = p;
    const r = s / 7;
    c.lineWidth = (2 * s) / 1000;
    tiles(p, r * 2, r, (x0, y, _, j) => {
      const x = x0 + (j % 2 ? r : 0);
      ring(c, x, y + r, r);
      c.fillStyle = color;
      c.fill();
      c.strokeStyle = rgba(ink, 0.75);
      for (const k of [1, 0.95, 0.42]) {
        ring(c, x, y + r, r * k * 0.99);
        c.stroke();
      }
      c.beginPath();
      for (let i = 1; i < 12; i++) {
        const a = Math.PI + (i / 12) * Math.PI;
        c.moveTo(x + Math.cos(a) * r * 0.42, y + r + Math.sin(a) * r * 0.42);
        c.lineTo(x + Math.cos(a) * r * 0.95, y + r + Math.sin(a) * r * 0.95);
      }
      c.stroke();
    });
  }),
  paperDef('facet', '切面幾何', '花紋', '#eef0f6', '#a9b2d8', (p) => {
    const { c, w, h, s, ink, rnd } = p;
    const d = s / 7;
    const [nx, ny] = [Math.ceil(w / d) + 3, Math.ceil(h / d) + 3];
    const at = Array.from({ length: nx * ny }, (_, i) => [
      ((i % nx) - 1 + rnd.range(-0.32, 0.32)) * d,
      (Math.floor(i / nx) - 1 + rnd.range(-0.32, 0.32)) * d,
    ]) as [number, number][];
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const k = j * nx + i;
        for (const t of [
          [k, k + 1, k + nx],
          [k + 1, k + nx + 1, k + nx],
        ]) {
          c.beginPath();
          for (const v of t) c.lineTo(...(at[v] as [number, number]));
          c.closePath();
          c.fillStyle = rgba(rnd.next() < 0.4 ? '#ffffff' : ink, rnd.range(0.08, 0.5));
          c.fill();
          c.strokeStyle = 'rgba(255,255,255,.55)';
          c.lineWidth = (1.4 * s) / 1000;
          c.stroke();
        }
      }
  }),
  paperDef('confetti', '慶生彩紙', '華麗', '#fff8ef', '#f0788f', (p) => {
    const { c, s, ink, rnd } = p;
    const colors = [ink, '#f7c35a', '#6fb8e0', '#8fcf9a', '#b79be8'];
    for (let i = 0; i < 150; i++) {
      const [x, y] = edgy(p, 0.34);
      const r = s * rnd.range(0.006, 0.017);
      c.save();
      c.translate(x, y);
      c.rotate(rnd.range(0, TAU));
      c.scale(1, rnd.range(0.35, 1));
      c.fillStyle = rgba(colors[i % 5] as string, 0.85);
      if (i % 4 === 0) ring(c, 0, 0, r * 0.7);
      else if (i % 4 === 1) star(c, 0, 0, r * 1.2, 5, 0.45);
      else {
        c.beginPath();
        c.rect(-r, -r * 0.45, r * 2, r * 0.9);
      }
      c.fill();
      c.restore();
    }
    for (let i = 0; i < 9; i++) {
      const [x, y] = edgy(p, 0.45);
      c.save();
      c.translate(x, y);
      c.rotate(rnd.range(0, TAU));
      c.strokeStyle = rgba(colors[i % 5] as string, 0.8);
      c.lineWidth = s * 0.007;
      c.lineCap = 'round';
      c.beginPath();
      for (let k = 0; k < 60; k++)
        c.lineTo(k * s * 0.0026 + Math.cos(k * 0.5) * s * 0.014, Math.sin(k * 0.5) * s * 0.02);
      c.stroke();
      c.restore();
    }
  }),
  paperDef('nouveau', '新藝術邊框', '華麗', '#f3e8d6', '#8a5f3a', (p) => {
    const { c, w, h, s, ink } = p;
    c.strokeStyle = rgba(ink, 0.85);
    c.lineWidth = (4 * s) / 1000;
    frame(p, s * 0.045, s * 0.09);
    c.stroke();
    c.lineWidth = (1.6 * s) / 1000;
    frame(p, s * 0.06, s * 0.09);
    c.stroke();
    corners(p, () => {
      c.translate(s * 0.085, s * 0.085);
      c.lineWidth = (3 * s) / 1000;
      for (const side of [0, 1]) {
        c.save();
        if (side) c.transform(0, 1, 1, 0, 0, 0);
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(s * 0.1, -s * 0.005, s * 0.16, s * 0.05, s * 0.24, s * 0.012);
        c.bezierCurveTo(s * 0.3, -s * 0.016, s * 0.29, s * 0.05, s * 0.255, s * 0.036);
        c.moveTo(s * 0.06, s * 0.002);
        c.bezierCurveTo(s * 0.09, s * 0.05, s * 0.13, s * 0.075, s * 0.12, s * 0.045);
        c.stroke();
        for (const [x, y, r] of [
          [0.1, 0.012, 2.3],
          [0.16, 0.03, 1.2],
          [0.21, 0.024, 2.4],
        ] as const) {
          c.save();
          c.translate(x * s, y * s);
          c.rotate(r);
          c.fillStyle = rgba('#7f9166', 0.75);
          leaf(c, s * 0.045, s * 0.013);
          c.fill();
          c.restore();
        }
        c.restore();
      }
      c.fillStyle = rgba('#c7785a', 0.85);
      for (let i = 0; i < 6; i++) {
        c.save();
        c.rotate((i / 6) * TAU);
        leaf(c, s * 0.034, s * 0.013);
        c.fill();
        c.restore();
      }
      c.fillStyle = '#e8c274';
      ring(c, 0, 0, s * 0.009);
      c.fill();
    });
    blob(p, w / 2, h / 2, s * 0.5, '#ffffff', 0.35);
  }),
  paperDef('lace', '蕾絲紙', '華麗', '#ead3d6', '#fffaf6', (p) => {
    const { c, w, h, s, ink } = p;
    c.fillStyle = rgba(ink, 0.96);
    const [R, r] = [s * 0.4, s * 0.034];
    const holes = (n: number, d: number, k: number) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        ring(c, w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, k);
        c.fill();
      }
    };
    c.shadowColor = 'rgba(120,60,70,.35)';
    c.shadowBlur = s * 0.02;
    ring(c, w / 2, h / 2, R);
    c.fill();
    holes(36, R + r * 0.4, r * 1.15);
    c.shadowBlur = 0;
    c.fillStyle = p.color;
    holes(36, R + r * 0.55, r * 0.42);
    holes(72, R - r * 0.75, r * 0.2);
    holes(36, R - r * 2, r * 0.42);
    holes(36, R - r * 3.2, r * 0.2);
    c.strokeStyle = p.color;
    c.lineWidth = r * 0.12;
    ring(c, w / 2, h / 2, R - r * 4);
    c.stroke();
  }),
  paperDef('damask', '大馬士革', '華麗', '#4a1d2a', '#8f3f50', (p) => {
    const { c, s, ink } = p;
    const d = s / 3.6;
    c.strokeStyle = rgba(ink, 0.6);
    c.lineWidth = d * 0.035;
    tiles(p, d, d * 0.72, (x0, y, _, j) => {
      const x = x0 + (j % 2 ? d / 2 : 0);
      c.beginPath();
      for (const m of [-1, 1]) {
        c.moveTo(x, y - d * 0.66);
        c.bezierCurveTo(
          x + m * d * 0.04,
          y - d * 0.3,
          x + m * d * 0.5,
          y - d * 0.36,
          x + m * d * 0.5,
          y + d * 0.06,
        );
      }
      c.stroke();
    });
    c.fillStyle = rgba(ink, 0.62);
    tiles(p, d, d * 0.72, (x0, y, _, j) => {
      const x = x0 + (j % 2 ? d / 2 : 0);
      c.save();
      c.translate(x, y);
      for (const m of [-1, 1]) {
        c.save();
        c.scale(m, 1);
        for (const [a, l, k] of [
          [0.12, 0.4, 0.1],
          [0.62, 0.32, 0.09],
          [1.1, 0.27, 0.08],
          [1.75, 0.24, 0.08],
          [2.45, 0.3, 0.08],
        ] as const) {
          c.save();
          c.translate(0, d * 0.08);
          c.rotate(a);
          leaf(c, d * l, d * k, d * 0.05);
          c.fill();
          c.restore();
        }
        c.restore();
      }
      c.restore();
    });
    blob(p, p.w / 2, p.h / 2, s * 0.8, '#000000', 0.16);
  }),
  paperDef('tarot', '塔羅牌背', '華麗', '#22335c', '#dcc07a', (p) => {
    const { c, w, h, s, ink } = p;
    c.strokeStyle = rgba(ink, 0.85);
    for (const [m, k] of [
      [0.035, 4],
      [0.05, 1.5],
      [0.1, 1.5],
    ] as const) {
      c.lineWidth = (k * s) / 1000;
      frame(p, s * m, s * 0.035);
      c.stroke();
    }
    c.fillStyle = rgba(ink, 0.85);
    const nx = Math.round((w - s * 0.2) / (s * 0.05));
    const ny = Math.round((h - s * 0.2) / (s * 0.05));
    for (let i = 0; i <= nx; i++)
      for (const y of [s * 0.075, h - s * 0.075]) {
        star(c, s * 0.1 + ((w - s * 0.2) * i) / nx, y, s * 0.009, 4, i % 2 ? 0.3 : 0.75);
        c.fill();
      }
    for (let i = 1; i < ny; i++)
      for (const x of [s * 0.075, w - s * 0.075]) {
        star(c, x, s * 0.1 + ((h - s * 0.2) * i) / ny, s * 0.009, 4, i % 2 ? 0.3 : 0.75);
        c.fill();
      }
    c.translate(w / 2, h / 2);
    c.lineWidth = (1.6 * s) / 1000;
    for (let i = 0; i < 48; i++) {
      c.save();
      c.rotate((i / 48) * TAU);
      c.beginPath();
      c.moveTo(0, -s * 0.31);
      c.lineTo(0, -s * (i % 2 ? 0.34 : i % 4 ? 0.36 : 0.385));
      c.stroke();
      c.restore();
    }
    for (const r of [0.3, 0.29]) {
      ring(c, 0, 0, s * r);
      c.stroke();
    }
  }),
  paperDef('own', '自己的圖', '華麗', '#f3eee4', '#d8cbb4', () => undefined),
];
export type PaperId = string;
export const paperOf = (id: string): PaperDef =>
  PAPERS.find((p) => p.id === id) ?? (PAPERS[0] as PaperDef);

/** 畫一張紙。strength：圖案多濃（0～1） */
export function paintPaper(
  w: number,
  h: number,
  v: { kind: string; color: string; ink: string; strength: number; seed: number },
  image: (CanvasImageSource & { width: number; height: number }) | null = null,
): HTMLCanvasElement {
  const make = () => {
    const el = document.createElement('canvas');
    el.width = Math.max(2, Math.round(w));
    el.height = Math.max(2, Math.round(h));
    return el;
  };
  const out = make();
  const c = out.getContext('2d');
  if (!c) return out;
  c.fillStyle = v.color;
  c.fillRect(0, 0, out.width, out.height);
  if (v.kind === 'own') {
    if (image) {
      const k = Math.max(out.width / image.width, out.height / image.height);
      c.globalAlpha = v.strength;
      c.drawImage(
        image,
        (out.width - image.width * k) / 2,
        (out.height - image.height * k) / 2,
        image.width * k,
        image.height * k,
      );
    }
    return out;
  }
  const over = make();
  const o = over.getContext('2d');
  if (!o) return out;
  paperOf(v.kind).draw({
    c: o,
    w: out.width,
    h: out.height,
    s: Math.min(out.width, out.height),
    color: v.color,
    ink: v.ink,
    rnd: createRandom(`paper-${v.kind}-${v.seed}`),
  });
  c.globalAlpha = v.strength;
  c.drawImage(over, 0, 0);
  return out;
}
