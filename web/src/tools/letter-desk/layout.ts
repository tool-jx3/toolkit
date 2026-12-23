/**
 * 打字機的排版：每個字佔固定寬度的格子（全形 1、半形 0.56 個字），寫信桌、信紙的圖、收信的網頁都用同一份位置。
 * 純資料，Node 也能用。`~~字~~` 是打叉劃掉、`==字==` 是紅色色帶，記號本身不佔位置。
 */

/** 半形字的寬（字身的倍數） */
export const HALF = 0.56;

export interface Cell {
  /** 在原文的位置（UTF-16） */
  i: number;
  ch: string;
  /** 左邊的位置（字身的倍數） */
  x: number;
  row: number;
  w: number;
  struck: boolean;
  red: boolean;
}
export interface Sign {
  i: number;
  ch: string;
  x: number;
  row: number;
}
export interface Spot {
  x: number;
  row: number;
}
export interface Layout {
  /** 看得到的字（不含空白） */
  cells: Cell[];
  /** 劃掉、紅字的記號（只有寫信的時候畫） */
  signs: Sign[];
  rows: number;
  /** 游標放在每個位置時的座標；長度是字數＋1 */
  spots: Spot[];
}

const narrow = (ch: string): boolean => {
  const c = ch.codePointAt(0) ?? 0;
  return c < 0x2000 || (c >= 0x2018 && c <= 0x201d) || (c >= 0xff61 && c <= 0xff9f);
};
export const cellWidth = (ch: string): number => (narrow(ch) ? HALF : 1);

/** 開頭的括號跟著下一個字、結尾的標點跟著上一個字；英文單字不拆開 */
const UNIT =
  /[「『（〈《【〔“]*(?:[!-~\u00a1-\u024f’]+|[\s\S])[」』）〉》】〕”，。、；：！？…—～]*/gu;

/** 每個字是不是劃掉、紅字、記號本身 */
export function markText(text: string): { struck: boolean[]; red: boolean[]; sign: boolean[] } {
  const make = () => Array.from({ length: text.length }, () => false);
  const out = { struck: make(), red: make(), sign: make() };
  for (const [re, list] of [
    [/~~([^\n]+?)~~/g, out.struck],
    [/==([^\n]+?)==/g, out.red],
  ] as const)
    for (const m of text.matchAll(re)) {
      const end = m.index + m[0].length;
      for (let i = m.index; i < end; i++) {
        if (i < m.index + 2 || i >= end - 2) out.sign[i] = true;
        else list[i] = true;
      }
    }
  return out;
}
/** 拿掉記號的文字 */
export const plainText = (text: string): string => {
  const { sign } = markText(text);
  return text
    .split('')
    .filter((_, i) => !sign[i])
    .join('');
};

/** cols：一行放得下幾個全形字（可以有小數） */
export function layoutText(text: string, cols: number): Layout {
  const { struck, red, sign } = markText(text);
  const cells: Cell[] = [];
  const signs: Sign[] = [];
  const spots: Spot[] = [];
  let x = 0;
  let row = 0;
  const put = (ch: string, i: number) => {
    spots[i] = { x, row };
    if (sign[i]) {
      signs.push({ i, ch, x, row });
      return;
    }
    const w = cellWidth(ch);
    /* 兩個碼元的字（表情符號）：後半算在字的右邊，游標不會停在字的中間 */
    for (let k = 1; k < ch.length; k++) spots[i + k] = { x: x + w, row };
    if (ch.trim()) cells.push({ i, ch, x, row, w, struck: struck[i]!, red: red[i]! });
    x += w;
  };
  let at = 0;
  for (const line of text.split('\n')) {
    for (const m of line.matchAll(UNIT)) {
      const start = at + m.index;
      const chars = [...m[0]];
      let width = 0;
      let k = start;
      for (const ch of chars) {
        if (!sign[k]) width += cellWidth(ch);
        k += ch.length;
      }
      const blank = !m[0].trim();
      if (x > 0 && !blank && x + width > cols + 0.01) {
        x = 0;
        row++;
      }
      k = start;
      for (const ch of chars) {
        /* 比一整行長的單字直接切開；行尾的空白可以超出去 */
        if (!blank && x > 0 && !sign[k] && x + cellWidth(ch) > cols + 1.01) {
          x = 0;
          row++;
        }
        put(ch, k);
        k += ch.length;
      }
    }
    at += line.length;
    spots[at] = { x, row };
    at++;
    x = 0;
    row++;
  }
  return { cells, signs, rows: row, spots };
}

/** 離這一點最近的游標位置；和記號同一點時選記號後面，接著打的字才不會被劃掉 */
export function nearestSpot(l: Layout, x: number, row: number): number {
  const want = Math.min(l.rows - 1, Math.max(0, Math.round(row)));
  let best = 0;
  let gap = Number.POSITIVE_INFINITY;
  l.spots.forEach((s, i) => {
    if (s.row !== want) return;
    const d = Math.abs(s.x - x);
    if (d <= gap) {
      gap = d;
      best = i;
    }
  });
  return best;
}
/** 上下鍵、行首、行尾 */
export function moveCaret(
  l: Layout,
  i: number,
  to: 'up' | 'down' | 'home' | 'end',
  wantX?: number,
): number {
  const s = l.spots[i] ?? { x: 0, row: 0 };
  if (to === 'home') return nearestSpot(l, 0, s.row);
  if (to === 'end') return nearestSpot(l, Number.MAX_SAFE_INTEGER, s.row);
  const row = s.row + (to === 'up' ? -1 : 1);
  if (row < 0) return 0;
  if (row >= l.rows) return l.spots.length - 1;
  return nearestSpot(l, wantX ?? s.x, row);
}

/** 左右鍵：記號（兩個字）當成一步。旁邊沒有記號時 null，照平常的走法 */
export function stepOverMark(text: string, i: number, dir: 'left' | 'right'): number | null {
  const { sign } = markText(text);
  if (dir === 'left') return sign[i - 1] ? i - 2 : null;
  return sign[i] ? i + 2 : null;
}
/** 刪到記號時，把那一對記號拿掉、字留著。at：少掉的那一個字原本的位置；不是記號時 null */
export function eraseMark(text: string, at: number): { text: string; caret: number } | null {
  for (const re of [/~~([^\n]+?)~~/g, /==([^\n]+?)==/g])
    for (const m of text.matchAll(re)) {
      const [a, b] = [m.index, m.index + m[0].length];
      const head = at >= a && at < a + 2;
      if (head || (at >= b - 2 && at < b))
        return { text: text.slice(0, a) + m[1] + text.slice(b), caret: head ? a : b - 4 };
    }
  return null;
}

/** 選起來的字加上或拿掉記號；沒選字時不變 */
export function toggleMark(
  text: string,
  from: number,
  to: number,
  mark: '~~' | '==',
): { text: string; from: number; to: number } {
  let [a, b] = [Math.min(from, to), Math.max(from, to)];
  const same = { text, from: a, to: b };
  if (a === b) return same;
  if (text.slice(a - 2, a) === mark && text.slice(b, b + 2) === mark)
    return {
      text: text.slice(0, a - 2) + text.slice(a, b) + text.slice(b + 2),
      from: a - 2,
      to: b - 2,
    };
  const inner = text.slice(a, b);
  if (inner.length > 4 && inner.startsWith(mark) && inner.endsWith(mark))
    return { text: text.slice(0, a) + inner.slice(2, -2) + text.slice(b), from: a, to: b - 4 };
  /* 記號不能跨行：頭尾的換行不算，跨行時每一行各自加 */
  while (a < b && text[a] === '\n') a++;
  while (b > a && text[b - 1] === '\n') b--;
  if (a === b) return same;
  const marked = text
    .slice(a, b)
    .split('\n')
    .map((l) => (l.trim() ? `${mark}${l}${mark}` : l))
    .join('\n');
  const one = !marked.includes('\n');
  return {
    text: text.slice(0, a) + marked + text.slice(b),
    from: one ? a + 2 : a,
    to: a + marked.length - (one ? 2 : 0),
  };
}

/** 決定性的 0～1（第 i 個字、第 s 種） */
const hash = (i: number, s: number): number => {
  let v = Math.imul(i + 1, 374761393) ^ Math.imul(s + 7, 668265263);
  v = Math.imul(v ^ (v >>> 13), 1274126177);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
};
export interface Wobble {
  dx: number;
  dy: number;
  /** 度 */
  rot: number;
  opacity: number;
}
/** 舊打字機的字：高高低低、深深淺淺（rough 0～100） */
export function wobble(i: number, seed: number, rough: number): Wobble {
  const k = rough / 100;
  const h = (s: number) => hash(i + seed * 977, s);
  const pale = h(4) < 0.12 ? 0.5 : 0.28;
  return {
    dx: (h(1) - 0.5) * 0.09 * k,
    dy: (h(2) - 0.5) * 0.15 * k,
    rot: (h(3) - 0.5) * 7 * k,
    opacity: 1 - h(5) * pale * 1.2 * k,
  };
}
