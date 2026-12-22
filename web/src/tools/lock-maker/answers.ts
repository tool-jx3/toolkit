/** 每一種鎖的答案：整理成固定的寫法（出題與玩家輸入的用同一套規則）、給人看的說法、有沒有寫好 */
import { EMBLEM_IDS, type EmblemId, emblemName } from '@/core/vector/emblems';
import { normalizeAnswer } from './engine';

export const KINDS = ['digits', 'text', 'arrows', 'pattern', 'dial', 'symbols'] as const;
export type LockKind = (typeof KINDS)[number];

/** 方向鎖的字母 */
export const ARROWS = ['U', 'R', 'D', 'L'] as const;
export const ARROW_NAME: Record<string, string> = { U: '上', R: '右', D: '下', L: '左' };
export const DIAL_SIZE = 40;
/** 圖案鎖上的 9 個按鈕 */
export const SYMBOL_COUNT = 9;

export interface LockAnswer {
  kind: LockKind;
  /** 照種類寫：數字「0427」、文字（一行一個都算對）、方向「URDL」、圖形「0,1,2,5」、轉盤「12,34,5」、圖案「eye,key」 */
  answer: string;
  /** 圖案鎖的 9 個按鈕 */
  symbols: readonly string[];
}

const list = (s: string) => s.split(',').filter(Boolean);

/** 把存的答案整理成看得懂的樣子（去掉不合格的字） */
export function cleanAnswer(kind: LockKind, raw: string): string {
  switch (kind) {
    case 'digits':
      return raw.normalize('NFKC').replace(/\D/g, '').slice(0, 8);
    case 'text':
      return raw.slice(0, 200);
    case 'arrows':
      return raw
        .toUpperCase()
        .replace(/[^URDL]/g, '')
        .slice(0, 12);
    case 'pattern': {
      const seen = new Set<string>();
      for (const n of list(raw)) if (/^[0-8]$/.test(n)) seen.add(n);
      return [...seen].join(',');
    }
    case 'dial':
      return list(raw)
        .map((n) => Math.round(Number(n)))
        .filter((n) => Number.isFinite(n) && n >= 0 && n < DIAL_SIZE)
        .slice(0, 5)
        .join(',');
    case 'symbols':
      return list(raw)
        .filter((id) => (EMBLEM_IDS as readonly string[]).includes(id))
        .slice(0, 8)
        .join(',');
  }
}

/** 轉盤：第一個往右，之後左右輪流 */
export const dialTurns = (answer: string): { dir: 'R' | 'L'; n: number }[] =>
  list(answer).map((n, i) => ({ dir: i % 2 ? 'L' : 'R', n: Number(n) }));

/** 玩家的畫面會送出來的樣子（文字鎖可以有好幾個） */
export function keysOf(a: LockAnswer): string[] {
  const v = cleanAnswer(a.kind, a.answer);
  if (a.kind === 'text')
    return [
      ...new Set(
        v
          .split('\n')
          .map((t) => normalizeAnswer('text', t))
          .filter(Boolean),
      ),
    ].slice(0, 8);
  if (a.kind === 'dial')
    return v
      ? [
          dialTurns(v)
            .map((t) => `${t.dir}${t.n}`)
            .join(''),
        ]
      : [];
  return v ? [normalizeAnswer(a.kind, v)] : [];
}

/** 不能用的原因；null＝可以 */
export function answerProblem(a: LockAnswer): string | null {
  const v = cleanAnswer(a.kind, a.answer);
  const n = list(v).length;
  switch (a.kind) {
    case 'digits':
      return v.length < 2 ? '數字至少要 2 位。' : null;
    case 'text':
      return keysOf(a).length ? null : '還沒寫答案。';
    case 'arrows':
      return v.length < 2 ? '方向至少要 2 個。' : null;
    case 'pattern':
      return n < 3 ? '圖形至少要連 3 個點。' : null;
    case 'dial':
      return n < 2 ? '至少要 2 個數字。' : null;
    case 'symbols':
      return n < 2
        ? '圖案至少要按 2 個。'
        : list(v).some((id) => !a.symbols.includes(id))
          ? '答案裡有按鈕上沒有的圖案。'
          : null;
  }
}

const SPOT = ['左上', '中上', '右上', '左中', '正中', '右中', '左下', '中下', '右下'];

/** 給主持人看的答案 */
export function answerText(a: LockAnswer): string {
  const v = cleanAnswer(a.kind, a.answer);
  switch (a.kind) {
    case 'digits':
      return v;
    case 'text':
      return v
        .split('\n')
        .map((t) => t.trim())
        .filter(Boolean)
        .join('／');
    case 'arrows':
      return [...v].map((c) => ARROW_NAME[c]).join(' ');
    case 'pattern':
      return list(v)
        .map((n) => SPOT[Number(n)])
        .join('→');
    case 'dial':
      return dialTurns(v)
        .map((t) => `${ARROW_NAME[t.dir]} ${t.n}`)
        .join('、');
    case 'symbols':
      return list(v)
        .map((id) => emblemName(id as EmblemId))
        .join('、');
  }
}

/** 大約有幾種可能（告訴主持人好不好猜）；文字鎖回傳 null */
export function choices(a: LockAnswer): number | null {
  const v = cleanAnswer(a.kind, a.answer);
  switch (a.kind) {
    case 'digits':
      return 10 ** v.length;
    case 'arrows':
      return 4 ** v.length;
    case 'dial':
      return DIAL_SIZE ** list(v).length;
    case 'symbols':
      return SYMBOL_COUNT ** list(v).length;
    case 'pattern': {
      let n = 1;
      for (let i = 0; i < list(v).length; i++) n *= 9 - i;
      return n;
    }
    default:
      return null;
  }
}
