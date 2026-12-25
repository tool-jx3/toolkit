/** 最近用過的工具（首頁列出）：開過的工具 id，最近的在前面。存在 localStorage，讀寫失敗時就不記。 */
import { currentIds } from '@/registry';

const KEY = 'trpg-toolkit:recent';
const KEEP = 12;

export function recentTools(): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(list) ? currentIds(list.filter((x) => typeof x === 'string')) : [];
  } catch {
    return [];
  }
}

export function rememberTool(id: string): void {
  try {
    const next = [id, ...recentTools().filter((x) => x !== id)].slice(0, KEEP);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* 記不住就算了 */
  }
}
