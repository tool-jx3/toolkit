/**
 * 字的筆順：每一筆的中心線（座標 0～1，字框裡，y 往下），給「一筆一筆寫出來」的動畫用（2026-12-23，hand-writing）。
 *
 * - 漢字（繁體、簡體、日文漢字共 9,574 字）用真正的筆順：`hanzi.bin`，約 0.9 MB，第一次用到才下載。
 *   資料取自 Make Me a Hanzi（hanzi-writer-data），Arphic Public License，全文在 `ARPHICPL.txt`；重做用 `scripts/stroke-order/build.mjs`。
 * - 其他的字（假名、英文、數字、符號）與冷僻字：`skeletonStrokes` 把字形瘦成一條線，再照上到下、左到右拆成幾筆。
 *
 * ```ts
 * const book = await loadStrokeBook();
 * const strokes = book.get('鬱') ?? skeletonStrokes(alpha, w, h);
 * ```
 */
import { inflateSync } from 'fflate';

export type StrokePoint = readonly [x: number, y: number];
export type Stroke = readonly StrokePoint[];
export interface StrokeBook {
  /** 沒有這個字時是 null */
  get(char: string): Stroke[] | null;
  readonly size: number;
}
/** 解開資料檔（格式見 scripts/stroke-order/build.mjs） */
export function readStrokeBook(packed: Uint8Array): StrokeBook {
  const d = inflateSync(packed);
  const at = new Map<number, number>();
  for (let i = 0; i < d.length; ) {
    at.set((d[i]! << 8) | d[i + 1]!, i + 2);
    const strokes = d[i + 2]!;
    i += 3;
    for (let k = 0; k < strokes; k++) i += 1 + d[i]! * 2;
  }
  return {
    size: at.size,
    get(char) {
      let i = at.get(char.codePointAt(0) ?? -1);
      if (i === undefined) return null;
      const out: Stroke[] = [];
      for (let n = d[i++]!; n > 0; n--) {
        const points: StrokePoint[] = [];
        let [x, y] = [0, 0];
        for (let k = d[i++]!; k > 0; k--) {
          x = (x + d[i++]!) & 255;
          y = (y + d[i++]!) & 255;
          points.push([x / 128, y / 128]);
        }
        out.push(points);
      }
      return out;
    },
  };
}
let book: Promise<StrokeBook> | null = null;
export function loadStrokeBook(): Promise<StrokeBook> {
  book ??= (async () => {
    const { default: url } = await import('./hanzi.bin?url');
    const r = await fetch(url);
    if (!r.ok) throw new Error('筆順的資料下載不了。');
    return readStrokeBook(new Uint8Array(await r.arrayBuffer()));
  })();
  /* 失敗了下次再試 */
  book.catch(() => {
    book = null;
  });
  return book;
}

/* ---------- 沒有筆順資料的字：瘦成一條線再拆成幾筆 ---------- */

/** Zhang–Suen 細線化：1＝有墨 */
export function thin(bits: Uint8Array, w: number, h: number): Uint8Array {
  const b = bits.slice();
  const ring = [-w, -w + 1, 1, w + 1, w, w - 1, -1, -w - 1];
  for (let changed = true, guard = 0; changed && guard < 200; guard++) {
    changed = false;
    for (const pass of [0, 1]) {
      const gone: number[] = [];
      for (let y = 1; y < h - 1; y++)
        for (let x = 1; x < w - 1; x++) {
          const i = y * w + x;
          if (!b[i]) continue;
          const n = ring.map((o) => b[i + o]!);
          const count = n.reduce((a, v) => a + v, 0);
          if (count < 2 || count > 6) continue;
          let turns = 0;
          for (let k = 0; k < 8; k++) if (!n[k] && n[(k + 1) % 8]) turns++;
          if (turns !== 1) continue;
          const [up, , right, , down, , left] = n as [
            number,
            number,
            number,
            number,
            number,
            number,
            number,
          ];
          if (
            pass === 0
              ? up * right * down || right * down * left
              : up * right * left || up * down * left
          )
            continue;
          gone.push(i);
        }
      for (const i of gone) b[i] = 0;
      if (gone.length) changed = true;
    }
  }
  return b;
}
/** alpha 是 0～255 的字形（字的外框剛好貼著邊也可以） */
export function skeletonStrokes(
  alpha: Uint8Array | Uint8ClampedArray,
  w: number,
  h: number,
): Stroke[] {
  /* 四周留一圈空白，邊上的點才有鄰居 */
  const [W, H] = [w + 2, h + 2];
  const bits = new Uint8Array(W * H);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) if (alpha[y * w + x]! > 110) bits[(y + 1) * W + x + 1] = 1;
  const line = thin(bits, W, H);
  const around = [1, W, -1, -W, W + 1, W - 1, -W - 1, -W + 1];
  const near = (i: number) => around.map((o) => i + o).filter((j) => line[j]);
  const left = new Set<number>();
  for (let i = 0; i < line.length; i++) if (line[i]) left.add(i);
  const xy = (i: number): [number, number] => [i % W, Math.floor(i / W)];
  const out: { points: StrokePoint[]; order: number }[] = [];
  const scale = Math.max(w, h);
  const start = (): number => {
    let best = -1;
    let score = Number.POSITIVE_INFINITY;
    for (const i of left) {
      const [x, y] = xy(i);
      const free = near(i).filter((j) => left.has(j)).length;
      /* 先挑筆畫的端點；沒有端點（一圈）就從最上面開始 */
      const s = (free <= 1 ? 0 : scale * 4) + y + x * 1.2;
      if (s < score) [best, score] = [i, s];
    }
    return best;
  };
  while (left.size) {
    let at = start();
    const run = [at];
    left.delete(at);
    for (;;) {
      const back = xy(run[Math.max(0, run.length - 6)]!);
      const here = xy(at);
      const dir = Math.atan2(here[1] - back[1], here[0] - back[0]);
      let next = -1;
      let bend = Number.POSITIVE_INFINITY;
      for (const j of near(at)) {
        if (!left.has(j)) continue;
        const p = xy(j);
        let turn = run.length < 3 ? 0 : Math.abs(Math.atan2(p[1] - here[1], p[0] - here[0]) - dir);
        if (turn > Math.PI) turn = Math.PI * 2 - turn;
        if (turn < bend) [next, bend] = [j, turn];
      }
      if (next < 0) break;
      at = next;
      left.delete(at);
      run.push(at);
    }
    /* 細線化留下的小毛刺：很短、又接著別的筆畫 */
    const spur =
      run.length < scale * 0.06 &&
      run.some((i) => around.some((o) => line[i + o] && !run.includes(i + o)));
    if (spur) continue;
    const points = run
      .filter((_, i) => i % 3 === 0 || i === run.length - 1)
      .map((i): StrokePoint => {
        const [x, y] = xy(i);
        return [(x - 0.5) / w, (y - 0.5) / h];
      });
    const lefty = Math.min(...points.map((p) => p[0]));
    out.push({
      points: points.length > 1 ? points : [points[0]!, points[0]!],
      order: out.length + lefty * 0.001,
    });
  }
  return out.sort((a, b) => a.order - b.order).map((s) => s.points);
}
