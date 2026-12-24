/**
 * 由一張正面（加上選填的背面、側面）做出可以轉一圈的立體（規格 3.3）。純計算，不碰畫布，Worker 與 Node 都能跑。
 *
 * 只繞著直的軸轉，畫面的每一列剛好對到立體的同一個高度，所以一列一列各自算：
 * 1. 剪影往前後鼓起來（解一次「邊緣是 0、裡面往上鼓」的方程式，手臂細、身體厚）；有側面圖時，每一列的前後照側面的寬度。
 * 2. 每一列的剖面轉個角度投影到畫面，近的蓋住遠的。
 * 3. 顏色照「表面朝哪裡」和「從哪裡看」挑正面、側面或背面的圖，剛好在那個角度時就和原圖一樣。
 */

/** 去好背、裁掉四周空白、縮到同樣高度的圖 */
export interface Plane {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}
export interface SolidInput {
  front: Plane;
  /** 從背後看到的樣子 */
  back?: Plane | null;
  /** 臉朝畫面右邊的側面 */
  side?: Plane | null;
}
export interface SolidLook {
  /** 沒有側面圖時鼓多厚，1＝剖面是圓的 */
  thick: number;
  /** 轉軸往右移多少（正面寬度的比例） */
  axis: number;
  /** 沒有背面圖時：邊緣的顏色往內塗滿，或直接用正面 */
  rear: 'fill' | 'same';
  /** 轉過去的面變暗多少 0～1 */
  shade: number;
}
interface Texture {
  width: number;
  /** 這張圖的第幾欄是轉軸 */
  at: number;
  rgb: Uint8ClampedArray;
  /** 拿掉外框線的顏色：斜著看時用，線才不會被拉成一片黑 */
  soft: Uint8ClampedArray;
  alpha: Uint8Array;
}
export interface Solid {
  height: number;
  /** 立體的欄數；第 mid 欄是轉軸 */
  width: number;
  mid: number;
  /** 每一點的半厚（0＝沒有東西） */
  half: Float32Array;
  /** 半厚往右的變化（表面朝哪裡） */
  slope: Float32Array;
  /** 每一列的前後中心 */
  center: Float32Array;
  front: Texture;
  /** 已經左右翻回正面的方向 */
  back: Texture;
  side: Texture | null;
  shade: number;
  /** 外框線：多粗（px）、把顏色變成幾倍（1＝原圖沒有外框線） */
  line: number;
  ink: number;
  /** 離轉軸最遠幾 px：畫面至少要兩倍寬 */
  reach: number;
}

const SOLID_ALPHA = 110;
const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function flipped(p: Plane): Plane {
  const data = new Uint8ClampedArray(p.data.length);
  const src = new Uint32Array(p.data.buffer, p.data.byteOffset, p.width * p.height);
  const out = new Uint32Array(data.buffer);
  for (let y = 0; y < p.height; y++)
    for (let x = 0; x < p.width; x++) out[y * p.width + x] = src[y * p.width + p.width - 1 - x]!;
  return { ...p, data };
}
/** 面積的左右中心 */
function middle(p: Plane): number {
  let sum = 0;
  let n = 0;
  for (let i = 0, q = 3; i < p.width * p.height; i++, q += 4)
    if (p.data[q]! > SOLID_ALPHA) {
      sum += i % p.width;
      n++;
    }
  return n ? sum / n : p.width / 2;
}

/** 到外面的距離（大約值，px） */
function depthInside(on: Uint8Array, w: number, h: number): Float32Array {
  const d = new Float32Array(w * h);
  const D = Math.SQRT2;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]!);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (on[i])
        d[i] = Math.min(
          at(x - 1, y) + 1,
          at(x, y - 1) + 1,
          at(x - 1, y - 1) + D,
          at(x + 1, y - 1) + D,
        );
    }
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (on[i])
        d[i] = Math.min(
          d[i]!,
          at(x + 1, y) + 1,
          at(x, y + 1) + 1,
          at(x + 1, y + 1) + D,
          at(x - 1, y + 1) + D,
        );
    }
  return d;
}

/** 把還沒有顏色的點從旁邊填滿：先由近到遠一圈一圈，剩下的用同一列最近的 */
function spread(rgb: Uint8ClampedArray, known: Uint8Array, w: number, h: number): void {
  let edge: number[] = [];
  for (let i = 0; i < w * h; i++) if (known[i]) edge.push(i);
  while (edge.length) {
    const next: number[] = [];
    for (const i of edge) {
      const x = i % w;
      const y = (i - x) / w;
      for (let k = 0; k < 4; k++) {
        const nx = x + (k === 0 ? 1 : k === 1 ? -1 : 0);
        const ny = y + (k === 2 ? 1 : k === 3 ? -1 : 0);
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (known[j]) continue;
        known[j] = 1;
        rgb[j * 3] = rgb[i * 3]!;
        rgb[j * 3 + 1] = rgb[i * 3 + 1]!;
        rgb[j * 3 + 2] = rgb[i * 3 + 2]!;
        next.push(j);
      }
    }
    edge = next;
  }
}

/** 往外填的顏色上下抹勻，花紋才不會變成一條一條 */
function blend(rgb: Uint8ClampedArray, fixed: Uint8Array, w: number, h: number): void {
  const r = Math.max(2, Math.round(h * 0.01));
  const from = rgb.slice();
  for (let x = 0; x < w; x++)
    for (let k = 0; k < 3; k++) {
      let sum = 0;
      let n = 0;
      for (let y = -r; y < h; y++) {
        if (y + r < h) {
          sum += from[((y + r) * w + x) * 3 + k]!;
          n++;
        }
        if (y - r - 1 >= 0) {
          sum -= from[((y - r - 1) * w + x) * 3 + k]!;
          n--;
        }
        if (y >= 0 && !fixed[y * w + x]) rgb[(y * w + x) * 3 + k] = sum / n;
      }
    }
}

function texture(p: Plane, at: number): Texture {
  const { width: w, height: h, data } = p;
  const n = w * h;
  const rgb = new Uint8ClampedArray(n * 3);
  const alpha = new Uint8Array(n);
  const on = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    rgb[i * 3] = data[i * 4]!;
    rgb[i * 3 + 1] = data[i * 4 + 1]!;
    rgb[i * 3 + 2] = data[i * 4 + 2]!;
    alpha[i] = data[i * 4 + 3]!;
    on[i] = alpha[i]! > SOLID_ALPHA ? 1 : 0;
  }
  const deep = depthInside(on, w, h);
  const soft = rgb.slice();
  /* 外框線大約多粗：再往裡面才是真正的顏色。細的地方（手指、髮尾）取它自己最裡面的 */
  const line = Math.max(2.5, h * 0.007);
  const inner = new Uint8Array(n);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!on[i]) continue;
      if (deep[i]! >= line) inner[i] = 1;
      else {
        const ridge =
          (x === 0 || deep[i - 1]! <= deep[i]!) &&
          (x === w - 1 || deep[i + 1]! <= deep[i]!) &&
          (y === 0 || deep[i - w]! <= deep[i]!) &&
          (y === h - 1 || deep[i + w]! <= deep[i]!);
        if (ridge && deep[i]! >= line * 0.6) inner[i] = 1;
      }
    }
  spread(rgb, on, w, h);
  const filled = inner.slice();
  spread(soft, filled, w, h);
  blend(soft, inner, w, h);
  return { width: w, at, rgb, soft, alpha };
}

/** 沒有背面圖：每一列從左右兩邊的顏色往中間塗滿，再上下抹勻（臉的位置會變成頭髮的顏色） */
function filledBack(front: Texture, h: number): Texture {
  const { width: w, alpha } = front;
  const rgb = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    let a = 0;
    while (a < w) {
      while (a < w && alpha[y * w + a]! <= SOLID_ALPHA) a++;
      if (a >= w) break;
      let b = a;
      while (b + 1 < w && alpha[y * w + b + 1]! > SOLID_ALPHA) b++;
      for (let x = a; x <= b; x++)
        for (let k = 0; k < 3; k++) {
          const l = front.soft[(y * w + a) * 3 + k]!;
          const r = front.soft[(y * w + b) * 3 + k]!;
          rgb[(y * w + x) * 3 + k] = l + ((r - l) * (x - a)) / Math.max(1, b - a);
        }
      a = b + 1;
    }
  }
  const r = Math.max(2, Math.round(h * 0.012));
  const out = new Uint8ClampedArray(w * h * 3);
  for (let x = 0; x < w; x++)
    for (let y = 0; y < h; y++) {
      if (alpha[y * w + x]! <= SOLID_ALPHA) continue;
      const s = [0, 0, 0];
      let n = 0;
      for (let j = Math.max(0, y - r); j <= Math.min(h - 1, y + r); j++) {
        if (alpha[j * w + x]! <= SOLID_ALPHA) continue;
        for (let k = 0; k < 3; k++) s[k]! += rgb[(j * w + x) * 3 + k]!;
        n++;
      }
      for (let k = 0; k < 3; k++) out[(y * w + x) * 3 + k] = s[k]! / n;
    }
  const known = new Uint8Array(w * h);
  for (let i = 0; i < known.length; i++) known[i] = alpha[i]! > SOLID_ALPHA ? 1 : 0;
  spread(out, known, w, h);
  return { ...front, rgb: out, soft: out };
}

/** 往前後鼓起來：∇²u＝−2、邊緣 u＝0，半厚＝√u（長條的剖面剛好是圓） */
function puff(on: Uint8Array, w: number, h: number): Float32Array {
  /* 縮小了解比較快，再放大回來 */
  const k = Math.max(1, Math.ceil(h / 220));
  const cw = Math.ceil(w / k) + 2;
  const ch = Math.ceil(h / k) + 2;
  const inside = new Uint8Array(cw * ch);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (on[y * w + x]) inside[(Math.floor(y / k) + 1) * cw + Math.floor(x / k) + 1] = 1;
  const u = new Float32Array(cw * ch);
  for (let pass = 0; pass < 260; pass++)
    for (let y = 1; y < ch - 1; y++)
      for (let x = 1; x < cw - 1; x++) {
        const i = y * cw + x;
        if (!inside[i]) continue;
        const v = (u[i - 1]! + u[i + 1]! + u[i - cw]! + u[i + cw]! + 2) / 4;
        u[i] = u[i]! + 1.86 * (v - u[i]!);
      }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!on[y * w + x]) continue;
      const fx = (x + 0.5) / k + 0.5;
      const fy = (y + 0.5) / k + 0.5;
      const ix = Math.floor(fx);
      const iy = Math.floor(fy);
      const tx = fx - ix;
      const ty = fy - iy;
      const i = iy * cw + ix;
      const v =
        (u[i]! * (1 - tx) + u[i + 1]! * tx) * (1 - ty) +
        (u[i + cw]! * (1 - tx) + u[i + cw + 1]! * tx) * ty;
      out[y * w + x] = Math.sqrt(Math.max(0, v)) * k;
    }
  return out;
}
/** 前後幾列平均，立體的側邊才不會一階一階 */
function evened(list: Float32Array, r: number): Float32Array {
  const out = new Float32Array(list.length);
  for (let i = 0; i < list.length; i++) {
    let s = 0;
    let n = 0;
    for (let j = Math.max(0, i - r); j <= Math.min(list.length - 1, i + r); j++) {
      if (Number.isNaN(list[j]!)) continue;
      s += list[j]!;
      n++;
    }
    out[i] = n ? s / n : 0;
  }
  return out;
}

const light = (c: Uint8ClampedArray, i: number): number =>
  c[i * 3]! * 0.3 + c[i * 3 + 1]! * 0.59 + c[i * 3 + 2]! * 0.11;
/** 原圖的外框線比旁邊的顏色暗幾倍；沒有外框線的畫風是 1 */
function inkOf(t: Texture, h: number): number {
  const list: number[] = [];
  for (let y = 0; y < h; y += 2)
    for (let x = 0; x < t.width; x++) {
      const i = y * t.width + x;
      if (t.alpha[i]! < 250 || (x > 0 && t.alpha[i - 1]! >= 250)) continue;
      const base = light(t.soft, i + 1);
      if (base > 60) list.push(Math.min(light(t.rgb, i), light(t.rgb, i + 1)) / base);
    }
  if (list.length < 8) return 1;
  list.sort((a, b) => a - b);
  const k = list[list.length >> 1]!;
  return k > 0.8 ? 1 : Math.max(0.3, k);
}

export function buildSolid(input: SolidInput, look: SolidLook): Solid {
  const { front } = input;
  const h = front.height;
  const rear = input.back ? flipped(input.back) : null;
  const shift = look.axis * front.width;
  const fm = middle(front) + shift;
  const bm = rear ? middle(rear) + shift : fm;
  const mid = Math.ceil(Math.max(fm, bm)) + 1;
  const width = mid + Math.ceil(Math.max(front.width - fm, rear ? rear.width - bm : 0)) + 2;
  const on = new Uint8Array(width * h);
  const mark = (p: Plane, m: number) => {
    const off = Math.round(mid - m);
    for (let y = 0; y < Math.min(h, p.height); y++)
      for (let x = 0; x < p.width; x++)
        if (p.data[(y * p.width + x) * 4 + 3]! > SOLID_ALPHA) on[y * width + x + off] = 1;
  };
  mark(front, fm);
  if (rear) mark(rear, bm);
  const half = puff(on, width, h);
  const center = new Float32Array(h);
  const { side } = input;
  const sm = side ? middle(side) : 0;
  if (side) {
    const deep = new Float32Array(h).fill(Number.NaN);
    const c = new Float32Array(h).fill(Number.NaN);
    for (let y = 0; y < Math.min(h, side.height); y++) {
      let a = -1;
      let b = -1;
      for (let x = 0; x < side.width; x++)
        if (side.data[(y * side.width + x) * 4 + 3]! > SOLID_ALPHA) {
          if (a < 0) a = x;
          b = x + 1;
        }
      if (a < 0) continue;
      deep[y] = (b - a) / 2;
      c[y] = (a + b) / 2 - sm;
    }
    const even = evened(deep, 1);
    center.set(evened(c, 1));
    for (let y = 0; y < h; y++) {
      let top = 0;
      for (let x = 0; x < width; x++) top = Math.max(top, half[y * width + x]!);
      if (!top) continue;
      const k = (even[y] || top * look.thick) / top;
      for (let x = 0; x < width; x++) half[y * width + x]! *= k;
    }
  } else {
    /* 很寬的裙子、披風不要鼓成一顆球 */
    const cap = h * 0.17;
    for (let i = 0; i < half.length; i++) half[i] = cap * Math.tanh((half[i]! * look.thick) / cap);
  }
  const slope = new Float32Array(width * h);
  let reach = 1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (!on[i]) {
        half[i] = 0;
        continue;
      }
      half[i] = Math.max(0.5, half[i]!);
      const l = x > 1 ? half[i - 2]! : 0;
      const r = x < width - 2 ? half[i + 2]! : 0;
      slope[i] = (r - l) / 4;
      reach = Math.max(reach, Math.hypot(x - mid, Math.abs(center[y]!) + half[i]!));
    }
  const face = texture(front, fm);
  return {
    height: h,
    width,
    mid,
    half,
    slope,
    center,
    front: face,
    back: rear ? texture(rear, bm) : look.rear === 'fill' ? filledBack(face, h) : face,
    side: side ? texture(side, sm) : null,
    shade: look.shade,
    line: Math.max(1, h * 0.0026),
    ink: inkOf(face, h),
    reach: Math.ceil(reach) + 1,
  };
}

/** 左右多取幾點再平均，斜的邊才平滑 */
const FINE = 3;
/**
 * 轉到 yaw 度的樣子（臉往畫面右邊轉是正的）。寬＝reach × 2，轉軸在正中間；回傳沒有預乘的 RGBA。
 */
export function renderSolid(s: Solid, yaw: number): Plane {
  const { height: h, width, mid, half, slope, center } = s;
  const a = (yaw * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const W = s.reach * 2;
  const cols = W * FINE;
  const data = new Uint8ClampedArray(W * h * 4);
  const depth = new Float32Array(W * h).fill(-1e6);
  const near = new Float32Array(cols);
  const hitX = new Float32Array(cols);
  /** 1＝前面、-1＝後面 */
  const hitSide = new Int8Array(cols);
  const views = [cos, -cos, sin, -sin];
  /* 從哪裡看：剛好對著的那張圖佔多數，兩張中間時照表面朝哪裡。側面晚一點才出現，臉才不會有兩張 */
  const lean = views.map((v, i) => v * 1.7 - (i > 1 ? 0.5 : 0));
  const exact = views.map((v) => smooth(0.988, 0.9992, v));
  const slant = views.map((v) => smooth(0.03, 0.2, Math.sqrt(Math.max(0, 1 - v * v))));
  const tex = [s.front, s.back, s.side, s.side];
  const line = (x0: number, z0: number, x1: number, z1: number, way: number) => {
    const X0 = (x0 * cos + z0 * sin + s.reach) * FINE;
    const X1 = (x1 * cos + z1 * sin + s.reach) * FINE;
    const D0 = z0 * cos - x0 * sin;
    const D1 = z1 * cos - x1 * sin;
    const from = Math.max(0, Math.ceil(Math.min(X0, X1) - 0.5));
    const to = Math.min(cols - 1, Math.floor(Math.max(X0, X1) - 0.5));
    const run = X1 - X0;
    for (let c = from; c <= to; c++) {
      const t = Math.abs(run) < 1e-6 ? 0 : (c + 0.5 - X0) / run;
      const d = D0 + (D1 - D0) * t;
      if (d <= near[c]!) continue;
      near[c] = d;
      hitX[c] = x0 + (x1 - x0) * t;
      hitSide[c] = way;
    }
  };
  for (let y = 0; y < h; y++) {
    const row = y * width;
    const zc = center[y]!;
    near.fill(Number.NEGATIVE_INFINITY);
    let any = false;
    for (let x = 0; x < width; x++) {
      const v = half[row + x]!;
      if (!v) continue;
      any = true;
      const px = x - mid;
      const prev = x > 0 ? half[row + x - 1]! : 0;
      const next = x < width - 1 ? half[row + x + 1]! : 0;
      /* 兩端：前後接起來 */
      if (!prev) {
        line(px - 0.5, zc, px, zc + v, 1);
        line(px - 0.5, zc, px, zc - v, -1);
      }
      if (next) {
        line(px, zc + v, px + 1, zc + next, 1);
        line(px, zc - v, px + 1, zc - next, -1);
      } else {
        line(px, zc + v, px + 0.5, zc, 1);
        line(px, zc - v, px + 0.5, zc, -1);
      }
    }
    if (!any) continue;
    for (let X = 0; X < W; X++) {
      let R = 0;
      let G = 0;
      let B = 0;
      let A = 0;
      for (let f = 0; f < FINE; f++) {
        const c = X * FINE + f;
        if (near[c] === Number.NEGATIVE_INFINITY) continue;
        const ox = hitX[c]!;
        const way = hitSide[c]!;
        const cell = row + Math.max(0, Math.min(width - 1, Math.round(ox + mid)));
        const dz = slope[cell]!;
        const len = Math.hypot(dz, 1);
        const nx = -dz / len;
        const nz = way / len;
        /* 從畫面的位置和深度轉回去；用格子的半厚會在陡的地方一階一階 */
        const z = ((c + 0.5) / FINE - s.reach) * sin + near[c]! * cos;
        const facing = [nz, -nz, -nx, nx];
        let total = 0;
        let r = 0;
        let g = 0;
        let b = 0;
        let al = 0;
        for (let i = 0; i < 4; i++) {
          const t = tex[i];
          if (!t) continue;
          const w = Math.exp((facing[i]! * 0.75 + lean[i]!) * 13);
          const u = Math.max(0, Math.min(t.width - 1.001, (i < 2 ? ox : z) + t.at));
          const iu = Math.floor(u);
          const fu = u - iu;
          const p = y * t.width + iu;
          /* 表面越斜，線拉得越長 */
          const k = slant[i]! * (1 - smooth(0.5, 0.85, facing[i]!));
          for (let e = 0; e < 2; e++) {
            const q = p + e;
            const m = w * (e ? fu : 1 - fu);
            r += m * (t.rgb[q * 3]! * (1 - k) + t.soft[q * 3]! * k);
            g += m * (t.rgb[q * 3 + 1]! * (1 - k) + t.soft[q * 3 + 1]! * k);
            b += m * (t.rgb[q * 3 + 2]! * (1 - k) + t.soft[q * 3 + 2]! * k);
            al += m * (1 - exact[i]! + (exact[i]! * t.alpha[q]!) / 255);
          }
          total += w;
        }
        const toward = Math.max(0, nx * -sin + nz * cos);
        /* 正對原圖的角度不加陰影 */
        const dark =
          1 - s.shade * (1 - toward) ** 1.6 * (1 - Math.max(...exact.slice(0, s.side ? 4 : 2)));
        const o = al / total;
        R += (r / total) * dark * o;
        G += (g / total) * dark * o;
        B += (b / total) * dark * o;
        A += o;
      }
      if (!A) continue;
      depth[y * W + X] = near[X * FINE + 1]!;
      const q = (y * W + X) * 4;
      data[q] = R / A;
      data[q + 1] = G / A;
      data[q + 2] = B / A;
      data[q + 3] = (A / FINE) * 255;
    }
  }
  const drawn = 1 - Math.max(...exact.slice(0, s.side ? 4 : 2));
  if (s.ink < 1 && drawn > 0) outline(s, data, depth, W, drawn);
  return { width: W, height: h, data };
}
/** 原圖有外框線時，轉到中間的角度也補上：外圍，還有手臂蓋住身體這種前後差很多的地方 */
function outline(
  s: Solid,
  data: Uint8ClampedArray,
  depth: Float32Array,
  W: number,
  strength: number,
): void {
  const { height: h, line } = s;
  const gap = h * 0.022;
  const r = Math.ceil(line);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const d = depth[i]!;
      if (d < -1e5) continue;
      let best = 0;
      for (let k = 1; k <= r; k++) {
        const w = Math.min(1, line - k + 1);
        if (w <= best) break;
        const l = x >= k ? depth[i - k]! : -1e6;
        const t = x + k < W ? depth[i + k]! : -1e6;
        const u = y >= k ? depth[i - k * W]! : -1e6;
        const b = y + k < h ? depth[i + k * W]! : -1e6;
        if (Math.min(l, t, u, b) < d - gap) best = w;
      }
      if (!best) continue;
      const m = 1 - (1 - s.ink) * best * strength;
      for (let k = 0; k < 3; k++) data[i * 4 + k]! *= m;
    }
}
