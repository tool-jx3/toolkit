/** 熱鬧的四種：城市煙火、天燈、鞭炮、聖誕樹（函式要自給自足，見 ../kit.ts） */
import type { Painter } from '../kit';

export const city: Painter = (k, c, v) => {
  const { W, H, u, x, y, rise, t } = v;
  k.sky(c, W, H, [
    [0, '#070b22'],
    [0.65, '#1c2358'],
    [1, '#4a3a78'],
  ]);
  k.stars(c, v, 60, y * 0.8, 0.8);
  const colors = [v.accent, '#ff6f91', '#7fd8ff', '#b6ff8a', '#d3a4ff'];
  /* 歸零前只有零星幾發，歸零後一發接一發 */
  const lanes = v.done >= 0 ? 9 : rise > 0 ? 1 : 0;
  for (let i = 0; i < lanes; i++) {
    const every = v.done >= 0 ? 1.9 : 4.5;
    const clock = (v.done >= 0 ? v.done : t) + (v.done >= 0 ? -i * 0.24 : i);
    if (clock < 0) continue;
    const shot = Math.floor(clock / every);
    const age = (clock % every) / (every * 0.96);
    const id = shot * 13 + i;
    const fx = v.done >= 0 ? k.hash(id, 61) * W : x + (k.hash(id, 61) - 0.5) * u * 70;
    k.firework(
      c,
      fx,
      H * k.mix(0.1, 0.46, k.hash(id, 62)),
      u * k.mix(17, 34, k.hash(id, 63)),
      age,
      colors[id % colors.length],
      id % 50,
    );
  }
  const base = y + u * 15;
  /* 遠的一排、近的一排 */
  for (let row = 0; row < 2; row++) {
    const bw = u * (row ? 11 : 8);
    for (let i = -1; i * bw < W + bw; i++) {
      const id = i + row * 100;
      const bh = u * k.mix(row ? 7 : 16, row ? 21 : 34, k.hash(id, 64));
      const bx = i * bw + k.hash(id, 65) * u * 2;
      c.fillStyle = row ? '#0c1130' : '#1b2153';
      const top = base + row * u * 5 - bh;
      c.fillRect(bx, top, bw * 0.94, H - top);
      if (k.hash(id, 66) > 0.72) c.fillRect(bx + bw * 0.45, top - u * 4, u * 0.5, u * 4);
      const size = u * (row ? 1 : 0.8);
      for (let wy = top + u * 1.6; wy < H; wy += size * 2.5)
        for (let wx = 0; wx < 3; wx++) {
          const n = k.hash(Math.round((wy - top) / size) + id * 57, wx + 67);
          const lit = n < 0.28 + rise * 0.42;
          if (!lit) continue;
          c.fillStyle = k.rgba(n > 0.2 ? '#ffd98a' : '#9fc7ff', row ? 0.85 : 0.55);
          c.fillRect(bx + bw * (0.18 + wx * 0.24), wy, size, size * 1.2);
        }
    }
  }
  /* 中間的高塔：八節，倒數時一節一節亮上去 */
  const step = u * 5.6;
  const foot = base + u * 8;
  for (let i = 0; i < 8; i++) {
    const ty = foot - (i + 1) * step;
    const w = u * 5.4;
    const on = k.smooth(i / 8, (i + 1) / 8, v.done >= 0 ? 1 : rise);
    const color = k.blend(
      '#28306a',
      v.done >= 0 ? colors[Math.floor(t * 3 + i) % colors.length] : v.accent,
      on,
    );
    k.poly(
      c,
      [x - w * 0.76, ty + step * 1.02, x + w * 0.76, ty + step * 1.02, x + w, ty, x - w, ty],
      color,
    );
    c.fillStyle = 'rgba(8,11,34,.42)';
    for (let line = 1; line < 4; line++)
      c.fillRect(x - w, ty + (line * step) / 4, w * 2, Math.max(0.6, u * 0.35));
    if (on > 0) k.glow(c, x, ty + step / 2, u * 13, color, on * 0.2);
  }
  const head = foot - 8 * step;
  c.fillStyle = '#28306a';
  c.fillRect(x - u * 2.4, head - u * 3, u * 4.8, u * 3);
  c.fillRect(x - u * 0.5, head - u * 13, u, u * 10);
  c.fillRect(x - u * 9, foot, u * 18, H - foot);
  k.glow(c, x, head - u * 13, u * 6, '#ff6a6a', 0.45 + 0.35 * Math.sin(t * 4));
};

export const lantern: Painter = (k, c, v) => {
  const { W, H, u, y, rise, t } = v;
  k.sky(c, W, H, [
    [0, '#0d1233'],
    [0.6, '#2b2a5c'],
    [1, '#7a4a6a'],
  ]);
  k.stars(c, v, 80, y, 0.9);
  const hills = (color: string, base: number, tall: number, salt: number) => {
    const pts = [-u, H + u];
    for (let i = 0; i <= 12; i++)
      pts.push((i / 12) * W, base - tall * (0.3 + 0.7 * k.hash(i, salt)));
    pts.push(W + u, H + u);
    k.poly(c, pts, color);
  };
  hills('#231f4a', y + u * 9, u * 15, 71);
  hills('#141330', y + u * 19, u * 12, 72);
  /* 山村的燈 */
  for (let i = 0; i < 26; i++)
    k.disc(
      c,
      k.hash(i, 73) * W,
      y + u * k.mix(16, 27, k.hash(i, 74)),
      u * 0.55,
      k.rgba('#ffcf7a', 0.55 + 0.35 * Math.sin(t * 2 + i)),
    );
  const all = Math.round(k.mix(46, 110, k.clamp(W / H / 2)));
  const flying = v.done >= 0 ? all : Math.round(k.mix(9, all * 0.45, rise));
  const paint = (px: number, py: number, s: number, i: number) => {
    const warm = k.blend(i % 4 === 0 ? v.accent : '#ff8a3c', '#ffd27a', k.hash(i, 75) * 0.6);
    k.glow(c, px, py, s * 4.6, warm, 0.4);
    c.save();
    c.translate(px, py);
    c.rotate(Math.sin(t * 0.8 + i) * 0.09);
    const g = c.createLinearGradient(0, -s * 1.5, 0, s * 1.5);
    g.addColorStop(0, warm);
    g.addColorStop(1, '#fff0b8');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-s * 0.72, s * 1.4);
    c.quadraticCurveTo(-s * 1.3, -s * 0.5, -s * 0.8, -s * 1.2);
    c.quadraticCurveTo(0, -s * 1.9, s * 0.8, -s * 1.2);
    c.quadraticCurveTo(s * 1.3, -s * 0.5, s * 0.72, s * 1.4);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(140,46,20,.55)';
    c.fillRect(-s * 0.72, s * 1.26, s * 1.44, s * 0.2);
    c.restore();
  };
  const order = Array.from({ length: flying }, (_, i) => i).sort(
    (a, b) => k.hash(a, 76) - k.hash(b, 76),
  );
  for (const i of order) {
    const near = k.hash(i, 76);
    const s = u * k.mix(1, 4.6, near ** 2);
    /* 歸零時多出來的從下面升上來，之後和其他的一樣繞回來 */
    const late = i >= all * 0.45 ? v.done * k.mix(0.1, 0.2, near) - k.hash(i, 77) * 0.9 : -1;
    const pass = t * k.mix(0.012, 0.03, near) + k.hash(i, 77);
    const p = i >= all * 0.45 ? late - Math.floor(Math.max(0, late)) : pass - Math.floor(pass);
    if (p < 0) continue;
    paint(k.hash(i, 78) * W + Math.sin(t * 0.3 + i) * u * 3, k.mix(H + s * 3, -s * 4, p), s, i);
  }
};

export const cracker: Painter = (k, c, v) => {
  const { W, H, u, x, rise, t } = v;
  k.sky(c, W, H, [
    [0, '#8f1019'],
    [0.6, '#c0202a'],
    [1, '#8a0f1a'],
  ]);
  /* 雲紋 */
  c.strokeStyle = 'rgba(255,211,107,.13)';
  c.lineWidth = u * 0.7;
  for (let row = 0; row * u * 13 < H + u * 13; row++)
    for (let i = -1; i * u * 26 < W + u * 26; i++) {
      const cx = i * u * 26 + (row % 2) * u * 13;
      const cy = row * u * 13;
      for (const r of [11, 8, 5]) {
        c.beginPath();
        c.arc(cx, cy, u * r, Math.PI, 0);
        c.stroke();
      }
    }
  /* 兩邊的燈籠 */
  for (const side of [-1, 1]) {
    const lx =
      v.x === W / 2 ? W / 2 + side * Math.min(W * 0.4, u * 62) : side < 0 ? u * 14 : W - u * 14;
    const ly = H * 0.2;
    c.save();
    c.translate(lx, 0);
    c.rotate(Math.sin(t * 1.2 + side) * 0.05);
    c.fillStyle = '#f3c155';
    c.fillRect(-u * 0.3, 0, u * 0.6, ly);
    k.glow(c, 0, ly, u * 26, '#ffb04a', 0.35);
    for (const [w, color] of [
      [11, '#e8362f'],
      [7, '#ff5a42'],
      [2.6, '#ff8a5c'],
    ] as const) {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(0, ly, u * w, u * 8.6, 0, 0, k.TAU);
      c.fill();
    }
    c.fillStyle = '#f3c155';
    c.fillRect(-u * 5, ly - u * 9.4, u * 10, u * 2);
    c.fillRect(-u * 5, ly + u * 7.4, u * 10, u * 2);
    for (let i = -2; i <= 2; i++) c.fillRect(i * u * 1.6 - u * 0.25, ly + u * 9, u * 0.5, u * 9);
    c.restore();
  }
  /* 一串鞭炮：引線從下往上燒，歸零時全部炸開 */
  const rows = 12;
  const gap = (H * 0.94) / rows;
  const boom = v.done >= 0;
  const px = x;
  c.fillStyle = '#ffe2a0';
  const fire = boom ? 0 : H * 0.97 - H * 0.9 * rise;
  if (!boom) c.fillRect(px - u * 0.3, 0, u * 0.6, fire);
  for (let i = 0; i < rows; i++) {
    const cy = (i + 0.55) * gap;
    /* 炸完的就不見了：從下往上一節一節炸 */
    const gone = boom && v.done > (rows - i) * 0.12;
    if (gone) continue;
    for (const side of [-1, 1]) {
      c.save();
      c.translate(px + side * u * 1.4, cy);
      c.rotate(side * (0.95 + 0.08 * Math.sin(t * 2 + i)));
      c.fillStyle = i % 2 ? '#e62b2b' : '#ff4a35';
      k.box(c, -u * 1.7, 0, u * 3.4, gap * 0.95, u * 0.6);
      c.fill();
      c.fillStyle = '#f7cd62';
      c.fillRect(-u * 1.7, u * 0.9, u * 3.4, u * 0.9);
      c.fillRect(-u * 1.7, gap * 0.72, u * 3.4, u * 0.9);
      c.restore();
    }
  }
  if (!boom && rise > 0) {
    k.glow(c, px, fire, u * (9 + 2 * Math.sin(t * 23)), '#ffe08a', 0.95);
    c.strokeStyle = '#fff6cf';
    c.lineWidth = u * 0.4;
    c.beginPath();
    for (let i = 0; i < 9; i++) {
      const at = k.hash(i + Math.floor(t * 14), 81) * k.TAU;
      const r = u * k.mix(2, 7, k.hash(i + Math.floor(t * 14), 82));
      c.moveTo(px + Math.cos(at) * r * 0.4, fire + Math.sin(at) * r * 0.4);
      c.lineTo(px + Math.cos(at) * r, fire + Math.sin(at) * r);
    }
    c.stroke();
  }
  if (boom) {
    for (let i = 0; i < 26; i++) {
      const cycle = v.done / 0.42 - i * 0.31;
      if (cycle < 0 || v.done > 7) continue;
      const shot = Math.floor(cycle);
      const age = cycle - shot;
      const id = shot * 31 + i;
      const top = k.clamp(1 - v.done / 1.6);
      const bx = px + (k.hash(id, 83) - 0.5) * u * 34;
      const by = H * k.mix(top, 1, k.hash(id, 84));
      k.glow(c, bx, by, u * 10 * (1 - age), '#fff0b0', 0.9 * (1 - age));
    }
    /* 紅紙屑 */
    for (let i = 0; i < 90; i++) {
      const age = v.done - k.hash(i, 85) * 1.6;
      if (age < 0) continue;
      const vx = (k.hash(i, 86) - 0.5) * u * 95;
      const ground = H - u * 5 * k.hash(i, 87);
      const from = H * k.hash(i, 88) * 0.8;
      const fy = Math.min(ground, from - u * 26 * age + u * 42 * age * age);
      const fx = px + vx * (1 - Math.exp(-age * 1.4));
      c.save();
      c.translate(fx, fy);
      c.rotate(fy < ground ? age * 7 + i : i);
      c.fillStyle = ['#ff6a4d', '#ffd36b', '#ff8f70'][i % 3];
      c.fillRect(-u, -u * 0.5, u * 2, u);
      c.restore();
    }
  }
};

export const tree: Painter = (k, c, v) => {
  const { W, H, u, x, y, rise, t } = v;
  k.sky(c, W, H, [
    [0, '#0a1f33'],
    [0.7, '#1c4a5a'],
    [1, '#3b7377'],
  ]);
  k.stars(c, v, 60, y * 0.8, 0.8);
  /* 遠的樹 */
  for (let i = -1; i * u * 13 < W + u * 13; i++) {
    const px = i * u * 13 + k.hash(i, 91) * u * 5;
    const h = u * k.mix(18, 32, k.hash(i, 92));
    for (let s = 0; s < 3; s++) {
      const b = y + u * 4 - s * h * 0.26;
      const w = h * (0.27 - s * 0.06);
      k.poly(c, [px - w, b, px, b - h * 0.44, px + w, b], '#163c49');
    }
  }
  c.fillStyle = '#dcebee';
  c.beginPath();
  c.ellipse(W * 0.3, H + u * 22, W * 0.75, H - y + u * 22, 0, 0, k.TAU);
  c.ellipse(W * 0.95, H + u * 26, W * 0.6, H - y + u * 24, 0, 0, k.TAU);
  c.fill();
  /* 主角的樹 */
  const foot = y + u * 16;
  const tall = u * 42;
  c.fillStyle = '#5b3a29';
  c.fillRect(x - u * 2, foot - u * 5, u * 4, u * 7);
  if (v.done >= 0)
    k.glow(c, x, foot - tall * 0.5, u * 60, v.accent, 0.4 * k.smooth(0, 0.8, v.done));
  for (let s = 0; s < 4; s++) {
    const b = foot - u * 3 - s * tall * 0.2;
    const w = u * (18 - s * 3.8);
    k.poly(
      c,
      [
        x - w,
        b,
        x - w * 0.55,
        b - tall * 0.13,
        x,
        b - tall * 0.36,
        x + w * 0.55,
        b - tall * 0.13,
        x + w,
        b,
        x,
        b + u * 2.2,
      ],
      s % 2 ? '#1f7a56' : '#1a6b4c',
    );
    k.poly(
      c,
      [
        x - w * 0.34,
        b - tall * 0.21,
        x,
        b - tall * 0.36,
        x + w * 0.34,
        b - tall * 0.21,
        x + w * 0.1,
        b - tall * 0.24,
        x - w * 0.12,
        b - tall * 0.2,
      ],
      'rgba(255,255,255,.75)',
    );
  }
  /* 燈泡從下往上一顆一顆亮 */
  const bulbs = ['#ff5d5d', '#ffd45e', '#6fd3ff', '#ff9ad5', '#9dff9a'];
  const count = 26;
  for (let i = 0; i < count; i++) {
    const p = i / count;
    const by = foot - u * 4 - p * tall * 0.84;
    const half = u * k.mix(14, 2, p);
    const bx = x + Math.sin(i * 2.4) * half * 0.82;
    const on = v.done >= 0 ? 0.55 + 0.45 * Math.sin(t * 7 + i * 2) : k.smooth(p, p + 0.05, rise);
    const color = bulbs[i % bulbs.length];
    k.glow(c, bx, by, u * 5, color, on * 0.6);
    k.disc(c, bx, by, u * 1.05, k.blend('#39584f', color, 0.25 + on * 0.75));
  }
  /* 樹頂的星星最後才亮 */
  const lit = v.done >= 0 ? 1 : 0;
  const sy = foot - u * 3 - tall * 0.97;
  if (lit) {
    k.rays(c, x, sy, u * 46, 12, t * 0.3, '#fff3bf', 0.5 * k.smooth(0, 0.6, v.done));
    k.glow(c, x, sy, u * 22, '#fff0a8', 0.9);
  }
  const star: number[] = [];
  for (let i = 0; i < 10; i++) {
    const r = u * (i % 2 ? 1.9 : 4.4);
    const at = (i / 10) * k.TAU - Math.PI / 2;
    star.push(x + Math.cos(at) * r, sy + Math.sin(at) * r);
  }
  k.poly(c, star, lit ? '#fff2b0' : '#a68c4a');
  k.falling(v, 80, (px, py, s) => k.disc(c, px, py, s * 0.62, 'rgba(255,255,255,.88)'));
};
