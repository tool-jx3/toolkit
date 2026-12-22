/**
 * 懷舊招牌產生器：字的中心線（霓虹管走的線）。
 * 用真的字型畫出來的點陣（Huninn、Zen Maru Gothic）鎖住：不斷掉、沒有毛刺、相鄰的筆畫不黏在一起、短的點不會不見。
 */
import { describe, expect, it } from 'vitest';
import { bendOf, muddled } from '@/tools/retro-sign/draw/neon';
import {
  type Bitmap,
  centreLines,
  erode,
  inkWidth,
  type Pt,
  rimOf,
  type Stroke,
} from '@/tools/retro-sign/skeleton';
import glyphs from './fixtures/retro-sign-glyphs.json';

const SIZE = glyphs.size;

function unpack(runs: string): Bitmap {
  const data = new Uint8Array(SIZE * SIZE);
  let at = 0;
  let on = 0;
  for (const r of runs.split(' ')) {
    const n = Number.parseInt(r, 36);
    if (on) data.fill(1, at, at + n);
    at += n;
    on ^= 1;
  }
  return { data, w: SIZE, h: SIZE };
}

function bitmap(rows: readonly string[]): Bitmap {
  const w = rows[0].length;
  return {
    data: Uint8Array.from(rows.join(''), (c) => (c === '#' ? 1 : 0)),
    w,
    h: rows.length,
  };
}

/** 填幾個長方形 [x, y, 寬, 高] */
function boxes(w: number, h: number, list: readonly (readonly number[])[]): Bitmap {
  const data = new Uint8Array(w * h);
  for (const [x, y, bw, bh] of list)
    for (let j = y; j < y + bh; j++) data.fill(1, j * w + x, j * w + x + bw);
  return { data, w, h };
}

/** 有幾塊連在一起的墨（八方向） */
function parts({ data, w, h }: Bitmap): number {
  const seen = new Uint8Array(data.length);
  let n = 0;
  data.forEach((v, i) => {
    if (!v || seen[i]) return;
    n++;
    const todo = [i];
    seen[i] = 1;
    while (todo.length) {
      const q = todo.pop() as number;
      const x = q % w;
      const y = Math.floor(q / w);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const j = (y + dy) * w + x + dx;
          if (x + dx < 0 || x + dx >= w || y + dy < 0 || y + dy >= h || !data[j] || seen[j])
            continue;
          seen[j] = 1;
          todo.push(j);
        }
    }
  });
  return n;
}

/** 線上每半個像素一點 */
function dense(s: Stroke): Pt[] {
  const p = s.closed ? [...s.points, s.points[0]] : s.points;
  const out: Pt[] = [p[0]];
  for (let i = 1; i < p.length; i++) {
    const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    const n = Math.max(1, Math.ceil(d * 2));
    for (let j = 1; j <= n; j++)
      out.push([
        p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * j) / n,
        p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * j) / n,
      ]);
  }
  return out;
}

const lengthOf = (s: Stroke): number => {
  const p = dense(s);
  let sum = 0;
  for (let i = 1; i < p.length; i++)
    sum += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  return sum;
};

/** 線接成幾塊（兩條線有一點靠近 near 以內就算接著） */
function groups(strokes: readonly Stroke[], near: number): number {
  const pts = strokes.map(dense);
  const root = strokes.map((_, i) => i);
  const find = (i: number): number => (root[i] === i ? i : find(root[i]));
  for (let a = 0; a < pts.length; a++)
    for (let b = a + 1; b < pts.length; b++)
      if (pts[a].some((p) => pts[b].some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= near)))
        root[find(a)] = find(b);
  return new Set(strokes.map((_, i) => find(i))).size;
}

const FONTS = Object.entries(glyphs.fonts) as [string, Record<string, string>][];
const CASES = FONTS.flatMap(([font, set]) =>
  Object.entries(set).map(([ch, runs]) => ({ font, ch, bmp: unpack(runs) })),
);

describe('字的中心線', () => {
  it.each(CASES)('$font「$ch」：不斷、不漏、不跑出字外、沒有毛刺', ({ bmp }) => {
    const width = inkWidth(bmp, erode(bmp));
    const lines = centreLines(bmp);
    /* 一塊墨一組線：沒有斷開，也沒有把分開的筆畫接起來 */
    expect(groups(lines, 1.5)).toBe(parts(bmp));
    /* 線都在字的裡面 */
    const points = lines.flatMap(dense);
    const outside = points.filter(([x, y]) => !bmp.data[Math.round(y) * SIZE + Math.round(x)]);
    expect(outside.length / points.length).toBeLessThan(0.02);
    /* 每一點墨離線都不遠：沒有少掉筆畫 */
    let missed = 0;
    let ink = 0;
    bmp.data.forEach((v, i) => {
      if (!v) return;
      ink++;
      const x = i % SIZE;
      const y = Math.floor(i / SIZE);
      const near = points.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) < width * 1.15);
      if (!near) missed++;
    });
    expect(missed / ink).toBeLessThan(0.02);
    /* 毛刺：一頭接著別人、一頭懸空，又比筆畫的寬還短 */
    const spurs = lines.filter(
      (s) => s.free && s.free[0] !== s.free[1] && lengthOf(s) < width * 0.62,
    );
    expect(spurs).toEqual([]);
  });

  const of = (font: string, ch: string) =>
    centreLines(unpack((glyphs.fonts as Record<string, Record<string, string>>)[font][ch]));

  it('「十」是一橫一直，交叉的地方直接穿過去', () => {
    for (const [font] of FONTS) {
      const lines = of(font, '十');
      expect(lines).toHaveLength(2);
      const flat = lines.map((s) => {
        const [a, b] = [s.points[0], s.points[s.points.length - 1]];
        return [Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])];
      });
      flat.sort((p, q) => p[1] - q[1]);
      expect(flat[0][0]).toBeGreaterThan(90);
      expect(flat[0][1]).toBeLessThan(3);
      expect(flat[1][1]).toBeGreaterThan(90);
      expect(flat[1][0]).toBeLessThan(3);
    }
  });

  it('「口」是一個圈；「川」是分開的三筆', () => {
    for (const [font] of FONTS) {
      const mouth = of(font, '口');
      expect(mouth).toHaveLength(1);
      expect(mouth[0].closed).toBe(true);
      const river = of(font, '川');
      expect(river).toHaveLength(3);
      expect(river.every((s) => !s.closed && s.free?.every(Boolean))).toBe(true);
    }
  });

  it('「龍」這種密的字：線的數量合理、每條橫線都在', () => {
    for (const [font] of FONTS) {
      const lines = of(font, '龍');
      expect(lines.length).toBeGreaterThanOrEqual(8);
      expect(lines.length).toBeLessThanOrEqual(16);
      /* 右半邊從上往下掃，至少碰到六條線 */
      const x = SIZE * 0.72;
      const ys = lines
        .flatMap(dense)
        .filter((p) => Math.abs(p[0] - x) < 1)
        .map((p) => p[1])
        .sort((a, b) => a - b);
      const hits = ys.filter((y, i) => !i || y - ys[i - 1] > 4).length;
      expect(hits).toBeGreaterThanOrEqual(6);
    }
  });

  it('「髮」裡短短的一點不會不見', () => {
    for (const [font] of FONTS) expect(of(font, '髮').length).toBeGreaterThan(9);
  });

  it('隔 2 px 的兩根橫條不會黏在一起；T 字接得上', () => {
    const two = centreLines(
      boxes(80, 40, [
        [10, 8, 60, 9],
        [10, 19, 60, 9],
      ]),
    );
    expect(two).toHaveLength(2);
    const tee = centreLines(
      boxes(80, 80, [
        [10, 10, 60, 9],
        [36, 10, 9, 60],
      ]),
    );
    expect(tee).toHaveLength(2);
    expect(groups(tee, 1.5)).toBe(1);
  });

  it('一個像素寬的線、空的點陣不會出錯', () => {
    expect(centreLines(bitmap(['....', '....', '....']))).toEqual([]);
    const line = centreLines(bitmap(['.......', '.#####.', '.......']));
    expect(line).toHaveLength(1);
  });

  it('筆畫很粗的字型：沿著字的邊走一圈', () => {
    const block = boxes(100, 100, [[20, 20, 60, 60]]);
    const lines = centreLines(rimOf(block, 6));
    expect(lines).toHaveLength(1);
    expect(lines[0].closed).toBe(true);
    /* 離邊約 3 px，不是走中間 */
    const xs = dense(lines[0]).map((p) => p[0]);
    expect(Math.min(...xs)).toBeGreaterThan(20);
    expect(Math.min(...xs)).toBeLessThan(25);
  });

  it('同樣的點陣每次結果一樣，輸入不會被改掉', () => {
    const { bmp } = CASES[3];
    const before = bmp.data.slice();
    expect(centreLines(bmp)).toEqual(centreLines(bmp));
    expect(bmp.data).toEqual(before);
  });
});

describe('霓虹：筆畫又粗又密的字', () => {
  const at = (font: keyof typeof glyphs.dense, ch: string, rim: boolean) => {
    const set = glyphs.dense[font] as Record<string, string>;
    return muddled(bendOf(unpack(set[ch]), glyphs.em, rim), rim);
  };

  it('Dela Gothic One 沿著邊走：筆畫少的字讀得出來，「銀」「劇」「麵」要換字型彎', () => {
    for (const ch of '夕日キネマ') expect(at('Dela Gothic One 400', ch, true), ch).toBe(false);
    for (const ch of '銀劇麵') expect(at('Dela Gothic One 400', ch, true), ch).toBe(true);
  });

  it('很粗的黑體走中心線：密的字削不出原來的樣子，換成粉圓體就可以', () => {
    for (const ch of '夕日') expect(at('Noto Sans TC 900', ch, false), ch).toBe(false);
    for (const ch of '銀麵') expect(at('Noto Sans TC 900', ch, false), ch).toBe(true);
    for (const ch of '銀劇麵') expect(at('Huninn 400', ch, false), ch).toBe(false);
  });
});
