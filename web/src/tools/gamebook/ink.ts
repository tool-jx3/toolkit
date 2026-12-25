/** 遊戲書 → ink 原始碼（給「ink 分支劇情」與別的 ink 編輯器用） */
import { type BookDoc, type Choice, itemsOf, partName } from './model';
import { ENDING_LABEL } from './strings';

/** ink 的名字只能有字、數字、底線，而且不能重複 */
function namer() {
  const used = new Set<string>();
  return (raw: string, fallback: string): string => {
    let base = raw.replace(/[^\p{L}\p{N}_]+/gu, '_').replace(/^_+|_+$/g, '') || fallback;
    if (/^\d+$/.test(base)) base = `第${base}`;
    let name = base;
    for (let n = 2; used.has(name); n++) name = `${base}_${n}`;
    used.add(name);
    return name;
  };
}
/** 內文裡 ink 會看成語法的字 */
const plain = (t: string): string =>
  t
    .replace(/\\/g, '\\\\')
    .replace(/[{}[\]|#~]/g, (c) => `\\${c}`)
    .replace(/->/g, '\\->')
    .replace(/<-/g, '\\<-')
    .replace(/\/\//g, '\\/\\/')
    .replace(/^(\s*)([-*+=])/gm, '$1\\$2');

export function toInk(d: BookDoc): string {
  const name = namer();
  const part = new Map(d.parts.map((p, i) => [p.id, name(partName(p, i), `段落${i + 1}`)]));
  const stat = new Map(d.stats.map((s) => [s.id, name(s.name, '數值')]));
  const items = [
    ...new Set([
      ...itemsOf(d.bag),
      ...d.parts.flatMap((p) => [
        ...itemsOf(p.gain),
        ...itemsOf(p.lose),
        ...p.choices.map((c) => c.item.trim()),
      ]),
    ]),
  ].filter(Boolean);
  const item = new Map(items.map((x) => [x, name(`有_${x}`, '東西')]));
  const have = new Set(itemsOf(d.bag));
  const go = (id: string) => (part.has(id) ? `-> ${part.get(id)}` : '-> END');
  const out: string[] = [];
  if (d.title.trim()) out.push(`# title: ${d.title.trim()}`);
  if (d.author.trim()) out.push(`# author: ${d.author.trim()}`);
  for (const s of d.stats) out.push(`VAR ${stat.get(s.id)} = ${Math.min(s.start, s.max)}`);
  for (const [x, v] of item) out.push(`VAR ${v} = ${have.has(x)}`);
  out.push('');
  if (d.intro.trim()) out.push(plain(d.intro.trim()));
  out.push(go(d.parts[0]!.id));
  const choice = (c: Choice): string[] => {
    const need =
      c.need === 'has' && item.has(c.item.trim())
        ? `{${item.get(c.item.trim())}} `
        : c.need === 'lacks' && item.has(c.item.trim())
          ? `{not ${item.get(c.item.trim())}} `
          : c.need === 'stat' && stat.has(c.stat)
            ? `{${stat.get(c.stat)} >= ${c.least}} `
            : '';
    const head = `+ ${need}[${plain(c.text.trim() || '繼續').replace(/\n/g, ' ')}${c.early ? ' # 先選' : ''}]`;
    if (c.roll === 'none') return [`${head} ${go(c.to)}`];
    const bonus = stat.get(c.bonus);
    const dice =
      c.roll === 'under'
        ? 'RANDOM(1, 100)'
        : `${Array.from({ length: c.dice }, () => `RANDOM(1, ${c.sides})`).join(' + ')}${bonus ? ` + ${bonus}` : ''}`;
    const goal = c.roll === 'under' && bonus ? bonus : `${c.target}`;
    return [
      head,
      `    ~ 骰 = ${dice}`,
      `    擲出 {骰}。`,
      `    { 骰 ${c.roll === 'under' ? '<=' : '>='} ${goal}:`,
      `        ${go(c.to)}`,
      '    - else:',
      `        ${go(c.fail)}`,
      '    }',
    ];
  };
  if (d.parts.some((p) => p.choices.some((c) => c.roll !== 'none')))
    out.splice(out.indexOf(''), 0, 'VAR 骰 = 0');
  for (const p of d.parts) {
    out.push('', `=== ${part.get(p.id)} ===`);
    /* 標籤算在下一句 */
    if (p.ending) out.push(`# 結局: ${ENDING_LABEL[p.ending]}（${partName(p, 0)}）`);
    if (p.puzzle) out.push(`# 謎題: ${p.puzzle.name.replace(/[#\]\n]/g, ' ')}`);
    if (p.text.trim()) out.push(plain(p.text.trim()).replace(/\n{2,}/g, '\n'));
    const fx = [
      ...itemsOf(p.gain).map((x) => `${item.get(x)} = true`),
      ...itemsOf(p.lose).map((x) => `${item.get(x)} = false`),
      ...d.stats.flatMap((s) => {
        const v = p.change[s.id] ?? 0;
        const n = stat.get(s.id)!;
        return v ? [`${n} = MAX(0, MIN(${s.max}, ${n} ${v > 0 ? '+' : '-'} ${Math.abs(v)}))`] : [];
      }),
    ];
    if (fx.length)
      out.push(
        ...(p.once
          ? [`{ ${part.get(p.id)} == 1:`, ...fx.map((x) => `    ~ ${x}`), '}']
          : fx.map((x) => `~ ${x}`)),
      );
    for (const s of d.stats)
      if ((p.change[s.id] ?? 0) < 0 && part.has(s.zero) && s.zero !== p.id)
        out.push(`{${stat.get(s.id)} <= 0: -> ${part.get(s.zero)}}`);
    if (p.ending) out.push('-> END');
    else if (p.choices.length) out.push(...p.choices.flatMap(choice));
    else out.push('-> END');
  }
  return `${out.join('\n')}\n`;
}
