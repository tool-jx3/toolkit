/** 職業寫成純文字；貼上的試算表讀成技能 */
import { parseDelimited } from '@/core/csv';
import { plain } from './flow';
import { type Entry, makeSkill, parseStats, type RuleDoc, type Skill } from './model';
import { BRACKETS, type Column } from './parts';

/** 一個職業的純文字：貼到 Discord、線上團 */
export function entryText(d: RuleDoc, e: Entry): string {
  const { words, columns, look } = d;
  const [, open, close] = BRACKETS[look.bracket === 'none' ? 'lenticular' : look.bracket];
  const out: string[] = [];
  const cat = e.category || words.category;
  out.push([cat, e.name].filter(Boolean).join('／') + (e.latin ? `（${e.latin}）` : ''));
  if (e.tagline) out.push(e.tagline);
  const stats = parseStats(e.stats);
  if (stats.length) out.push(stats.map((s) => `${s.label} ${s.value}`.trim()).join('　'));
  if (e.intro.trim()) out.push('', plain(e.intro.trim()));
  for (const s of e.skills) {
    out.push('', `${s.kind || words.skill}${open}${s.name}${close}`);
    const cols = columns
      .filter((c) => s.values[c.id]?.trim())
      .map((c) => `${c.label}：${s.values[c.id]}`);
    if (cols.length) out.push(cols.join('　'));
    if (s.effect.trim()) out.push(`${words.effect || '效果'}：${plain(s.effect.trim())}`);
    if (s.flavor.trim()) out.push(plain(s.flavor.trim()));
  }
  return out.join('\n').trim();
}

const EFFECT = /^(效果|內容|說明|描述|effect|効果|description)$/i;
const FLAVOR = /^(敘述|風味|台詞|備註|flavor|解説|note)$/i;
const NAME = /^(名稱|技能|技能名稱|名字|name|スキル名?)$/i;

/** 依序貼上時每一格是什麼 */
export const pasteOrder = (columns: readonly Column[]): string[] => [
  '名稱',
  ...columns.map((c) => c.label || '（沒有名字的欄）'),
  '效果',
  '敘述',
];

/**
 * 試算表貼上的文字 → 技能。第一列有「名稱」就照標題對欄位；沒有標題時依序是名稱、各欄位、效果、敘述。
 */
export function parseSkills(text: string, columns: readonly Column[]): Skill[] {
  const rows = parseDelimited(text, { quotes: true })
    .map((r) => r.map((c) => c.trim()))
    .filter((r) => r.some(Boolean));
  const first = rows[0];
  if (!first) return [];
  type Key = 'name' | 'effect' | 'flavor' | `v:${string}` | null;
  const keyOf = (h: string): Key => {
    if (NAME.test(h)) return 'name';
    if (EFFECT.test(h)) return 'effect';
    if (FLAVOR.test(h)) return 'flavor';
    const c = columns.find((x) => x.label && x.label === h);
    return c ? `v:${c.id}` : null;
  };
  const head = first.map(keyOf);
  const titled = head.includes('name') && head.filter(Boolean).length > 1;
  const keys: Key[] = titled
    ? head
    : ['name', ...columns.map((c): Key => `v:${c.id}`), 'effect', 'flavor'];
  return (titled ? rows.slice(1) : rows)
    .map((r) => {
      const s = makeSkill({ name: '' });
      keys.forEach((k, i) => {
        const v = r[i] ?? '';
        if (!k || !v) return;
        if (k === 'name') s.name = v.slice(0, 30);
        else if (k === 'effect') s.effect = v.slice(0, 1200);
        else if (k === 'flavor') s.flavor = v.slice(0, 600);
        else s.values[k.slice(2)] = v.slice(0, 40);
      });
      return s;
    })
    .filter((s) => s.name || s.effect);
}
