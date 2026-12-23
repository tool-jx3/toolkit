/** 日出的三種：海上、雲海、雪中的鳥居（函式要自給自足，見 ../kit.ts） */
import type { Painter, Stops } from '../kit';

export const sea: Painter = (k, c, v) => {
  const { W, H, u, x, y, rise, t } = v;
  const night: Stops = [
    [0, '#0c1433'],
    [0.6, '#24305f'],
    [1, '#4d4a7a'],
  ];
  const dawn: Stops = [
    [0, '#3a5b9c'],
    [0.6, '#f09a86'],
    [1, '#ffd996'],
  ];
  c.save();
  c.beginPath();
  c.rect(-1, -1, W + 2, y + 1);
  c.clip();
  k.sky(c, W, y, night, dawn, rise);
  k.stars(c, v, 90, y * 0.9, 1 - k.smooth(0.25, 0.8, rise));
  const r = u * 17;
  const sy = y + r * k.mix(1.15, -0.62, rise);
  k.glow(c, x, y, u * k.mix(30, 95, rise), v.accent, 0.15 + rise * 0.6);
  if (v.done >= 0) k.rays(c, x, sy, W + H, 18, t * 0.05, '#fff3cf', 0.42 * k.smooth(0, 1, v.done));
  k.disc(c, x, sy, r, k.blend(v.accent, '#fff6dc', rise * 0.7));
  for (let i = 0; i < 6; i++) {
    const cw = u * k.mix(16, 38, k.hash(i, 21));
    const drift =
      (k.hash(i, 22) * (W + cw * 2) + t * u * k.mix(0.25, 0.8, k.hash(i, 23))) % (W + cw * 2);
    k.box(c, drift - cw, y * k.mix(0.4, 0.88, k.hash(i, 24)), cw, u * 1.5, u);
    c.fillStyle = k.rgba(k.blend('#6d74a8', '#ffe6cf', rise), 0.42);
    c.fill();
  }
  c.restore();
  c.save();
  c.translate(0, y);
  k.sky(
    c,
    W,
    H - y,
    [
      [0, '#2c3768'],
      [1, '#0a1230'],
    ],
    [
      [0, '#e79a86'],
      [1, '#2c4d86'],
    ],
    rise,
  );
  c.fillStyle = k.rgba(k.blend('#8890c4', '#fff0c4', rise), 0.75);
  const deep = H - y;
  for (let i = 0; i < 15; i++) {
    const p = (i + 0.4) / 15;
    const w =
      u * k.mix(26, 9, p) * (0.35 + rise * 0.75) * (0.75 + 0.25 * Math.sin(t * 1.7 + i * 1.9));
    k.box(
      c,
      x - w / 2 + Math.sin(t * 0.9 + i * 2.4) * u * 1.6,
      p * deep,
      w,
      Math.max(1, u * 0.7),
      u,
    );
    c.fill();
  }
  for (let i = 0; i < 26; i++) {
    const p = k.hash(i, 31);
    const w = u * k.mix(4, 13, p);
    c.fillStyle = k.rgba(k.blend('#7d88c0', '#ffd7b8', rise), 0.1 + p * 0.18);
    c.fillRect(
      k.hash(i, 32) * W + Math.sin(t * 0.6 + i) * u * 2,
      p * deep,
      w,
      Math.max(1, u * 0.45),
    );
  }
  c.restore();
  /* 一艘小船 */
  const bx = x + u * 34;
  const by = y + u * 3 + Math.sin(t * 1.1) * u * 0.5;
  const hull = k.blend('#0b1230', '#3b2c4d', rise);
  k.poly(
    c,
    [bx - u * 6, by, bx + u * 6, by, bx + u * 4, by + u * 2.6, bx - u * 4, by + u * 2.6],
    hull,
  );
  k.poly(
    c,
    [bx - u * 0.4, by - u * 0.6, bx - u * 0.4, by - u * 11, bx + u * 5, by - u * 0.6],
    hull,
  );
  k.poly(
    c,
    [bx - u * 1.2, by - u * 0.6, bx - u * 1.2, by - u * 8.5, bx - u * 4.6, by - u * 0.6],
    hull,
  );
};

export const peak: Painter = (k, c, v) => {
  const { W, H, u, x, y, rise, t } = v;
  const horizon = y - u * 6;
  k.sky(
    c,
    W,
    H,
    [
      [0, '#101a3e'],
      [0.55, '#3a3f77'],
      [1, '#6a5c8c'],
    ],
    [
      [0, '#4f86c6'],
      [0.55, '#ffc58e'],
      [1, '#ffe9c4'],
    ],
    rise,
  );
  k.stars(c, v, 90, horizon, 1 - k.smooth(0.2, 0.75, rise));
  const r = u * 11;
  const sy = horizon + r * k.mix(1.3, -1.25, rise);
  k.glow(c, x, sy, u * k.mix(24, 90, rise), v.accent, 0.1 + rise * 0.7);
  if (v.done >= 0)
    k.rays(c, x, sy, W + H, 22, -t * 0.04, '#fff6d8', 0.5 * k.smooth(0, 1.2, v.done));
  k.disc(c, x, sy, r, k.blend(v.accent, '#fffbe8', rise * 0.8));
  /* 三層山，中間隔著雲 */
  for (let layer = 0; layer < 3; layer++) {
    const base = horizon + u * (3 + layer * 13);
    const tall = u * (13 - layer * 1.5);
    const shade = k.blend(
      ['#39427a', '#26305f', '#141c40'][layer],
      ['#a77f9c', '#6b5a8a', '#33375f'][layer],
      rise,
    );
    const pts = [-u, H + u];
    const step = u * 7;
    for (let i = 0; i * step <= W + step; i++) {
      const px = i * step;
      const away = k.clamp(Math.abs(px - x) / (u * 60));
      const dip = layer === 0 ? k.mix(0.35, 1, away) : 1;
      pts.push(px, base - tall * dip * (0.25 + 0.75 * k.hash(i + layer * 40, 41)));
    }
    pts.push(W + u, H + u);
    k.poly(c, pts, shade);
    for (let i = 0; i < Math.ceil(W / (u * 11)) + 4; i++) {
      const span = W + u * 40;
      const cx = ((k.hash(i, 42 + layer) + i) * u * 11 + t * u * (0.5 + layer * 0.5)) % span;
      const cy = base + u * (5 + 3 * k.hash(i, 45 + layer));
      const cr = u * k.mix(6, 10, k.hash(i, 48 + layer));
      c.save();
      c.translate(cx - u * 20, cy);
      c.scale(2.1, 0.72);
      k.disc(c, 0, 0, cr, k.rgba(k.blend('#8f95c6', '#fff3e2', rise), 0.5 + layer * 0.12));
      c.restore();
    }
  }
  /* 前景的樹 */
  const dark = k.blend('#070c20', '#1c2340', rise);
  for (let i = 0; i < Math.ceil(W / (u * 7)) + 1; i++) {
    const tx = i * u * 7 + k.hash(i, 51) * u * 4;
    const th = u * k.mix(6, 15, k.hash(i, 52));
    const ty = H + u;
    for (let s = 0; s < 3; s++) {
      const w = th * (0.3 - s * 0.07);
      const b = ty - th * (0.08 + s * 0.27);
      k.poly(c, [tx - w, b, tx, b - th * 0.46, tx + w, b], dark);
    }
  }
};

export const shrine: Painter = (k, c, v) => {
  const { W, H, u, x, y, rise, t } = v;
  k.sky(
    c,
    W,
    H,
    [
      [0, '#101b38'],
      [0.6, '#2b3f6b'],
      [1, '#56688f'],
    ],
    [
      [0, '#5078ad'],
      [0.6, '#f3b7a0'],
      [1, '#ffe7c8'],
    ],
    rise,
  );
  k.stars(c, v, 50, y * 0.7, 0.9 - rise);
  const r = u * 13;
  const sy = y + r * k.mix(1.1, -0.95, rise);
  k.glow(c, x, sy, u * k.mix(20, 80, rise), v.accent, 0.1 + rise * 0.65);
  if (v.done >= 0) k.rays(c, x, sy, W + H, 16, t * 0.06, '#ffe9c0', 0.45 * k.smooth(0, 1, v.done));
  k.disc(c, x, sy, r, k.blend(v.accent, '#fff4dc', rise * 0.55));
  /* 遠山與雪地 */
  k.poly(
    c,
    [
      -u,
      y,
      W * 0.12,
      y - u * 11,
      W * 0.3,
      y - u * 3,
      W * 0.52,
      y - u * 7,
      W * 0.76,
      y - u * 2,
      W * 0.9,
      y - u * 12,
      W + u,
      y - u * 4,
      W + u,
      y + u,
      -u,
      y + u,
    ],
    k.blend('#31436d', '#b48c9c', rise),
  );
  c.save();
  c.translate(0, y);
  k.sky(
    c,
    W,
    H - y,
    [
      [0, '#6f83ad'],
      [1, '#a9b8d4'],
    ],
    [
      [0, '#ffd9c4'],
      [1, '#fff6ee'],
    ],
    rise,
  );
  c.restore();
  /* 參道 */
  const deep = H - y;
  k.poly(
    c,
    [x - u * 5, y, x + u * 5, y, x + u * 17, H, x - u * 17, H],
    k.rgba(k.blend('#51648f', '#e9b9a6', rise), 0.6),
  );
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const p = 0.12 + i * 0.32;
      const s = u * (1.3 + i * 0.95);
      const lx = x + side * u * (9.5 + i * 7);
      const ly = y + deep * p;
      const stone = k.blend('#3c4866', '#7b6a78', rise);
      const lit = k.smooth(0.1 + i * 0.22, 0.2 + i * 0.22, rise);
      c.fillStyle = stone;
      c.fillRect(lx - s * 0.35, ly - s * 2.6, s * 0.7, s * 2.6);
      c.fillRect(lx - s, ly - s * 0.5, s * 2, s * 0.5);
      k.glow(c, lx, ly - s * 3.4, s * 6, '#ffbf66', lit * (0.6 + 0.08 * Math.sin(t * 6 + i)));
      c.fillStyle = k.blend('#55607e', '#ffe2a0', lit);
      c.fillRect(lx - s * 0.75, ly - s * 4, s * 1.5, s * 1.4);
      k.poly(c, [lx - s * 1.5, ly - s * 4, lx, ly - s * 5.2, lx + s * 1.5, ly - s * 4], stone);
    }
  /* 鳥居 */
  const red = k.blend('#8f2a2c', '#e2493a', 0.25 + rise * 0.75);
  const dark = '#2a1c26';
  const foot = y + deep * 0.3;
  const top = y - u * 25;
  for (const side of [-1, 1]) {
    k.poly(
      c,
      [
        x + side * u * 14.5,
        foot,
        x + side * u * 17.6,
        foot,
        x + side * u * 15.8,
        top,
        x + side * u * 13.2,
        top,
      ],
      red,
    );
    c.fillStyle = dark;
    c.fillRect(x + side * u * 16 - u * 2, foot - u * 2.4, u * 4, u * 2.4);
  }
  c.fillStyle = red;
  c.fillRect(x - u * 19, top + u * 6, u * 38, u * 2.4);
  c.fillRect(x - u * 1.5, top, u * 3, u * 6);
  k.poly(
    c,
    [
      x - u * 23,
      top - u * 3.2,
      x,
      top - u * 1.4,
      x + u * 23,
      top - u * 3.2,
      x + u * 22,
      top + u * 0.6,
      x,
      top + u * 1.6,
      x - u * 22,
      top + u * 0.6,
    ],
    red,
  );
  k.poly(
    c,
    [
      x - u * 24.5,
      top - u * 6,
      x,
      top - u * 3.8,
      x + u * 24.5,
      top - u * 6,
      x + u * 23,
      top - u * 3,
      x,
      top - u * 1.2,
      x - u * 23,
      top - u * 3,
    ],
    dark,
  );
  k.falling(v, 70, (px, py, s) => k.disc(c, px, py, s * 0.6, 'rgba(255,255,255,.86)'));
};
