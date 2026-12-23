/**
 * 像素招式的畫布（改寫自 Moveset UI 的 src/core，MIT）：一塊低解析度的像素緩衝、文字、按鈕與清單、訊息列、火花與雜訊。
 *
 * 原作每一格累加狀態；這裡改成**同樣的時間一定畫出同樣的圖**（火花的位置直接由時間算出來），動畫匯出、拖播放列與玩家的 HTML
 * 才能共用同一份畫法。`pixelCore` 自給自足：匯出玩家的 HTML 時用 `toString()` 放進去，裡面不可以用到函式外面的東西。
 */
export type RampId = 'fire' | 'volt' | 'sun' | 'ward' | 'ice' | 'blood' | 'shade';
/** 一個字：前進寬度，再來每一列的點（第 0 位是最左邊） */
export type Glyph = readonly number[];
export interface CoreConfig {
  dark: boolean;
  /** 底色；空字串是透明 */
  bg: string;
  /** 下面的訊息列 */
  bar: boolean;
  /** 已經點陣化的字；沒有的字用 font 現場轉 */
  glyphs: Record<string, Glyph>;
  font: string;
  /** 減少動態：不搖晃 */
  calm?: boolean;
}
export interface Sprite {
  w: number;
  h: number;
  d: Uint32Array;
}
export interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** 往下的加速度 */
  g?: number;
  /** 幾秒後消失 */
  l: number;
  c: number;
  s?: number;
  drag?: number;
  /** 剛飛出去時發亮 */
  hot?: boolean;
}
export interface Hue {
  l: string;
  m: string;
  d: string;
  s: string;
}
export type Rand = () => number;
export type Point = [number, number];
export type Ramp = readonly number[];

export function pixelCore(cfg: CoreConfig) {
  const OX = 10;
  const OY = 38;
  const W = 320;
  const H = cfg.bar ? 176 : 146;
  const BAR_Y = 102;
  let dark = cfg.dark;
  const main = new Uint32Array(W * H);
  let buf = main;
  let bw = W;
  let bh = H;
  let ox = OX;
  let oy = OY;

  /* ---- 顏色（記憶體裡是 ABGR） ---- */
  const known: Record<string, number> = {};
  const hex = (h: string): number => {
    const had = known[h];
    if (had !== undefined) return had;
    const n = parseInt(h.slice(1), 16);
    const v = ((255 << 24) | ((n & 255) << 16) | (((n >> 8) & 255) << 8) | (n >> 16)) >>> 0;
    known[h] = v;
    return v;
  };
  const mix = (a: string, b: string, k: number): string => {
    const p = parseInt(a.slice(1), 16);
    const q = parseInt(b.slice(1), 16);
    let r = 0;
    for (const s of [16, 8, 0]) {
      const u = (p >> s) & 255;
      r = (r << 8) | Math.round(u + (((q >> s) & 255) - u) * k);
    }
    return `#${r.toString(16).padStart(6, '0')}`;
  };
  const hue = (m: string): Hue => ({
    l: mix(m, '#ffffff', 0.45),
    m,
    d: mix(m, '#2a0a4a', 0.42),
    s: mix(m, '#1a0838', 0.5),
  });
  const C = {
    core: hex('#fffef2'),
    cream: hex('#fff3b8'),
    yellow: hex('#ffe066'),
    gold: hex('#ffb938'),
    orange: hex('#f67b30'),
    rose: hex('#d8477b'),
    violet: hex('#8a3fb0'),
    deep: hex('#4a2478'),
    ink: hex('#241339'),
  };
  /** 由亮到暗七色，再來是邊緣的網點：深色頁兩色、淺色頁兩色 */
  const RAMPS: Record<string, Ramp> = {};
  for (const [id, list] of Object.entries({
    fire: 'fffef2 fff3b8 ffe066 ffb938 f67b30 d8477b 8a3fb0 8a3fb0 4a2478 8a3fb0 d8477b',
    volt: 'fffef2 fff9c4 ffe84d ffc928 f59a1f c2603a 7a3fa0 c2603a 5a2c7c f59a1f ffc928',
    sun: 'fffef2 f6ffc4 d3f76a 8fe04e 3fbf5a 178a5c 0e5a52 178a5c 0b4440 3fbf5a 8fe04e',
    ward: 'ffffff e2fbff 9ff0f2 54cfe0 6f8ff0 a05ce0 6a3ab0 6a3ab0 3a2478 a05ce0 54cfe0',
    ice: 'ffffff eafcff b8efff 74cdf5 3f98d8 2f62ac 253a78 2f62ac 1c2a58 3f98d8 74cdf5',
    blood: 'fff4ee ffc9b8 ff8a78 f04a4a c21f3f 861236 4a0c30 861236 3a0a28 c21f3f f04a4a',
    shade: 'f4ecff d8c4ff b08af0 8455cf 5a319c 381d6c 1f1040 5a319c 1f1040 5a319c 8455cf',
  }))
    RAMPS[id] = list.split(' ').map((h) => hex(`#${h}`));
  const FIRE = RAMPS.fire as Ramp;

  /* ---- 雜訊與亂數：全部固定種子 ---- */
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  const dot = (x: number, y: number): number => BAYER[(y & 3) * 4 + (x & 3)] as number;
  const perm = new Uint8Array(512);
  {
    let s = 7;
    const a = [...Array(256).keys()];
    for (let i = 255; i > 0; i--) {
      s = (s * 16807) % 2147483647;
      const j = s % (i + 1);
      const t = a[i] as number;
      a[i] = a[j] as number;
      a[j] = t;
    }
    for (let i = 0; i < 512; i++) perm[i] = a[i & 255] as number;
  }
  const pick256 = (i: number): number => (perm[i & 255] as number) / 255;
  const noise = (x: number, y: number): number => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const h = (a: number, b: number) =>
      (perm[(perm[a & 255] as number) + (b & 255)] as number) / 255;
    return (
      (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) +
      (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v
    );
  };
  const rand = (seed: number): Rand => {
    let s = Math.imul(seed + 1, 0x9e3779b1) | 0;
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
  const ease = (t: number): number => 1 - (1 - clamp(t)) ** 3;
  const smooth = (t: number): number => {
    const k = clamp(t);
    return k * k * (3 - 2 * k);
  };

  /* ---- 點、線、光 ---- */
  const p = (x: number, y: number, c: number): void => {
    const X = Math.floor(x + ox);
    const Y = Math.floor(y + oy);
    if (X >= 0 && Y >= 0 && X < bw && Y < bh) buf[Y * bw + X] = c;
  };
  const sq = (x: number, y: number, s: number, c: number): void => {
    const X = Math.round(x - s / 2);
    const Y = Math.round(y - s / 2);
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) p(X + i, Y + j, c);
  };
  const rect = (x: number, y: number, w: number, h: number, c: string | number): void => {
    const q = typeof c === 'string' ? hex(c) : c;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p(x + i, y + j, q);
  };
  const line = (x0: number, y0: number, x1: number, y1: number, c: number, s = 1): void => {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) sq(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, s, c);
  };
  const band = (x: number, y: number, r: number, R: Ramp): void => {
    const i =
      r < 0.5
        ? 0
        : r < 0.64
          ? 1
          : r < 0.76
            ? 2
            : r < 0.88
              ? 3
              : r < 1
                ? 4
                : r < 1.1
                  ? 5
                  : r < 1.2
                    ? 6
                    : -1;
    if (i >= 0) p(x, y, R[i] as number);
    else if (r < 1.62 && ((1.62 - r) / 0.42) * 0.72 > dot(x, y))
      p(x, y, R[(dark ? 7 : 9) + (r < 1.35 ? 0 : 1)] as number);
  };
  /** 一團光；spikes 是尖角的數量，長短一直閃 */
  const orb = (cx: number, cy: number, r: number, t: number, R: Ramp = FIRE, spikes = 0): void => {
    if (r <= 0.05) return;
    const reach = r * (spikes ? 3.5 : 2.1) + 3;
    const f = Math.floor(t * 20);
    const len: number[] = [];
    for (let i = 0; i < spikes; i++)
      len.push((i % 2 ? 0.28 : 0.8) + pick256(f * 17 + i * 29) * 0.35);
    for (let y = Math.floor(cy - reach); y <= cy + reach; y++)
      for (let x = Math.floor(cx - reach); x <= cx + reach; x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const d = Math.hypot(dx, dy) || 0.01;
        if (d > reach) continue;
        let k: number;
        if (spikes) {
          const q = (((Math.atan2(dy, dx) + Math.PI) / 6.2832) * spikes + f * 0.37) % spikes;
          const i = Math.floor(q);
          const e = 1 - Math.abs(q - i - 0.5) * 2;
          k = 0.82 + (len[i % spikes] as number) * e * e;
        } else k = 1 + (noise((dx / d) * 2 + 20, (dy / d) * 2 + 20 + t * 9) - 0.5) * 0.3;
        band(x, y, d / (r * k), R);
      }
  };
  /** 粗的折線：一次畫一種顏色，才會一層包一層 */
  const path = (pts: readonly Point[], s0: number, s1: number, c: number, dith = false): void => {
    const n = pts.length - 1;
    for (let i = 0; i < n; i++) {
      const [x0, y0] = pts[i] as Point;
      const [x1, y1] = pts[i + 1] as Point;
      const m = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
      for (let j = 0; j <= m; j++) {
        const s = Math.max(1, Math.round(s0 + ((s1 - s0) * (i + j / m)) / n));
        const X = Math.round(x0 + ((x1 - x0) * j) / m - s / 2);
        const Y = Math.round(y0 + ((y1 - y0) * j) / m - s / 2);
        for (let v = 0; v < s; v++)
          for (let u = 0; u < s; u++) if (!dith || (X + u + Y + v) & 1) p(X + u, Y + v, c);
      }
    }
  };
  /** 閃電 */
  const volt = (pts: readonly Point[], w: number, R: Ramp, taper = 0.55): void => {
    if (w <= 1) {
      path(pts, 3, 2, R[4] as number);
      path(pts, 1, 1, R[1] as number);
      return;
    }
    if (w > 2) path(pts, w + 7, (w + 7) * taper, R[dark ? 7 : 9] as number, true);
    path(pts, w + 4, (w + 4) * taper, R[5] as number);
    path(pts, w + 2, (w + 2) * taper, R[3] as number);
    path(pts, w, w * taper, R[1] as number);
    if (w > 3) path(pts, w - 3, (w - 3) * taper, R[0] as number);
  };
  /** 兩點之間的閃電路線：同樣的種子永遠是同一條 */
  const jag = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    n: number,
    amp: number,
    s: number,
    wild = false,
  ): Point[] => {
    const L = Math.hypot(x1 - x0, y1 - y0) || 1;
    const nx = -(y1 - y0) / L;
    const ny = (x1 - x0) / L;
    const r = (i: number) => pick256(s * 31 + i * 57);
    const out: Point[] = [[x0, y0]];
    for (let i = 1; i < n; i++) {
      const k = (i + (r(i) - 0.5) * 0.5) / n;
      const side = wild ? (r(i + 80) > 0.5 ? 1 : -1) * (0.3 + r(i + 90)) : i & 1 ? 1 : -1;
      const o = (r(i + 40) * 0.6 + 0.4) * side * amp * Math.min(1, (1 - k) * 2.2 + 0.15);
      out.push([x0 + (x1 - x0) * k + nx * o, y0 + (y1 - y0) * k + ny * o]);
    }
    out.push([x1, y1]);
    return out;
  };
  /** 光束：越遠越粗，外面套著往前跑的光環 */
  const beam = (
    ax: number,
    ay: number,
    bx: number,
    by: number,
    w0: number,
    w1: number,
    t: number,
    amp: number,
    R: Ramp,
  ): void => {
    const L = Math.hypot(bx - ax, by - ay) || 1;
    const dx = (bx - ax) / L;
    const dy = (by - ay) / L;
    const wide = (k: number) => (w0 + (w1 - w0) * k) * amp;
    const at = (u: number, v: number): Point => [ax + dx * u - dy * v, ay + dy * u + dx * v];
    const rings = (front: boolean) => {
      for (let o = (t * 150) % 30; o < L - 4; o += 30) {
        const w = wide(o / L) * 1.34;
        let q: Point | null = null;
        for (let i = 0; i <= 28; i++) {
          const a = (front ? -Math.PI / 2 : Math.PI / 2) + (Math.PI * i) / 28;
          const z = at(o + Math.cos(a) * w * 0.4, Math.sin(a) * w);
          if (q) {
            line(q[0], q[1], z[0], z[1], R[front ? 3 : 6] as number, front ? 3 : 2);
            if (front) line(q[0], q[1], z[0], z[1], R[0] as number);
          }
          q = z;
        }
      }
    };
    rings(false);
    const M = Math.max(w0, w1) * 1.9;
    for (let y = Math.floor(Math.min(ay, by) - M); y < Math.max(ay, by) + M; y++)
      for (let x = Math.floor(Math.min(ax, bx) - M); x < Math.max(ax, bx) + M; x++) {
        const px = x + 0.5 - ax;
        const py = y + 0.5 - ay;
        const u = px * dx + py * dy;
        const v = py * dx - px * dy;
        const w = wide(clamp(u / L));
        if (w < 0.4) continue;
        let r = Math.hypot(v, u < 0 ? -u : u > L ? u - L : 0) / w;
        if (r > 1.9) continue;
        const edge = noise(u * 0.07 - t * 16, v > 0 ? 3 : 90) - 0.5;
        const streak = noise(u * 0.045 - t * 20, v * 0.62 + 50) - 0.5;
        r = r * (1 - edge * 0.5) - streak * 0.42 * clamp(r * 1.6);
        band(x, y, r, R);
      }
    rings(true);
    for (let n = 0; n < 3; n++) {
      const s = Math.floor(t * 15) * 31 + n * 977;
      const r = (i: number) => pick256(s + i * 13);
      let u = r(0) * L * 0.7;
      let q: Point | null = null;
      for (let i = 0; i <= 7 && u <= L; i++) {
        const z = at(u, (n % 2 ? 1 : -1) * wide(clamp(u / L)) * (0.95 + r(i + 1) * 0.75));
        if (q) {
          line(q[0], q[1], z[0], z[1], R[5] as number, 2);
          line(q[0], q[1], z[0], z[1], R[1] as number);
        }
        q = z;
        u += 4 + r(i + 20) * 7;
      }
    }
  };
  /** 一團灰塵：先脹大，再一點一點散掉（k 0～1） */
  const puff = (x: number, y: number, r: number, k: number, tone: readonly number[]): void => {
    const q = r * (k < 0.3 ? 0.5 + k * 1.7 : 1);
    for (let j = Math.floor(-q - 1); j <= q + 1; j++)
      for (let i = Math.floor(-q - 1); i <= q + 1; i++) {
        const d = Math.hypot(i, j);
        if (d > q) continue;
        const X = Math.round(x + i);
        const Y = Math.round(y + j);
        if (k > 0.5 && (k - 0.5) * 2.2 > dot(X, Y)) continue;
        p(X, Y, tone[d > q - 1 ? 2 : j > q * 0.3 ? 1 : 0] as number);
      }
  };
  const DUST = [hex('#ffffff'), hex('#dcd3e6'), hex('#8f84a6')];

  /* ---- 火花：位置由時間直接算出來 ---- */
  const fly = (t: number, o: Spark): void => {
    if (t < 0 || t >= o.l) return;
    const k = t / o.l;
    const dr = o.drag ?? 1.6;
    const q = (1 - Math.exp(-dr * t)) / dr;
    const x = Math.round(o.x + o.vx * q);
    const y = Math.round(o.y + o.vy * (dr > 2 ? q : t) + ((o.g ?? 0) * t * t) / 2);
    if (k > 0.75 && (x + y) & 1) return;
    sq(x, y, o.s ?? 1, o.hot && k < 0.3 ? (k < 0.12 ? C.core : C.gold) : o.c);
  };
  /** 一次噴出 n 顆；ms 是噴出之後過了多久 */
  const burst = (
    ms: number,
    n: number,
    seed: number,
    make: (r: Rand, i: number) => Spark,
  ): void => {
    if (ms < 0 || ms > 2000) return;
    for (let i = 0; i < n; i++) fly(ms / 1000, make(rand(seed * 1009 + i), i));
  };
  /** from～to（毫秒）之間每秒冒出 rate 個，各活 life 秒：draw 拿到自己的亂數、進度與年紀（秒） */
  const each = (
    ms: number,
    from: number,
    to: number,
    rate: number,
    life: number,
    seed: number,
    draw: (r: Rand, k: number, age: number, i: number) => void,
  ): void => {
    const step = 1000 / rate;
    const end = Math.min(ms, to);
    for (
      let i = Math.max(0, Math.floor((ms - from - life * 1000) / step));
      from + i * step < end;
      i++
    ) {
      const age = (ms - from - i * step) / 1000;
      if (age >= 0 && age < life) draw(rand(seed * 1013 + i), age / life, age, i);
    }
  };
  const stream = (
    ms: number,
    from: number,
    to: number,
    rate: number,
    seed: number,
    make: (r: Rand, i: number) => Spark,
  ): void => each(ms, from, to, rate, 1.4, seed, (r, _k, age, i) => fly(age, make(r, i)));
  /** 往上飄的小星星（治好、完成） */
  const twinkle = (ms: number, x: number, y: number, w: number, h: number, seed: number): void => {
    const R = RAMPS.sun as Ramp;
    for (let i = 0; i < 10; i++) {
      const r = rand(seed * 31 + i);
      const X = Math.round(x + r() * w);
      const Y = y + h - r() * h;
      const z = 2 + Math.floor(r() * 3);
      const k = ms / (500 + r() * 500);
      if (k < 0 || k >= 1) continue;
      const q = Math.round(Math.sin(k * Math.PI) * z);
      const v = Math.round(Y - k * 24);
      for (let j = -q; j <= q; j++) {
        p(X + j, v, R[dark ? 2 : 4] as number);
        p(X, v + j, R[dark ? 2 : 4] as number);
      }
      p(X, v, R[dark ? 0 : 3] as number);
    }
  };
  const quake = (T: number, m: number): Point => {
    if (cfg.calm || m <= 0) return [0, 0];
    const f = Math.floor(T * 50);
    return [
      Math.round((pick256(f * 37 + 11) - 0.5) * 2.4 * m),
      Math.round((pick256(f * 53 + 97) - 0.5) * 1.8 * m),
    ];
  };

  /* ---- 文字 ---- */
  let scratch: CanvasRenderingContext2D | null = null;
  const glyph = (ch: string): Glyph => {
    const had = cfg.glyphs[ch];
    if (had) return had;
    let made: number[] | null = null;
    if (typeof document !== 'undefined') {
      scratch ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      if (scratch) {
        const x = scratch;
        x.canvas.width = 16;
        x.canvas.height = 14;
        x.font = `12px ${cfg.font}`;
        x.fillStyle = '#000';
        x.fillText(ch, 1, 10);
        const d = x.getImageData(0, 0, 16, 14).data;
        made = [Math.min(15, Math.max(1, Math.round(x.measureText(ch).width)))];
        for (let j = 0; j < 14; j++) {
          let row = 0;
          for (let i = 0; i < 16; i++) if ((d[(j * 16 + i) * 4 + 3] as number) > 110) row |= 1 << i;
          made.push(row);
        }
      }
    }
    /* 沒有畫布（單元測試）時：全形字畫一個方框 */
    made ??= ch === ' ' ? [5] : [ch.charCodeAt(0) < 256 ? 7 : 12, 0, 1022, 514, 514, 514, 1022];
    cfg.glyphs[ch] = made;
    return made;
  };
  const width = (s: string, bold = 0): number => {
    let w = 0;
    for (const ch of s) w += (glyph(ch)[0] as number) + bold;
    return w;
  };
  /** 太長就截斷加「…」 */
  const cut = (s: string, w: number, bold = 0): string => {
    if (width(s, bold) <= w) return s;
    const all = Array.from(s);
    while (all.length && width(`${all.join('')}…`, bold) > w) all.pop();
    return `${all.join('')}…`;
  };
  /** 左上角在 (x, y)，一行高 12；n 是只畫前幾個字 */
  const text = (
    s: string,
    x: number,
    y: number,
    c: string | number,
    { bold = 0, n = 999, z = 1 }: { bold?: number; n?: number; z?: number } = {},
  ): void => {
    const q = typeof c === 'string' ? hex(c) : c;
    let X = Math.round(x);
    const Y = Math.round(y);
    let left = n;
    for (const ch of s) {
      if (left-- <= 0) return;
      const g = glyph(ch);
      for (let j = 1; j < g.length; j++) {
        const thin = g[j] as number;
        /* 粗體往右多畫一點，但是不把筆畫之間只有一點寬的空隙填滿，筆畫多的字才看得清楚 */
        const row = bold ? thin | ((thin << 1) & ~(thin >> 1)) : thin;
        if (row)
          for (let i = 0; i < 17; i++)
            if (row & (1 << i))
              for (let v = 0; v < z; v++)
                for (let u = 0; u < z; u++) p(X + (i - 1) * z + u, Y + (j - 1) * z + v, q);
      }
      X += ((g[0] as number) + bold) * z;
    }
  };
  /** 照寬度換行 */
  const wrap = (s: string, w: number, max: number): string[] => {
    const out: string[] = [];
    for (const para of s.split('\n')) {
      let cur = '';
      for (const ch of para) {
        if (cur && width(cur + ch) > w) {
          out.push(cur);
          cur = '';
        }
        cur += ch;
      }
      out.push(cur);
    }
    if (out.length > max) {
      const rest = out.slice(max - 1).join('');
      out.length = max - 1;
      out.push(cut(rest, w));
    }
    return out;
  };
  /** {名稱} 換成內容 */
  const fill = (s: string, v: Record<string, string | number>): string =>
    s.replace(/\{([^{}]+)\}/g, (all, k: string) => (k in v ? String(v[k]) : all));

  /* ---- 介面的零件 ---- */
  const pal = () =>
    dark
      ? {
          ink: '#a79fce',
          face: '#1a1828',
          edge: '#0a0910',
          fg: '#f4f0ff',
          soft: '#9c95bd',
          sel: '#2c2542',
          back: '#0d0c14',
        }
      : {
          ink: '#241339',
          face: '#ffffff',
          edge: '#d9d3e6',
          fg: '#241339',
          soft: '#6f6888',
          sel: '#fff1c9',
          back: '#ffffff',
        };
  const GREY: Hue = { l: '#cfc7d8', m: '#a59bb3', d: '#776d87', s: '#5e5570' };
  const box = (x: number, y: number, w: number, h: number, c: string | number, r = 2): void => {
    for (let j = 0; j < h; j++) {
      const e = Math.min(j, h - 1 - j);
      const n = e < r ? ((r === 3 ? [3, 1, 1][e] : [2, 1][e]) ?? 0) : 0;
      rect(x + n, y + j, w - 2 * n, 1, c);
    }
  };
  const BUTTON_H = 29;
  const buttonWidth = (label: string): number => Math.max(46, width(label, 1) + 20);
  /** level 0～1：用完變灰，照進度填回來；light 0～1：吸收的光（日光束） */
  const button = (
    x: number,
    y: number,
    label: string,
    h: Hue,
    {
      level = 1,
      down = false,
      w = buttonWidth(label),
      light = 0,
      T = 0,
    }: { level?: number; down?: boolean; w?: number; light?: number; T?: number } = {},
  ): void => {
    const o = down ? 2 : 0;
    const hh = BUTTON_H - o;
    const ink = dark ? '#ffe9e2' : '#241339';
    const e = Math.round((w - 2) * clamp(level));
    box(x, y + o, w, hh, ink, 3);
    const face = (q: Hue, from: number, to: number) => {
      const part = (Y: number, H_: number, r: number, c: string) => {
        for (let j = 0; j < H_; j++) {
          const v = Math.min(j, H_ - 1 - j);
          const n = v < r ? (([2, 1][v] as number) ?? 0) : 0;
          const wob = (Y + j) % 4 < 2 ? 0 : 1;
          const a = Math.max(x + 1 + n, x + 1 + (from ? from + wob : 0));
          const b = Math.min(x + w - 1 - n, x + 1 + (to < w - 2 ? to + wob : to));
          if (b > a) rect(a, Y + j, b - a, 1, c);
        }
      };
      part(y + o + 1, hh - 2, 2, q.d);
      part(y + o + 1, (down ? 27 : 24) - o, 2, q.l);
      part(y + o + 2, (down ? 25 : 22) - o, 2, q.m);
    };
    if (e > 0) face(h, 0, e);
    if (e < w - 2) face(GREY, e, w - 2);
    if (light > 0.01) {
      const R = RAMPS.sun as Ramp;
      const top = 26 - light * 25;
      for (let i = 2; i < w - 2; i++) {
        const sf =
          top +
          (noise(i * 0.16, T * 5) - 0.5) * 9 * (1 - light * 0.5) +
          (noise(i * 0.5, T * 9) - 0.5) * 3;
        for (let j = Math.max(o + 1, Math.floor(sf)); j < 26; j++) {
          const d = (j - sf) / 9 + (dot(i, j) - 0.5) * 0.5;
          p(x + i, y + j, R[d < 0.3 ? 3 : d < 0.8 ? 2 : 1] as number);
        }
      }
    }
    const tx = x + Math.round((w - width(label, 1)) / 2);
    const ty = y + o + 7;
    if (light > 0.62) text(label, tx, ty, '#0e4a3c', { bold: 1 });
    else {
      text(label, tx + 1, ty + 1, level >= 1 ? h.s : GREY.s, { bold: 1 });
      text(label, tx, ty, level >= 1 ? '#ffffff' : '#ece7f2', { bold: 1 });
    }
  };
  /** 一塊白底有邊的卡 */
  const panel = (x: number, y: number, w: number, h: number, on = false, r = 2): void => {
    const c = pal();
    box(x, y, w, h, c.ink, r);
    box(x + 1, y + 1, w - 2, h - 2, c.edge, r - 1);
    box(x + 1, y + 1, w - 2, h - 4, on ? c.sel : c.face, r - 1);
  };
  /** 清單的一列：前面一個小圖示，左邊的字，右邊淡色的註記 */
  const row = (
    x: number,
    y: number,
    w: number,
    h: number,
    on: boolean,
    main: string,
    note = '',
    indent = 8,
  ): void => {
    panel(x, y, w, h, on);
    const c = pal();
    const ty = y + Math.round((h - 14) / 2);
    const right = note ? cut(note, Math.round(w * 0.42)) : '';
    const rw = right ? width(right) : 0;
    text(cut(main, w - indent - 7 - (rw ? rw + 6 : 0)), x + indent, ty, c.fg);
    if (right) text(right, x + w - 6 - rw, ty, c.soft);
  };
  /** 小三角形的游標，指著右邊 */
  const cursor = (x: number, y: number, T: number): void => {
    const c = dark ? C.gold : C.ink;
    const o = Math.floor(T * 2.9) % 2;
    for (let i = 0; i < 5; i++) for (let j = -4 + i; j <= 4 - i; j++) p(x - 6 + o + i, y + j, c);
  };
  /** 把 draw 畫的東西收成一張圖（左上角是 0,0） */
  const sprite = (w: number, h: number, draw: () => void): Sprite => {
    const keep = [buf, bw, bh, ox, oy] as const;
    const d = new Uint32Array(w * h);
    buf = d;
    bw = w;
    bh = h;
    ox = 0;
    oy = 0;
    try {
      draw();
    } finally {
      [buf, bw, bh, ox, oy] = keep;
    }
    return { w, h, d };
  };
  /** x 是中間、y 是底；拉寬、壓扁、歪；under 是這條線以下不畫 */
  const blit = (
    S: Sprite,
    x: number,
    y: number,
    sx = 1,
    sy = 1,
    { lean = 0, under = 1e9 }: { lean?: number; under?: number } = {},
  ): void => {
    const w = Math.max(1, Math.round(S.w * sx));
    const h = Math.max(1, Math.round(S.h * sy));
    const X = Math.round(x - w / 2);
    const Y = Math.round(y - h);
    for (let j = 0; j < h; j++) {
      if (Y + j >= under) break;
      const v = Math.min(S.h - 1, Math.floor(((j + 0.5) * S.h) / h));
      const o = Math.round(lean * (h - j));
      for (let i = 0; i < w; i++) {
        const u =
          i === 0
            ? 0
            : i === w - 1
              ? S.w - 1
              : Math.min(S.w - 1, Math.floor(((i + 0.5) * S.w) / w));
        const c = S.d[v * S.w + u] as number;
        if (c) p(X + i + o, Y + j, c);
      }
    }
  };

  /* ---- 一整格 ---- */
  const begin = (): void => {
    dark = cfg.dark;
    main.fill(cfg.bg ? hex(cfg.bg) : 0);
  };
  /** 訊息列：第一句出現時彈上來，之後一個字一個字打 */
  const bar = (ms: number, says: readonly (readonly [number, string])[], T: number): void => {
    const first = says[0];
    if (!cfg.bar || !first || ms < first[0]) return;
    let cur = first;
    for (const s of says) if (ms >= s[0]) cur = s;
    const e = (ms - first[0]) / 1000;
    const up = cfg.calm ? 1 : 1 - Math.exp(-13 * e) * Math.cos(17 * e);
    const w = 300;
    const h = Math.max(4, Math.round(28 * clamp(up, 0.1, 1.05)));
    const y = BAR_Y + Math.round((1 - up) * 14) + (28 - Math.min(28, h));
    box(0, y, w, h, '#241339', 3);
    box(1, y + 1, w - 2, h - 2, '#ffffff', 2);
    if (h < 20) return;
    box(3, y + 3, w - 6, h - 6, '#6f6496', 1);
    box(4, y + 4, w - 8, h - 8, '#ffffff', 1);
    const n = Math.floor((ms - cur[0]) / 45);
    text(cut(cur[1], w - 26), 10, y + 8, '#241339', { n });
    if (n >= Array.from(cur[1]).length && Math.floor(T * 2.6) % 2 === 0)
      for (let i = 0; i < 3; i++) rect(w - 14 + i, y + h - 10 + i, 5 - 2 * i, 1, '#e63a3f');
  };

  return {
    W,
    H,
    OX,
    OY,
    BAR_Y,
    BUTTON_H,
    C,
    DUST,
    RAMPS,
    data: main,
    calm: !!cfg.calm,
    get dark() {
      return dark;
    },
    /** 暗爪：中途換深淺 */
    set dark(v: boolean) {
      dark = v;
    },
    hex,
    mix,
    hue,
    noise,
    rand,
    pick256,
    dot,
    clamp,
    ease,
    smooth,
    p,
    sq,
    rect,
    line,
    orb,
    path,
    volt,
    jag,
    beam,
    puff,
    fly,
    burst,
    each,
    stream,
    twinkle,
    quake,
    glyph,
    width,
    cut,
    text,
    wrap,
    fill,
    pal,
    box,
    buttonWidth,
    button,
    panel,
    row,
    cursor,
    sprite,
    blit,
    begin,
    bar,
  };
}
export type Core = ReturnType<typeof pixelCore>;
