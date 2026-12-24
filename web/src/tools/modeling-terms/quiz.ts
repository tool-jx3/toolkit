/** 測驗：看示範認名字、從白話找用語、自己寫指令。出題與計分都在瀏覽器裡。 */
import type { Grade } from './prompt';
import { TERMS, type Term, termOf } from './terms';

export const KINDS = ['name', 'want', 'write'] as const;
export type Kind = (typeof KINDS)[number];
export const ROUND = 10;

export interface Question {
  kind: Kind;
  term: string;
  /** 四個選項（自己寫的題目沒有） */
  options: string[];
  /** 選了哪一個 */
  pick?: string;
  text?: string;
  grade?: Grade;
  right?: boolean;
}

/** 固定種子的亂數（測試與「再來一次」用） */
export function dice(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle<T>(list: readonly T[], rnd: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 三個容易弄混的：先拿相關的、再拿同一類的、最後隨便拿 */
export function others(t: Term, rnd: () => number): string[] {
  const near = shuffle(t.near, rnd).slice(0, 2);
  const same = shuffle(
    TERMS.filter((x) => x.cat === t.cat).map((x) => x.id),
    rnd,
  );
  const rest = shuffle(
    TERMS.map((x) => x.id),
    rnd,
  );
  return [...new Set([...near, ...same, ...rest])].filter((x) => x !== t.id).slice(0, 3);
}

export function makeRound(
  pool: readonly Term[],
  kinds: readonly Kind[],
  rnd: () => number,
  size = ROUND,
): Question[] {
  if (!pool.length || !kinds.length) return [];
  /* 範圍不到十個時，題型輪流換，盡量不出一樣的題目 */
  const all = kinds.flatMap((kind, k) =>
    shuffle(pool, rnd).map((t, i) => ({ kind, t, at: i * kinds.length + k })),
  );
  const seen = new Map<string, number>();
  const ordered = all
    .sort((a, b) => a.at - b.at)
    .map((x) => {
      const n = seen.get(x.t.id) ?? 0;
      seen.set(x.t.id, n + 1);
      return { ...x, n };
    })
    .sort((a, b) => a.n - b.n || a.at - b.at)
    .slice(0, size);
  return shuffle(ordered, rnd).map(({ kind, t }) => ({
    kind,
    term: t.id,
    options: kind === 'write' ? [] : shuffle([t.id, ...others(t, rnd)], rnd),
  }));
}
export const answered = (q: Question): boolean => q.right !== undefined;
export const scoreOf = (qs: readonly Question[]): number => qs.filter((q) => q.right).length;
export const missed = (qs: readonly Question[]): Term[] =>
  qs.filter((q) => q.right === false).flatMap((q) => termOf(q.term) ?? []);

/** 搜尋：中文、英文、別的叫法、說明 */
export function findTerms(query: string, list: readonly Term[] = TERMS): Term[] {
  const words = query.toLowerCase().normalize('NFKC').split(/\s+/).filter(Boolean);
  if (!words.length) return [...list];
  return list
    .map((t) => {
      const names = [t.zh, t.en, ...t.alias].join('\n').toLowerCase();
      const all = `${names}\n${t.line}\n${t.why}\n${t.want}\n${t.apps.join('\n')}`.toLowerCase();
      if (!words.every((w) => all.includes(w))) return null;
      const w = words[0];
      const rank =
        t.zh.startsWith(w) || t.en.toLowerCase().startsWith(w) ? 0 : names.includes(w) ? 1 : 2;
      return { t, rank };
    })
    .filter((x) => x !== null)
    .sort((a, b) => a.rank - b.rank)
    .map((x) => x.t);
}
