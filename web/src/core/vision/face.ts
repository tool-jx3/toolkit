/**
 * 照片裡的臉 → 每張臉 478 個特徵點（MediaPipe 的 Face Landmarker）。全部在瀏覽器裡算，照片不會送出去。
 * 這個檔案連著 MediaPipe，要用 import() 載入。
 */
import { FaceLandmarker } from '@mediapipe/tasks-vision';
import { loadModel, type ModelSpec } from '../models';
import { createVisionTask, visionSupported } from './mediapipe';

/** 位置：x、y 是照片寬、高的幾分之幾（往下是正的），z 和 x 同一種單位、越靠近鏡頭越小 */
export interface FacePoint {
  x: number;
  y: number;
  z: number;
}
export interface FaceReader {
  /** 大的臉在前面 */
  read(photo: HTMLCanvasElement): FacePoint[][];
  close(): void;
}
const PEOPLE = 6;
const spread = (f: readonly FacePoint[]) => {
  const x = f.map((p) => p.x);
  return Math.max(...x) - Math.min(...x);
};
export async function openFaceReader(
  spec: ModelSpec,
  load: (spec: ModelSpec) => Promise<Uint8Array> = loadModel,
): Promise<FaceReader> {
  if (!(await visionSupported())) throw new Error('no-simd');
  const bytes = await load(spec);
  const task = await createVisionTask((files) =>
    FaceLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetBuffer: bytes, delegate: 'CPU' },
      runningMode: 'IMAGE',
      numFaces: PEOPLE,
      minFaceDetectionConfidence: 0.4,
      minFacePresenceConfidence: 0.4,
    }),
  );
  return {
    read: (photo) =>
      task
        .detect(photo)
        .faceLandmarks.map((f) => f.map(({ x, y, z }) => ({ x, y, z })))
        .sort((a, b) => spread(b) - spread(a)),
    close: () => task.close(),
  };
}
