/** 一格一格的圖示 → 顏色、SVG、文字 */
import { kit, N } from './pen';
import { CHARS, CODES, type IconColors, RAMPS } from './ramps';

/** 每個代碼的色碼；0 是空字串 */
export function codeColors(c: IconColors): string[] {
  return ['', c.ink, ...RAMPS.flatMap((r) => c.ramps[r])];
}
/** 0xAABBGGRR（位元組順序就是 RGBA） */
export const toAbgr = (h: string): number => {
  const n = Number.parseInt(h.slice(1, 7), 16) || 0;
  return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
};
export function iconRgba(cells: Uint8Array, colors: IconColors): Uint32Array {
  const table = codeColors(colors).map((h) => (h ? toAbgr(h) : 0));
  return Uint32Array.from(cells, (v) => table[v] ?? 0);
}
/** 一排一排的長方形：同色相連的併成一塊，向下一樣寬的也併起來 */
export function cellRects(
  cells: Uint8Array | Uint16Array,
  width = N,
): { c: number; x: number; y: number; w: number; h: number }[] {
  const out: { c: number; x: number; y: number; w: number; h: number }[] = [];
  const rows = cells.length / width;
  let open = new Map<string, (typeof out)[number]>();
  for (let y = 0; y < rows; y++) {
    const next: typeof open = new Map();
    for (let x = 0; x < width; ) {
      const c = cells[y * width + x]!;
      let e = x + 1;
      while (e < width && cells[y * width + e] === c) e++;
      if (c) {
        const key = `${c},${x},${e}`;
        const up = open.get(key);
        if (up) up.h++;
        const r = up ?? { c, x, y, w: e - x, h: 1 };
        if (!up) out.push(r);
        next.set(key, r);
      }
      x = e;
    }
    open = next;
  }
  return out;
}

/* ---------- 文字 ---------- */

export const cellsToText = (cells: Uint8Array): string =>
  Array.from({ length: N }, (_, y) =>
    Array.from(cells.subarray(y * N, y * N + N), (v) => CHARS[v] ?? '.').join(''),
  ).join('\n');
/**
 * 讀回來：可以夾在別的文字裡（AI 的回答），找連續、只有這些字的行。
 * 比 28 小就置中，比 28 大就從中間裁；一行都沒有回傳 null。
 */
export function textToCells(text: string): Uint8Array | null {
  const ok = new Set(CHARS);
  let best: string[] = [];
  let run: string[] = [];
  for (const raw of [...text.replace(/\r/g, '').split('\n'), '']) {
    const line = raw.trim().replace(/^[|`"']+|[|`"',]+$/g, '');
    const grid =
      line.length >= 4 &&
      line.length <= 64 &&
      [...line].every((c) => ok.has(c)) &&
      /[.#]/.test(line);
    if (grid) run.push(line);
    else {
      if (run.length > best.length) best = run;
      run = [];
    }
  }
  if (best.length < 4) return null;
  const w = Math.max(...best.map((l) => l.length));
  const ox = Math.floor((N - w) / 2);
  const oy = Math.floor((N - best.length) / 2);
  const cells = new Uint8Array(N * N);
  best.forEach((line, y) => {
    for (let x = 0; x < line.length; x++) {
      const [i, j] = [x + ox, y + oy];
      if (i >= 0 && i < N && j >= 0 && j < N) cells[j * N + i] = CHARS.indexOf(line[x]!);
    }
  });
  return cells;
}
/** 存進文件的字串（一整串、沒有換行）；長度不對或有不認得的字回傳 null */
export function readCells(v: unknown): Uint8Array | null {
  if (typeof v !== 'string' || v.length !== N * N) return null;
  const out = new Uint8Array(N * N);
  for (let i = 0; i < v.length; i++) {
    const c = CHARS.indexOf(v[i]!);
    if (c < 0 || c >= CODES) return null;
    out[i] = c;
  }
  return out;
}
export const writeCells = (cells: Uint8Array): string =>
  Array.from(cells, (v) => CHARS[v] ?? '.').join('');

/** 往外多一圈（白邊、第二層外框） */
export const outerRing = (cells: Uint8Array, corners = true): Uint8Array => {
  const m = cells.map((v) => (v ? 1 : 0));
  return kit.sub(kit.grow(m, corners), m);
};
