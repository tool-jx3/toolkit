/** 「1,4,8-12」→ 頁的索引（0 起算、照順序、不重複）；看不懂或超出範圍是 null */
export function readRange(text: string, count: number): number[] | null {
  const t = text
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[，、\s]+/g, ',')
    .replace(/[～~－–—]/g, '-')
    .replace(/^,+|,+$/g, '');
  if (!t) return null;
  const out = new Set<number>();
  for (const part of t.split(',')) {
    const m = /^(\d+)(?:-(\d+))?$/.exec(part);
    if (!m) return null;
    const a = Number(m[1]);
    const b = m[2] ? Number(m[2]) : a;
    if (a < 1 || b < a || b > count) return null;
    for (let i = a; i <= b; i++) out.add(i - 1);
  }
  return [...out].sort((a, b) => a - b);
}
