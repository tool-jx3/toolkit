/** 挖洞密信：把信排進格子、找出要挖哪幾格（純計算） */
import { createRandom } from '@/core/vector/kit';

export interface Grid {
  cols: number;
  rows: number;
  /** 每一格的字；空的是 '' */
  cells: string[];
}
export interface Hole {
  at: number;
  ch: string;
}
export interface Plan {
  grid: Grid;
  /** 依照密語的順序 */
  holes: Hole[];
  /** 信裡找不到的字 */
  missing: string[];
  /** 洞由上到下、由左到右讀就是密語；不是的話要靠編號 */
  inOrder: boolean;
}
/** 密語裡要挖的字（空白與標點不算） */
export const secretChars = (t: string): string[] =>
  [...t.normalize('NFC')].filter((c) => /[\p{L}\p{N}]/u.test(c));
/** 一格一個字；換行就換一列，標點不放在行首 */
export function layout(letter: string, cols: number): Grid {
  const rows: string[][] = [];
  for (const raw of letter.replace(/\r/g, '').split('\n')) {
    const chars = [...raw];
    let row: string[] = [];
    for (const [i, c] of chars.entries()) {
      if (row.length >= cols) {
        rows.push(row);
        row = [];
      }
      /* 下一個字是標點、這一格剛好是最後一格：把這個字帶到下一列 */
      const next = chars[i + 1];
      if (row.length === cols - 1 && next && /[，。、；：！？」』）]/.test(next) && row.length) {
        rows.push([...row, '']);
        row = [c];
      } else row.push(c);
    }
    rows.push(row);
  }
  while (rows.length > 1 && !rows.at(-1)!.length) rows.pop();
  return {
    cols,
    rows: rows.length,
    cells: rows.flatMap((r) => [...r, ...Array<string>(cols - r.length).fill('')]),
  };
}
/** 常用字：把密語混進一整片字裡時用 */
const FILLER =
  '天地人日月水火山石田土木風雨雲雪春夏秋冬東西南北上下左右大小多少前後高低明暗長短來去開關出入起坐走看聽說讀寫手足口耳目心門窗燈影聲色花草樹葉鳥魚馬牛羊犬米茶酒鹽刀舟車路橋城村井灰夢夜晨昏古今新舊紅白黑青黃金銀銅鐵紙筆書畫琴棋鐘鏡布衣帽鞋針線';
/** 一整片隨機的字，密語照順序散在裡面 */
function scatter(secret: readonly string[], cols: number, seed: number): Plan {
  const need = secret.length;
  const rows = Math.max(6, Math.ceil((need * 5) / cols));
  const n = rows * cols;
  const r = createRandom(`holes-${seed}-${cols}`);
  const fill = [...FILLER].filter((c) => !secret.includes(c));
  const cells = Array.from({ length: n }, () => r.pick(fill));
  const holes = secret.map((ch, i): Hole => {
    const from = Math.floor((i * n) / need);
    const to = Math.floor(((i + 1) * n) / need) - 1;
    const at = r.int(from, Math.max(from, to - 1));
    cells[at] = ch;
    return { at, ch };
  });
  return { grid: { cols, rows, cells }, holes, missing: [], inOrder: true };
}
export function makePlan(o: {
  mode: 'letter' | 'scatter';
  secret: string;
  letter: string;
  cols: number;
  seed: number;
}): Plan {
  const secret = secretChars(o.secret);
  if (o.mode === 'scatter') return scatter(secret, o.cols, o.seed);
  const grid = layout(o.letter, o.cols);
  const r = createRandom(`holes-${o.seed}`);
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  /* 從後面往前算：每個字最晚可以挖在哪裡 */
  const latest: number[] = Array<number>(secret.length).fill(-1);
  let end = grid.cells.length - 1;
  for (let i = secret.length - 1; i >= 0; i--) {
    while (end >= 0 && !same(grid.cells[end]!, secret[i]!)) end--;
    latest[i] = end;
    end--;
  }
  if (secret.length && latest[0]! >= 0) {
    /* 照順序排得下：每個字在「上一個的後面、最晚的位置之前」挑，靠近平均分布的地方 */
    const holes: Hole[] = [];
    let from = 0;
    for (const [i, ch] of secret.entries()) {
      const want = ((i + 0.5) / secret.length) * grid.cells.length;
      const list: number[] = [];
      for (let p = from; p <= latest[i]!; p++) if (same(grid.cells[p]!, ch)) list.push(p);
      const at = list.reduce((a, b) => {
        const cost = (p: number) => Math.abs(p - want) * (0.7 + 0.6 * r.next());
        return cost(b) < cost(a) ? b : a;
      });
      holes.push({ at, ch });
      from = at + 1;
    }
    return { grid, holes, missing: [], inOrder: true };
  }
  /* 不照順序：每個字找一個還沒用過的位置，洞上寫編號 */
  const used = new Set<number>();
  const holes: Hole[] = [];
  const missing: string[] = [];
  for (const ch of secret) {
    const list = grid.cells.flatMap((c, i) => (same(c, ch) && !used.has(i) ? [i] : []));
    if (!list.length) {
      missing.push(ch);
      continue;
    }
    const at = r.pick(list);
    used.add(at);
    holes.push({ at, ch });
  }
  return { grid, holes, missing, inOrder: secret.length === 0 };
}
/** 「第幾列第幾個字」的密碼；直書時是第幾行 */
export const coordinates = (p: Plan): string =>
  p.holes
    .map((h) => `${Math.floor(h.at / p.grid.cols) + 1}-${(h.at % p.grid.cols) + 1}`)
    .join('　');
