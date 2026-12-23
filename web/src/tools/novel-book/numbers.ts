/** 頁碼的寫法：阿拉伯數字、國字（十二）、逐字的國字（一二） */

export type NumberStyle = 'arabic' | 'kanji' | 'digits';

const DIGITS = '零一二三四五六七八九';

/** 12 → 十二、105 → 一百零五、1200 → 一千二百 */
export function chineseNumber(n: number): string {
  if (!Number.isSafeInteger(n) || n < 0) return String(n);
  if (n === 0) return '零';
  const group = (v: number): string => {
    let out = '';
    let gap = false;
    for (const [unit, name] of [
      [1000, '千'],
      [100, '百'],
      [10, '十'],
      [1, ''],
    ] as const) {
      const d = Math.floor(v / unit) % 10;
      if (d) {
        if (gap && out) out += '零';
        out += DIGITS[d] + name;
        gap = false;
      } else gap = true;
    }
    return out;
  };
  let out = '';
  let rest = n;
  for (const [unit, name] of [
    [100_000_000, '億'],
    [10_000, '萬'],
    [1, ''],
  ] as const) {
    const v = Math.floor(rest / unit);
    rest %= unit;
    if (!v) continue;
    if (out && v < 1000) out += '零';
    out += group(v) + name;
  }
  return out.startsWith('一十') ? out.slice(1) : out;
}

export function pageNumber(n: number, style: NumberStyle): string {
  if (style === 'kanji') return chineseNumber(n);
  if (style === 'digits') return String(n).replace(/\d/g, (d) => '〇一二三四五六七八九'[Number(d)]);
  return String(n);
}
