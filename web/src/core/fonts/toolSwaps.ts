/**
 * 自己在畫布上寫字的工具的「圖上的字型」（2026-12-24）：存在 `trpg-toolkit:<工具>:picture-fonts`，不列入復原。
 * `ToolShell` 的 `pictureFonts` 用它；`ProjectMenu` 存專案檔、「我的作品」時一起帶著。
 * （`createDocTool` 的工具記在自己的文件裡，不用這個。）
 */
import { type FontSwaps, normalizeSwaps } from './swaps';

const keyOf = (toolId: string): string => `trpg-toolkit:${toolId}:picture-fonts`;
const kept = new Map<string, FontSwaps | undefined>();
const listeners = new Set<() => void>();

export function toolSwaps(toolId: string): FontSwaps | undefined {
  if (!kept.has(toolId)) {
    let raw: unknown;
    try {
      raw = JSON.parse(localStorage.getItem(keyOf(toolId)) ?? 'null');
    } catch {
      raw = null;
    }
    kept.set(toolId, normalizeSwaps(raw));
  }
  return kept.get(toolId);
}

export function setToolSwaps(toolId: string, raw: unknown): void {
  const next = normalizeSwaps(raw);
  if (!next && !toolSwaps(toolId)) return;
  kept.set(toolId, next);
  try {
    if (next) localStorage.setItem(keyOf(toolId), JSON.stringify(next));
    else localStorage.removeItem(keyOf(toolId));
  } catch {
    /* 存不進去：這一頁照樣有效 */
  }
  for (const l of listeners) l();
}

export function onToolSwaps(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
