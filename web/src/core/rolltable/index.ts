/**
 * 隨機表的共同樣子（2026-12-25，「我的隨機表」）：各工具存法不一樣（骰值＋結果、一行一個加倍數、BCDice 的文字），
 * 都先換成 `RollTable`，再換成要用的工具的寫法。純計算；讀各工具存的表在 `./shelf`。
 */
export interface RollLine {
  /** 骰值（`5`、`2-3`）；每行機率由 weight 決定的表是空字串 */
  range: string;
  text: string;
  /** 比別人容易抽中幾倍（有骰值時從骰值算） */
  weight: number;
}
export interface RollTable {
  name: string;
  /** `1D6`、`2D6`、`D66`；空字串＝照 weight 抽 */
  dice: string;
  lines: RollLine[];
}

/* ---------- 骰子 ---------- */

const MAX_FACES = 1000;
/** 每個骰值有幾種組合擲得出來；看不懂、太大的是 null */
export function chances(dice: string): Map<number, number> | null {
  const t = dice.normalize('NFKC').trim().toUpperCase();
  if (/^D66$/.test(t)) {
    const out = new Map<number, number>();
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) out.set(a * 10 + b, 1);
    return out;
  }
  const m = /^(\d*)D(\d+)$/.exec(t);
  if (!m) return null;
  const [n, faces] = [Number(m[1] || 1), Number(m[2])];
  if (n < 1 || n > 10 || faces < 1 || n * faces > MAX_FACES) return null;
  let now = new Map([[0, 1]]);
  for (let i = 0; i < n; i++) {
    const next = new Map<number, number>();
    for (const [sum, c] of now)
      for (let f = 1; f <= faces; f++) next.set(sum + f, (next.get(sum + f) ?? 0) + c);
    now = next;
  }
  return now;
}
const RANGE = /^(\d+)(?:\s*[-‐‑–—−~〜]\s*(\d+))?$/;
export function rangeOf(text: string): [from: number, to: number] | null {
  const m = RANGE.exec(text.normalize('NFKC').trim());
  if (!m) return null;
  const [a, b] = [Number(m[1]), Number(m[2] ?? m[1])];
  return a <= b ? [a, b] : [b, a];
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** 每行比別人容易抽中幾倍（整數，已經約分）；骰值看不懂的那一行當作 1 倍 */
export function weightsOf(t: RollTable): number[] {
  const odds = t.dice ? chances(t.dice) : null;
  const raw = t.lines.map((l) => {
    const r = odds && rangeOf(l.range);
    if (!r) return Math.max(0, Math.round(l.weight * 100));
    let sum = 0;
    for (const [v, c] of odds) if (v >= r[0] && v <= r[1]) sum += c;
    return sum * 100;
  });
  const by = raw.reduce((a, b) => gcd(a, b), 0) || 1;
  return raw.map((v) => v / by);
}

/* ---------- 換成各種寫法 ---------- */

const flat = (text: string): string => text.replace(/\s*\n\s*/g, ' ').trim();
/** 一行一個，機會比較大的後面加「*3」（命運輪盤、單人神諭） */
export function toWeightedText(t: RollTable, mark = ' *'): string {
  const w = weightsOf(t);
  return t.lines
    .map((l, i) => (w[i] === 1 ? flat(l.text) : `${flat(l.text)}${mark}${w[i]}`))
    .join('\n');
}
/**
 * 換成有骰值的表。`allowed` 是工具收的骰子（不給＝1DN 都可以）；原本的骰子能用就照原本的，
 * 不能用時挑每行分得剛剛好的，都分不剛好就用最大的那一顆、差一點點。
 */
export function toDiced(
  t: RollTable,
  allowed?: readonly string[],
): { dice: string; lines: { range: string; text: string }[] } {
  const same = t.dice.normalize('NFKC').trim().toUpperCase();
  const full = /^D\d+$/.test(same) && same !== 'D66' ? `1${same}` : same;
  if (full && chances(full) && (!allowed || allowed.includes(full)))
    return { dice: full, lines: t.lines.map((l) => ({ range: l.range, text: l.text })) };
  const w = weightsOf(t);
  const total = w.reduce((a, b) => a + b, 0) || 1;
  const single = (allowed ?? [])
    .flatMap((d) => (/^1D\d+$/.test(d) ? [Number(d.slice(2))] : []))
    .sort((a, b) => a - b);
  const faces = allowed
    ? (single.find((f) => f % total === 0) ?? single[single.length - 1] ?? 100)
    : total <= 100
      ? total
      : 100;
  let [at, used] = [0, 0];
  const lines = t.lines.map((l, i) => {
    used += w[i]!;
    const to = Math.round((used / total) * faces);
    const range = to <= at ? '' : to === at + 1 ? `${to}` : `${at + 1}-${to}`;
    at = Math.max(at, to);
    return { range, text: l.text };
  });
  return { dice: `1D${faces}`, lines };
}
/** 「3-5：結果」一行一個 */
export const toLines = (lines: readonly { range: string; text: string }[], sep = '：'): string =>
  lines
    .filter((l) => l.range || l.text.trim())
    .map((l) => (l.range ? `${l.range}${sep}${flat(l.text)}` : flat(l.text)))
    .join('\n');
/** BCDice 原創表的寫法：名稱、骰子、每個骰值一行（線上跑團桌、CCFOLIA） */
export function toBcdice(t: RollTable): string {
  const d = toDiced(t);
  const values = [...(chances(d.dice)?.keys() ?? [])].sort((a, b) => a - b);
  const at = d.lines.map((l) => [rangeOf(l.range), l.text] as const);
  const rows = values.flatMap((v) => {
    const hit = at.find(([r]) => r && v >= r[0] && v <= r[1]);
    return hit ? [`${v}:${hit[1].trim().replace(/\n/g, '\\n')}`] : [];
  });
  return [flat(t.name) || '表', d.dice, ...rows].join('\n');
}

/* ---------- 從各種寫法讀 ---------- */

/** 「3-5：結果」或沒寫骰值的，一行一個；沒寫的照順序接在空著的骰值上 */
export function fromLines(name: string, dice: string, text: string): RollTable {
  const rows = text
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)
    .map((row) => {
      const m = /^(\d+(?:\s*[-~～]\s*\d+)?)\s*[:：.、]\s*(.+)$/.exec(row);
      return m ? { range: m[1]!.replace(/\s/g, ''), text: m[2]! } : { range: '', text: row };
    });
  const taken = rows.flatMap((r) => rangeOf(r.range) ?? []).length ? rows : [];
  const free = [...(chances(dice)?.keys() ?? [])]
    .sort((a, b) => a - b)
    .filter((v) => !taken.some((r) => ((x) => x && v >= x[0] && v <= x[1])(rangeOf(r.range))));
  return {
    name,
    dice,
    lines: rows.map((r) => ({ ...r, range: r.range || `${free.shift() ?? ''}`, weight: 1 })),
  };
}
