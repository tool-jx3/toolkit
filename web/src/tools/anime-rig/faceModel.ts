/** 臉部特徵點模型（規格 F54、3.5）；網址與驗證在 core/vision/faceModel。 */
import type { ModelSpec } from '@/core/models';
import { FACE_LANDMARKER_MODEL } from '@/core/vision/faceModel';

export { FACE_LANDMARKER_MODEL };

/** 測試入口：e2e 以 addInitScript 設定 `window.__animeRigFaceModel` 換成別的模型網址或檔案 */
export function faceModelSpec(): ModelSpec {
  const override = (globalThis as { __animeRigFaceModel?: ModelSpec }).__animeRigFaceModel;
  return override && typeof override.url === 'string' ? override : FACE_LANDMARKER_MODEL;
}
