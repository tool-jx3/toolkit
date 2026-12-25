/** 放進故事裡的謎題（遊戲書、ink 分支劇情）：HTML 存在工具的資產庫，文件裡只記這些 */
import { asBool, asRecord } from '@/core/storage';

export interface PuzzleRef {
  id: string;
  name: string;
  /** 解開才能往下走 */
  gate: boolean;
}
export function asPuzzleRef(v: unknown): PuzzleRef | null {
  const r = asRecord(v);
  return typeof r.id === 'string' && r.id
    ? {
        id: r.id,
        name: typeof r.name === 'string' ? r.name.slice(0, 80) : '謎題',
        gate: asBool(r.gate, true),
      }
    : null;
}
/** 給互動程式用的樣子；檔案不在時當成沒有放 */
export function playPuzzle(p: PuzzleRef | null, htmls: ReadonlyMap<string, string> | undefined) {
  const html = p && htmls?.get(p.id);
  return p && html ? { html, title: p.name, gate: p.gate } : null;
}
