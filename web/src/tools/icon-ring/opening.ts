/**
 * 自己放的外框圖：量中間的洞多大、把蓋住中間的單色背景變透明。只吃像素，Node 也能測。
 */
import { colorDistance } from '@/core/image/colorkey';

export interface Pixels {
  width: number;
  height: number;
  /** RGBA */
  data: Uint8ClampedArray;
}
export const MATTES = { soft: '弱', normal: '標準', strong: '強' } as const;
export type Matte = keyof typeof MATTES;
/** 和背景的顏色差多少以內算背景（黑和白差 100） */
const NEAR: Record<Matte, number> = { soft: 4, normal: 11, strong: 23 };

const RAYS = 240;
const STEPS = 200;
/** 半徑（0～STEPS，STEPS 是長邊的一半）上不透明嗎 */
function solidAt({ width, height, data }: Pixels) {
  const half = Math.max(width, height) / 2;
  return (ray: number, step: number): boolean => {
    const a = (Math.PI * 2 * ray) / RAYS;
    const x = Math.floor(width / 2 + (Math.cos(a) * half * step) / STEPS);
    const y = Math.floor(height / 2 + (Math.sin(a) * half * step) / STEPS);
    return x >= 0 && y >= 0 && x < width && y < height && data[(y * width + x) * 4 + 3]! >= 128;
  };
}

/** 中間（半徑四分之一以內）有多少面積是不透明的，0～1 */
function middle(img: Pixels): number {
  const solid = solidAt(img);
  let [yes, all] = [0, 0];
  for (let ray = 0; ray < RAYS; ray += 4)
    for (let step = 2; step < STEPS * 0.25; step += 5) {
      /* 越外面的點代表的面積越大 */
      all += step;
      if (solid(ray, step)) yes += step;
    }
  return yes / all;
}
/** 中間整塊都不透明（背景沒有去掉） */
export const covered = (img: Pixels): boolean => middle(img) > 0.9;

/**
 * 頭像要裁成多大的圓，才不會跑到外框外面、中間又沒有縫：外框直徑的 %（100＝整張）。
 * 從中心往外看一圈，找一個半徑，讓最多方向上它剛好落在「外框開始」與「外框結束」之間；不到六成就是不圓的外框，回傳 null。
 */
export function measureOpening(img: Pixels): number | null {
  const solid = solidAt(img);
  /* score[r]：有幾個方向，r 在外框的範圍裡 */
  const score = new Int32Array(STEPS + 1);
  for (let ray = 0; ray < RAYS; ray++) {
    let first = -1;
    let last = -1;
    for (let step = 1; step <= STEPS; step++) {
      if (!solid(ray, step)) continue;
      if (first < 0 && step < STEPS && solid(ray, step + 1)) first = step;
      last = step;
    }
    if (first < 0) continue;
    for (let r = first; r <= last; r++) score[r]!++;
  }
  const best = Math.max(...score);
  if (best < RAYS * 0.6) return null;
  const lo = score.findIndex((v) => v >= best * 0.96);
  let hi = lo;
  while (hi < STEPS && score[hi + 1]! >= best * 0.96) hi++;
  /* 蓋進外框一點點就好：外框半透明的花紋後面才不會露出太多 */
  const r = lo + Math.min((hi - lo) / 2, STEPS * 0.02);
  return Math.min(100, Math.max(10, Math.round((r / STEPS) * 1000) / 10));
}

/**
 * 從中心和四邊開始，把和中心同色、連在一起的地方變透明（直接改 data）。
 * 邊緣是背景色和外框混出來的顏色：照混了多少變成半透明，並把背景色減掉。
 */
export function clearBackground(img: Pixels, matte: Matte): void {
  const { width: w, height: h, data } = img;
  const near = NEAR[matte];
  const middle = ((h >> 1) * w + (w >> 1)) * 4;
  const back = [data[middle]!, data[middle + 1]!, data[middle + 2]!] as const;
  const away = (i: number) => colorDistance(data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!, back);
  const gone = new Uint8Array(w * h);
  const stack: number[] = [];
  const visit = (i: number) => {
    if (gone[i] || (data[i * 4 + 3]! > 0 && away(i) > near)) return;
    gone[i] = 1;
    stack.push(i);
  };
  visit(middle / 4);
  for (let x = 0; x < w; x++) {
    visit(x);
    visit((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    visit(y * w);
    visit(y * w + w - 1);
  }
  while (stack.length) {
    const i = stack.pop()!;
    const x = i % w;
    if (x) visit(i - 1);
    if (x < w - 1) visit(i + 1);
    if (i >= w) visit(i - w);
    if (i < w * (h - 1)) visit(i + w);
  }
  /* 緊貼著背景的兩圈像素；真正的外框顏色看再往裡面一點的地方 */
  const step: readonly (readonly [number, number])[] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];
  const edits: [i: number, alpha: number, from: number][] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (gone[i] || !data[i * 4 + 3]) continue;
      let reach = 0;
      let inward: readonly [number, number] = [0, 0];
      for (const d of [1, 2]) {
        for (const [dx, dy] of step) {
          const [u, v] = [x + dx * d, y + dy * d];
          if (u >= 0 && v >= 0 && u < w && v < h && gone[v * w + u]) {
            reach = d;
            inward = [-dx, -dy];
            break;
          }
        }
        if (reach) break;
      }
      if (!reach) continue;
      const [u, v] = [x + inward[0] * (4 - reach), y + inward[1] * (4 - reach)];
      if (u < 0 || v < 0 || u >= w || v >= h || gone[v * w + u]) continue;
      const full = away(v * w + u);
      const alpha = full > near ? Math.min(1, away(i) / full) : 1;
      if (alpha < 0.97) edits.push([i, alpha, v * w + u]);
    }
  /* 先全部算好再改，後面的像素才不會看到改過的顏色 */
  const colors = edits.map(([, , from]) => [...data.subarray(from * 4, from * 4 + 3)]);
  for (const [n, [i, alpha]] of edits.entries()) {
    for (const k of [0, 1, 2]) data[i * 4 + k] = colors[n]![k]!;
    data[i * 4 + 3] = data[i * 4 + 3]! * alpha;
  }
  for (let i = 0; i < gone.length; i++) if (gone[i]) data[i * 4 + 3] = 0;
}

/** 去完背景還能用嗎：外框沒有整張不見，中間也真的空出來（只挖掉一小塊不算） */
export function usable(img: Pixels): boolean {
  let seen = 0;
  for (let i = 3; i < img.data.length; i += 4) if (img.data[i]! > 40) seen++;
  return seen > img.width * img.height * 0.004 && middle(img) < 0.5;
}
