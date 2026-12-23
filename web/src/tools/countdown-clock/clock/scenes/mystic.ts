/** 跑團味的五種：魔法陣、齒輪鐘、舊神的眼睛、百物語的蠟燭、素色（函式要自給自足，見 ../kit.ts） */
import type { Painter } from '../kit';

export const circle: Painter = (k, c, v) => {
  const { W, H, u, x, y, rise, t } = v;
  k.sky(c, W, H, [
    [0, '#120726'],
    [0.6, '#2a1258'],
    [1, '#160a32'],
  ]);
  k.stars(c, v, 70, H, 0.6, '#d9c4ff');
  const R = u * 47;
  const p = v.done >= 0 ? 1 : k.mix(0.12, 1, rise);
  k.glow(c, x, y, R * 1.5, v.accent, 0.16 + p * 0.34);
  if (v.done >= 0) k.rays(c, x, y, W + H, 20, t * 0.12, v.accent, 0.4 * k.smooth(0, 0.6, v.done));
  c.lineCap = 'round';
  const pale = k.blend(v.accent, '#ffffff', 0.45);
  /* 一圈一圈畫出來 */
  const arc = (r: number, width: number, turn: number, from: number, to: number) => {
    const q = k.smooth(from, to, p);
    if (q <= 0) return;
    c.strokeStyle = pale;
    c.lineWidth = u * width;
    c.beginPath();
    c.arc(x, y, r, turn, turn + q * k.TAU);
    c.stroke();
  };
  arc(R, 0.8, t * 0.1, 0, 0.3);
  arc(R * 0.95, 0.3, -t * 0.1, 0.05, 0.4);
  arc(R * 0.76, 0.5, t * 0.16, 0.25, 0.6);
  arc(R * 0.46, 0.5, -t * 0.2, 0.55, 0.85);
  arc(R * 0.42, 0.3, t * 0.2, 0.6, 0.95);
  /* 兩圈之間的符文：幾筆直線組成 */
  const runes = 24;
  c.strokeStyle = v.accent;
  c.lineWidth = u * 0.55;
  for (let i = 0; i < runes; i++) {
    if (p < 0.15 + (i / runes) * 0.5) continue;
    c.save();
    c.translate(x, y);
    c.rotate(t * 0.1 + (i / runes) * k.TAU);
    c.translate(0, -R * 0.855);
    c.beginPath();
    c.moveTo(0, -u * 2.6);
    c.lineTo(0, u * 2.6);
    for (let s = 0; s < 3; s++) {
      if (k.hash(i, 101 + s) < 0.35) continue;
      const side = k.hash(i, 104 + s) < 0.5 ? -1 : 1;
      const sy = (s - 1) * u * 1.7;
      c.moveTo(0, sy);
      c.lineTo(side * u * 1.9, sy + (k.hash(i, 107 + s) - 0.5) * u * 3);
    }
    c.stroke();
    c.restore();
  }
  /* 兩個三角形 */
  for (const flip of [0, 1]) {
    const q = k.smooth(0.4 + flip * 0.2, 0.75 + flip * 0.2, p);
    if (q <= 0) continue;
    c.strokeStyle = k.rgba(pale, 0.9);
    c.lineWidth = u * 0.6;
    c.beginPath();
    const at = (i: number) => {
      const a = -t * 0.07 + flip * Math.PI - Math.PI / 2 + (i / 3) * k.TAU;
      return [x + Math.cos(a) * R * 0.76, y + Math.sin(a) * R * 0.76];
    };
    for (let i = 0; i < 3; i++) {
      const part = k.clamp(q * 3 - i);
      if (part <= 0) break;
      const [ax, ay] = at(i);
      const [bx, by] = at(i + 1);
      c.moveTo(ax, ay);
      c.lineTo(k.mix(ax, bx, part), k.mix(ay, by, part));
    }
    c.stroke();
  }
  /* 往上飄的光點 */
  const n = Math.round(k.mix(8, 60, v.done >= 0 ? 1 : rise));
  for (let i = 0; i < n; i++) {
    const pass = t * k.mix(0.06, 0.2, k.hash(i, 111)) + k.hash(i, 112);
    const q = pass - Math.floor(pass);
    k.disc(
      c,
      k.hash(i, 113) * W,
      H * (1 - q),
      u * k.mix(0.4, 1, k.hash(i, 114)),
      k.rgba(pale, (1 - q) * 0.85),
    );
  }
};

export const gears: Painter = (k, c, v) => {
  const { W, H, u, x, y, rise, t } = v;
  k.sky(c, W, H, [
    [0, '#2b1a10'],
    [0.5, '#4a2d18'],
    [1, '#1d110a'],
  ]);
  /* 每一秒跳一格，有一點回彈 */
  const s = Math.floor(t);
  const f = t - s;
  const kick = f < 0.3 ? k.smooth(0, 0.16, f) + 0.12 * Math.sin((f / 0.3) * Math.PI) : 1;
  const beat = v.done >= 0 ? t * 3 : s + kick;
  const gear = (
    gx: number,
    gy: number,
    r: number,
    teeth: number,
    turn: number,
    light: string,
    dark: string,
  ) => {
    const pts: number[] = [];
    const tooth = Math.min(r * 0.16, u * 4);
    for (let i = 0; i < teeth; i++)
      for (const [off, out] of [
        [-0.25, 0],
        [-0.15, 1],
        [0.15, 1],
        [0.25, 0],
      ]) {
        const at = turn + ((i + off) / teeth) * k.TAU;
        pts.push(gx + Math.cos(at) * (r + out * tooth), gy + Math.sin(at) * (r + out * tooth));
      }
    k.poly(c, pts, dark);
    k.disc(c, gx, gy, r * 0.92, light);
    k.disc(c, gx, gy, r * 0.74, dark);
    c.strokeStyle = light;
    c.lineWidth = r * 0.13;
    c.beginPath();
    for (let i = 0; i < 5; i++) {
      const at = turn + (i / 5) * k.TAU;
      c.moveTo(gx, gy);
      c.lineTo(gx + Math.cos(at) * r * 0.8, gy + Math.sin(at) * r * 0.8);
    }
    c.stroke();
    k.disc(c, gx, gy, r * 0.24, light);
    k.disc(c, gx, gy, r * 0.1, dark);
  };
  const step = (teeth: number, dir: number) => (beat / teeth) * k.TAU * dir;
  const cols = Math.ceil(W / (u * 58)) + 1;
  for (let i = -1; i < cols; i++) {
    const gx = i * u * 58 + (x % (u * 58));
    gear(gx + u * 33, H * 0.2, u * 17, 18, step(18, -1), '#8a5a2c', '#5a3718');
    gear(gx + u * 26, H * 0.88, u * 22, 24, step(24, 1), '#7a4d25', '#4d2f15');
    gear(gx + u * 50, H * 0.62, u * 12, 12, step(12, -1), '#a87338', '#6b421d');
  }
  /* 鐘面：分針在最後走到 12 */
  const R = u * 39;
  if (v.done >= 0) k.rays(c, x, y, W + H, 24, t * 0.08, '#ffdf9a', 0.4 * k.smooth(0, 0.6, v.done));
  k.glow(c, x, y, R * 1.7, v.accent, 0.12 + (v.done >= 0 ? 0.5 : rise * 0.25));
  k.ring(c, x, y, R, u * 3, '#c98f45');
  k.disc(c, x, y, R - u, 'rgba(38,22,12,.72)');
  c.fillStyle = v.accent;
  for (let i = 0; i < 60; i++) {
    c.save();
    c.translate(x, y);
    c.rotate((i / 60) * k.TAU);
    const big = i % 5 === 0;
    c.fillRect(-u * (big ? 0.7 : 0.25), -R + u * 3, u * (big ? 1.4 : 0.5), u * (big ? 5 : 2));
    c.restore();
  }
  const hand = (turn: number, len: number, w: number, color: string) => {
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    k.poly(
      c,
      [-w, u * 5, 0, u * 7, w, u * 5, w * 0.7, -len * 0.8, 0, -len, -w * 0.7, -len * 0.8],
      color,
    );
    c.restore();
  };
  const away = v.done >= 0 ? 0 : 1 - rise;
  hand(-(away * k.TAU) / 24, R * 0.55, u * 1.7, 'rgba(240,180,90,.8)');
  hand(-away * k.TAU * 0.5, R * 0.84, u * 1.2, 'rgba(255,214,140,.85)');
  if (v.done < 0) hand((beat / 60) * k.TAU, R * 0.88, u * 0.35, '#e2503a');
  k.disc(c, x, y, u * 2.4, '#ffd994');
  /* 歸零時噴出蒸汽 */
  if (v.done >= 0)
    for (let i = 0; i < 18; i++) {
      const age = ((v.done + k.hash(i, 121) * 2.4) % 2.4) / 2.4;
      const side = i % 2 ? 1 : -1;
      const px = x + side * (R + u * 4) + side * age * u * 26;
      k.disc(c, px, H - age * H * 0.85, u * k.mix(3, 13, age), k.rgba('#f7ead8', 0.3 * (1 - age)));
    }
};

export const eye: Painter = (k, c, v) => {
  const { W, H, u, x, y, rise, t } = v;
  k.sky(c, W, H, [
    [0, '#020a0c'],
    [0.6, '#0a2b2a'],
    [1, '#041314'],
  ]);
  k.stars(c, v, 130, H, 0.9, '#c8ffe8');
  /* 星雲的旋臂 */
  for (let i = 0; i < 90; i++) {
    const p = i / 90;
    const at = p * 9 + (i % 3) * (k.TAU / 3) + t * 0.05;
    const r = u * k.mix(8, 78, p);
    k.glow(
      c,
      x + Math.cos(at) * r,
      y + Math.sin(at) * r * 0.6,
      u * k.mix(5, 11, k.hash(i, 131)),
      i % 2 ? '#2f8f78' : '#5a4aa0',
      0.13,
    );
  }
  /* 六顆星排成一直線：星辰歸位 */
  const lined = v.done >= 0 ? 1 : k.smooth(0, 0.92, rise);
  for (let i = 0; i < 6; i++) {
    const side = i < 3 ? -1 : 1;
    const slot = u * (21 + (i % 3) * 11);
    const at = k.hash(i, 132) * k.TAU + t * 0.07 * (1 - lined);
    const far = u * k.mix(30, 58, k.hash(i, 133));
    const sx = x + k.mix(Math.cos(at) * far, side * slot, lined);
    const sy = y + k.mix(Math.sin(at) * far * 0.7, 0, lined);
    k.glow(c, sx, sy, u * 9, v.accent, 0.55);
    k.disc(c, sx, sy, u * 1.7, '#e8fff5');
  }
  if (v.done >= 0) {
    c.fillStyle = k.rgba(v.accent, 0.4);
    c.fillRect(0, y - u * 0.4, W, u * 0.8);
  }
  /* 眼睛 */
  const blink = v.done >= 0 && v.done % 5 > 4.75 ? 0.1 : 1;
  const open = (v.done >= 0 ? 1 : k.smooth(0.3, 1, rise) * 0.72) * blink;
  const w = u * 17;
  const lid = u * 12 * open;
  k.glow(c, x, y, u * 44, v.accent, 0.15 + open * 0.35);
  const almond = () => {
    c.beginPath();
    c.moveTo(x - w, y);
    c.quadraticCurveTo(x, y - lid * 2, x + w, y);
    c.quadraticCurveTo(x, y + lid * 2, x - w, y);
    c.closePath();
  };
  if (open > 0.02) {
    c.save();
    almond();
    c.clip();
    c.fillStyle = '#d9f2c8';
    c.fillRect(x - w, y - w, w * 2, w * 2);
    const look = v.done >= 0 ? Math.sin(t * 0.7) * u * 2.2 : 0;
    k.disc(c, x + look, y, u * 9.6, '#0f5e4a');
    k.disc(c, x + look, y, u * 8.2, v.accent);
    c.strokeStyle = 'rgba(6,50,40,.5)';
    c.lineWidth = u * 0.4;
    c.beginPath();
    for (let i = 0; i < 28; i++) {
      const at = (i / 28) * k.TAU;
      c.moveTo(x + look + Math.cos(at) * u * 3, y + Math.sin(at) * u * 3);
      c.lineTo(x + look + Math.cos(at) * u * 8, y + Math.sin(at) * u * 8);
    }
    c.stroke();
    c.fillStyle = '#020807';
    c.beginPath();
    c.ellipse(x + look, y, u * (v.done >= 0 ? 1.5 : 2.8), u * 8, 0, 0, k.TAU);
    c.fill();
    k.disc(c, x + look - u * 3, y - u * 3.6, u * 1.3, 'rgba(255,255,255,.85)');
    c.restore();
  }
  c.strokeStyle = '#0c3a31';
  c.lineWidth = u * 1.6;
  almond();
  c.stroke();
  /* 觸手：變化開始後從下面伸出來 */
  const grow = v.done >= 0 ? k.mix(0.62, 1, k.smooth(0, 1.6, v.done)) : rise * 0.62;
  if (grow > 0) {
    const n = Math.max(6, Math.round(W / (u * 17)));
    for (let i = 0; i < n; i++) {
      const bx = ((i + 0.5) / n) * W + (k.hash(i, 134) - 0.5) * u * 8;
      const len = u * k.mix(20, 40, k.hash(i, 135)) * grow;
      const lean = (k.hash(i, 136) - 0.5) * 1.1;
      let [px, py, at] = [bx, H + u * 3, -Math.PI / 2 + lean * 0.4];
      const joints = 16;
      for (let s = 0; s < joints; s++) {
        const q = s / joints;
        k.disc(c, px, py, u * 3.5 * (1 - q * 0.86), k.blend('#0a3a31', '#1d7a62', q));
        if (s % 2 && s < 13) k.disc(c, px + u * 0.9 * (1 - q), py, u * 0.75 * (1 - q), '#7fd8b4');
        at += Math.sin(t * 1.1 + i * 1.7 + s * 0.42) * 0.17 + lean * 0.05;
        px += (Math.cos(at) * len) / joints;
        py += (Math.sin(at) * len) / joints;
      }
    }
  }
};

export const candle: Painter = (k, c, v) => {
  const { W, H, u, x, y, rise, t } = v;
  k.sky(c, W, H, [
    [0, '#0d080a'],
    [0.7, '#2a1813'],
    [1, '#120b0a'],
  ]);
  const floor = y + u * 14;
  /* 十根蠟燭，歸零前一根一根熄掉 */
  const count = 10;
  const wide = x === W / 2 ? Math.min(W * 0.92, u * 150) : W * 0.3;
  const mid = x;
  const out = v.done >= 0 ? count : Math.floor(rise * count + 1e-6);
  const spots = Array.from({ length: count }, (_, i) => {
    const p = (i + 0.5) / count - 0.5;
    return {
      px: mid + p * wide,
      h: u * k.mix(8, 19, k.hash(i, 141)),
      by: floor + u * 9 * (0.25 - p * p) * 2,
    };
  });
  c.fillStyle = '#1b100d';
  c.fillRect(0, floor, W, H - floor);
  c.strokeStyle = 'rgba(0,0,0,.5)';
  c.lineWidth = u * 0.4;
  for (let i = 1; i < 6; i++) {
    c.beginPath();
    c.moveTo(0, floor + ((H - floor) * i * i) / 30);
    c.lineTo(W, floor + ((H - floor) * i * i) / 30);
    c.stroke();
  }
  /* 熄掉的順序：從兩邊往中間 */
  const rank = (i: number) => (i < 5 ? i * 2 : (9 - i) * 2 + 1);
  spots.forEach(({ px, h, by }, i) => {
    const lit = rank(i) >= out;
    const w = u * 2.3;
    const top = by - h;
    if (lit) k.glow(c, px, top - u * 3, u * (25 + 2 * Math.sin(t * 9 + i * 3)), v.accent, 0.4);
    const g = c.createLinearGradient(0, top, 0, by);
    g.addColorStop(0, lit ? '#ffe6bd' : '#8a7a70');
    g.addColorStop(1, '#6a5148');
    c.fillStyle = g;
    k.box(c, px - w, top, w * 2, h, u * 0.8);
    c.fill();
    k.disc(c, px - w * 0.8, top + u * 2.4, u * 0.9, lit ? '#ffe6bd' : '#8a7a70');
    c.fillStyle = '#5b443c';
    c.beginPath();
    c.ellipse(px, by, w * 2, u * 1.1, 0, 0, k.TAU);
    c.fill();
    c.fillStyle = '#211512';
    c.fillRect(px - u * 0.2, top - u * 1.6, u * 0.4, u * 1.8);
    const flame = (color: string, s: number, glow: number) => {
      const sway = Math.sin(t * 7 + i * 1.7) * u * 0.6;
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(px, top - u * 0.6);
      c.quadraticCurveTo(px + u * 2.2 * s, top - u * 2.4 * s, px + sway, top - u * 7.2 * s);
      c.quadraticCurveTo(px - u * 2.2 * s, top - u * 2.4 * s, px, top - u * 0.6);
      c.fill();
      k.glow(c, px, top - u * 3, u * 6, color, glow);
    };
    if (lit) {
      flame(v.accent, 1, 0.4);
      flame('#fff3c4', 0.55, 0);
      return;
    }
    /* 剛熄掉的煙 */
    for (let s = 0; s < 5; s++) {
      const q = (t * 0.35 + s / 5) % 1;
      k.disc(
        c,
        px + Math.sin(q * 6 + i) * u * 1.6,
        top - q * u * 17,
        u * k.mix(0.6, 2.2, q),
        k.rgba('#b8aaa4', 0.2 * (1 - q)),
      );
    }
    /* 歸零後過一會，換成青色的鬼火 */
    const ghost = v.done >= 0 ? k.smooth(1.1 + i * 0.09, 1.6 + i * 0.09, v.done) : 0;
    if (ghost > 0) {
      k.glow(c, px, top - u * 4, u * 24, '#5ad8ff', 0.42 * ghost);
      c.save();
      c.globalAlpha *= ghost;
      flame('#58c8ff', 1.25, 0.3);
      flame('#e6fbff', 0.6, 0);
      c.restore();
    }
  });
  /* 鬼火亮起時，後面多了一個人影 */
  if (v.done >= 0) {
    const a = k.smooth(1.4, 2.6, v.done) * 0.8;
    c.fillStyle = `rgba(3,8,14,${a})`;
    const s = u * 0.62;
    const by = floor + u * 2;
    c.beginPath();
    c.moveTo(mid - s * 13, by);
    c.quadraticCurveTo(mid - s * 13, by - s * 22, mid - s * 5, by - s * 25);
    c.quadraticCurveTo(mid - s * 9, by - s * 43, mid, by - s * 44);
    c.quadraticCurveTo(mid + s * 9, by - s * 43, mid + s * 5, by - s * 25);
    c.quadraticCurveTo(mid + s * 13, by - s * 22, mid + s * 13, by);
    c.closePath();
    c.fill();
    for (const side of [-1, 1])
      k.disc(c, mid + side * s * 2.6, by - s * 35, s * 0.9, k.rgba('#9fe9ff', a));
  }
};

export const plain: Painter = (k, c, v) => {
  const { W, H, u, rise } = v;
  c.fillStyle = '#23232b';
  c.fillRect(-1, -1, W + 2, H + 2);
  /* 重點色從中間往外長滿 */
  const far = Math.hypot(W, H) / 2;
  const p = v.done >= 0 ? 1 : rise;
  c.fillStyle = k.rgba(v.accent, 0.28);
  c.fillRect(-1, H * (1 - p), W + 2, H * p + 2);
  c.fillStyle = v.accent;
  c.fillRect(-1, H * (1 - p) - u * 0.5, W + 2, p > 0 ? u : 0);
  if (v.done >= 0) k.disc(c, W / 2, H / 2, far * k.smooth(0, 0.5, v.done), v.accent);
};
