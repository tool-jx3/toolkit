/**
 * 從照片找出人的關節點（MediaPipe 的 Pose Landmarker 與 Hand Landmarker）。全部在瀏覽器裡算，照片不會送出去。
 * 這個檔案連著 MediaPipe，要用 import() 載入；關節點換成人偶的角度在 photo.ts。
 */
import { HandLandmarker, PoseLandmarker } from '@mediapipe/tasks-vision';
import { loadModel, type ModelSpec } from '../models';
import { createVisionTask, visionSupported } from '../vision/mediapipe';
import { distinct, firm, type Person, pixelsPerMetre, type Spot } from './photo';
import type { Side } from './skeleton';

/** 一張照片最多找幾個人（和人偶的上限一樣） */
const PEOPLE = 4;
/** 照片縮到長邊這麼大再找：再大也不會比較準 */
const LONG = 1600;

export interface PhotoReader {
  read(photo: CanvasImageSource & { width: number; height: number }): Person[];
  close(): void;
}

type Quarter = 0 | 90 | 180 | 270;
function draw(
  photo: CanvasImageSource & { width: number; height: number },
  turn: Quarter,
): HTMLCanvasElement {
  const k = Math.min(1, LONG / Math.max(photo.width, photo.height));
  const w = Math.max(1, Math.round(photo.width * k));
  const h = Math.max(1, Math.round(photo.height * k));
  const canvas = document.createElement('canvas');
  canvas.width = turn % 180 ? h : w;
  canvas.height = turn % 180 ? w : h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((turn * Math.PI) / 180);
  ctx.drawImage(photo, -w / 2, -h / 2, w, h);
  return canvas;
}
interface Tile {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** 整張看一次，再切成重疊的幾塊各看一次：好幾個人站在一起時，只看整張常常只找到一個 */
function tiles({ width: w, height: h }: HTMLCanvasElement): Tile[] {
  const wide = w >= h;
  const long = wide ? w : h;
  const size = Math.round(Math.min(long, Math.max(long * 0.55, (wide ? h : w) * 0.6)));
  const cut = (at: number): Tile =>
    wide ? { x: at, y: 0, w: size, h } : { x: 0, y: at, w, h: size };
  const steps = [0, 0.5, 1].map((k) => cut(Math.round((long - size) * k)));
  return [{ x: 0, y: 0, w, h }, ...steps];
}
/** 轉過的照片上的點 → 原來的照片（往回轉） */
const backImage = (s: Spot, turn: Quarter): Spot => {
  if (turn === 90) return { ...s, x: s.y, y: 1 - s.x };
  if (turn === 180) return { ...s, x: 1 - s.x, y: 1 - s.y };
  if (turn === 270) return { ...s, x: 1 - s.y, y: s.x };
  return s;
};
const backWorld = (s: Spot, turn: Quarter): Spot => {
  if (turn === 90) return { ...s, x: s.y, y: -s.x };
  if (turn === 180) return { ...s, x: -s.x, y: -s.y };
  if (turn === 270) return { ...s, x: -s.y, y: s.x };
  return s;
};
const spot = (l: { x: number; y: number; z: number; visibility?: number }): Spot => ({
  x: l.x,
  y: l.y,
  z: l.z,
  v: l.visibility ?? 1,
});

export async function openReader(
  pose: ModelSpec,
  hand: ModelSpec | null,
  load: (spec: ModelSpec) => Promise<Uint8Array> = loadModel,
): Promise<PhotoReader> {
  if (!(await visionSupported())) throw new Error('no-simd');
  const poseBytes = await load(pose);
  const handBytes = hand && (await load(hand));
  const body = await createVisionTask((files) =>
    PoseLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetBuffer: poseBytes, delegate: 'CPU' },
      runningMode: 'IMAGE',
      numPoses: PEOPLE,
      minPoseDetectionConfidence: 0.4,
      minPosePresenceConfidence: 0.4,
    }),
  );
  const fine =
    handBytes &&
    (await createVisionTask((files) =>
      HandLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetBuffer: handBytes, delegate: 'CPU' },
        runningMode: 'IMAGE',
        numHands: 2,
        minHandDetectionConfidence: 0.3,
        minHandPresenceConfidence: 0.4,
      }),
    ));
  const part = document.createElement('canvas');
  /** 只看照片的這一塊；座標換回整張照片 */
  const findBodies = (canvas: HTMLCanvasElement, t: Tile): Person[] => {
    part.width = t.w;
    part.height = t.h;
    part.getContext('2d')!.drawImage(canvas, -t.x, -t.y);
    const r = body.detect(part);
    return r.landmarks.map((l, i) => {
      const inside = l.map(spot);
      return {
        image: inside.map((s) => ({
          ...s,
          x: (s.x * t.w + t.x) / canvas.width,
          y: (s.y * t.h + t.y) / canvas.height,
        })),
        world: firm(inside, r.worldLandmarks[i]!.map(spot), t.w, t.h),
        hands: { L: null, R: null },
      };
    });
  };
  const crop = document.createElement('canvas');
  crop.width = 320;
  crop.height = 320;
  /** 把手腕附近放大了再找手指 */
  const findHand = (canvas: HTMLCanvasElement, p: Person, side: Side): Spot[] | null => {
    const [elbow, wrist, pinky, index] = side === 'L' ? [13, 15, 17, 19] : [14, 16, 18, 20];
    const w = p.image[wrist]!;
    if (!fine || w.v < 0.4 || w.x < 0 || w.x > 1 || w.y < 0 || w.y > 1) return null;
    const W = canvas.width;
    const H = canvas.height;
    const px = (n: number) => [p.image[n]!.x * W, p.image[n]!.y * H] as const;
    const size = pixelsPerMetre(p.image, p.world, W, H) * 0.42;
    if (size < 24) return null;
    const [wx, wy] = px(wrist);
    const [ax, ay] = px(index);
    const [bx, by] = px(pinky);
    const [ex, ey] = px(elbow);
    const far = Math.max(1, Math.hypot(wx - ex, wy - ey));
    /* 手在手腕再過去一點：食指與小指的指根、前臂的方向各信一半 */
    const cx = wx + ((ax + bx) / 2 - wx) * 0.5 + ((wx - ex) / far) * size * 0.1;
    const cy = wy + ((ay + by) / 2 - wy) * 0.5 + ((wy - ey) / far) * size * 0.1;
    const ctx = crop.getContext('2d')!;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 320, 320);
    const k = 320 / size;
    ctx.drawImage(canvas, 160 - cx * k, 160 - cy * k, W * k, H * k);
    const found = fine.detect(crop);
    let best = -1;
    let near = 0.3;
    found.landmarks.forEach((l, i) => {
      const d = Math.hypot(
        l[0]!.x * 320 - (160 + (wx - cx) * k),
        l[0]!.y * 320 - (160 + (wy - cy) * k),
      );
      if (d / 320 < near) {
        near = d / 320;
        best = i;
      }
    });
    if (best < 0) return null;
    return firm(
      found.landmarks[best]!.map(spot),
      found.worldLandmarks[best]!.map(spot),
      crop.width,
      crop.height,
    );
  };
  return {
    read(photo) {
      for (const turn of [0, 90, 270, 180] as const) {
        const canvas = draw(photo, turn);
        const list = distinct(tiles(canvas).flatMap((t) => findBodies(canvas, t))).slice(0, PEOPLE);
        if (!list.length) continue;
        return list.map((p) => {
          const hands = { L: findHand(canvas, p, 'L'), R: findHand(canvas, p, 'R') };
          return {
            image: p.image.map((s) => backImage(s, turn)),
            world: p.world.map((s) => backWorld(s, turn)),
            hands: {
              L: hands.L?.map((s) => backWorld(s, turn)) ?? null,
              R: hands.R?.map((s) => backWorld(s, turn)) ?? null,
            },
          };
        });
      }
      return [];
    },
    close() {
      body.close();
      if (fine) fine.close();
    },
  };
}
