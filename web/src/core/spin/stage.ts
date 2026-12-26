/**
 * 展示盒（spin-viewer 規格 3.7）：角色外面的壓克力方盒、圓筒、玻璃鐘罩，和腳下的底座，跟著角色一起轉。
 * 只用 Canvas 2D：把立體的角算到畫面上，罩子的反光照「這一面現在映到哪一盞燈」算，所以轉的時候光會滑過去。
 *
 * `paintStage`、`paintShown` 匯出時用 `toString()` 放進網頁，裡面**不可以**用到函式外面的東西。
 */
import type { paintSpin, SpinBox } from './rules';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export type SpinCover = 'none' | 'box' | 'tube' | 'dome';
export type SpinBits = 'none' | 'glow' | 'star' | 'petal' | 'snow';
/** 長度都是畫面的 px（1 倍的時候） */
export interface SpinStage {
  cover: SpinCover;
  /** 底座是方的（不然是圓的） */
  square: boolean;
  /** 腳踩的地方在畫面的哪裡 */
  cx: number;
  foot: number;
  /** 罩子的半寬、多高；底座的半寬、多厚 */
  r: number;
  tall: number;
  baseR: number;
  base: number;
  /** 鏡頭對準多高、離多遠、往下看幾度 */
  mid: number;
  dist: number;
  pitch: number;
  /** 罩子的顏色 r,g,b；彩虹時另外照角度變色 */
  tint: string;
  /** 顏色多濃 0～1 */
  tone: number;
  rainbow: boolean;
  /** 反光多強 0～1 */
  shine: number;
  /** 底座打光的顏色 r,g,b；空的＝沒有 */
  led: string;
  /** 底座照出角色的倒影 0～1 */
  mirror: number;
  /** 後面是暗的：邊緣用亮的線 */
  dark: boolean;
  /** 地上的影子 0～1 */
  shadow: number;
  bits: SpinBits;
  /** 飄的東西的顏色 r,g,b */
  bitTint: string;
}
/** 事先畫好的圖：底座的上面、側面（轉一圈攤平，正面的中間在 1/8 的地方）、背板、整個畫面的佈景 */
export interface SpinSkin<T = CanvasImageSource> {
  top: T | null;
  side: T | null;
  card: T | null;
  scene: T | null;
}

/** 罩子和底座在畫面上最左最右、最上最下（以腳踩的地方為原點）；排版用，算法和 paintStage 裡的 `at` 一樣 */
export function stageReach(
  s: Pick<
    SpinStage,
    'cover' | 'square' | 'r' | 'tall' | 'baseR' | 'base' | 'mid' | 'dist' | 'pitch'
  >,
): { side: number; up: number; down: number } {
  const [sin, cos] = [Math.sin(s.pitch), Math.cos(s.pitch)];
  const at = (x: number, y: number, z: number) => {
    const k = s.dist / (s.dist - z * cos - (y - s.mid) * sin);
    return { x: x * k, y: -((y - s.mid) * cos - z * sin) * k };
  };
  const o = at(0, 0, 0);
  let [side, up, down] = [0, 0, 0];
  const see = (x: number, y: number, z: number) => {
    const p = at(x, y, z);
    side = Math.max(side, Math.abs(p.x));
    up = Math.max(up, o.y - p.y);
    down = Math.max(down, p.y - o.y);
  };
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const [x, z] = [Math.sin(a), Math.cos(a)];
    const b = s.baseR * (s.square ? Math.SQRT2 : 1);
    see(x * b, -s.base, z * b);
    if (s.cover === 'none') continue;
    const c = s.r * (s.cover === 'box' ? Math.SQRT2 : 1);
    if (s.cover === 'dome') see(x * s.r, s.tall - s.r, z * s.r);
    else see(x * c, s.tall, z * c);
  }
  if (s.cover === 'dome') see(0, s.tall, 0);
  return { side, up, down };
}

/**
 * 畫一格：佈景 → 影子 → 底座 → 罩子的背面 → 角色 → 罩子的正面。`figure` 畫角色（可能叫兩次：倒影也用它）。
 * angle 是轉了幾度（臉往畫面右邊轉是正的）；w、h 是整個畫面。
 */
export function paintStage(
  g: Ctx,
  w: number,
  h: number,
  s: SpinStage,
  skin: SpinSkin,
  angle: number,
  figure: (g: Ctx) => void,
): void {
  const TAU = Math.PI * 2;
  const yaw = (angle * Math.PI) / 180;
  const [sin, cos] = [Math.sin(s.pitch), Math.cos(s.pitch)];
  const [sy, cy] = [Math.sin(yaw), Math.cos(yaw)];
  type P = { x: number; y: number };
  /** 已經轉好的位置 → 畫面 */
  const project = (x: number, y: number, z: number): P => {
    const k = s.dist / (s.dist - z * cos - (y - s.mid) * sin);
    return { x: x * k, y: -((y - s.mid) * cos - z * sin) * k };
  };
  const origin = project(0, 0, 0);
  const put = (x: number, y: number, z: number): P => {
    const p = project(x, y, z);
    return { x: s.cx + p.x, y: s.foot + p.y - origin.y };
  };
  /** 跟著角色轉的位置 → 畫面 */
  const at = (x: number, y: number, z: number): P => put(x * cy + z * sy, y, z * cy - x * sy);
  const trace = (list: P[], open = false) => {
    g.beginPath();
    for (const [i, p] of list.entries()) i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y);
    if (!open) g.closePath();
  };
  const ring = (r: number, y: number, from = 0, to = TAU): P[] =>
    Array.from({ length: 73 }, (_, i) => {
      const a = from + ((to - from) * i) / 72;
      return put(Math.sin(a) * r, y, Math.cos(a) * r);
    });
  const corners = (r: number, y: number): P[] =>
    [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ].map(([x, z]) => at(x! * r, y, z! * r));
  const rgba = (c: string, a: number) => `rgba(${c},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
  /** 外面的倍率：貼圖一條一條對齊到螢幕的格子，接縫才看不見 */
  const m = g.getTransform();
  const [kx, ky] = [m.a || 1, m.d || 1];

  /* ---------- 燈 ---------- */
  /** 映到哪個方位（度）→ 多亮：兩片大燈箱、旁邊各一條細的，後面有微光 */
  const LAMPS = [
    [44, 11, 0.85],
    [62, 2.2, 0.7],
    [-58, 6, 0.6],
    [-72, 1.6, 0.5],
    [128, 14, 0.3],
    [-135, 10, 0.28],
    [180, 5, 0.2],
  ] as const;
  const lamp = (deg: number): number => {
    const d = ((((deg + 180) % 360) + 360) % 360) - 180;
    let v = 0;
    for (const [at0, half, power] of LAMPS) {
      const far = Math.abs(((((d - at0 + 180) % 360) + 360) % 360) - 180) - half;
      v += power * Math.max(0, Math.min(1, 0.5 - far / 1.8));
    }
    return v;
  };
  const rainbow = (deg: number): string => {
    const t = (deg * Math.PI) / 180;
    const c = (o: number) => Math.round(200 + 55 * Math.cos(t * 2 + o));
    return `${c(0)},${c(2.1)},${c(4.2)}`;
  };

  /* ---------- 貼圖 ---------- */
  /** 一條直的貼圖：來源的 u0～u1 放到左上、右上、左下 */
  const slice = (
    img: CanvasImageSource,
    iw: number,
    ih: number,
    u0: number,
    u1: number,
    a: P,
    b: P,
    c: P,
  ) => {
    const du = (u1 - u0) * iw;
    if (Math.abs(du) < 1e-6) return;
    g.save();
    g.transform((b.x - a.x) / du, (b.y - a.y) / du, (c.x - a.x) / ih, (c.y - a.y) / ih, a.x, a.y);
    /* 左右多拿螢幕上的兩格：外面有裁切，接縫才不會半透明 */
    const more =
      2 + ((2 + Math.abs(c.x - a.x) * kx) * du) / Math.max(0.5, Math.abs(b.x - a.x) * kx);
    const x0 = Math.max(0, u0 * iw - more);
    const x1 = Math.min(iw, u1 * iw + more);
    g.drawImage(img, x0, 0, x1 - x0, ih, x0 - u0 * iw, 0, x1 - x0, ih);
    g.restore();
  };
  const sizeOf = (img: CanvasImageSource): [number, number] => {
    const i = img as HTMLImageElement & HTMLCanvasElement;
    return [i.naturalWidth || i.width, i.naturalHeight || i.height];
  };
  /** 直立的一面（左下、右下、右上、左上）貼圖的 u0～u1 */
  const wall = (img: CanvasImageSource, q: P[], u0: number, u1: number, near: number) => {
    const [bl, br, tr, tl] = q as [P, P, P, P];
    if (br.x - bl.x < 0.5 / kx) return;
    const [iw, ih] = sizeOf(img);
    g.save();
    trace(q);
    g.clip();
    const n = Math.max(2, Math.min(64, Math.ceil(((br.x - bl.x) * kx) / 7)));
    /* near：左邊與右邊離鏡頭多近的比，讓遠的那一半擠一點 */
    const uAt = (t: number) => (t * near) / (1 - t + t * near);
    const go = (a: P, b: P, t: number): P => ({
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
    });
    for (let i = 0; i < n; i++) {
      const [t0, t1] = [i / n, (i + 1) / n];
      const x0 = Math.floor((bl.x + (br.x - bl.x) * t0) * kx + m.e);
      const x1 = Math.floor((bl.x + (br.x - bl.x) * t1) * kx + m.e);
      g.save();
      g.beginPath();
      g.rect(
        (x0 - m.e) / kx - (i ? 0 : 2),
        -h * 4,
        (x1 - x0) / kx + (i ? 0 : 2) + (i === n - 1 ? 3 : 0),
        h * 9,
      );
      g.clip();
      const k = u1 - u0;
      /* 右邊比左邊高的那一點也要蓋到（多的外面會裁掉） */
      const [t, u, f, e] = [go(tl, tr, t0), go(tl, tr, t1), go(bl, br, t0), go(bl, br, t1)];
      const more = Math.max(0, e.y - u.y - (f.y - t.y)) + 0.5 / ky;
      slice(img, iw, ih, u0 + k * uAt(t0), u0 + k * uAt(t1), t, u, { x: f.x, y: f.y + more });
      g.restore();
    }
    g.restore();
  };

  /* ---------- 佈景與影子 ---------- */
  if (skin.scene) g.drawImage(skin.scene, 0, 0, w, h);
  const floor = -s.base;
  const under = s.base ? s.baseR : s.cover === 'none' ? s.baseR : s.r;
  if (s.shadow > 0) {
    const p = put(0, floor, 0);
    /* 方的斜著看比較寬 */
    const wide = under * (s.square ? 1.24 + 0.3 * Math.abs(Math.sin(yaw * 2)) : 1.32);
    g.save();
    g.translate(p.x, p.y + under * 0.05);
    g.scale(1, Math.max(0.12, sin * 1.25));
    const f = g.createRadialGradient(0, 0, under * 0.55, 0, 0, wide);
    f.addColorStop(0, `rgba(12,14,26,${0.5 * s.shadow})`);
    f.addColorStop(0.45, `rgba(12,14,26,${0.24 * s.shadow})`);
    f.addColorStop(1, 'rgba(12,14,26,0)');
    g.fillStyle = f;
    g.beginPath();
    g.arc(0, 0, wide, 0, TAU);
    g.fill();
    g.restore();
  }
  if (s.led && s.base) {
    const p = put(0, floor / 2, 0);
    const f = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, s.baseR * 2);
    f.addColorStop(0, rgba(s.led, 0.5));
    f.addColorStop(0.5, rgba(s.led, 0.16));
    f.addColorStop(1, rgba(s.led, 0));
    g.fillStyle = f;
    g.fillRect(p.x - s.baseR * 2, p.y - s.baseR * 2, s.baseR * 4, s.baseR * 4);
  }

  /** 四個側面：第幾面、面朝哪裡（度，0＝正對鏡頭）、看不看得到前面 */
  const sides = (r: number) =>
    [0, 1, 2, 3].map((i) => {
      const a = yaw + (i * Math.PI) / 2;
      const [nx, nz] = [Math.sin(a), Math.cos(a)];
      const eye = s.dist * cos;
      return { i, a, front: nx * -nx * r + nz * (eye - nz * r) > 0 };
    });
  /** 一面的四個角：從外面看的左下、右下、右上、左上 */
  const face = (a: number, r: number, y0: number, y1: number, out = r, half = r): P[] => {
    const [nx, nz] = [Math.sin(a), Math.cos(a)];
    const c = (t: number, y: number) => put(nx * out + nz * t * half, y, nz * out - nx * t * half);
    return [c(-1, y0), c(1, y0), c(1, y1), c(-1, y1)];
  };
  /** 右邊比左邊近多少 */
  const lean = (a: number, r: number): number => {
    const z = (t: number) => Math.cos(a) * r - Math.sin(a) * t * r;
    return (s.dist - z(-1)) / (s.dist - z(1));
  };

  /* ---------- 底座 ---------- */
  const topEdge = s.square ? corners(s.baseR, 0) : ring(s.baseR, 0);
  if (s.base) {
    if (s.square) {
      for (const f of sides(s.baseR)) {
        if (!f.front) continue;
        const q = face(f.a, s.baseR, floor, 0);
        if (skin.side) wall(skin.side, q, f.i / 4, (f.i + 1) / 4, lean(f.a, s.baseR));
        const lit = lamp((f.a * 360) / Math.PI);
        /* 光從左前方來：朝右的一面暗一點 */
        const d = 0.07 + 0.36 * Math.max(0, Math.sin(f.a)) + 0.1 * Math.max(0, -Math.sin(f.a));
        trace(q);
        g.fillStyle = `rgba(8,10,20,${(0.6 * d).toFixed(3)})`;
        g.fill();
        g.fillStyle = `rgba(255,255,255,${(0.22 * lit * s.mirror).toFixed(3)})`;
        g.fill();
      }
    } else {
      const [a, b] = [ring(s.baseR, floor), ring(s.baseR, 0)];
      const band = [
        ...ring(s.baseR, floor, -Math.PI / 2, Math.PI / 2),
        ...ring(s.baseR, 0, Math.PI / 2, -Math.PI / 2),
      ];
      const left = Math.min(...a.map((p) => p.x), ...b.map((p) => p.x));
      const right = Math.max(...a.map((p) => p.x), ...b.map((p) => p.x));
      if (skin.side) {
        const [iw, ih] = sizeOf(skin.side);
        g.save();
        trace(band);
        g.clip();
        const n = 56;
        let x0 = Math.floor(left * kx + m.e) - 1;
        for (let i = 0; i < n; i++) {
          const [a0, a1] = [
            -Math.PI / 2 + (i * Math.PI) / n,
            -Math.PI / 2 + ((i + 1) * Math.PI) / n,
          ];
          const spot = (t: number, y: number) =>
            put(Math.sin(t) * s.baseR, y, Math.cos(t) * s.baseR);
          const [tl, tr, bl] = [spot(a0, 0), spot(a1, 0), spot(a0, floor)];
          const x1 = i === n - 1 ? Math.ceil(right * kx + m.e) + 1 : Math.floor(tr.x * kx + m.e);
          if (x1 > x0) {
            g.save();
            g.beginPath();
            g.rect((x0 - m.e) / kx, -h * 4, (x1 - x0) / kx, h * 9);
            g.clip();
            /* 角色自己的方位：0 是正面 */
            let u = (a0 - yaw) / TAU + 0.125;
            u -= Math.floor(u);
            const du = (a1 - a0) / TAU;
            slice(skin.side, iw, ih, u, u + du, tl, tr, bl);
            if (u + du > 1) slice(skin.side, iw, ih, u - 1, u - 1 + du, tl, tr, bl);
            g.restore();
            x0 = x1;
          }
        }
        g.restore();
      }
      const f = g.createLinearGradient(left, 0, right, 0);
      for (let i = 0; i <= 40; i++) {
        const x = (i / 40) * 2 - 1;
        const a0 = Math.asin(Math.max(-1, Math.min(1, x)));
        const v = 0.34 * lamp((a0 * 360) / Math.PI) * s.mirror - 0.5 * Math.abs(x) ** 3;
        f.addColorStop(
          i / 40,
          v > 0 ? `rgba(255,255,255,${v.toFixed(3)})` : `rgba(8,10,20,${(-v).toFixed(3)})`,
        );
      }
      trace(band);
      g.fillStyle = f;
      g.fill();
    }
  }
  if (skin.top) {
    /* 平放的一面：畫面上同一列的深度都一樣，一列一列貼就是準的 */
    const [iw, ih] = sizeOf(skin.top);
    const ys = topEdge.map((p) => p.y);
    const y0 = Math.floor(Math.min(...ys) * ky + m.f);
    const y1 = Math.ceil(Math.max(...ys) * ky + m.f);
    const step = Math.max(1, Math.ceil((y1 - y0) / 110));
    const Y1 = -s.mid;
    /** 畫面的一列 → 深度與那裡的倍率 */
    const depth = (y: number) => {
      const Y = -(y - s.foot + origin.y);
      const z = (s.dist * Y1 * cos - Y * (s.dist - Y1 * sin)) / (s.dist * sin - Y * cos);
      return { z, k: s.dist / (s.dist - z * cos - Y1 * sin) };
    };
    /** 畫面上的一點 → 貼圖的哪裡（px） */
    const pick = (x: number, y: number): [number, number] => {
      const { z, k } = depth(y);
      const X = (x - s.cx) / k;
      return [
        (((X * cy - z * sy) / s.baseR + 1) * iw) / 2,
        (((X * sy + z * cy) / s.baseR + 1) * ih) / 2,
      ];
    };
    g.save();
    trace(topEdge);
    g.clip();
    for (let j = y0; j < y1; j += step) {
      const y = (j + step / 2 - m.f) / ky;
      const o = pick(s.cx, y);
      const dx = pick(s.cx + 1, y);
      const dy = pick(s.cx, y + 0.5 / ky);
      const [a, b] = [dx[0] - o[0], dx[1] - o[1]];
      const [c, d] = [(dy[0] - o[0]) * 2 * ky, (dy[1] - o[1]) * 2 * ky];
      const det = a * d - b * c;
      if (Math.abs(det) < 1e-9) continue;
      g.save();
      g.beginPath();
      g.rect(-w * 4, (j - m.f) / ky, w * 9, step / ky);
      g.clip();
      g.translate(s.cx, y);
      g.transform(d / det, -b / det, -c / det, a / det, 0, 0);
      g.drawImage(skin.top, -o[0], -o[1]);
      g.restore();
    }
    g.restore();
  }
  /* 倒影：只看得到底座上面的那一點點 */
  if (s.mirror > 0 && s.base) {
    g.save();
    trace(topEdge);
    g.clip();
    g.globalAlpha = 0.34 * s.mirror;
    g.translate(0, s.foot * 2);
    g.scale(1, -1);
    figure(g);
    g.restore();
    const f = g.createLinearGradient(0, s.foot - s.baseR * sin, 0, s.foot + s.baseR * sin);
    f.addColorStop(0, `rgba(255,255,255,${0.3 * s.mirror})`);
    f.addColorStop(0.55, 'rgba(255,255,255,0)');
    trace(topEdge);
    g.fillStyle = f;
    g.fill();
  }
  if (s.base) {
    trace(topEdge);
    g.lineWidth = Math.max(0.8, s.baseR * 0.008);
    g.strokeStyle = s.led ? rgba(s.led, 0.95) : 'rgba(255,255,255,.55)';
    g.stroke();
  }
  /* 腳下 */
  if (s.shadow > 0) {
    const wide = s.r * 0.62;
    g.save();
    g.translate(s.cx, s.foot);
    g.scale(1, Math.max(0.14, sin * 1.1));
    const f = g.createRadialGradient(0, 0, 0, 0, 0, wide);
    f.addColorStop(0, `rgba(10,12,24,${0.5 * s.shadow})`);
    f.addColorStop(0.5, `rgba(10,12,24,${0.22 * s.shadow})`);
    f.addColorStop(1, 'rgba(10,12,24,0)');
    g.fillStyle = f;
    g.beginPath();
    g.arc(0, 0, wide, 0, TAU);
    g.fill();
    g.restore();
  }

  /* ---------- 飄著的東西 ---------- */
  const inside = s.r * (s.cover === 'box' ? 0.92 : 0.8);
  const bits = (front: boolean) => {
    if (s.bits === 'none') return;
    const n = 26;
    const high = s.tall * (s.cover === 'dome' ? 0.86 : 0.95);
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996;
      const r = inside * Math.sqrt((i + 0.7) / n);
      let [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
      /* 轉一圈剛好落下（或升起）整數次，動圖首尾才接得起來 */
      const turns = s.bits === 'glow' || s.bits === 'star' ? -1 : 1 + (i % 2);
      let t = (i * 0.61803 - (angle / 360) * turns) % 1;
      if (t < 0) t += 1;
      const sway = Math.sin(TAU * t + i) * s.r * 0.08;
      x = Math.max(-inside, Math.min(inside, x + sway));
      z = Math.max(-inside, Math.min(inside, z));
      if (z * cy - x * sy > 0 !== front) continue;
      const p = at(x, t * high, z);
      const alpha = Math.min(1, t * 8, (1 - t) * 8) * (0.55 + 0.45 * Math.sin(yaw * 3 + i * 1.7));
      const size = s.r * (0.022 + 0.018 * ((i * 7) % 5) * 0.25);
      if (alpha < 0.03) continue;
      g.save();
      g.translate(p.x, p.y);
      g.fillStyle = rgba(s.bitTint, alpha);
      g.beginPath();
      if (s.bits === 'star') {
        const q = size * 1.9;
        g.moveTo(0, -q);
        for (let k = 0; k < 4; k++) {
          const e = ((k + 1) * Math.PI) / 2;
          g.quadraticCurveTo(0, 0, Math.sin(e) * q, -Math.cos(e) * q);
        }
      } else if (s.bits === 'petal') {
        g.rotate(i + yaw * (1 + (i % 3)));
        g.scale(1, 0.35 + 0.5 * Math.abs(Math.sin(yaw * 2 + i)));
        const q = size * 1.7;
        g.moveTo(0, -q);
        g.bezierCurveTo(q * 1.1, -q * 0.6, q * 0.7, q, 0, q);
        g.bezierCurveTo(-q * 0.7, q, -q * 1.1, -q * 0.6, 0, -q);
      } else if (s.bits === 'glow') {
        const f = g.createRadialGradient(0, 0, 0, 0, 0, size * 2.6);
        f.addColorStop(0, rgba(s.bitTint, alpha));
        f.addColorStop(0.3, rgba(s.bitTint, alpha * 0.55));
        f.addColorStop(1, rgba(s.bitTint, 0));
        g.fillStyle = f;
        g.arc(0, 0, size * 2.6, 0, TAU);
      } else g.arc(0, 0, size, 0, TAU);
      g.fill();
      g.restore();
    }
  };

  /* ---------- 罩子 ---------- */
  const dim = s.dark ? '20,26,44' : '70,88,120';
  /** 一塊平的板子：淡淡的底色、滑過去的光、四周磨亮的厚度 */
  const board = (a: number, front: boolean) => {
    const q = face(a, s.r, 0, s.tall);
    /* 看背面的板子時左右相反 */
    const [bl, br, tr, tl] = (front ? q : [q[1], q[0], q[3], q[2]]) as [P, P, P, P];
    const wide = br.x - bl.x;
    const strength = front ? 1 : 0.42;
    if (wide > 0.6) {
      const x0 = Math.min(bl.x, tl.x);
      const x1 = Math.max(br.x, tr.x);
      const slant = 0.1;
      const tall = Math.max(bl.y, br.y) - Math.min(tl.y, tr.y);
      const top = Math.min(tl.y, tr.y);
      const long = x1 - x0 + tall * slant;
      const n = 48;
      const f = g.createLinearGradient(
        x0,
        top,
        x0 + long / (1 + slant * slant),
        top + (long * slant) / (1 + slant * slant),
      );
      const turned = (a * 180) / Math.PI + (front ? 0 : 180);
      const steep = Math.min(1, Math.abs(Math.sin(a))) ** 3;
      for (let i = 0; i <= n; i++) {
        const x = x0 + (long * i) / n - (tall * slant) / 2;
        const see = (Math.atan2(x - s.cx, s.dist) * 180) / Math.PI;
        const deg = 2 * turned - see * 3;
        const lit = lamp(deg) * s.shine;
        const thin = front && s.rainbow ? 0.45 : 1;
        const body = s.tone * (0.1 + 0.2 * steep) * thin + 0.022 + 0.07 * steep;
        const color = s.rainbow ? rainbow(deg * 0.5 + x * 0.35) : s.tint;
        /* 光蓋過底色 */
        const v = body + lit * 0.34 * (1 - body);
        const mixed = lit * 0.34;
        const c = color
          .split(',')
          .map((p) => Math.round((Number(p) * body + 255 * mixed) / Math.max(1e-6, body + mixed)))
          .join(',');
        f.addColorStop(i / n, rgba(c, v * strength));
      }
      trace([bl, br, tr, tl]);
      g.fillStyle = f;
      g.fill();
    }
    /* 四邊：板子的厚度 */
    const t = Math.max(1.4, s.r * 0.045);
    const inner = face(a, s.r, t * 0.7, s.tall - t * 0.7, s.r, s.r - t);
    g.beginPath();
    for (const list of [q, [...inner].reverse()]) {
      for (const [i, p] of list.entries()) i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y);
      g.closePath();
    }
    g.fillStyle = rgba(s.rainbow ? rainbow(a * 90) : s.tint, (0.16 + 0.3 * s.tone) * strength);
    g.fill('evenodd');
    trace(inner);
    g.lineWidth = Math.max(0.6, s.r * 0.006);
    g.strokeStyle = rgba(s.dark ? '255,255,255' : dim, (s.dark ? 0.24 : 0.2) * strength);
    g.stroke();
  };
  /** 一條稜線：暗的一條、旁邊亮的一條，淺的深的背景都看得到 */
  const ridge = (list: P[], power: number, open = true) => {
    const thick = Math.max(1, s.r * 0.016);
    trace(list, open);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    if (s.led) {
      g.lineWidth = thick * 4;
      g.strokeStyle = rgba(s.led, 0.16 * power);
      g.stroke();
    }
    g.lineWidth = thick * 1.9;
    g.strokeStyle = rgba(dim, (s.dark ? 0.3 : 0.34) * power);
    g.stroke();
    g.lineWidth = thick;
    g.strokeStyle = s.led
      ? rgba(s.led, 0.9 * power)
      : `rgba(255,255,255,${(0.92 * power).toFixed(3)})`;
    g.stroke();
  };
  /** 圓筒、鐘罩：左右對稱，轉的時候光不動。輪廓是一整圈 */
  const roll = (outline: P[], front: boolean) => {
    const strength = front ? 1 : 0.4;
    const [x0, x1] = [Math.min(...outline.map((p) => p.x)), Math.max(...outline.map((p) => p.x))];
    const f = g.createLinearGradient(x0, 0, x1, 0);
    for (let i = 0; i <= 80; i++) {
      const x = (i / 80) * 2 - 1;
      const n = Math.asin(Math.max(-1, Math.min(1, x)));
      const deg = (n * 360) / Math.PI;
      const steep = Math.abs(x) ** 5;
      const lit = lamp(front ? deg : deg + 150) * s.shine * 0.55;
      const body = s.tone * (0.12 + 0.3 * steep) + 0.03 + 0.3 * steep;
      const color = s.rainbow ? rainbow(deg * 1.1 + 40) : s.tint;
      const c = color
        .split(',')
        .map((p) => Math.round((Number(p) * body + 255 * lit) / Math.max(1e-6, body + lit)))
        .join(',');
      f.addColorStop(i / 80, rgba(c, (body + lit * (1 - body)) * strength));
    }
    trace(outline);
    g.fillStyle = f;
    g.fill();
  };
  const HALF = Math.PI / 2;
  const hull = (): P[] => {
    if (s.cover === 'tube')
      return [...ring(s.r, 0, -HALF, HALF), ...ring(s.r, s.tall, HALF, HALF + Math.PI)];
    const y = s.tall - s.r;
    const [c, e] = [put(0, y, 0), put(s.r, y, 0)];
    const q = e.x - c.x;
    return [
      ...ring(s.r, 0, -HALF, HALF),
      ...Array.from({ length: 49 }, (_, i) => {
        const a = (i / 48) * Math.PI;
        return { x: c.x + Math.cos(a) * q, y: c.y - Math.sin(a) * q };
      }),
    ];
  };

  if (s.cover === 'box') {
    const list = sides(s.r);
    for (const f of list) if (!f.front) board(f.a, false);
    const b = corners(s.r, 0);
    const t = corners(s.r, s.tall);
    ridge(b, 0.35, false);
    for (const i of [0, 1, 2, 3]) ridge([b[i]!, t[i]!], 0.28);
  } else if (s.cover !== 'none') {
    roll(hull(), false);
    ridge(ring(s.r, 0), 0.4, false);
  }
  /* 背板：印在盒子裡面的後面，轉到背後就看不到（不然會擋住角色） */
  if (skin.card && s.cover !== 'none') {
    const deep = s.r * (s.cover === 'box' ? 0.9 : 0.62);
    const half = s.r * (s.cover === 'box' ? 0.9 : 0.74);
    const [nx, nz] = [sy, cy];
    const seen = nz * s.dist * cos + deep;
    if (seen > 0) {
      const top = s.cover === 'dome' ? s.tall - s.r * 0.24 : s.tall * 0.955;
      const c = (x: number, y: number) =>
        put(-nx * deep + nz * x * half, y, -nz * deep - nx * x * half);
      const low = s.tall * 0.012;
      const q = [c(-1, low), c(1, low), c(1, top), c(-1, top)];
      /* 鐘罩裡的背板上面是圓的，照罩子彎 */
      const shape =
        s.cover === 'dome'
          ? [
              ...q.slice(0, 2),
              ...Array.from({ length: 25 }, (_, i) => {
                const x = 1 - i / 12;
                return c(x, s.tall - s.r * (1.02 - Math.sqrt(0.6156 - (0.74 * x) ** 2)));
              }),
            ]
          : q;
      const z = (x: number) => -nz * deep - nx * x * half;
      g.save();
      trace(shape);
      g.clip();
      wall(skin.card, q, 0, 1, (s.dist - z(-1)) / (s.dist - z(1)));
      g.fillStyle = `rgba(8,10,20,${(0.3 * Math.abs(nx)).toFixed(3)})`;
      g.fillRect(-w * 4, -h * 4, w * 9, h * 9);
      g.restore();
      trace(shape);
      g.lineWidth = Math.max(0.6, s.r * 0.008);
      g.strokeStyle = 'rgba(255,255,255,.5)';
      g.stroke();
    }
  }
  if (s.led && s.base) {
    /* 光從底座往上照 */
    const lift = (s.tall * 0.7) / inside;
    g.save();
    g.beginPath();
    g.rect(-w * 4, -h * 4, w * 9, s.foot + h * 4);
    g.clip();
    g.translate(s.cx, s.foot);
    g.scale(1, lift);
    const f = g.createRadialGradient(0, 0, 0, 0, 0, inside);
    f.addColorStop(0, rgba(s.led, 0.5));
    f.addColorStop(0.55, rgba(s.led, 0.18));
    f.addColorStop(1, rgba(s.led, 0));
    g.fillStyle = f;
    g.fillRect(-inside, -inside, inside * 2, inside);
    g.restore();
  }
  bits(false);
  figure(g);
  bits(true);

  if (s.cover === 'box') {
    const list = sides(s.r).filter((f) => f.front);
    list.sort((a, b) => Math.cos(a.a) - Math.cos(b.a));
    for (const f of list) board(f.a, true);
    const t = corners(s.r, s.tall);
    /* 蓋子 */
    trace(t);
    const [y0, y1] = [Math.min(...t.map((p) => p.y)), Math.max(...t.map((p) => p.y))];
    const f = g.createLinearGradient(s.cx - s.r, y0, s.cx + s.r, y1);
    const c = s.rainbow ? rainbow(angle) : s.tint;
    const glint = 0.5 + 0.5 * Math.sin(yaw * 2 + 0.6);
    f.addColorStop(0, rgba(c, 0.22 + 0.2 * s.tone));
    f.addColorStop(0.5, `rgba(255,255,255,${((0.3 + 0.35 * glint) * s.shine).toFixed(3)})`);
    f.addColorStop(1, rgba(c, 0.18 + 0.2 * s.tone));
    g.fillStyle = f;
    g.fill();
    ridge(t, 0.95, false);
    for (const e of list) {
      const q = face(e.a, s.r, 0, s.tall);
      ridge([q[0]!, q[1]!], 0.7);
      ridge([q[0]!, q[3]!], 0.8);
      ridge([q[1]!, q[2]!], 0.8);
    }
  } else if (s.cover !== 'none') {
    const line = hull();
    roll(line, true);
    if (s.cover === 'tube') {
      const t = ring(s.r, s.tall);
      trace(t);
      g.fillStyle = rgba(s.rainbow ? rainbow(80) : s.tint, 0.24 + 0.2 * s.tone);
      g.fill();
      ridge(t, 0.95, false);
      ridge(ring(s.r * 0.94, s.tall), 0.35, false);
    } else {
      /* 頂上彎彎的一抹光、一顆小圓鈕 */
      const p = put(0, s.tall - s.r, 0);
      g.lineCap = 'round';
      for (const [k, a0, a1, wide, v] of [
        [0.86, -2.62, -2.0, 0.055, 0.6],
        [0.86, -1.9, -1.8, 0.05, 0.45],
        [0.9, -0.75, -0.35, 0.025, 0.4],
      ] as const) {
        g.beginPath();
        g.arc(p.x, p.y, s.r * k, a0, a1);
        g.lineWidth = s.r * wide;
        g.strokeStyle = `rgba(255,255,255,${(v * s.shine).toFixed(3)})`;
        g.stroke();
      }
      const e = put(0, s.tall, 0);
      const r = s.r * 0.085;
      const f = g.createRadialGradient(
        e.x - r * 0.35,
        e.y - r * 0.9,
        r * 0.1,
        e.x,
        e.y - r * 0.6,
        r,
      );
      f.addColorStop(0, 'rgba(255,255,255,.95)');
      f.addColorStop(0.6, rgba(s.tint, 0.7));
      f.addColorStop(1, rgba(dim, 0.6));
      g.fillStyle = f;
      g.beginPath();
      g.arc(e.x, e.y - r * 0.6, r, 0, TAU);
      g.fill();
    }
    ridge(line, 0.6, false);
    ridge(ring(s.r, 0, -HALF, HALF), 0.8);
  }
}

/**
 * 角色站在展示盒裡的一格。兩張疊在一起時先在 `room` 疊好再放進去：直接畫在佈景上會透出後面的顏色。
 * 也不可以用到函式外面的東西（畫法從 `how` 進來）。
 */
export function paintShown(
  g: Ctx,
  w: number,
  h: number,
  box: SpinBox,
  a: CanvasImageSource | null,
  b: CanvasImageSource | null,
  t: number,
  s: SpinStage,
  skin: SpinSkin,
  angle: number,
  how: { spin: typeof paintSpin; stage: typeof paintStage },
  room: { c: HTMLCanvasElement | null },
): void {
  let one = a;
  if (a && b && b !== a && t > 0) {
    const i = a as HTMLImageElement & HTMLCanvasElement;
    const [iw, ih] = [i.naturalWidth || i.width, i.naturalHeight || i.height];
    if (!room.c) room.c = document.createElement('canvas');
    const c = room.c;
    if (c.width !== iw || c.height !== ih) {
      c.width = iw;
      c.height = ih;
    }
    const p = c.getContext('2d');
    if (p) {
      p.clearRect(0, 0, iw, ih);
      how.spin(p, iw, ih, { x: 0, y: 0, w: iw, h: ih }, a, b, t, { back: '', shadow: 0 });
      one = c;
    }
  }
  how.stage(g, w, h, s, skin, angle, (p) => {
    if (one) p.drawImage(one, box.x, box.y, box.w, box.h);
  });
}
