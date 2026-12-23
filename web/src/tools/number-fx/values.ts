/** 數字的讀法與寫法：看得懂「$3,150」「-7」「00:59」「B1」，中間的數照原本的樣子寫回去（純計算） */

export interface Parsed {
  value: number;
  prefix: string;
  suffix: string;
  /** 數字的部分（含千分位、小數點、冒號） */
  digits: string;
  decimals: number;
  /** 補零補到幾位（沒有補零是 0） */
  pad: number;
  group: boolean;
  /** 時間：digits 裡有幾個冒號 */
  colons: 0 | 1 | 2;
}

/** 全形的數字與符號改成半形（中文輸入法常打成全形） */
export const halfWidth = (s: string): string =>
  s
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/：/g, ':')
    .replace(/[－−]/g, '-')
    .replace(/，/g, ',')
    .replace(/．/g, '.')
    .replace(/％/g, '%');

export function parseValue(raw: string): Parsed | null {
  const s = halfWidth(raw);
  const time = /^(\D*)(\d+:\d\d(?::\d\d)?)(\D*)$/.exec(s);
  if (time) {
    const parts = time[2]!.split(':');
    return {
      value: parts.reduce((sum, p) => sum * 60 + Number(p), 0),
      prefix: time[1]!,
      suffix: time[3]!,
      digits: time[2]!,
      decimals: 0,
      pad: parts[0]!.length,
      group: false,
      colons: (parts.length - 1) as 1 | 2,
    };
  }
  const m = /^([^\d]*?)(-?)(\d[\d,]*(?:\.\d+)?)([^\d]*)$/.exec(s);
  if (!m) return null;
  const digits = m[3]!.replace(/,+$/, '');
  const [int = '', frac = ''] = digits.split('.');
  return {
    value: Number(digits.replaceAll(',', '')) * (m[2] ? -1 : 1),
    prefix: m[1]!,
    suffix: m[3]!.slice(digits.length) + m[4]!,
    digits,
    decimals: frac.length,
    pad: int.length > 1 && int.startsWith('0') ? int.length : 0,
    group: int.includes(','),
    colons: 0,
  };
}

/** 照某個數字的樣子寫（符號、小數、千分位、補零、時間） */
export function formatLike(value: number, like: Parsed): string {
  const neg = value < 0;
  const abs = Math.abs(value);
  let body: string;
  if (like.colons) {
    let rest = Math.round(abs);
    const parts: string[] = [];
    for (let i = 0; i < like.colons; i++) {
      parts.unshift(String(rest % 60).padStart(2, '0'));
      rest = Math.floor(rest / 60);
    }
    body = [String(rest).padStart(like.pad, '0'), ...parts].join(':');
  } else {
    const [int = '0', frac] = abs.toFixed(like.decimals).split('.');
    const padded = int.padStart(like.pad, '0');
    body =
      (like.group ? padded.replace(/\B(?=(\d{3})+$)/g, ',') : padded) + (frac ? `.${frac}` : '');
  }
  return `${like.prefix}${neg && /[1-9]/.test(body) ? '-' : ''}${body}${like.suffix}`;
}

/** 兩個數字之間的寫法：小數、補零取多的，其他照後面那個 */
export function between(a: Parsed, b: Parsed): Parsed {
  return {
    ...b,
    decimals: Math.max(a.decimals, b.decimals),
    pad: Math.max(a.pad, b.pad),
    group: a.group || b.group,
  };
}

/** 差多少：「−7」「+300」；時間與看不懂的不寫 */
export function difference(a: string, b: string): string {
  const [x, y] = [parseValue(a), parseValue(b)];
  if (!x || !y || x.colons || y.colons) return '';
  const d = y.value - x.value;
  if (!d) return '';
  const like = { ...between(x, y), prefix: '', suffix: '', pad: 0 };
  return `${d < 0 ? '−' : '+'}${formatLike(Math.abs(d), like)}`;
}

/** 一格一格數過去（倒數、樓層、回合）；太多格時一次跳大一點，最後一定停在終點 */
export function countSteps(from: string, to: string, max: number): string[] {
  const [a, b] = [parseValue(from), parseValue(to)];
  if (!a || !b || a.value === b.value) return [from, to];
  const like = between(a, b);
  const unit = 10 ** -like.decimals;
  const total = Math.round(Math.abs(b.value - a.value) / unit);
  const step = Math.ceil(total / max);
  const dir = Math.sign(b.value - a.value);
  const out: string[] = [];
  for (let i = 0; i < total; i += step)
    out.push(formatLike(a.value + dir * i * unit, { ...like, prefix: a.prefix, suffix: a.suffix }));
  out.push(to);
  return out;
}

export interface Cell {
  a: string;
  b: string;
}
const isDigit = (c: string) => c >= '0' && c <= '9' && c.length === 1;
export const digitOf = (c: string): number | null => (isDigit(c) ? Number(c) : null);

/** 兩個字串一格一格對起來：小數點對小數點、個位對個位，少的那邊補空格 */
export function pairCells(from: string, to: string): Cell[] {
  const [f, t] = [halfWidth(from), halfWidth(to)];
  const [a, b] = [parseValue(f), parseValue(t)];
  const right = (x: string, y: string): Cell[] => {
    const [p, q] = [[...x], [...y]];
    const n = Math.max(p.length, q.length);
    return Array.from({ length: n }, (_, i) => ({
      a: p[i - n + p.length] ?? '',
      b: q[i - n + q.length] ?? '',
    }));
  };
  const left = (x: string, y: string): Cell[] => {
    const [p, q] = [[...x], [...y]];
    return Array.from({ length: Math.max(p.length, q.length) }, (_, i) => ({
      a: p[i] ?? '',
      b: q[i] ?? '',
    }));
  };
  if (!a || !b) return right(f, t);
  const cut = (p: Parsed) => {
    const [int = '', frac = ''] = p.digits.split('.');
    return { sign: p.value < 0 ? '-' : '', int, frac: frac && `.${frac}` };
  };
  const [x, y] = [cut(a), cut(b)];
  return [
    ...left(a.prefix, b.prefix),
    ...left(x.sign, y.sign),
    ...right(x.int, y.int),
    ...left(x.frac, y.frac),
    ...left(a.suffix, b.suffix),
  ];
}

/** 是不是變大；半夜從 23:59 到 00:00 算往前 */
export function risesTo(from: string, to: string): boolean {
  const [a, b] = [parseValue(from), parseValue(to)];
  if (!a || !b) return true;
  if (a.colons === 1 && b.colons === 1 && a.value >= 1380 && b.value < 60) return true;
  return b.value >= a.value;
}
