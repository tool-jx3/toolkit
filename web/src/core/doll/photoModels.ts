/**
 * 從照片找姿勢用的模型：下載前要先讓使用者看到大小，所以和 detect.ts（連著 MediaPipe）分開。
 * 模型是 Google 的 MediaPipe 附的，Apache-2.0；檔案沒有放進本站，第一次用時才從 Google 下載。
 */
import type { ModelSpec } from '../models';

const base = 'https://storage.googleapis.com/mediapipe-models';
const common = {
  source: 'Google 的 MediaPipe',
  license: 'Apache-2.0',
} as const;
export const POSE_MODEL: ModelSpec = {
  ...common,
  id: 'mediapipe-pose-landmarker-full-f16-v1',
  url: `${base}/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task`,
  bytes: 9_398_198,
  sha256: '5134a3aad27a58b93da0088d431f366da362b44e3ccfbe3462b3827a839011b1',
  name: 'Pose Landmarker（full）',
  homepage: 'https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker',
};
/** 大的那一個：比較慢，交叉的手腳、側面比較準 */
export const POSE_MODEL_HEAVY: ModelSpec = {
  ...common,
  id: 'mediapipe-pose-landmarker-heavy-f16-v1',
  url: `${base}/pose_landmarker/pose_landmarker_heavy/float16/1/pose_landmarker_heavy.task`,
  bytes: 30_664_242,
  sha256: '64437af838a65d18e5ba7a0d39b465540069bc8aae8308de3e318aad31fcbc7b',
  name: 'Pose Landmarker（heavy）',
  homepage: 'https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker',
};
export const HAND_MODEL: ModelSpec = {
  ...common,
  id: 'mediapipe-hand-landmarker-f16-v1',
  url: `${base}/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
  bytes: 7_819_105,
  sha256: 'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1',
  name: 'Hand Landmarker',
  homepage: 'https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker',
};
