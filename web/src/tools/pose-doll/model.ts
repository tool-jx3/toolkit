/** 人物姿勢參考的資料：規格 docs/refactor/specs/pose-doll.md（內容在 `@/core/doll/doc`，角色提示詞也用） */
import { type DollDoc, initialDoc, normalizeDoc } from '@/core/doll/doc';
import { createDocTool } from '@/core/storage';

export * from '@/core/doll/doc';
export const TOOL_ID = 'pose-doll';
export const tool = createDocTool<DollDoc>({
  id: TOOL_ID,
  initial: initialDoc,
  normalize: normalizeDoc,
});
