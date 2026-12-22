/**
 * 謎面角度：自動找一個三面都讀不出來的角度（規格 3.8；本站加的，原作沒有）。
 *
 * 每個候選角度把表面的方塊平行投影成小張剪影，裁到滿版後和每一面的圖案（含從背面看的左右相反）比一致率；
 * 再加上「離正對那一面多近」。取「最像的那一面」最不像的角度。
 */
import type { Volume } from './solid';
import { eyeDirection, FACE_IDS, FACE_POSE, type Masks, type Pose, screenAxes } from './views';

/** 比對用的小張剪影的邊長 */
const SMALL = 40;

/** 剪影裁到圖案的範圍、拉滿成 SMALL × SMALL（沒有圖案時 null） */
export function squareUp(mask: ArrayLike<number>, w: number, h: number): Uint8Array | null {
  let x0 = w;
  let x1 = -1;
  let y0 = h;
  let y1 = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (mask[y * w + x]) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  if (x1 < 0) return null;
  const out = new Uint8Array(SMALL * SMALL);
  for (let v = 0; v < SMALL; v++)
    for (let u = 0; u < SMALL; u++) {
      const x = x0 + Math.floor(((u + 0.5) * (x1 - x0 + 1)) / SMALL);
      const y = y0 + Math.floor(((v + 0.5) * (y1 - y0 + 1)) / SMALL);
      out[v * SMALL + u] = mask[y * w + x] ? 1 : 0;
    }
  return out;
}

const mirrored = (m: Uint8Array) => m.map((_, i) => m[i - (i % SMALL) + SMALL - 1 - (i % SMALL)]);

function overlap(a: Uint8Array, b: Uint8Array): number {
  let both = 0;
  let any = 0;
  for (let i = 0; i < a.length; i++) {
    both += a[i] & b[i];
    any += a[i] | b[i];
  }
  return any ? both / any : 0;
}

/** 表面的方塊的中心（太多時平均抽樣；立體中心在原點，邊長 1） */
function samplePoints(v: Volume, limit = 24000): Float32Array {
  const { nx, ny, nz, cells } = v;
  const list: number[] = [];
  const scale = 1 / Math.max(nx, ny, nz);
  for (let z = 0, i = 0; z < nz; z++)
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++, i++) {
        if (cells[i] !== 1) continue;
        const inner =
          x > 0 &&
          x < nx - 1 &&
          y > 0 &&
          y < ny - 1 &&
          z > 0 &&
          z < nz - 1 &&
          cells[i - 1] &&
          cells[i + 1] &&
          cells[i - nx] &&
          cells[i + nx] &&
          cells[i - nx * ny] &&
          cells[i + nx * ny];
        if (inner) continue;
        list.push(
          (x + 0.5 - nx / 2) * scale,
          (y + 0.5 - ny / 2) * scale,
          (z + 0.5 - nz / 2) * scale,
        );
      }
  const every = Math.max(1, Math.ceil(list.length / 3 / limit));
  if (every === 1) return Float32Array.from(list);
  return Float32Array.from(list.filter((_, i) => Math.floor(i / 3) % every === 0));
}

/** 從一個角度看過去的剪影（SMALL × SMALL，裁到滿版） */
function silhouette(points: Float32Array, pose: Pose, side: number): Uint8Array | null {
  const { right, up } = screenAxes(pose);
  const wide = SMALL * 2;
  const grid = new Uint8Array(wide * wide);
  /* 最斜的角度對角線是 √3；一顆方塊在畫面上佔幾格就塗幾格，免得中間有洞 */
  const zoom = wide / 1.8;
  const pad = Math.ceil((zoom / side) * 0.6);
  for (let i = 0; i < points.length; i += 3) {
    const u = points[i] * right[0] + points[i + 1] * right[1] + points[i + 2] * right[2];
    const v = points[i] * up[0] + points[i + 1] * up[1] + points[i + 2] * up[2];
    const cx = Math.floor(u * zoom + wide / 2);
    const cy = Math.floor(wide / 2 - v * zoom);
    for (let y = Math.max(0, cy - pad); y <= Math.min(wide - 1, cy + pad); y++)
      for (let x = Math.max(0, cx - pad); x <= Math.min(wide - 1, cx + pad); x++)
        grid[y * wide + x] = 1;
  }
  return squareUp(grid, wide, wide);
}

export interface HiddenPose extends Pose {
  /** 最像的那一面有多像（0～1，越小越讀不出來） */
  likeness: number;
}

/** 這個角度最容易看出哪一面：每一面的「像」取最大 */
function likenessAt(
  points: Float32Array,
  side: number,
  pose: Pose,
  targets: { pattern: Uint8Array; eye: [number, number, number] }[],
): number {
  const shape = silhouette(points, pose, side);
  if (!shape) return 1;
  const eye = eyeDirection(pose);
  const flipped = mirrored(shape);
  let worst = 0;
  for (const t of targets) {
    const facing = Math.abs(eye[0] * t.eye[0] + eye[1] * t.eye[1] + eye[2] * t.eye[2]);
    const same = Math.max(overlap(shape, t.pattern), overlap(flipped, t.pattern));
    worst = Math.max(worst, 0.45 * same + 0.55 * facing);
  }
  return worst;
}

/** 候選：四個斜的方向、每 5° 一個，上下 18～42°（從上面往下看，底座不擋） */
export function findHiddenPose(volume: Volume, masks: Masks): HiddenPose {
  const side = Math.max(volume.nx, volume.ny, volume.nz);
  const points = samplePoints(volume);
  const size = Math.round(Math.sqrt((masks.front ?? masks.side ?? masks.top)?.length ?? 1));
  const targets = FACE_IDS.flatMap((f) => {
    const m = masks[f];
    const pattern = m && squareUp(m, size, size);
    return pattern ? [{ pattern, eye: eyeDirection(FACE_POSE[f]) }] : [];
  });
  let best: HiddenPose = { yaw: 45, pitch: 30, likeness: 1 };
  for (const quarter of [0, 90, 180, 270])
    for (let a = 30; a <= 60; a += 5)
      for (let pitch = 18; pitch <= 42; pitch += 6) {
        const turn = quarter + a;
        const pose = { yaw: turn > 180 ? turn - 360 : turn, pitch };
        const likeness = likenessAt(points, side, pose, targets);
        if (likeness < best.likeness - 1e-6) best = { ...pose, likeness };
      }
  return best;
}
