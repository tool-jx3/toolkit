/** 人物姿勢參考的資料：規格 docs/refactor/specs/pose-doll.md（內容在 `@/core/doll/doc`，角色提示詞也用） */
import { initialDoc } from '@/core/doll/doc';
import { createDocTool } from '@/core/storage';
import { initialFilm, normalizePose, type PoseDoc } from './film';

export * from '@/core/doll/doc';
export type { PoseDoc } from './film';
export const TOOL_ID = 'pose-doll';
export const tool = createDocTool<PoseDoc>({
  id: TOOL_ID,
  initial: () => ({ ...initialDoc(), film: initialFilm() }),
  normalize: normalizePose,
});
