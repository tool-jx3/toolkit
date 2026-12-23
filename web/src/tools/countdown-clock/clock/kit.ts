/**
 * 畫圖的小工具。
 *
 * **這個資料夾裡會畫圖的函式都要自給自足**：離線檔用 `fn.toString()` 把它們原樣放進一個 HTML（同 `@/core/interactive` 的做法），
 * 打包後模組層的名字會改掉，所以函式裡只能用參數與自己宣告的東西；要共用的都放進 `makeKit()` 回傳的物件。
 */
export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Stops = readonly (readonly [number, string])[];

/** 場景要的東西：座標從 (0, 0) 到 (W, H)，畫滿 */
export interface View {
  W: number;
  H: number;
  /** 主角的中心 x、地平線的 y（px） */
  x: number;
  y: number;
  /** 大小的單位：短邊的百分之一 */
  u: number;
  /** 一直往前走的秒數（不動時固定） */
  t: number;
  /** 還剩幾秒（歸零後是負的） */
  left: number;
  /** 最後的變化走到哪裡：0 還沒開始、1 歸零 */
  rise: number;
  /** 歸零之後幾秒；還沒歸零是 -1 */
  done: number;
  accent: string;
}
export type Painter = (k: Kit, c: Ctx, v: View) => void;

export function makeKit() {
  const TAU = Math.PI * 2;
  const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
  const mix = (a: number, b: number, p: number) => a + (b - a) * p;
  /** x 從 a 走到 b：0 → 1，頭尾慢 */
  const smooth = (a: number, b: number, x: number) => {
    const p = clamp((x - a) / (b - a));
    return p * p * (3 - 2 * p);
  };
  /** 固定的亂數 0～1 */
  const hash = (i: number, salt = 0) => {
    const s = Math.sin(i * 127.1 + salt * 311.7 + 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const rgb = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  const rgba = (hex: string, a: number) => `rgba(${rgb(hex).join(',')},${clamp(a)})`;
  const blend = (a: string, b: string, p: number) => {
    const [from, to] = [rgb(a), rgb(b)];
    const q = clamp(p);
    return `#${from
      .map((v, i) =>
        Math.round(mix(v, to[i], q))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')}`;
  };
  /** 上下漸層鋪滿；給兩組時照 p 從第一組換到第二組（兩組的位置要一樣多） */
  const sky = (c: Ctx, W: number, H: number, a: Stops, b: Stops = a, p = 0) => {
    const g = c.createLinearGradient(0, 0, 0, H);
    a.forEach(([at, color], i) => {
      g.addColorStop(mix(at, b[i][0], p), blend(color, b[i][1], p));
    });
    c.fillStyle = g;
    c.fillRect(-1, -1, W + 2, H + 2);
  };
  const disc = (c: Ctx, x: number, y: number, r: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, Math.max(0, r), 0, TAU);
    c.fill();
  };
  const ring = (c: Ctx, x: number, y: number, r: number, width: number, color: string) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.arc(x, y, Math.max(0, r), 0, TAU);
    c.stroke();
  };
  /** 往外淡掉的光 */
  const glow = (c: Ctx, x: number, y: number, r: number, color: string, a: number) => {
    if (a <= 0 || r <= 0) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(color, a));
    g.addColorStop(0.4, rgba(color, a * 0.42));
    g.addColorStop(1, rgba(color, 0));
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  /** 一串座標圍起來填滿 */
  const poly = (c: Ctx, pts: readonly number[], color: string) => {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath();
    c.fill();
  };
  const box = (c: Ctx, x: number, y: number, w: number, h: number, r: number) => {
    const q = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + q, y);
    c.arcTo(x + w, y, x + w, y + h, q);
    c.arcTo(x + w, y + h, x, y + h, q);
    c.arcTo(x, y + h, x, y, q);
    c.arcTo(x, y, x + w, y, q);
    c.closePath();
  };
  /** 閃爍的星星，散在上面 bottom 以內 */
  const stars = (c: Ctx, v: View, count: number, bottom: number, a: number, color = '#ffffff') => {
    if (a <= 0) return;
    for (let i = 0; i < count; i++) {
      const s = v.u * mix(0.22, 0.75, hash(i, 3) ** 3);
      const tw = 0.62 + 0.38 * Math.sin(v.t * mix(0.6, 2.4, hash(i, 4)) + i);
      c.fillStyle = rgba(color, a * tw * mix(0.4, 1, hash(i, 5)));
      c.fillRect(hash(i, 1) * v.W, hash(i, 2) * bottom, s, s);
    }
  };
  /** 往下飄的雪或花瓣：count 片，回到上面重來 */
  const falling = (
    v: View,
    count: number,
    draw: (x: number, y: number, size: number, i: number) => void,
    speed = 1,
  ) => {
    for (let i = 0; i < count; i++) {
      const near = mix(0.4, 1, hash(i, 11));
      const pass = v.t * speed * near * 0.09 + hash(i, 12);
      const p = pass - Math.floor(pass);
      const sway = Math.sin(v.t * near + i * 2.1) * v.u * 3;
      draw(hash(i, 13) * v.W + sway, mix(-0.06, 1.06, p) * v.H, near * v.u, i);
    }
  };
  /** 從 (x, y) 射出來的光芒 */
  const rays = (
    c: Ctx,
    x: number,
    y: number,
    r: number,
    count: number,
    turn: number,
    color: string,
    a: number,
  ) => {
    if (a <= 0) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(color, a));
    g.addColorStop(1, rgba(color, 0));
    c.fillStyle = g;
    c.beginPath();
    for (let i = 0; i < count; i++) {
      const at = turn + (i / count) * TAU;
      const half = (TAU / count) * 0.24;
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(at - half) * r, y + Math.sin(at - half) * r);
      c.lineTo(x + Math.cos(at + half) * r, y + Math.sin(at + half) * r);
      c.closePath();
    }
    c.fill();
  };
  /** 一朵煙火：age 0～1 */
  const firework = (
    c: Ctx,
    x: number,
    y: number,
    r: number,
    age: number,
    color: string,
    seed: number,
  ) => {
    if (age <= 0 || age >= 1) return;
    const out = 1 - (1 - age) ** 3;
    const fade = 1 - smooth(0.45, 1, age);
    const drop = age * age * r * 0.32;
    const n = 26;
    glow(c, x, y, r * 0.9 * (1 - age), color, 0.5 * (1 - age));
    c.lineCap = 'round';
    for (let layer = 0; layer < 2; layer++) {
      const reach = r * out * (layer ? 0.58 : 1);
      c.strokeStyle = rgba(layer ? '#ffffff' : color, fade * (layer ? 0.75 : 1));
      c.lineWidth = Math.max(0.6, r * 0.022 * (1 - age * 0.6));
      c.beginPath();
      for (let i = 0; i < n; i++) {
        const at = ((i + layer * 0.5) / n) * TAU + seed;
        const far = reach * mix(0.84, 1.06, hash(i, seed + layer));
        const near = far * mix(0.94, 0.68, 1 - age);
        c.moveTo(x + Math.cos(at) * near, y + Math.sin(at) * near + drop * 0.8);
        c.lineTo(x + Math.cos(at) * far, y + Math.sin(at) * far + drop);
      }
      c.stroke();
    }
  };
  return {
    TAU,
    clamp,
    mix,
    smooth,
    hash,
    rgba,
    blend,
    sky,
    disc,
    ring,
    glow,
    poly,
    box,
    stars,
    falling,
    rays,
    firework,
  };
}
export type Kit = ReturnType<typeof makeKit>;
