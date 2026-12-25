/**
 * 每個音飛出來的東西（流星、音符、螢火、花瓣）與空中飄的雪、灰塵。畫在平面的畫布上。
 * 自給自足：玩家的網頁用 `toString()` 放進去。同樣的時間一定畫出同樣的畫面。
 */
export type StarStyle = 'meteor' | 'note' | 'firefly' | 'petal' | 'none';
export interface Spark {
  /** 響了幾秒 */
  age: number;
  /** 齒尖在畫面上的位置（0～1） */
  x: number;
  y: number;
  /** 音高 0（低）～1（高） */
  high: number;
  seed: number;
}
export function sparkKit() {
  const LIFE = 3.4;
  const rnd = (a: number, b: number) => {
    let h = Math.imul((a | 0) ^ 0x3c6ef372, 0x9e3779b1) ^ Math.imul((b | 0) + 77, 0x85ebca77);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  };
  type G = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  const rgb = (c: string) => [1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16));
  /** 往白色靠 */
  const light = (c: string, k: number) =>
    `rgb(${rgb(c)
      .map((v) => Math.round(v + (255 - v) * k))
      .join(',')})`;
  const fade = (c: string, a: number) => `rgba(${rgb(c).join(',')},${a})`;
  const disc = (g: G, x: number, y: number, r: number, c: string, a: number) => {
    if (a <= 0.004 || r <= 0) return;
    const f = g.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, fade(c, a));
    f.addColorStop(0.35, fade(c, a * 0.35));
    f.addColorStop(1, fade(c, 0));
    g.fillStyle = f;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  /** 飛的路線：先往上衝，再像流星一樣往旁邊滑走 */
  const way = (s: Spark, t: number, w: number, h: number): [number, number] => {
    const u = Math.min(w, h);
    const side = rnd(s.seed, 1) * 2 - 1;
    const lean = side * 0.32 + (s.high - 0.5) * 0.5;
    const up = 0.62 + 0.4 * rnd(s.seed, 2) + 0.12 * s.high;
    const e = 1 - Math.exp(-t * 1.5);
    return [
      s.x * w + lean * u * (e * 0.75 + t * 0.07),
      s.y * h - up * u * (e * 0.78 + t * 0.03) + 0.035 * u * t * t * 0.5,
    ];
  };
  const glint = (g: G, x: number, y: number, r: number, turn: number) => {
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const q = i % 2 ? r * 0.16 : i % 4 ? r * 0.6 : r;
      const a = (i * Math.PI) / 4 + turn;
      g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    g.closePath();
    g.fill();
  };
  const one = (g: G, w: number, h: number, s: Spark, style: StarStyle, color: string) => {
    const { age } = s;
    if (age < 0 || age > LIFE || style === 'none') return;
    const u = Math.min(w, h);
    const out = Math.min(1, age * 9) * (1 - age / LIFE) ** 1.25;
    const size = (1.25 - 0.55 * s.high) * u;
    const [x, y] = way(s, age, w, h);
    if (style === 'meteor') {
      /* 尾巴：沿著走過的路，越後面越細越淡 */
      const n = 22;
      const long = 0.5 + 0.35 * (1 - s.high);
      g.lineCap = 'round';
      let [px, py] = [x, y];
      for (let i = 1; i <= n; i++) {
        const back = age - (i / n) * long * Math.min(1, age * 2.2);
        const [qx, qy] = way(s, Math.max(0, back), w, h);
        const k = 1 - i / n;
        g.strokeStyle = fade(color, out * 0.62 * k ** 1.4);
        g.lineWidth = size * 0.0095 * (k * 0.9 + 0.1);
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(qx, qy);
        g.stroke();
        /* 掉下來的碎光 */
        if (i % 4 === 0) {
          const drop = age * 0.02 * u * (0.4 + rnd(s.seed, i));
          g.fillStyle = light(color, 0.5);
          g.globalAlpha = out * k * (0.4 + 0.6 * Math.abs(Math.sin(age * 9 + i)));
          g.beginPath();
          g.arc(qx + (rnd(s.seed, i + 9) - 0.5) * u * 0.02, qy + drop, size * 0.0018, 0, 7);
          g.fill();
          g.globalAlpha = 1;
        }
        px = qx;
        py = qy;
      }
      disc(g, x, y, size * 0.05, color, out * 0.7);
      g.fillStyle = light(color, 0.82);
      g.globalAlpha = Math.min(1, out * 1.4);
      glint(g, x, y, size * 0.021 * (0.9 + 0.2 * Math.sin(age * 14)), s.seed);
      g.globalAlpha = 1;
    }
    if (style === 'note') {
      const q = size * 0.024;
      disc(g, x, y, q * 2.6, color, out * 0.4);
      g.save();
      g.translate(x + Math.sin(age * 2.2 + s.seed) * u * 0.02, y);
      g.rotate(Math.sin(age * 1.8 + s.seed * 2) * 0.26);
      g.globalAlpha = Math.min(1, out * 1.5);
      g.fillStyle = light(color, 0.45);
      g.strokeStyle = g.fillStyle;
      g.lineWidth = q * 0.2;
      g.lineCap = 'round';
      const pair = rnd(s.seed, 3) > 0.62;
      for (const dx of pair ? [-0.75, 0.75] : [0]) {
        g.beginPath();
        g.ellipse(dx * q, q * 0.7, q * 0.5, q * 0.36, -0.4, 0, 7);
        g.fill();
        g.beginPath();
        g.moveTo(dx * q + q * 0.44, q * 0.6);
        g.lineTo(dx * q + q * 0.44, -q * 1.1);
        g.stroke();
      }
      g.beginPath();
      if (pair) {
        g.lineWidth = q * 0.34;
        g.moveTo(-q * 0.31, -q * 1.02);
        g.lineTo(q * 1.19, -q * 1.02);
      } else {
        g.moveTo(q * 0.44, -q * 1.1);
        g.quadraticCurveTo(q * 0.6, -q * 0.5, q * 1.05, -q * 0.3);
      }
      g.stroke();
      g.restore();
    }
    if (style === 'firefly') {
      const t = age;
      const fx =
        s.x * w + (Math.sin(t * 1.7 + s.seed) * 0.06 + (rnd(s.seed, 4) - 0.5) * 0.42 * t * 0.6) * u;
      const fy =
        s.y * h -
        (0.13 * t + 0.07 * (1 - Math.exp(-t * 3))) * u * (0.8 + rnd(s.seed, 5)) +
        Math.cos(t * 2.6 + s.seed) * 0.014 * u;
      const a = out * (0.55 + 0.45 * Math.sin(t * 6 + s.seed));
      disc(g, fx, fy, size * 0.045, color, a);
      g.fillStyle = light(color, 0.75);
      g.globalAlpha = Math.min(1, a * 1.6);
      g.beginPath();
      g.arc(fx, fy, size * 0.0052, 0, 7);
      g.fill();
      g.globalAlpha = 1;
    }
    if (style === 'petal') {
      const n = 3;
      for (let i = 0; i < n; i++) {
        const t = age;
        const a0 = rnd(s.seed, i + 20) * 2 - 1;
        const px =
          s.x * w +
          (a0 * 0.3 * (1 - Math.exp(-t * 1.6)) + Math.sin(t * 2 + i * 2 + s.seed) * 0.03) * u;
        const py =
          s.y * h -
          (0.5 + 0.3 * rnd(s.seed, i + 30)) * u * (1 - Math.exp(-t * 1.9)) +
          0.05 * u * t * t;
        g.save();
        g.translate(px, py);
        g.rotate(t * (1.5 + a0) + i);
        g.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(t * 2.4 + i + s.seed)));
        g.globalAlpha = Math.min(1, out * 1.6);
        g.fillStyle = light(color, 0.15 + 0.22 * i);
        const q = size * 0.0115;
        g.beginPath();
        g.moveTo(0, q);
        g.bezierCurveTo(-q * 1.3, q * 0.1, -q * 0.8, -q * 1.2, 0, -q * 0.75);
        g.bezierCurveTo(q * 0.8, -q * 1.2, q * 1.3, q * 0.1, 0, q);
        g.fill();
        g.restore();
      }
    }
  };
  return {
    LIFE,
    /** 飛出來的東西，加上齒尖的亮光 */
    draw(g: G, w: number, h: number, list: readonly Spark[], style: StarStyle, color: string) {
      g.save();
      if (style !== 'petal') g.globalCompositeOperation = 'lighter';
      for (const s of list) {
        if (s.age >= 0 && s.age < 0.9 && style !== 'none')
          disc(g, s.x * w, s.y * h, Math.min(w, h) * 0.07, color, 0.55 * Math.exp(-s.age * 5));
        one(g, w, h, s, style, color);
      }
      g.restore();
    },
    /** 空中飄的東西；span 給了就每隔這麼久重複一次（循環的影片頭尾接得起來） */
    air(g: G, w: number, h: number, t: number, kind: string, span = 0) {
      if (kind === 'none') return;
      const u = Math.min(w, h);
      const wrap = (v: number) => ((v % 1) + 1) % 1;
      /* 循環時速度湊成整數圈 */
      const turns = (per: number) =>
        span ? (Math.max(1, Math.round(per * span)) / span) * t : per * t;
      const n = kind === 'snow' ? 130 : kind === 'twinkle' ? 26 : kind === 'ember' ? 22 : 40;
      g.save();
      if (kind !== 'snow') g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n; i++) {
        const [a, b, c] = [rnd(i, 101), rnd(i, 102), rnd(i, 103)];
        if (kind === 'snow') {
          const y = wrap(b + turns(0.05 + 0.06 * c)) * 1.1 - 0.05;
          const x = wrap(a + Math.sin(turns(0.11 + 0.1 * a) * Math.PI * 2 + i) * 0.018);
          g.globalAlpha = 0.35 + 0.6 * c;
          g.fillStyle = '#ffffff';
          g.beginPath();
          g.arc(x * w, y * h, u * (0.0016 + 0.0042 * c * c), 0, 7);
          g.fill();
        } else if (kind === 'twinkle') {
          const k = Math.max(0, Math.sin(turns(0.12 + 0.2 * c) * Math.PI * 2 + i * 1.7)) ** 6;
          g.globalAlpha = k;
          g.fillStyle = '#fff6df';
          glint(g, a * w, b * h * 0.5, u * (0.006 + 0.009 * c), 0);
        } else {
          const rise = kind === 'ember' ? 0.012 : 0.008;
          const x = wrap(a + Math.sin(turns(0.05 + 0.05 * b) * Math.PI * 2 + i) * 0.03);
          const y = wrap(b - turns(rise + rise * c));
          const k = 0.5 + 0.5 * Math.sin(turns(0.2 + 0.3 * a) * Math.PI * 2 + i * 2.1);
          if (kind === 'ember') disc(g, x * w, y * h, u * 0.022, '#e6ff9a', 0.75 * k * k);
          else disc(g, x * w, y * h, u * (0.003 + 0.005 * c), '#ffe9c8', 0.4 * k);
        }
      }
      g.restore();
    },
  };
}
export type SparkKit = ReturnType<typeof sparkKit>;
