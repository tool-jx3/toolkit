/** 印成書時的段落號碼與每一段的文字；純文字的寫法（讀、寫） */
import { createRandom, shuffled } from '@/core/vector/kit';
import {
  type BookDoc,
  type Choice,
  type Ending,
  itemsOf,
  MAX_CHOICES,
  MAX_PARTS,
  MAX_STATS,
  newChoice,
  newPart,
  type Part,
  partName,
  type Stat,
} from './model';
import { ENDING_LABEL } from './strings';

/** 段落 id → 號碼；開頭一定是 1，其他打散（或照順序） */
export function numbersOf(d: Pick<BookDoc, 'parts' | 'seed' | 'shuffle'>): Map<string, number> {
  const [first, ...rest] = d.parts;
  const order = d.shuffle ? shuffled(rest, createRandom(`book-${d.seed}`)) : rest;
  return new Map([first!, ...order].map((p, i) => [p.id, i + 1]));
}
const go = (no: Map<string, number>, id: string) =>
  no.has(id) ? `前往 ${no.get(id)}` : '（還沒接）';
/** 印出來的選項：條件、擲骰都寫成句子 */
export function choiceLine(d: BookDoc, no: Map<string, number>, c: Choice): string {
  const name = (id: string) => d.stats.find((s) => s.id === id)?.name ?? '';
  const need =
    c.need === 'has'
      ? `如果有「${c.item}」，`
      : c.need === 'lacks'
        ? `如果沒有「${c.item}」，`
        : c.need === 'stat' && c.stat
          ? `如果${name(c.stat)}有 ${c.least} 以上，`
          : '';
  const text = c.text.trim() || '繼續';
  if (c.roll === 'none') return `${need}${text}：${go(no, c.to)}`;
  const rule =
    c.roll === 'sum'
      ? `擲 ${c.dice}D${c.sides}${c.bonus ? ` 加上${name(c.bonus)}` : ''}，${c.target} 以上${go(no, c.to)}`
      : `擲 1D100，${c.bonus ? `${name(c.bonus)}的數字` : c.target} 以下${go(no, c.to)}`;
  return `${need}${text}：${rule}，不然${go(no, c.fail)}`;
}
/** 走到這裡發生的事 */
export const puzzleLine = (p: Part): string =>
  p.puzzle ? `〔謎題：${p.puzzle.name}〕${p.puzzle.gate ? '解開了才能往下選。' : ''}` : '';
export function effectLines(d: Pick<BookDoc, 'stats'>, p: Part): string[] {
  const out: string[] = [];
  const [gain, lose] = [itemsOf(p.gain), itemsOf(p.lose)];
  if (gain.length) out.push(`拿到：${gain.join('、')}`);
  if (lose.length) out.push(`失去：${lose.join('、')}`);
  for (const s of d.stats) {
    const v = p.change[s.id];
    if (v) out.push(`${s.name} ${v > 0 ? '+' : '−'}${Math.abs(v)}`);
  }
  if (out.length && p.once) out.push('（只有第一次）');
  return out;
}
/** 整本印出來的文字 */
export function plainBook(d: BookDoc): string {
  const no = numbersOf(d);
  const out = [d.title.trim() || '遊戲書'];
  if (d.author.trim()) out.push(d.author.trim());
  if (d.intro.trim()) out.push('', d.intro.trim());
  if (d.stats.length || d.bag.trim()) {
    out.push('', '開始之前');
    for (const s of d.stats)
      out.push(`${s.name}：${s.start}（最多 ${s.max}）${zeroText(d, no, s)}`);
    if (d.bag.trim()) out.push(`身上的東西：${itemsOf(d.bag).join('、')}`);
  }
  for (const p of [...d.parts].sort((a, b) => no.get(a.id)! - no.get(b.id)!)) {
    out.push('', `【${no.get(p.id)}】`, p.text.trim());
    if (p.puzzle) out.push(puzzleLine(p));
    const fx = effectLines(d, p);
    if (fx.length) out.push(fx.join('　'));
    if (p.ending) out.push(`── ${ENDING_LABEL[p.ending]} ──`);
    else for (const c of p.choices) out.push(`・${choiceLine(d, no, c)}`);
  }
  return `${out.join('\n')}\n`;
}
export const zeroText = (d: BookDoc, no: Map<string, number>, s: Stat): string =>
  s.zero && d.parts.some((p) => p.id === s.zero) ? `，變成 0 時${go(no, s.zero)}` : '';

/* ---------- 整本用純文字寫 ----------
 * # 段落的名字
 * 內文…
 * + 鑰匙、手電筒　　拿到
 * - 手機　　　　　　失去
 * @ 鎮定 -2　　　　 數值加減
 * * 敲門 -> 門廳
 * * 開鎖 [有 鑰匙] -> 密室
 * * 撬開 [2D6+鎮定 >= 7] -> 密室 | 走廊
 * = 好結局
 */
const ARROW = /\s*(?:->|→|＞|=>)\s*/;
const LAST_ARROW = /\s*(?:->|→|＞|=>)(?!.*(?:->|→|＞|=>)).*$/;
/** 內文裡和記號一樣的開頭、選項文字裡的方括號，前面加 \ 才不會被當成記號 */
const LIKE_MARK = /^\\*(?:#\s*\S|[*+\-=@]\s+\S)/;
const escapeLine = (l: string): string =>
  LIKE_MARK.test(l.trim()) ? l.replace(/\S/, (c) => `\\${c}`) : l;
const escapeTag = (t: string): string => t.replace(/[\\[\]［］]/g, '\\$&');
const plainTag = (t: string): string => t.replace(/\\([\\[\]［］])/g, '$1');
const TAG = /\\([\\[\]［］])|[[［]((?:\\[\\[\]［］]|[^\]］])+?)[\]］]/g;
const KIND_OF: Record<string, Ending> = { 好結局: 'good', 結局: 'normal', 壞結局: 'bad' };
/** 名字重複的段落後面加數字，才分得出來前往哪一個 */
function labels(d: BookDoc): Map<string, string> {
  const used = new Set<string>();
  return new Map(
    d.parts.map((p, i) => {
      const base =
        partName(p, i)
          .replace(/[|｜#\n]/g, ' ')
          .split(ARROW)
          .join(' ')
          .trim() || `段落 ${i + 1}`;
      let name = base;
      for (let n = 2; used.has(name); n++) name = `${base.slice(0, 26)}（${n}）`;
      used.add(name);
      return [p.id, name];
    }),
  );
}
export function writeSource(d: BookDoc): string {
  const name = labels(d);
  const stat = (id: string) => d.stats.find((s) => s.id === id)?.name ?? '';
  return `${d.parts
    .map((p) => {
      const out = [`# ${name.get(p.id)}`, p.text.trim().split('\n').map(escapeLine).join('\n')];
      if (p.gain.trim()) out.push(`+ ${itemsOf(p.gain).join('、')}`);
      if (p.lose.trim()) out.push(`- ${itemsOf(p.lose).join('、')}`);
      for (const s of d.stats) {
        const v = p.change[s.id];
        if (v) out.push(`@ ${s.name} ${v > 0 ? '+' : ''}${v}`);
      }
      if ((p.gain.trim() || p.lose.trim() || Object.keys(p.change).length) && !p.once)
        out.push('@ 每次');
      for (const c of p.choices) {
        const tags = [
          c.need === 'has' ? `[有 ${escapeTag(c.item)}]` : '',
          c.need === 'lacks' ? `[沒有 ${escapeTag(c.item)}]` : '',
          c.need === 'stat' && c.stat ? `[${escapeTag(stat(c.stat))} >= ${c.least}]` : '',
          c.roll === 'sum'
            ? `[${c.dice}D${c.sides}${c.bonus ? `+${escapeTag(stat(c.bonus))}` : ''} >= ${c.target}]`
            : '',
          c.roll === 'under' ? `[1D100 <= ${c.bonus ? escapeTag(stat(c.bonus)) : c.target}]` : '',
        ].filter(Boolean);
        const to = name.get(c.to) ?? '';
        const fail = c.roll === 'none' ? '' : ` | ${name.get(c.fail) ?? ''}`;
        out.push(`* ${[escapeTag(c.text.trim()), ...tags].join(' ')} -> ${to}${fail}`.trimEnd());
      }
      if (p.ending) out.push(`= ${ENDING_LABEL[p.ending]}`);
      return out.join('\n');
    })
    .join('\n\n')}\n`;
}
export interface Parsed {
  parts: Part[];
  stats: Stat[];
  /** 看不懂或接不到的地方 */
  notes: string[];
}
/** 讀純文字；同名的段落沿用原本的圖與 id */
export function readSource(source: string, d: BookDoc): Parsed {
  const notes: string[] = [];
  const stats = d.stats.map((s) => ({ ...s }));
  const statId = (name: string): string => {
    const n = name.trim().slice(0, 10);
    const hit = stats.find((s) => s.name === n);
    if (hit) return hit.id;
    if (!n || stats.length >= MAX_STATS) {
      notes.push(`數值最多 ${MAX_STATS} 個，「${n}」沒有加進來。`);
      return '';
    }
    const s: Stat = {
      id: `s${stats.length}-${Math.random().toString(36).slice(2, 8)}`,
      name: n,
      start: 5,
      max: 10,
      zero: '',
    };
    stats.push(s);
    return s.id;
  };
  const old = labels(d);
  const byName = new Map([...old].map(([id, n]) => [n, d.parts.find((p) => p.id === id)!]));
  const parts: Part[] = [];
  const names = new Map<string, string>();
  const wants: { choice: Choice; to: string; fail: string; line: number }[] = [];
  let now: Part | null = null;
  let over = 0;
  const body: string[] = [];
  const close = () => {
    if (now) now.text = body.join('\n').trim().slice(0, 4000);
    body.length = 0;
  };
  source.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    const head = /^#\s*(.+)$/.exec(line);
    if (head) {
      close();
      const name = head[1]!.trim().slice(0, 30);
      if (parts.length >= MAX_PARTS) {
        now = null;
        over++;
        return;
      }
      const was = byName.get(name);
      if (names.has(name)) notes.push(`第 ${i + 1} 行：「${name}」重複了，選項會前往第一個。`);
      now = newPart(
        name,
        was && !names.has(name) ? { id: was.id, image: was.image, puzzle: was.puzzle } : {},
      );
      parts.push(now);
      if (!names.has(name)) names.set(name, now.id);
      return;
    }
    if (!now) {
      if (line && !over) {
        now = newPart('開頭');
        parts.push(now);
        names.set('開頭', now.id);
      } else return;
    }
    const mark = /^([*+\-=@])\s+(.+)$/.exec(line);
    if (!mark) {
      body.push((/^\\/.test(line) && LIKE_MARK.test(line) ? raw.replace('\\', '') : raw).trimEnd());
      return;
    }
    const [, sign, rest] = mark as unknown as [string, string, string];
    if (sign === '+') now.gain = rest.slice(0, 200);
    else if (sign === '-') now.lose = rest.slice(0, 200);
    else if (sign === '=') now.ending = KIND_OF[rest.trim()] ?? 'normal';
    else if (sign === '@') {
      if (rest.trim() === '每次') now.once = false;
      else {
        const m = /^(.+?)\s*([+\-−]?\d+)$/.exec(rest.trim());
        const id = m ? statId(m[1]!) : '';
        if (m && id)
          now.change[id] = Math.max(-999, Math.min(999, Number(m[2]!.replace('−', '-'))));
        else if (!m) notes.push(`第 ${i + 1} 行：看不懂「${rest}」，數值要寫成「@ 鎮定 -2」。`);
      }
    } else {
      if (now.choices.length >= MAX_CHOICES) {
        notes.push(`第 ${i + 1} 行：一段最多 ${MAX_CHOICES} 個選項。`);
        return;
      }
      const target = rest.split(ARROW).slice(1).pop() ?? '';
      const words = target || ARROW.test(rest) ? rest.replace(LAST_ARROW, '') : rest;
      const c = newChoice();
      const text = words.replace(TAG, (_, own: string | undefined, t: string) => {
        if (own) return own;
        if (!readTag(plainTag(t).trim(), c, statId))
          notes.push(`第 ${i + 1} 行：看不懂條件「${t}」。`);
        return '';
      });
      c.text = text.replace(/\s+/g, ' ').trim().slice(0, 120);
      const [to = '', fail = ''] = target.split(/[|｜]/).map((x) => x.trim());
      now.choices.push(c);
      wants.push({ choice: c, to, fail, line: i + 1 });
    }
  });
  close();
  if (over) notes.unshift(`最多 ${MAX_PARTS} 段，後面的 ${over} 段沒有放進來。`);
  for (const w of wants) {
    const find = (full: string) => {
      const name = full.slice(0, 30);
      if (!name) return '';
      const id = names.get(name);
      if (!id) notes.push(`第 ${w.line} 行：沒有叫「${name}」的段落。`);
      return id ?? '';
    };
    w.choice.to = find(w.to);
    w.choice.fail = find(w.fail);
  }
  return { parts: parts.length ? parts : [newPart('開頭')], stats, notes };
}
function readTag(t: string, c: Choice, statId: (n: string) => string): boolean {
  let m = /^(沒有|有)\s*(.+)$/.exec(t);
  if (m) {
    c.need = m[1] === '有' ? 'has' : 'lacks';
    c.item = m[2]!.trim().slice(0, 30);
    return true;
  }
  m = /^1?[dD]100\s*(?:<=|≦|≤)\s*(.+)$/.exec(t);
  if (m) {
    c.roll = 'under';
    if (/^\d+$/.test(m[1]!)) c.target = Math.min(999, Math.max(1, Number(m[1])));
    else c.bonus = statId(m[1]!);
    return true;
  }
  m = /^(\d*)[dD](\d+)\s*(?:[+＋]\s*(.+?))?\s*(?:>=|≧|≥)\s*(\d+)$/.exec(t);
  if (m) {
    c.roll = 'sum';
    c.dice = Math.min(10, Math.max(1, Number(m[1] || 1)));
    c.sides = Math.min(100, Math.max(2, Number(m[2])));
    c.bonus = m[3] ? statId(m[3]) : '';
    c.target = Math.min(999, Math.max(1, Number(m[4])));
    return true;
  }
  m = /^(.+?)\s*(?:>=|≧|≥)\s*(\d+)$/.exec(t);
  if (m) {
    const id = statId(m[1]!);
    if (id) {
      c.need = 'stat';
      c.stat = id;
      c.least = Math.min(999, Number(m[2]));
    }
    return true;
  }
  return false;
}
