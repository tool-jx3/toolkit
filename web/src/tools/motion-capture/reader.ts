/**
 * 一格一格看影片裡的人（規格 3.1）。用 MediaPipe 的模型，全部在這台裝置上算，影片不會傳出去。
 * 這個檔案連著 MediaPipe，要用 import() 載入。
 */
import { FaceLandmarker, HandLandmarker, PoseLandmarker } from '@mediapipe/tasks-vision';
import { Matrix4, Quaternion } from 'three';
import { firm, type Person, pixelsPerMetre, type Spot } from '@/core/doll/photo';
import type { Side } from '@/core/doll/skeleton';
import { loadModel, type ModelSpec } from '@/core/models';
import { createVisionTask, visionSupported } from '@/core/vision/mediapipe';
import type { FaceShot, TakeFrame } from './take';

export interface Models {
  pose: ModelSpec;
  hand: ModelSpec | null;
  face: ModelSpec | null;
}
/** 畫面上的一塊（0～1） */
export interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Tracker {
  /** 看下一格；離上一格 ms 毫秒。沒找到回傳 null，下一格再找 */
  next(frame: HTMLCanvasElement, ms: number): TakeFrame | null;
  close(): void;
}

type Point = { x: number; y: number; z: number; visibility?: number };
const spot = (l: Point): Spot => ({ x: l.x, y: l.y, z: l.z, v: l.visibility ?? 1 });
const TORSO = [11, 12, 23, 24] as const;
/** 送進模型的那一塊最長邊：再大也不會比較準 */
const LONG = 720;

/** 這個人佔的範圍 */
export function boundsOf(p: Pick<Person, 'image'>): Region {
  const list = p.image.filter((s) => s.v > 0.3);
  const use = list.length > 4 ? list : p.image;
  const xs = use.map((s) => s.x);
  const ys = use.map((s) => s.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}
/** 圍著人的一塊，四周留空；aspect＝影片的寬 ÷ 高。蓋到整張就整張 */
export function around(b: Region, aspect: number): Region {
  /* 用「影片的高＝1」來算，才不會歪 */
  const size = Math.max(b.w * aspect, b.h, 0.12) * 1.7;
  const cut = (c: number, long: number, unit: number): [number, number] => {
    const w = Math.min(1, long / unit);
    return [Math.max(0, Math.min(1 - w, c - w / 2)), w];
  };
  const [x, w] = cut(b.x + b.w / 2, size, aspect);
  const [y, h] = cut(b.y + b.h / 2, size, 1);
  return { x, y, w, h };
}
/** 人快要跑出這一塊，或變得太小 */
function outgrown(r: Region, b: Region): boolean {
  const near = (lo: number, hi: number, a: number, w: number) =>
    (a > 0.001 && lo < a + w * 0.08) || (a + w < 0.999 && hi > a + w * 0.92);
  return (
    near(b.x, b.x + b.w, r.x, r.w) ||
    near(b.y, b.y + b.h, r.y, r.h) ||
    Math.max(b.w / r.w, b.h / r.h) < 0.38
  );
}

const pickBlend = (list: { categoryName: string; score: number }[]) => {
  const map = new Map(list.map((c) => [c.categoryName, c.score]));
  return (...names: string[]) => names.reduce((s, n) => s + (map.get(n) ?? 0), 0) / names.length;
};

export async function openTracker(
  models: Models,
  start: Region | null,
  load: (spec: ModelSpec) => Promise<Uint8Array> = loadModel,
): Promise<Tracker> {
  if (!(await visionSupported())) throw new Error('no-simd');
  const open: { close(): void }[] = [];
  const keep = <T extends { close(): void }>(t: T): T => {
    open.push(t);
    return t;
  };
  const closeAll = () => {
    for (const t of open.splice(0)) t.close();
  };
  try {
    const base = async (spec: ModelSpec) => ({
      modelAssetBuffer: await load(spec),
      delegate: 'CPU' as const,
    });
    const poseBase = await base(models.pose);
    const body = keep(
      await createVisionTask((files) =>
        PoseLandmarker.createFromOptions(files, {
          baseOptions: poseBase,
          runningMode: 'VIDEO',
          numPoses: 1,
          minPoseDetectionConfidence: 0.4,
          minPosePresenceConfidence: 0.4,
          minTrackingConfidence: 0.4,
        }),
      ),
    );
    const handBase = models.hand && (await base(models.hand));
    const fine =
      handBase &&
      keep(
        await createVisionTask((files) =>
          HandLandmarker.createFromOptions(files, {
            baseOptions: handBase,
            runningMode: 'IMAGE',
            numHands: 2,
            minHandDetectionConfidence: 0.35,
            minHandPresenceConfidence: 0.4,
          }),
        ),
      );
    const faceBase = models.face && (await base(models.face));
    const face =
      faceBase &&
      keep(
        await createVisionTask((files) =>
          FaceLandmarker.createFromOptions(files, {
            baseOptions: faceBase,
            runningMode: 'IMAGE',
            numFaces: 1,
            minFaceDetectionConfidence: 0.4,
            minFacePresenceConfidence: 0.4,
            outputFaceBlendshapes: true,
            outputFacialTransformationMatrixes: true,
          }),
        ),
      );
    return {
      ...createFollower(body, fine || null, face || null, start),
      close: closeAll,
    };
  } catch (e) {
    closeAll();
    throw e;
  }
}

function createFollower(
  body: PoseLandmarker,
  fine: HandLandmarker | null,
  face: FaceLandmarker | null,
  start: Region | null,
): Pick<Tracker, 'next'> {
  let region: Region | null = null;
  let last: TakeFrame | null = null;
  let lost = 0;
  const part = document.createElement('canvas');
  const crop = document.createElement('canvas');
  crop.width = 256;
  crop.height = 256;
  const cropAt = (frame: HTMLCanvasElement, cx: number, cy: number, size: number) => {
    const ctx = crop.getContext('2d')!;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    const k = 256 / size;
    ctx.drawImage(frame, 128 - cx * k, 128 - cy * k, frame.width * k, frame.height * k);
  };

  const findHand = (frame: HTMLCanvasElement, p: TakeFrame, side: Side): Spot[] | null => {
    const [elbow, wrist, pinky, index] = side === 'L' ? [13, 15, 17, 19] : [14, 16, 18, 20];
    const w = p.image[wrist]!;
    if (!fine || w.v < 0.45 || w.x < 0 || w.x > 1 || w.y < 0 || w.y > 1) return null;
    const px = (n: number) =>
      [p.image[n]!.x * frame.width, p.image[n]!.y * frame.height] as const;
    const size = (frame.width / p.span) * 0.42;
    if (size < 30) return null;
    const [wx, wy] = px(wrist);
    const [ax, ay] = px(index);
    const [bx, by] = px(pinky);
    const [ex, ey] = px(elbow);
    const far = Math.max(1, Math.hypot(wx - ex, wy - ey));
    const cx = wx + ((ax + bx) / 2 - wx) * 0.5 + ((wx - ex) / far) * size * 0.1;
    const cy = wy + ((ay + by) / 2 - wy) * 0.5 + ((wy - ey) / far) * size * 0.1;
    cropAt(frame, cx, cy, size);
    const r = fine.detect(crop);
    let best = -1;
    let near = 0.24;
    r.landmarks.forEach((l, i) => {
      /* 兩隻手靠在一起時，用左右手的判斷分開（模型以為照片是鏡子，左右相反） */
      const name = r.handedness[i]?.[0]?.categoryName;
      const wrong = r.landmarks.length > 1 && name === (side === 'L' ? 'Left' : 'Right');
      const d =
        Math.hypot(l[0]!.x - 0.5 - (wx - cx) / size, l[0]!.y - 0.5 - (wy - cy) / size) +
        (wrong ? 0.12 : 0);
      if (d < near) {
        near = d;
        best = i;
      }
    });
    if (best < 0) return null;
    return firm(r.landmarks[best]!.map(spot), r.worldLandmarks[best]!.map(spot), 256, 256);
  };

  const findFace = (frame: HTMLCanvasElement, p: TakeFrame): FaceShot | null => {
    const [nose, earL, earR] = [p.image[0]!, p.image[7]!, p.image[8]!];
    if (!face || nose.v < 0.5) return null;
    const size = (frame.width / p.span) * 0.42;
    if (size < 40) return null;
    const cx = ((nose.x * 2 + earL.x + earR.x) / 4) * frame.width;
    const cy = ((nose.y * 2 + earL.y + earR.y) / 4) * frame.height;
    cropAt(frame, cx, cy, size);
    const r = face.detect(crop);
    const list = r.faceBlendshapes?.[0]?.categories;
    const m = r.facialTransformationMatrixes?.[0]?.data;
    if (!list || !m) return null;
    const b = pickBlend(list);
    const q = new Quaternion().setFromRotationMatrix(new Matrix4().fromArray(m)).normalize();
    return {
      values: [
        b('eyeBlinkLeft'),
        b('eyeBlinkRight'),
        b('jawOpen'),
        Math.max(b('mouthPucker'), b('mouthFunnel')),
        b('mouthSmileLeft', 'mouthSmileRight'),
        b('mouthFrownLeft', 'mouthFrownRight'),
        b('browInnerUp', 'browOuterUpLeft', 'browOuterUpRight'),
        b('browDownLeft', 'browDownRight'),
        b('eyeLookOutLeft', 'eyeLookInRight') - b('eyeLookInLeft', 'eyeLookOutRight'),
        b('eyeLookUpLeft', 'eyeLookUpRight') - b('eyeLookDownLeft', 'eyeLookDownRight'),
      ],
      turn: [q.x, q.y, q.z, q.w],
    };
  };

  const cut = cutFinder();
  /** 剛開始、剛換鏡頭：同一格多看幾次，位置才會準 */
  let fresh = true;
  let clock = 0;
  let changed = false;
  const restart = () => {
    /* 重設選項會把裡面記著的「上一格在哪裡」清掉 */
    void body.setOptions({ runningMode: 'VIDEO' });
    last = null;
    region = WHOLE;
    lost = 0;
    fresh = true;
    changed = true;
  };

  return {
    next(frame, ms) {
      const aspect = frame.width / frame.height;
      /* 換鏡頭：上一格的位置不能用了，重新找 */
      if (cut(frame)) restart();
      if (!region) region = last || start ? around(last ? boundsOf(last) : start!, aspect) : WHOLE;
      const r = region;
      const k = Math.min(1, LONG / Math.max(r.w * frame.width, r.h * frame.height));
      const w = Math.max(16, Math.round(r.w * frame.width * k));
      const h = Math.max(16, Math.round(r.h * frame.height * k));
      if (part.width !== w || part.height !== h) {
        part.width = w;
        part.height = h;
      }
      part
        .getContext('2d')!
        .drawImage(frame, -r.x * frame.width * k, -r.y * frame.height * k, frame.width * k, frame.height * k);
      /* 模型的時鐘一定要往前，而且是整數 */
      clock += Math.max(1, Math.round(ms));
      let found = body.detectForVideo(part, clock);
      if (fresh && found.landmarks.length) {
        for (let k = 0; k < 3; k++) {
          clock += Math.max(1, Math.round(ms));
          found = body.detectForVideo(part, clock);
        }
        fresh = false;
      }
      const inside = found.landmarks[0]?.map(spot);
      const world = found.worldLandmarks[0]?.map(spot);
      const miss = () => {
        /* 找不到時先放大一點找，很久都沒有就看整張 */
        lost++;
        if (lost === 5 && region !== WHOLE) region = around(grow(r), aspect);
        else if (lost > 15) region = WHOLE;
        return null;
      };
      if (!inside || !world) return miss();
      const image = inside.map((s) => ({ ...s, x: r.x + s.x * r.w, y: r.y + s.y * r.h }));
      if (last && lost < 15 && jumped(last, image, aspect)) return miss();
      lost = 0;
      const span = frame.width / pixelsPerMetre(image, world, frame.width, frame.height);
      const out: TakeFrame = {
        image,
        world: firm(image, world, frame.width, frame.height),
        span,
        hands: { L: null, R: null },
        face: null,
        cut: changed,
      };
      changed = false;
      out.hands = { L: findHand(frame, out, 'L'), R: findHand(frame, out, 'R') };
      out.face = findFace(frame, out);
      last = out;
      if (outgrown(r, boundsOf(out))) region = around(boundsOf(out), aspect);
      return out;
    },
  };
}
/** 換鏡頭：整個畫面和上一格差很多 */
function cutFinder(): (frame: HTMLCanvasElement) => boolean {
  const small = document.createElement('canvas');
  small.width = 32;
  small.height = 32;
  const ctx = small.getContext('2d', { willReadFrequently: true })!;
  let before: Uint8ClampedArray | null = null;
  let usual = 6;
  return (frame) => {
    ctx.drawImage(frame, 0, 0, 32, 32);
    const now = ctx.getImageData(0, 0, 32, 32).data;
    let sum = 0;
    if (before)
      for (let i = 0; i < now.length; i += 4)
        sum +=
          Math.abs(now[i]! - before[i]!) +
          Math.abs(now[i + 1]! - before[i + 1]!) +
          Math.abs(now[i + 2]! - before[i + 2]!);
    before = now;
    const diff = sum / (32 * 32 * 3);
    const yes = diff > 14 && diff > usual * 3.5;
    if (!yes) usual += (Math.max(1.5, diff) - usual) * 0.15;
    return yes;
  };
}
const WHOLE: Region = { x: 0, y: 0, w: 1, h: 1 };
const grow = (r: Region): Region => ({
  x: r.x - r.w * 0.1,
  y: r.y - r.h * 0.1,
  w: r.w * 1.2,
  h: r.h * 1.2,
});
/** 一格之內軀幹跑了半個身體以上：換成別人了 */
function jumped(last: TakeFrame, image: readonly Spot[], aspect: number): boolean {
  const b = boundsOf(last);
  const size = Math.max(b.w * aspect, b.h);
  const far = TORSO.reduce(
    (s, i) =>
      s + Math.hypot((image[i]!.x - last.image[i]!.x) * aspect, image[i]!.y - last.image[i]!.y),
    0,
  );
  return far / 4 > size * 0.5;
}
