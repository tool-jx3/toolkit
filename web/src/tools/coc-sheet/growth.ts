/**
 * 成長紀錄的套用與取消套用（2026-12-05，規格 F81～F83、3.16）。純函式：直接改傳進來的角色卡
 * （actions.ts 在 Immer 的 draft 上呼叫，包成一步復原）。
 * - 技能：技能值是直接填的就加在技能值，否則加在「成長」點數；
 * - 屬性：7 版加在屬性、6 版加在能力值表的增加分；
 * - 理智：加在目前的理智（空白時從初始理智算，夾在 0～99）。
 * 套用時記下每一項套用前後的值；取消套用時欄位還是套用後的值就回到套用前，之後手動改過的照留。
 */
import { emptyStats6, type GrowthItem, type Sheet, type StatKey } from './model';
import { derived } from './rules';

type Field = { get: () => number | null; set: (v: number | null) => void } | null;

/**
 * 成長的對象現在的欄位：技能（直接填了技能值時改技能值，否則改「成長」點數）、屬性（7 版改屬性；6 版改能力值表的增加分）、
 * 理智（目前的理智）。找不到時 null。
 */
function growthField(s: Sheet, item: GrowthItem, field?: 'value' | 'growth'): Field {
  const t = item.target;
  if (t === 'san') return { get: () => s.san.current, set: (v) => (s.san.current = v) };
  if (t.startsWith('stat:')) {
    const k = t.slice(5) as StatKey;
    if (!(k in s.stats)) return null;
    if (s.edition === 6) {
      if (!s.stats6) s.stats6 = emptyStats6();
      const add = s.stats6.add;
      return { get: () => add[k], set: (v) => (add[k] = v) };
    }
    return { get: () => s.stats[k], set: (v) => (s.stats[k] = v) };
  }
  const k = s.skills.find((x) => x.id === t);
  if (!k) return null;
  const f = field ?? (k.value !== null ? 'value' : 'growth');
  return { get: () => k[f], set: (v) => (k[f] = v) };
}

/** 套用：每一項加上增減，記下套用前後的值（找不到對象的項數是 missing）；已經套用的不動 */
export function applyGrowthEntry(s: Sheet, id: string): { missing: number } {
  let missing = 0;
  const e = s.growthLog?.find((x) => x.id === id);
  if (!e || e.applied) return { missing };
  const sanStart = derived(s).sanStart;
  for (const item of e.items) {
    delete item.before;
    delete item.after;
    delete item.field;
    if (item.delta === null || !item.target) continue;
    const k = s.skills.find((x) => x.id === item.target);
    const field = k ? (k.value !== null ? 'value' : 'growth') : undefined;
    const f = growthField(s, item, field);
    if (!f) {
      missing += 1;
      continue;
    }
    const before = f.get();
    const base = before ?? (item.target === 'san' ? (sanStart ?? 0) : 0);
    let after = base + item.delta;
    /* 理智夾在 0～99；6 版的增加分可以是負數；其他最少 0 */
    if (item.target === 'san') after = Math.max(0, Math.min(99, after));
    else if (!item.target.startsWith('stat:') || s.edition !== 6) after = Math.max(0, after);
    f.set(after);
    item.before = before;
    item.after = after;
    if (field) item.field = field;
  }
  e.applied = true;
  return { missing };
}

/** 取消套用：欄位的值還是套用後的值就回到套用前；之後手動改過的照留（kept＝照留的項數） */
export function revertGrowthEntry(s: Sheet, id: string): { kept: number } {
  let kept = 0;
  const e = s.growthLog?.find((x) => x.id === id);
  if (!e?.applied) return { kept };
  for (const it of e.items) {
    if (it.after === undefined) continue;
    const f = growthField(s, it, it.field);
    if (f && f.get() === it.after) f.set(it.before ?? null);
    else kept += 1;
    delete it.before;
    delete it.after;
    delete it.field;
  }
  e.applied = false;
  return { kept };
}
