/**
 * 把圖上塗過的地方補起來（消除）：純函式，主執行緒、Worker、Node 都能跑。
 *
 * - `planHoles`：塗的範圍分成幾塊，近的併在一起，各自決定要拿多大一塊去算。
 * - `patchFill`：不用模型的補圖。從旁邊找長得最像的小塊拼進來（PatchMatch，由小圖做到大圖）；純色、漸層、布料、
 *   天空很好用，線條和臉補不出來。
 * - `blendHole`：補好的那塊接回原圖。塗的範圍外圈顏色差多少，就把那個差平滑地攤進裡面，再把邊緣淡入，看不到一塊浮著的顏色。
 *
 * 遮罩一律是每個像素一個位元組，非 0＝要補的地方。
 */
import { distanceField } from './effects';
import type { Rect } from './index';

type Pixels = Uint8Array | Uint8ClampedArray;

/* ---------- 分塊 ---------- */

export interface HolePlan {
  /** 要補的地方的外框（圖片像素） */
  hole: Rect;
  /** 拿去算的範圍，含旁邊的樣子（圖片像素，夾在圖裡） */
  area: Rect;
}

/** 四面相連（含斜角）的每一塊的外框 */
export function maskBoxes(mask: Uint8Array, w: number, h: number): Rect[] {
  const seen = new Uint8Array(w * h);
  const out: Rect[] = [];
  const stack: number[] = [];
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || seen[start]) continue;
    let [x0, y0, x1, y1] = [w, h, -1, -1];
    seen[start] = 1;
    stack.push(start);
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % w;
      const y = (i - x) / w;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const [nx, ny] = [x + dx, y + dy];
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const j = ny * w + nx;
          if (!mask[j] || seen[j]) continue;
          seen[j] = 1;
          stack.push(j);
        }
      }
    }
    out.push({ x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 });
  }
  return out;
}

const union = (a: Rect, b: Rect): Rect => {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return {
    x,
    y,
    width: Math.max(a.x + a.width, b.x + b.width) - x,
    height: Math.max(a.y + a.height, b.y + b.height) - y,
  };
};
const longOf = (r: Rect) => Math.max(r.width, r.height);

/**
 * mask 可以是縮小的（`scale`＝圖片像素 ÷ 遮罩像素）。`window`：一次算的範圍最少多大（模型吃 512 就給 512）；
 * 塗的地方大時範圍跟著放大到它的 `context` 倍。
 */
export function planHoles(
  mask: Uint8Array,
  mw: number,
  mh: number,
  image: { width: number; height: number },
  { window = 512, context = 2.2 }: { window?: number; context?: number } = {},
): HolePlan[] {
  const sx = image.width / mw;
  const sy = image.height / mh;
  const boxes = maskBoxes(mask, mw, mh).map((b) => {
    const x = Math.max(0, Math.floor(b.x * sx));
    const y = Math.max(0, Math.floor(b.y * sy));
    return {
      x,
      y,
      width: Math.min(image.width, Math.ceil((b.x + b.width) * sx)) - x,
      height: Math.min(image.height, Math.ceil((b.y + b.height) * sy)) - y,
    };
  });
  /* 併在一起也不會讓範圍變大很多的就一起算 */
  for (let again = true; again; ) {
    again = false;
    search: for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const both = union(boxes[i]!, boxes[j]!);
        const limit = Math.max(
          window / context,
          1.15 * Math.max(longOf(boxes[i]!), longOf(boxes[j]!)),
        );
        if (longOf(both) > limit) continue;
        boxes[i] = both;
        boxes.splice(j, 1);
        again = true;
        break search;
      }
    }
  }
  return boxes.map((hole) => {
    const side = Math.max(window, Math.ceil(longOf(hole) * context));
    const width = Math.min(image.width, side);
    const height = Math.min(image.height, side);
    const at = (c: number, size: number, max: number) =>
      Math.round(Math.min(max - size, Math.max(0, c - size / 2)));
    return {
      hole,
      area: {
        x: at(hole.x + hole.width / 2, width, image.width),
        y: at(hole.y + hole.height / 2, height, image.height),
        width,
        height,
      },
    };
  });
}

/** 往外長 radius 像素（圓的） */
export function growHole(mask: Uint8Array, w: number, h: number, radius: number): Uint8Array {
  const out = new Uint8Array(mask.length);
  const d = distanceField(mask, w, h);
  for (let i = 0; i < out.length; i++) out[i] = d[i]! <= radius ? 1 : 0;
  return out;
}

/* ---------- 平滑地填滿 ---------- */

/**
 * 只有一些地方有值（weight > 0）時，把其他地方平滑地補滿：一路縮小到都有值，再一層一層放大填回來。
 * 直接改 values（每個像素 channels 個值）。
 */
export function spreadValues(
  values: Float32Array,
  weight: Float32Array,
  w: number,
  h: number,
  channels: number,
): void {
  if (w <= 1 && h <= 1) return;
  if (weight.every((v) => v >= 1)) return;
  const sw = Math.ceil(w / 2);
  const sh = Math.ceil(h / 2);
  const small = new Float32Array(sw * sh * channels);
  const sum = new Float32Array(sw * sh);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const k = weight[i]!;
      if (k <= 0) continue;
      const j = (y >> 1) * sw + (x >> 1);
      sum[j]! += k;
      for (let c = 0; c < channels; c++) small[j * channels + c]! += values[i * channels + c]! * k;
    }
  }
  for (let j = 0; j < sum.length; j++) {
    const k = sum[j]!;
    if (k <= 0) continue;
    for (let c = 0; c < channels; c++) small[j * channels + c]! /= k;
    sum[j] = Math.min(1, k);
  }
  spreadValues(small, sum, sw, sh, channels);
  for (let y = 0; y < h; y++) {
    const v = Math.max(0, (y + 0.5) / 2 - 0.5);
    const y0 = Math.min(sh - 1, Math.floor(v));
    const y1 = Math.min(sh - 1, y0 + 1);
    const ty = v - y0;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const k = Math.min(1, Math.max(0, weight[i]!));
      if (k >= 1) continue;
      const u = Math.max(0, (x + 0.5) / 2 - 0.5);
      const x0 = Math.min(sw - 1, Math.floor(u));
      const x1 = Math.min(sw - 1, x0 + 1);
      const tx = u - x0;
      for (let c = 0; c < channels; c++) {
        const a =
          small[(y0 * sw + x0) * channels + c]! * (1 - tx) +
          small[(y0 * sw + x1) * channels + c]! * tx;
        const b =
          small[(y1 * sw + x0) * channels + c]! * (1 - tx) +
          small[(y1 * sw + x1) * channels + c]! * tx;
        const o = i * channels + c;
        values[o] = values[o]! * k + (a * (1 - ty) + b * ty) * (1 - k);
      }
    }
  }
}

/* ---------- 不用模型的補圖 ---------- */

const R = 3;

/** 固定的亂數：同一張圖每次補的結果一樣 */
function dice(seed: number): () => number {
  let s = seed | 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

interface Level {
  w: number;
  h: number;
  rgb: Float32Array;
  hole: Uint8Array;
}
function halve({ w, h, rgb, hole }: Level): Level {
  const sw = Math.ceil(w / 2);
  const sh = Math.ceil(h / 2);
  const out = new Float32Array(sw * sh * 3);
  const n = new Float32Array(sw * sh);
  const holes = new Uint8Array(sw * sh);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const j = (y >> 1) * sw + (x >> 1);
      if (hole[i]) {
        holes[j] = 1;
        continue;
      }
      n[j]!++;
      for (let c = 0; c < 3; c++) out[j * 3 + c]! += rgb[i * 3 + c]!;
    }
  }
  for (let j = 0; j < n.length; j++) if (n[j]) for (let c = 0; c < 3; c++) out[j * 3 + c]! /= n[j]!;
  return { w: sw, h: sh, rgb: out, hole: holes };
}

/** 補一層：rgb 裡洞的地方已經有初值；near 是上一層找到的位置（可以沒有） */
function solve(
  { w, h, rgb, hole }: Level,
  near: { map: Int32Array; w: number; h: number } | null,
  rounds: number,
  random: () => number,
): Int32Array {
  /* 可以抄的位置：整個小塊都在圖裡、都不碰到洞 */
  const sums = new Int32Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += hole[y * w + x] ? 1 : 0;
      sums[(y + 1) * (w + 1) + x + 1] = sums[y * (w + 1) + x + 1]! + row;
    }
  }
  const holesIn = (x0: number, y0: number, x1: number, y1: number) =>
    sums[y1 * (w + 1) + x1]! -
    sums[y0 * (w + 1) + x1]! -
    sums[y1 * (w + 1) + x0]! +
    sums[y0 * (w + 1) + x0]!;
  const usable = new Uint8Array(w * h);
  const sources: number[] = [];
  const targets: number[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const inside = x >= R && y >= R && x < w - R && y < h - R;
      if (inside && !holesIn(x - R, y - R, x + R + 1, y + R + 1)) {
        usable[y * w + x] = 1;
        sources.push(y * w + x);
      } else if (
        holesIn(
          Math.max(0, x - R),
          Math.max(0, y - R),
          Math.min(w, x + R + 1),
          Math.min(h, y + R + 1),
        )
      )
        targets.push(y * w + x);
    }
  }
  const map = new Int32Array(w * h).fill(-1);
  if (!sources.length) return map;

  /* 越靠近看得到的地方越可靠：樣子從邊緣往裡面長，中間那一團模糊的初值才不會帶偏整塊 */
  const outside = new Uint8Array(w * h);
  for (let i = 0; i < outside.length; i++) outside[i] = hole[i] ? 0 : 1;
  const away = distanceField(outside, w, h);
  const trust = new Float32Array(w * h);
  for (let i = 0; i < trust.length; i++)
    trust[i] = hole[i] ? Math.max(0.004, 1.35 ** -away[i]!) : 1.6;

  const weights = new Float32Array(w * h);
  for (const t of targets) {
    const tx = t % w;
    const ty = (t - tx) / w;
    for (let y = Math.max(0, ty - R); y <= Math.min(h - 1, ty + R); y++)
      for (let x = Math.max(0, tx - R); x <= Math.min(w - 1, tx + R); x++)
        weights[t]! += trust[y * w + x]!;
  }
  const cost = new Float32Array(w * h);
  const score = (t: number, s: number, best: number): number => {
    const tx = t % w;
    const ty = (t - tx) / w;
    const sx = s % w;
    const sy = (s - sx) / w;
    const total = weights[t]!;
    let sum = 0;
    let n = 0;
    for (let dy = -R; dy <= R; dy++) {
      const y = ty + dy;
      if (y < 0 || y >= h) continue;
      for (let dx = -R; dx <= R; dx++) {
        const x = tx + dx;
        if (x < 0 || x >= w) continue;
        const a = (y * w + x) * 3;
        const b = ((sy + dy) * w + sx + dx) * 3;
        const k = trust[y * w + x]!;
        const r = rgb[a]! - rgb[b]!;
        const g = rgb[a + 1]! - rgb[b + 1]!;
        const l = rgb[a + 2]! - rgb[b + 2]!;
        sum += (r * r + g * g + l * l) * k;
        n += k;
      }
      if (sum > best * total) return Number.POSITIVE_INFINITY;
    }
    return sum / n;
  };
  for (const t of targets) {
    let s = -1;
    if (near) {
      const x = t % w;
      const y = (t - x) / w;
      const up = near.map[Math.min(near.h - 1, y >> 1) * near.w + Math.min(near.w - 1, x >> 1)]!;
      if (up >= 0) {
        const ux = up % near.w;
        const uy = (up - ux) / near.w;
        const j = Math.min(h - 1, uy * 2 + (y & 1)) * w + Math.min(w - 1, ux * 2 + (x & 1));
        if (usable[j]) s = j;
      }
    }
    map[t] = s >= 0 ? s : sources[Math.floor(random() * sources.length)]!;
  }

  const spread = Math.max(w, h);
  const next = new Float32Array(rgb.length);
  for (let round = 0; round < rounds; round++) {
    for (const t of targets) cost[t] = score(t, map[t]!, Number.POSITIVE_INFINITY);
    for (let sweep = 0; sweep < 2; sweep++) {
      const back = sweep % 2 === 1;
      const step = back ? 1 : -1;
      for (let k = 0; k < targets.length; k++) {
        const t = targets[back ? targets.length - 1 - k : k]!;
        const x = t % w;
        const y = (t - x) / w;
        const attempt = (s: number) => {
          if (s < 0 || s >= usable.length || !usable[s]) return;
          const c = score(t, s, cost[t]!);
          if (c < cost[t]!) {
            cost[t] = c;
            map[t] = s;
          }
        };
        if (x + step >= 0 && x + step < w && map[t + step]! >= 0) attempt(map[t + step]! - step);
        if (y + step >= 0 && y + step < h && map[t + step * w]! >= 0)
          attempt(map[t + step * w]! - step * w);
        const at = map[t]!;
        const ax = at % w;
        const ay = (at - ax) / w;
        for (let reach = spread; reach >= 1; reach /= 2) {
          const nx = Math.round(ax + (random() * 2 - 1) * reach);
          const ny = Math.round(ay + (random() * 2 - 1) * reach);
          if (nx >= R && ny >= R && nx < w - R && ny < h - R) attempt(ny * w + nx);
        }
      }
    }
    /* 每個要補的像素：蓋到它的小塊各給一個顏色，越像的越算數 */
    const known = targets.map((t) => cost[t]!).sort((a, b) => a - b);
    const sigma = Math.max(4, known[Math.floor(known.length * 0.6)] ?? 4);
    next.set(rgb);
    for (const t of targets) {
      if (!hole[t]) continue;
      const x = t % w;
      const y = (t - x) / w;
      let [r, g, b, n] = [0, 0, 0, 0];
      for (let dy = -R; dy <= R; dy++) {
        for (let dx = -R; dx <= R; dx++) {
          const [cx, cy] = [x + dx, y + dy];
          if (cx < 0 || cy < 0 || cx >= w || cy >= h) continue;
          const c = cy * w + cx;
          const s = map[c]!;
          if (s < 0) continue;
          const from = (s - dy * w - dx) * 3;
          const k = (Math.exp(-cost[c]! / (2 * sigma)) + 1e-6) * trust[c]!;
          r += rgb[from]! * k;
          g += rgb[from + 1]! * k;
          b += rgb[from + 2]! * k;
          n += k;
        }
      }
      if (!n) continue;
      next[t * 3] = r / n;
      next[t * 3 + 1] = g / n;
      next[t * 3 + 2] = b / n;
    }
    rgb.set(next);
  }
  return map;
}

/** 補好的 RGB（每個像素三個值 0～255；洞以外和原圖相同）。整張都是洞時補成灰色 */
export function patchFill(rgba: Pixels, mask: Uint8Array, w: number, h: number): Float32Array {
  const rgb = new Float32Array(w * h * 3);
  const weight = new Float32Array(w * h);
  /* 透明的地方沒有可以抄的顏色 */
  const hole = new Uint8Array(w * h);
  for (let i = 0; i < hole.length; i++) {
    for (let c = 0; c < 3; c++) rgb[i * 3 + c] = rgba[i * 4 + c]!;
    hole[i] = mask[i] || rgba[i * 4 + 3]! < 8 ? 1 : 0;
    weight[i] = hole[i] ? 0 : 1;
  }
  if (!weight.some((v) => v > 0)) return rgb.fill(128);
  const levels: Level[] = [{ w, h, rgb, hole }];
  for (;;) {
    const last = levels[levels.length - 1]!;
    if (Math.min(last.w, last.h) < 40) break;
    levels.push(halve(last));
  }
  const random = dice(w * 7919 + h);
  let near: { map: Int32Array; w: number; h: number } | null = null;
  for (let k = levels.length - 1; k >= 0; k--) {
    const cur = levels[k]!;
    const up = levels[k + 1];
    const fresh = new Float32Array(cur.w * cur.h);
    for (let i = 0; i < fresh.length; i++) fresh[i] = cur.hole[i] ? 0 : 1;
    if (!up) spreadValues(cur.rgb, fresh, cur.w, cur.h, 3);
    else {
      for (let y = 0; y < cur.h; y++) {
        for (let x = 0; x < cur.w; x++) {
          const i = y * cur.w + x;
          if (!cur.hole[i]) continue;
          const j = (y >> 1) * up.w + (x >> 1);
          for (let c = 0; c < 3; c++) cur.rgb[i * 3 + c] = up.rgb[j * 3 + c]!;
        }
      }
    }
    const count = cur.hole.reduce((s, v) => s + v, 0);
    near = {
      map: solve(
        cur,
        near,
        count > 60_000 ? 1 : count > 15_000 ? 2 : count > 3000 ? 5 : 10,
        random,
      ),
      w: cur.w,
      h: cur.h,
    };
  }
  return rgb;
}

/* ---------- 接回原圖 ---------- */

export interface BlendOptions {
  /** 外圈的顏色差攤進裡面（關掉就直接貼上） */
  match?: boolean;
  /** 塗的範圍往外多補幾個像素（邊緣淡入的寬） */
  edge: number;
}

/**
 * filled（RGB 0～255，整塊都有值；洞以外是模型或補圖自己畫的樣子）接回 rgba。
 * painted：使用者塗的地方，一定完全換掉；外面多補的 `edge` 像素淡入。回傳整塊的 RGBA。
 */
export function blendHole(
  rgba: Pixels,
  filled: Float32Array,
  painted: Uint8Array,
  w: number,
  h: number,
  { match = true, edge }: BlendOptions,
): Uint8ClampedArray<ArrayBuffer> {
  const n = w * h;
  const out = new Uint8ClampedArray(rgba);
  const away = distanceField(painted, w, h);
  const ring = Math.max(2, Math.round(edge * 0.6));
  const shift = new Float32Array(n * 3);
  if (match) {
    /* 外圈每個像素差多少；差得特別多的是線條沒對上，不算 */
    const diffs: [number[], number[], number[]] = [[], [], []];
    const spots: number[] = [];
    for (let i = 0; i < n; i++) {
      const d = away[i]!;
      if (d <= edge * 0.5 || d > edge + ring || rgba[i * 4 + 3]! < 250) continue;
      spots.push(i);
      for (let c = 0; c < 3; c++) {
        const v = rgba[i * 4 + c]! - filled[i * 3 + c]!;
        shift[i * 3 + c] = v;
        diffs[c]!.push(v);
      }
    }
    if (spots.length) {
      const middle = diffs.map((v) => v.sort((a, b) => a - b)[v.length >> 1]!);
      const weight = new Float32Array(n);
      for (const i of spots) {
        let far = 0;
        for (let c = 0; c < 3; c++) far += (shift[i * 3 + c]! - middle[c]!) ** 2;
        weight[i] = Math.exp(-far / (2 * 14 * 14)) + 1e-4;
      }
      /* 一個像素一個像素的差是雜訊，要的是附近一片的平均 */
      for (const i of spots) weight[i]! *= 0.05;
      spreadValues(shift, weight, w, h, 3);
    } else shift.fill(0);
  }
  /* 透明的圖：洞裡的不透明度從旁邊接過來，邊緣收乾淨 */
  let alpha: Float32Array | null = null;
  for (let i = 0; i < n; i++) {
    if (away[i]! > 0 && rgba[i * 4 + 3]! < 255) {
      alpha = new Float32Array(n);
      break;
    }
  }
  if (alpha) {
    const known = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      known[i] = away[i]! > edge * 0.5 ? 1 : 0;
      alpha[i] = known[i] ? rgba[i * 4 + 3]! / 255 : 0;
    }
    spreadValues(alpha, known, w, h, 1);
  }
  for (let i = 0; i < n; i++) {
    const d = away[i]!;
    if (d >= edge) continue;
    const t = d <= 0 ? 1 : 1 - d / edge;
    const k = d <= 0 ? 1 : t * t * (3 - 2 * t);
    const p = i * 4;
    const was = rgba[p + 3]!;
    let now = 255;
    if (alpha) {
      const a = Math.min(1, Math.max(0, (alpha[i]! - 0.35) / 0.3));
      now = a * 255;
    }
    for (let c = 0; c < 3; c++) {
      const v = Math.min(255, Math.max(0, filled[i * 3 + c]! + shift[i * 3 + c]!));
      /* 原本是透明的像素沒有顏色可以混 */
      out[p + c] = was < 8 ? v : rgba[p + c]! * (1 - k) + v * k;
    }
    out[p + 3] = alpha ? was * (1 - k) + now * k : was;
  }
  return out;
}
