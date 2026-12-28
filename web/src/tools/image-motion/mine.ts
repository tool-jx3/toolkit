/**
 * 我的組合：把現在的動作、效果、登場退場與時間取名存在這個瀏覽器，換一張圖直接套用；可以存成檔案、讀回來。
 * 不含圖片、文字與大小，不列入復原、不進專案檔。
 *
 * JSON 檔：`{ "format": "trpg-toolkit:image-motion-sets", "version": 1, "sets": [{ "name", "part" }] }`
 */
import { asArray, asRecord, asText, createToolStore } from '@/core/storage';
import type { MotionDoc } from './model';
import { cleanPart, type Part, partOf } from './presets';

export interface MySet {
  id: string;
  name: string;
  part: Part;
}
export const MINE_MAX = 30;
export const NAME_MAX = 30;
const FORMAT = 'trpg-toolkit:image-motion-sets';

const newId = () => crypto.randomUUID();
const cleanName = (v: unknown): string => asText(v, '', NAME_MAX).trim() || '未命名';
/** 重複的名稱後面加（2）、（3） */
function freeName(name: string, taken: readonly MySet[]): string {
  const used = new Set(taken.map((v) => v.name));
  let next = name;
  for (let i = 2; used.has(next); i++) next = `${name}（${i}）`;
  return next;
}
function normalizeMine(raw: unknown): { items: MySet[] } {
  const seen = new Set<string>();
  const items = asArray(asRecord(raw).items)
    .slice(0, MINE_MAX)
    .map((v) => {
      const r = asRecord(v);
      const own = asText(r.id, '', 60);
      const id = own && !seen.has(own) ? own : newId();
      seen.add(id);
      /* 正在改的名稱可以是空的 */
      return { id, name: asText(r.name, '', NAME_MAX), part: cleanPart(r.part) };
    });
  return { items };
}

export const useMine = createToolStore<{ items: MySet[] }>(
  'image-motion:mine',
  { items: [] },
  { version: 1, migrate: normalizeMine, historyLimit: 1 },
);
/* 被改壞、缺欄位的存檔整理一次 */
{
  const now = useMine.getState().data;
  const fixed = normalizeMine(now);
  if (JSON.stringify(fixed) !== JSON.stringify(now)) useMine.getState().replace(fixed);
}
const items = () => useMine.getState().data.items;
const put = (next: MySet[]) => useMine.getState().replace({ items: next });

/** 滿了就不存，回傳 false */
export function saveMine(d: MotionDoc, name: string): boolean {
  const now = items();
  if (now.length >= MINE_MAX) return false;
  put([...now, { id: newId(), name: freeName(cleanName(name), now), part: partOf(d) }]);
  return true;
}
export const renameMine = (id: string, name: string): void =>
  put(items().map((v) => (v.id === id ? { ...v, name: name.slice(0, NAME_MAX) } : v)));
export const removeMine = (id: string): void => put(items().filter((v) => v.id !== id));

export const mineFile = (list: readonly MySet[]): string =>
  `${JSON.stringify(
    { format: FORMAT, version: 1, sets: list.map(({ name, part }) => ({ name, part })) },
    null,
    2,
  )}\n`;

/** 讀檔加進清單；不是這個工具的檔案回傳 null */
export function readMine(text: string): { added: number; dropped: number } | null {
  let raw: Record<string, unknown>;
  try {
    raw = asRecord(JSON.parse(text.replace(/^\uFEFF/, '')));
  } catch {
    return null;
  }
  const sets = asArray(raw.sets);
  if (raw.format !== FORMAT || !sets.length) return null;
  const next = [...items()];
  for (const v of sets.slice(0, MINE_MAX - next.length)) {
    const r = asRecord(v);
    next.push({ id: newId(), name: freeName(cleanName(r.name), next), part: cleanPart(r.part) });
  }
  const added = next.length - items().length;
  put(next);
  return { added, dropped: sets.length - added };
}
