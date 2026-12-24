/**
 * 畫圖與小工具（人物、場景、時間軸、圖表、火花）。整個函式會用 toString() 放進匯出的 HTML，
 * 不可以用到函式外面的東西。
 */
export type Theme = 'night' | 'cave' | 'castle' | 'snow' | 'forest' | 'dusk' | 'lab';
export interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  r: number;
  g: number;
  color: string;
}
export interface Man {
  /** 身高 */
  h?: number;
  face?: number;
  /** 跑步的相位（弧度）；null 是站著 */
  run?: number | null;
  air?: boolean;
  /** 往前傾（弧度） */
  lean?: number;
  sx?: number;
  sy?: number;
  /** 斗篷尾端相對肩膀的位置 */
  cape?: readonly [number, number];
  /** 手臂的角度（0 往前、-π/2 往上） */
  arm?: number;
  color?: string;
  /** 整個人塗成一個顏色 */
  flat?: string;
  hurt?: boolean;
  alpha?: number;
  guard?: boolean;
}

/** big：字放大幾倍（手機上整個畫面縮得很小時） */
export function makeKit(big = 1) {
  type Ctx = CanvasRenderingContext2D;
  const C = {
    ink: '#f3f1ea',
    mute: '#a9b0c0',
    line: '#4a5268',
    bg: '#12141d',
    panel: '#1b1f2c',
    good: '#6fdcb0',
    bad: '#ff8a8a',
    hot: '#ffc35a',
    fire: '#ff8a4a',
    blue: '#86bfff',
    violet: '#b9a0ff',
    stone: '#8b8fa8',
    slime: '#7bd06f',
  };
  const TAU = Math.PI * 2;
  const FONT = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
  const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const smooth = (t: number) => {
    const k = clamp(t);
    return k * k * (3 - 2 * k);
  };
  /** 往目標靠近一步，不會超過 */
  const near = (v: number, to: number, by: number) =>
    v < to ? Math.min(to, v + by) : Math.max(to, v - by);
  /** 固定種子的亂數 */
  const rng = (seed: number) => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const hash = (n: number, s = 0) => {
    let h = Math.imul((n | 0) ^ 0x5bd1e995, 374761393) ^ Math.imul(s + 17, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  /** 平滑的一維雜訊，-1～1 */
  const noise = (x: number, s = 0) => {
    const i = Math.floor(x);
    return lerp(hash(i, s), hash(i + 1, s), smooth(x - i)) * 2 - 1;
  };
  const alpha = (hex: string, a: number) =>
    `${hex}${Math.round(clamp(a) * 255)
      .toString(16)
      .padStart(2, '0')}`;
  const mix = (a: string, b: string, t: number) => {
    const n = (s: string, i: number) => Number.parseInt(s.slice(i, i + 2), 16);
    return `#${[1, 3, 5]
      .map((i) =>
        Math.round(lerp(n(a, i), n(b, i), clamp(t)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')}`;
  };

  /* ---------- 基本圖形 ---------- */
  const box = (c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string) => {
    c.beginPath();
    c.roundRect(x, y, Math.max(0, w), Math.max(0, h), r);
    c.fillStyle = fill;
    c.fill();
  };
  const dot = (c: Ctx, x: number, y: number, r: number, fill: string) => {
    c.beginPath();
    c.arc(x, y, Math.max(0, r), 0, TAU);
    c.fillStyle = fill;
    c.fill();
  };
  const ring = (c: Ctx, x: number, y: number, r: number, color: string, width = 2) => {
    c.beginPath();
    c.arc(x, y, Math.max(0, r), 0, TAU);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  };
  const path = (c: Ctx, pts: readonly (readonly [number, number])[], close = false) => {
    c.beginPath();
    pts.forEach(([x, y], i) => {
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    });
    if (close) c.closePath();
  };
  const poly = (
    c: Ctx,
    pts: readonly (readonly [number, number])[],
    fill: string,
    edge?: string,
  ) => {
    path(c, pts, true);
    c.fillStyle = fill;
    c.fill();
    if (!edge) return;
    c.strokeStyle = edge;
    c.lineWidth = 2;
    c.lineJoin = 'round';
    c.stroke();
  };
  const line = (
    c: Ctx,
    pts: readonly (readonly [number, number])[],
    color: string,
    width = 2,
    dash: number[] = [],
  ) => {
    path(c, pts);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.setLineDash(dash);
    c.stroke();
    c.setLineDash([]);
  };
  const text = (
    c: Ctx,
    s: string,
    x: number,
    y: number,
    color: string = C.mute,
    size = 14,
    align: CanvasTextAlign = 'left',
    weight = 500,
  ) => {
    c.font = `${weight} ${size < 18 ? size * big : size}px ${FONT}`;
    c.textAlign = align;
    c.textBaseline = 'alphabetic';
    c.fillStyle = color;
    c.fillText(s, x, y);
  };
  /** 有底的小標籤，(x, y) 是中間 */
  const tag = (c: Ctx, s: string, x: number, y: number, color: string = C.ink, size = 14) => {
    const z = size < 18 ? size * big : size;
    c.font = `700 ${z}px ${FONT}`;
    const w = c.measureText(s).width + 14;
    const left = clamp(x - w / 2, 3, 637 - w);
    box(c, left, y - z * 0.78, w, z * 1.56, 6, alpha(C.bg, 0.86));
    text(c, s, left + w / 2, y + z * 0.36, color, size, 'center', 700);
  };
  const glow = (c: Ctx, x: number, y: number, r: number, color: string, a = 0.6) => {
    const g = c.createRadialGradient(x, y, 0, x, y, Math.max(1, r));
    g.addColorStop(0, alpha(color, a));
    g.addColorStop(0.4, alpha(color, a * 0.35));
    g.addColorStop(1, alpha(color, 0));
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  };
  const arrow = (
    c: Ctx,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    width = 2.5,
  ) => {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const s = 4 + width * 1.6;
    line(
      c,
      [
        [x1, y1],
        [x2 - Math.cos(a) * s * 0.6, y2 - Math.sin(a) * s * 0.6],
      ],
      color,
      width,
    );
    poly(
      c,
      [
        [x2, y2],
        [x2 - Math.cos(a - 0.5) * s, y2 - Math.sin(a - 0.5) * s],
        [x2 - Math.cos(a + 0.5) * s, y2 - Math.sin(a + 0.5) * s],
      ],
      color,
    );
  };
  /** 長條；k 是 0～1 */
  const bar = (
    c: Ctx,
    x: number,
    y: number,
    w: number,
    h: number,
    k: number,
    color: string,
    back = '#00000066',
  ) => {
    box(c, x, y, w, h, h / 2, back);
    if (k > 0.001) {
      c.save();
      c.beginPath();
      c.roundRect(x, y, w, h, h / 2);
      c.clip();
      c.fillStyle = color;
      c.fillRect(x, y, w * clamp(k), h);
      c.restore();
    }
  };

  /* ---------- 場景 ---------- */
  const SCENES: Record<Theme, readonly [string, string, string, string, string, string]> = {
    /* 天上、天邊、遠景、近景、地面、地面的邊 */
    night: ['#141833', '#3b3d72', '#2a2d5a', '#1d2046', '#39466a', '#7fa0c8'],
    cave: ['#0e131b', '#25303f', '#1c2533', '#151c28', '#3a4356', '#75829b'],
    castle: ['#1a1628', '#3b3250', '#2f2742', '#251f36', '#463d58', '#9a8bb0'],
    snow: ['#2b4468', '#9bb8d6', '#6f90b6', '#4d6d94', '#c3d3e6', '#ffffff'],
    forest: ['#12302f', '#3f7560', '#275546', '#1a3f36', '#3e5636', '#9ac56f'],
    dusk: ['#33204c', '#e28a63', '#8a4a66', '#5d3355', '#553650', '#e09a7a'],
    lab: ['#171b27', '#171b27', '#171b27', '#171b27', '#2a3042', '#5b6680'],
  };
  /** 背景：山、樹、城垛各兩層；cam 是鏡頭的位置，遠的動得慢 */
  const scene = (
    c: Ctx,
    w: number,
    h: number,
    theme: Theme,
    ground: number,
    cam = 0,
    layers: readonly [number, number] = [0.2, 0.5],
  ) => {
    const S = SCENES[theme];
    const g = c.createLinearGradient(0, 0, 0, Math.max(1, ground));
    g.addColorStop(0, S[0]);
    g.addColorStop(1, S[1]);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    if (theme === 'lab') {
      c.strokeStyle = '#232939';
      c.lineWidth = 1;
      c.beginPath();
      for (let x = 32 - (((cam % 32) + 32) % 32); x < w; x += 32) {
        c.moveTo(x, 0);
        c.lineTo(x, h);
      }
      for (let y = ground % 32; y < h; y += 32) {
        c.moveTo(0, y);
        c.lineTo(w, y);
      }
      c.stroke();
      return;
    }
    if (theme === 'night' || theme === 'dusk') {
      if (theme === 'night')
        for (let i = 0; i < 26; i++)
          dot(c, hash(i, 1) * w, hash(i, 2) * ground * 0.7, 0.6 + hash(i, 3), '#ffffffaa');
      const mx = w * 0.82 - cam * 0.03;
      dot(
        c,
        mx,
        ground * (theme === 'night' ? 0.34 : 0.62),
        17,
        theme === 'night' ? '#f4efd2' : '#ffd9a0',
      );
      if (theme === 'night') dot(c, mx + 7, ground * 0.3, 14, '#272a55');
    }
    for (let L = 0; L < 2; L++) {
      const k = layers[L]!;
      const off = cam * k;
      const step = L ? 46 : 78;
      const first = Math.floor(off / step) - 1;
      c.fillStyle = S[2 + L]!;
      for (let i = first; i * step - off < w + step; i++) {
        const x = i * step - off;
        const tall = ground * (L ? 0.2 + hash(i, 7) * 0.2 : 0.42 + hash(i, 5) * 0.28);
        const y = ground - tall;
        if (theme === 'forest') {
          c.fillRect(x + step * 0.46, y + tall * 0.4, step * 0.1, tall);
          for (let n = 0; n < 3; n++) {
            const ty = y + n * tall * 0.24;
            const r = step * (0.26 + n * 0.12);
            path(
              c,
              [
                [x + step / 2, ty - 6],
                [x + step / 2 + r, ty + tall * 0.34],
                [x + step / 2 - r, ty + tall * 0.34],
              ],
              true,
            );
            c.fill();
          }
        } else if (theme === 'castle') {
          c.fillRect(x, y + 10, step + 1, tall);
          for (let n = 0; n < 3; n++) c.fillRect(x + (n * step) / 3, y, step / 6, 12);
        } else if (theme === 'night' && L) {
          c.fillRect(x + 3, y + 8, step - 8, tall);
          path(
            c,
            [
              [x - 1, y + 9],
              [x + step / 2 - 1, y - 9],
              [x + step - 1, y + 9],
            ],
            true,
          );
          c.fill();
          if (hash(i, 9) > 0.45) {
            c.fillStyle = '#ffd37a99';
            c.fillRect(x + 14, y + 17, 7, 8);
            c.fillStyle = S[3];
          }
        } else if (theme === 'cave') {
          path(
            c,
            [
              [x, ground],
              [x + step * 0.3, y + 14],
              [x + step * 0.55, y + 24],
              [x + step, ground],
            ],
            true,
          );
          c.fill();
          path(
            c,
            [
              [x + 8, 0],
              [x + step * 0.4, tall * 0.55],
              [x + step * 0.72, 0],
            ],
            true,
          );
          c.fill();
        } else {
          path(
            c,
            [
              [x - step * 0.4, ground + 1],
              [x + step * 0.5, y],
              [x + step * 1.4, ground + 1],
            ],
            true,
          );
          c.fill();
          if (theme === 'snow' && !L) {
            c.fillStyle = '#e8f1fb';
            path(
              c,
              [
                [x + step * 0.5, y],
                [x + step * 0.7, y + tall * 0.23],
                [x + step * 0.5, y + tall * 0.17],
                [x + step * 0.3, y + tall * 0.23],
              ],
              true,
            );
            c.fill();
            c.fillStyle = S[2];
          }
        }
      }
    }
  };
  /** 一塊地：上緣有亮邊 */
  const land = (c: Ctx, x: number, y: number, w: number, h: number, theme: Theme, seed = 0) => {
    const S = SCENES[theme];
    c.fillStyle = S[4];
    c.fillRect(x, y, w, h);
    c.fillStyle = '#00000022';
    for (let i = 0; i < w / 26; i++) {
      const bx = i * 26 + hash(i, seed) * 14;
      if (bx < w - 9) c.fillRect(x + bx, y + 9 + hash(i, seed + 3) * Math.max(0, h - 18), 9, 4);
    }
    c.fillStyle = S[5];
    c.fillRect(x, y, w, 4);
  };
  /** 兩塊地中間的深坑 */
  const pit = (c: Ctx, x: number, y: number, w: number, h: number) => {
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#0a0c1466');
    g.addColorStop(0.5, '#0a0c14ee');
    g.addColorStop(1, '#0a0c14');
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
  };
  /** 常用的一整格：背景加平地 */
  const stage = (c: Ctx, w: number, h: number, theme: Theme, ground: number, cam = 0) => {
    scene(c, w, h, theme, ground, cam);
    land(c, 0, ground, w, h - ground, theme);
  };
  /** 蓋上一層黑，只在 lights 的地方挖開；[x, y, 半徑, 強度] */
  let veil: HTMLCanvasElement | null = null;
  const dark = (
    c: Ctx,
    w: number,
    h: number,
    amount: number,
    lights: readonly (readonly [number, number, number, number?])[],
    color = '#070912',
  ) => {
    veil ??= document.createElement('canvas');
    veil.width = w;
    veil.height = h;
    const v = veil.getContext('2d');
    if (!v) return;
    v.globalCompositeOperation = 'source-over';
    v.fillStyle = color;
    v.globalAlpha = clamp(amount);
    v.fillRect(0, 0, w, h);
    v.globalAlpha = 1;
    v.globalCompositeOperation = 'destination-out';
    for (const [x, y, r, k = 1] of lights) {
      const g = v.createRadialGradient(x, y, 0, x, y, Math.max(1, r));
      g.addColorStop(0, alpha('#000000', k));
      g.addColorStop(0.45, alpha('#000000', k * 0.62));
      g.addColorStop(1, '#00000000');
      v.fillStyle = g;
      v.fillRect(x - r, y - r, r * 2, r * 2);
    }
    c.drawImage(veil, 0, 0);
  };
  const torch = (c: Ctx, x: number, y: number, t: number) => {
    box(c, x - 2, y, 4, 16, 1, '#6b4a35');
    const f = 1 + noise(t * 7, x) * 0.18;
    glow(c, x, y - 5, 42 * f, C.fire, 0.55);
    poly(
      c,
      [
        [x - 5, y + 1],
        [x - 4, y - 6],
        [x + noise(t * 9, x + 3) * 2, y - 15 * f],
        [x + 4, y - 6],
        [x + 5, y + 1],
      ],
      C.fire,
    );
    dot(c, x, y - 3, 3, '#ffe3a0');
  };
  const spikes = (c: Ctx, x: number, y: number, w: number, size = 14) => {
    const n = Math.max(1, Math.round(w / size));
    for (let i = 0; i < n; i++) {
      const a = x + (i * w) / n;
      const b = a + w / n;
      poly(
        c,
        [
          [a, y],
          [(a + b) / 2, y - size * 1.2],
          [b, y],
        ],
        '#cdd3e2',
      );
      poly(
        c,
        [
          [(a + b) / 2, y - size * 1.2],
          [b, y],
          [(a + b) / 2, y],
        ],
        '#8b93aa',
      );
    }
  };
  const coin = (c: Ctx, x: number, y: number, t: number, r = 7) => {
    const k = Math.abs(Math.cos(t * 3));
    c.save();
    c.translate(x, y);
    c.scale(Math.max(0.15, k), 1);
    dot(c, 0, 0, r, '#e79a2c');
    dot(c, 0, 0, r * 0.74, '#ffd86a');
    c.restore();
  };
  const crate = (c: Ctx, x: number, y: number, s: number) => {
    box(c, x - s / 2, y - s, s, s, 2, '#9a6a42');
    c.strokeStyle = '#5f3d26';
    c.lineWidth = 2;
    c.strokeRect(x - s / 2 + 2, y - s + 2, s - 4, s - 4);
    line(
      c,
      [
        [x - s / 2 + 3, y - 3],
        [x + s / 2 - 3, y - s + 3],
      ],
      '#5f3d26',
      2,
    );
  };
  const flag = (c: Ctx, x: number, y: number, t: number, color: string = C.hot) => {
    line(
      c,
      [
        [x, y],
        [x, y - 38],
      ],
      '#d8dbe6',
      3,
    );
    poly(
      c,
      [
        [x + 1, y - 38],
        [x + 24, y - 31 + Math.sin(t * 5) * 2],
        [x + 1, y - 22],
      ],
      color,
    );
  };
  const heart = (c: Ctx, x: number, y: number, s: number, color: string) => {
    c.beginPath();
    c.moveTo(x, y + s * 0.42);
    c.bezierCurveTo(x - s * 0.85, y - s * 0.1, x - s * 0.42, y - s * 0.72, x, y - s * 0.24);
    c.bezierCurveTo(x + s * 0.42, y - s * 0.72, x + s * 0.85, y - s * 0.1, x, y + s * 0.42);
    c.fillStyle = color;
    c.fill();
  };

  /* ---------- 角色 ---------- */
  const shadow = (c: Ctx, x: number, y: number, up: number, w: number) => {
    const k = clamp(1 - up / 130, 0.25, 1);
    c.beginPath();
    c.ellipse(x, y + 2, (w / 2) * k, 4 * k, 0, 0, TAU);
    c.fillStyle = alpha('#000000', 0.36 * k);
    c.fill();
  };
  /** 披斗篷的冒險者（(x, y) 是腳底）；guard 是拿長槍的守衛 */
  const man = (c: Ctx, x: number, y: number, o: Man = {}) => {
    const { h = 44, face = 1, run = null, lean = 0, sx = 1, sy = 1, arm, flat, alpha: a = 1 } = o;
    const main = o.color ?? (o.guard ? '#c25f6a' : '#4f8fe0');
    const p = (color: string) => flat ?? color;
    const dark = p(mix(main, '#10121c', 0.38));
    c.save();
    c.globalAlpha *= a;
    c.translate(x, y);
    c.scale((face * sx * h) / 44, (sy * h) / 44);
    const moving = run !== null;
    const bob = moving ? Math.abs(Math.sin(run)) * 1.6 : 0;
    /* 腳 */
    for (const side of [0, 1]) {
      let fx = side ? 4 : -4;
      let fy = 0;
      if (o.air) {
        fx = side ? 7 : -7;
        fy = side ? -5 : -1;
      } else if (moving) {
        const q = run + side * Math.PI;
        fx = Math.sin(q) * 9.5;
        fy = -Math.max(0, Math.cos(q)) * 7;
      }
      const hip: [number, number] = [side ? 2 : -2, -14 - bob];
      line(c, [hip, [(hip[0] + fx) / 2 + 2, (hip[1] + fy) / 2], [fx, fy - 2]], p('#39415c'), 5);
      box(c, fx - 3, fy - 4, 9, 4, 2, p('#232838'));
    }
    c.translate(0, -bob);
    c.translate(0, -13);
    c.rotate(lean);
    c.translate(0, 13);
    /* 斗篷 */
    const [cx, cy] = o.cape ?? [moving ? -15 : -7, moving ? 15 : 20];
    c.beginPath();
    c.moveTo(4, -29);
    c.quadraticCurveTo(-8, -29, -5 + cx, -28 + cy);
    c.quadraticCurveTo(-2 + cx * 0.4, -25 + cy, 1, -13);
    c.closePath();
    c.fillStyle = dark;
    c.fill();
    /* 身體 */
    box(c, -6.5, -29, 13, 18, 5, p(mix(main, '#ffffff', 0.12)));
    box(c, -6.5, -17, 13, 3, 1, p('#2a2f42'));
    /* 頭與兜帽 */
    dot(c, 1, -35, 8.6, p(main));
    poly(
      c,
      [
        [-6, -40],
        [-13, -37],
        [-6, -31],
      ],
      p(main),
    );
    if (o.guard) {
      box(c, -8, -44, 18, 6, 3, p('#aab2c6'));
      poly(
        c,
        [
          [-1, -44],
          [2, -51],
          [5, -44],
        ],
        p('#aab2c6'),
      );
    }
    dot(c, 4, -34.5, 5.6, p('#ffdcb8'));
    if (!flat) {
      c.fillStyle = '#23273a';
      if (o.hurt) {
        c.fillRect(4.5, -36, 4.5, 1.6);
        c.fillRect(5.2, -32, 3, 1.6);
      } else c.fillRect(5.6, -37, 2, 4);
    }
    /* 手 */
    if (arm !== undefined) {
      const hx = 3 + Math.cos(arm) * 12;
      const hy = -24 + Math.sin(arm) * 12;
      line(
        c,
        [
          [2, -25],
          [hx, hy],
        ],
        p(mix(main, '#ffffff', 0.28)),
        5,
      );
      dot(c, hx, hy, 3, p('#ffdcb8'));
    } else {
      const s = moving ? Math.sin(run) * 8 : 0;
      line(
        c,
        [
          [1, -25],
          [3 + s, -16],
        ],
        p(mix(main, '#ffffff', 0.28)),
        5,
      );
    }
    c.restore();
  };
  /** 手的位置（給 man 的 arm 用同樣的角度） */
  const hand = (x: number, y: number, arm: number, face = 1, h = 44): [number, number] => [
    x + ((3 + Math.cos(arm) * 12) * face * h) / 44,
    y + ((-24 + Math.sin(arm) * 12) * h) / 44,
  ];
  const sword = (c: Ctx, x: number, y: number, ang: number, len: number, color = '#e9eefb') => {
    c.save();
    c.translate(x, y);
    c.rotate(ang);
    box(c, -7, -2, 9, 4, 2, '#7a5537');
    box(c, 1, -6, 4, 12, 2, '#e2b04a');
    poly(
      c,
      [
        [5, -3.4],
        [len - 8, -3.4],
        [len, 0],
        [len - 8, 3.4],
        [5, 3.4],
      ],
      color,
    );
    line(
      c,
      [
        [7, 0],
        [len - 9, 0],
      ],
      '#9aa6c4',
      1,
    );
    c.restore();
  };
  /** 刀光：從 a0 掃到 a1 */
  const slash = (
    c: Ctx,
    x: number,
    y: number,
    r: number,
    a0: number,
    a1: number,
    color: string,
    a = 0.8,
  ) => {
    const n = 14;
    const out: [number, number][] = [];
    const back: [number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const q = lerp(a0, a1, k);
      out.push([x + Math.cos(q) * r, y + Math.sin(q) * r]);
      const inner = r * (1 - 0.42 * k);
      back.unshift([x + Math.cos(q) * inner, y + Math.sin(q) * inner]);
    }
    poly(c, [...out, ...back], alpha(color, a));
  };
  /** 石頭巨人 */
  const golem = (
    c: Ctx,
    x: number,
    y: number,
    o: {
      h?: number;
      face?: number;
      lean?: number;
      flat?: string;
      sx?: number;
      sy?: number;
      arm?: number;
      eye?: string;
      color?: string;
    } = {},
  ) => {
    const { h = 66, face = 1, lean = 0, sx = 1, sy = 1, arm = 0.9, flat } = o;
    const p = (color: string) => flat ?? color;
    const m = o.color ?? C.stone;
    c.save();
    c.translate(x, y);
    c.scale((face * sx * h) / 66, (sy * h) / 66);
    c.rotate(lean);
    box(c, -17, -17, 14, 17, 4, p(mix(m, '#000000', 0.36)));
    box(c, 4, -17, 14, 17, 4, p(mix(m, '#000000', 0.26)));
    box(c, -21, -53, 42, 40, 12, p(m));
    box(c, -21, -53, 42, 12, 9, p(mix(m, '#ffffff', 0.2)));
    box(c, -5, -66, 23, 19, 6, p(mix(m, '#ffffff', 0.1)));
    if (!flat) {
      box(c, 6, -59, 9, 5, 2, '#262a3a');
      box(c, 8, -58.5, 5, 4, 2, o.eye ?? '#ffd45e');
      line(
        c,
        [
          [-13, -36],
          [-6, -31],
          [-9, -24],
        ],
        '#00000044',
        2,
      );
    }
    const hx = 6 + Math.cos(arm) * 25;
    const hy = -42 + Math.sin(arm) * 25;
    line(
      c,
      [
        [4, -42],
        [hx, hy],
      ],
      p(mix(m, '#ffffff', 0.14)),
      11,
    );
    dot(c, hx, hy, 9, p(mix(m, '#ffffff', 0.26)));
    c.restore();
  };
  const slime = (
    c: Ctx,
    x: number,
    y: number,
    o: {
      s?: number;
      sx?: number;
      sy?: number;
      color?: string;
      flat?: string;
      face?: number;
      mad?: boolean;
    } = {},
  ) => {
    const { s = 30, sx = 1, sy = 1, color = C.slime, flat, face = 1 } = o;
    c.save();
    c.translate(x, y);
    c.scale((sx * s) / 30, (sy * s) / 30);
    c.beginPath();
    c.moveTo(-17, 0);
    c.bezierCurveTo(-20, -15, -11, -26, 0, -26);
    c.bezierCurveTo(11, -26, 20, -15, 17, 0);
    c.quadraticCurveTo(0, 4, -17, 0);
    c.fillStyle = flat ?? color;
    c.fill();
    if (!flat) {
      c.beginPath();
      c.ellipse(-7, -18, 4, 2.6, -0.6, 0, TAU);
      c.fillStyle = '#ffffff88';
      c.fill();
      c.fillStyle = '#1d2a22';
      c.fillRect(face * 4 - 5, -13, 3, 5);
      c.fillRect(face * 4 + 3, -13, 3, 5);
      if (o.mad)
        line(
          c,
          [
            [face * 4 - 7, -17],
            [face * 4 - 1, -14.5],
            [face * 4 + 1, -14.5],
            [face * 4 + 7, -17],
          ],
          '#1d2a22',
          2,
        );
    }
    c.restore();
  };

  /* ---------- 火花 ---------- */
  const burst = (
    list: Spark[],
    x: number,
    y: number,
    n: number,
    o: {
      v?: number;
      dir?: number;
      wide?: number;
      life?: number;
      color?: string;
      r?: number;
      g?: number;
    } = {},
  ) => {
    const {
      v = 150,
      dir = -Math.PI / 2,
      wide = TAU,
      life = 0.45,
      color = C.hot,
      r = 2.4,
      g = 420,
    } = o;
    for (let i = 0; i < n; i++) {
      const k = list.length * 7 + i * 13 + Math.round(x);
      const q = dir + (hash(k, 21) - 0.5) * wide;
      const s = v * (0.35 + hash(k, 22) * 0.65);
      const L = life * (0.6 + hash(k, 23) * 0.6);
      list.push({ x, y, vx: Math.cos(q) * s, vy: Math.sin(q) * s, life: L, max: L, r, g, color });
    }
  };
  const fly = (list: Spark[], dt: number) => {
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i]!;
      p.life -= dt;
      if (p.life <= 0) {
        list.splice(i, 1);
        continue;
      }
      p.vy += p.g * dt;
      p.vx *= 1 - 2 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  };
  const sparks = (c: Ctx, list: readonly Spark[]) => {
    for (const p of list)
      dot(c, p.x, p.y, p.r * (0.3 + 0.7 * (p.life / p.max)), alpha(p.color, p.life / p.max + 0.2));
  };

  /* ---------- 圖表 ---------- */
  /** 時間軸：from～to 秒；段落、記號與現在的位置 */
  const strip = (
    c: Ctx,
    x: number,
    y: number,
    w: number,
    o: {
      from: number;
      to: number;
      now?: number | null;
      spans?: readonly { a: number; b: number; color: string; label?: string }[];
      marks?: readonly { t: number; color: string; label?: string; align?: CanvasTextAlign }[];
      left?: string;
      right?: string;
    },
  ) => {
    const X = (t: number) => x + clamp((t - o.from) / (o.to - o.from)) * w;
    box(c, x - 10, y - 16, w + 20, 32, 6, alpha(C.bg, 0.78));
    box(c, x, y - 1, w, 3, 1.5, C.line);
    for (const s of o.spans ?? []) {
      if (s.b <= s.a) continue;
      box(c, X(s.a), y - 5, Math.max(2, X(s.b) - X(s.a)), 11, 3, alpha(s.color, 0.55));
      if (s.label) text(c, s.label, (X(s.a) + X(s.b)) / 2, y + 4, C.ink, 12, 'center', 700);
    }
    for (const m of o.marks ?? []) {
      if (m.t < o.from || m.t > o.to) continue;
      box(c, X(m.t) - 1.5, y - 10, 3, 21, 1.5, m.color);
      if (m.label) {
        const al = m.align ?? 'left';
        text(
          c,
          m.label,
          X(m.t) + (al === 'left' ? 6 : al === 'right' ? -6 : 0),
          y - 4,
          m.color,
          12,
          al,
          700,
        );
      }
    }
    if (o.now !== null && o.now !== undefined && o.now >= o.from && o.now <= o.to)
      poly(
        c,
        [
          [X(o.now), y - 2],
          [X(o.now) - 5, y + 9],
          [X(o.now) + 5, y + 9],
        ],
        C.ink,
      );
    if (o.left) text(c, o.left, x - 2, y + 14, C.mute, 11);
    if (o.right) text(c, o.right, x + w + 2, y + 14, C.mute, 11, 'right');
  };
  /** 折線：list 由舊到新，lo～hi */
  const graph = (
    c: Ctx,
    x: number,
    y: number,
    w: number,
    h: number,
    list: readonly number[],
    o: {
      lo: number;
      hi: number;
      color: string;
      n?: number;
      back?: boolean;
      zero?: boolean;
      width?: number;
    },
  ) => {
    if (o.back !== false) box(c, x - 6, y - 6, w + 12, h + 12, 6, alpha(C.bg, 0.78));
    const Y = (v: number) => y + h - clamp((v - o.lo) / (o.hi - o.lo)) * h;
    if (o.zero)
      line(
        c,
        [
          [x, Y(0)],
          [x + w, Y(0)],
        ],
        C.line,
        1,
      );
    const n = o.n ?? list.length;
    if (list.length > 1)
      line(
        c,
        list.map((v, i) => [x + (i / Math.max(1, n - 1)) * w, Y(v)] as const),
        o.color,
        o.width ?? 2,
      );
  };
  const push = <T>(list: T[], v: T, max: number) => {
    list.push(v);
    if (list.length > max) list.shift();
  };
  const ms = (s: number) => `${Math.round(s * 1000)} 毫秒`;
  const secs = (s: number, d = 2) => `${s.toFixed(d)} 秒`;
  return {
    C,
    TAU,
    clamp,
    lerp,
    smooth,
    near,
    rng,
    hash,
    noise,
    alpha,
    mix,
    box,
    dot,
    ring,
    path,
    poly,
    line,
    text,
    tag,
    glow,
    arrow,
    bar,
    scene,
    land,
    pit,
    stage,
    dark,
    torch,
    spikes,
    coin,
    crate,
    flag,
    heart,
    shadow,
    man,
    hand,
    sword,
    slash,
    golem,
    slime,
    burst,
    fly,
    sparks,
    strip,
    graph,
    push,
    ms,
    secs,
  };
}
export type Kit = ReturnType<typeof makeKit>;
