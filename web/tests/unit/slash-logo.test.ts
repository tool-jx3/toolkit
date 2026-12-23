/** 斜切標題 Logo（docs/refactor/specs/slash-logo.md）：存檔、改標題、外框的加工、切開之後加起來還是原來的字 */
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type GlyphOutline, loadOutlines } from '@/core/fonts/outline';
import {
  type Area,
  areaBox,
  areaFromRings,
  areaPath,
  cornerArea,
  facetArea,
  splitArea,
  stretchArea,
} from '@/core/path/rings';
import type { Shape } from '@/core/vector';
import { buildLogo, colorAt, type Logo, logoPicture } from '@/tools/slash-logo/build';
import * as m from '@/tools/slash-logo/model';
import { logoClip, poseAt } from '@/tools/slash-logo/motion';

const rect = (x0: number, y0: number, x1: number, y1: number) =>
  [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ] as const;
const flip = <T>(r: readonly T[]) => [...r].reverse();
/** 三橫一直（王）、方框（口）、一橫 */
const WANG = [
  rect(0.1, -0.8, 0.9, -0.7),
  rect(0.15, -0.45, 0.85, -0.35),
  rect(0.05, -0.05, 0.95, 0.05),
  rect(0.45, -0.8, 0.55, 0.05),
];
const BOX = [rect(0.1, -0.7, 0.9, 0), flip(rect(0.2, -0.6, 0.8, -0.1))];
const round = (n: number, r: number) =>
  Array.from({ length: n }, (_, i): [number, number] => [
    0.5 + r * Math.cos((i / n) * Math.PI * 2),
    -0.4 + r * Math.sin((i / n) * Math.PI * 2),
  ]);
const glyphs = new Map<string, GlyphOutline>([
  ['王', { rings: WANG, advance: 1 }],
  ['口', { rings: BOX, advance: 1 }],
  ['の', { rings: [round(40, 0.4), flip(round(40, 0.3))], advance: 1 }],
  ['！', { rings: [rect(0.45, -0.8, 0.55, -0.2), rect(0.45, -0.1, 0.55, 0)], advance: 1 }],
  ...[...'ABC'].map((c): [string, GlyphOutline] => [c, { rings: BOX, advance: 0.8 }]),
]);
const doc = (o: Partial<m.LogoDoc> = {}): m.LogoDoc => ({
  ...m.initialDoc(),
  title: '王口の！',
  subLeft: 'AB',
  subRight: 'C',
  ...o,
});
const build = (o: Partial<m.LogoDoc> = {}): Logo => buildLogo(doc(o), glyphs);
/** 路徑圍起來的面積 */
const sizeOf = (d: string): number =>
  Math.abs(
    d
      .split('M')
      .filter(Boolean)
      .reduce((sum, ring) => {
        const p = ring
          .replace('Z', '')
          .split('L')
          .map((v) => v.split(' ').map(Number));
        return (
          sum +
          p.reduce((s, [x, y], i) => {
            const [a, b] = p[(i + 1) % p.length]!;
            return s + (x! * b! - a! * y!) / 2;
          }, 0)
        );
      }, 0),
  );
const area = (a: Area) =>
  sizeOf(areaPath(a.map((p) => p.map((r) => r.map(([x, y]) => [x * 1000, y * 1000] as const)))));

describe('外框的加工', () => {
  it('重疊的筆畫合成一塊，方向相反的是洞', () => {
    const wang = areaFromRings(WANG);
    expect(wang).toHaveLength(1);
    expect(area(wang)).toBeCloseTo((0.08 + 0.07 + 0.09 + 0.085 - 0.03) * 1e6, -3);
    expect(areaFromRings(BOX)[0]).toHaveLength(2);
    expect(area(areaFromRings(BOX))).toBeCloseTo((0.56 - 0.3) * 1e6, -3);
    expect(areaFromRings([])).toEqual([]);
  });
  it('切開的兩份加起來是原來的大小；切不到時整個留在外面', () => {
    const wang = areaFromRings(WANG);
    const cut = splitArea(wang, [
      [
        [
          [-5, -0.5],
          [5, -0.3],
          [5, 5],
          [-5, 5],
        ],
      ],
    ]);
    expect(area(cut.inside)).toBeGreaterThan(0);
    expect(area(cut.inside) + area(cut.outside)).toBeCloseTo(area(wang), -3);
    expect(splitArea(wang, [])).toEqual({ inside: [], outside: wang });
  });
  it('拉長：橫筆變長、直筆不變粗；沒有橫筆的那一邊不動', () => {
    const wang = areaFromRings(WANG);
    const long = stretchArea(wang, 'right', 0.5)!;
    expect(areaBox(long)!.x1).toBeCloseTo(1.45, 3);
    expect(areaBox(long)!.x0).toBeCloseTo(0.05, 3);
    /* 多出來的只有切到的橫筆，每一筆 0.5 × 0.1；直筆不會跟著變粗（那樣會多 0.4 以上） */
    expect(area(long) - area(wang)).toBeLessThanOrEqual(0.151 * 1e6);
    /* 方框：整個變寬，兩邊的直筆一樣粗 */
    const box = areaFromRings(BOX);
    expect(area(stretchArea(box, 'left', 0.5)!) - area(box)).toBeCloseTo(0.1 * 1e6, -3);
    /* 驚嘆號只有直筆 */
    const bang = areaFromRings(glyphs.get('！')!.rings);
    expect(stretchArea(bang, 'right', 0.5)).toBeNull();
    expect(stretchArea(bang, 'up', 0.5)).not.toBeNull();
  });
  it('稜角：圓變成幾刀直線，大小差不多；修角只動角', () => {
    const ring = areaFromRings(glyphs.get('の')!.rings);
    const cut = facetArea(ring, 0.03);
    expect(cut[0]![0]!.length).toBeLessThan(ring[0]![0]!.length / 2);
    expect(cut[0]![0]!.length).toBeGreaterThan(4);
    expect(facetArea(ring, 0)).toBe(ring);
    const box = areaFromRings(BOX);
    expect(cornerArea(box, 0.05, 'chamfer')[0]![0]).toHaveLength(8);
    expect(cornerArea(box, 0.05, 'round')[0]![0]!.length).toBeGreaterThan(20);
    expect(area(cornerArea(box, 0.05, 'round'))).toBeLessThan(area(box) * 1.02);
    expect(areaBox(cornerArea(box, 9, 'round'))).toEqual(
      expect.objectContaining({ x0: expect.closeTo(0.1, 1), x1: expect.closeTo(0.9, 1) }),
    );
  });
});

describe('字型檔 → 外框', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('讀得出形狀；字型沒有的字往備用的找，都沒有就列出來', async () => {
    const file = readFileSync('src/core/fonts/files/bulkhead/TKBulkhead.ttf');
    const asked: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => {
      asked.push(decodeURIComponent(url));
      return url.includes('css2')
        ? new Response('@font-face{src:url(https://fonts.example/a.ttf)}')
        : new Response(new Uint8Array(file));
    });
    const font = { source: 'google', family: 'Orbitron', weight: 700 } as const;
    const book = await loadOutlines(font, 'O A龘 O');
    expect([...book.glyphs.keys()].sort()).toEqual(['A', 'O']);
    expect(book.missing).toBe('龘');
    expect(book.failed).toBe(false);
    const o = areaFromRings(book.glyphs.get('O')!.rings);
    expect(o[0]).toHaveLength(2);
    const box = areaBox(o)!;
    expect(box.y0).toBeLessThan(-0.4);
    expect(box.y1).toBeLessThan(0.1);
    /* 讀過的字不再下載 */
    const before = asked.length;
    await loadOutlines(font, 'OA');
    expect(asked).toHaveLength(before);
  });
  it('離線時說得出來，不會丟錯', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('offline');
    });
    const book = await loadOutlines({ source: 'google', family: 'Teko', weight: 700 }, '離線');
    expect(book).toMatchObject({ failed: true, missing: '離線' });
  });
});

describe('內容', () => {
  it('存了再讀回來一模一樣', () => {
    const d = JSON.parse(JSON.stringify(m.initialDoc()));
    expect(m.normalize({ ...d, chars: [] })).toEqual({ ...d, chars: [...d.title].map(() => null) });
    const twice = m.normalize(d);
    expect(m.normalize(JSON.parse(JSON.stringify(twice)))).toEqual(twice);
  });
  it.each([null, 'x', -1, 1e9, Number.NaN, [], {}, [{ size: 'x' }]])('壞資料 %j 也能用', (bad) => {
    const first = m.initialDoc();
    for (const raw of [bad, Object.fromEntries(Object.keys(first).map((k) => [k, bad]))]) {
      const d = m.normalize(raw);
      expect(m.normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
      expect(Object.keys(d).sort()).toEqual(Object.keys(first).sort());
      expect(() => buildLogo(d, glyphs)).not.toThrow();
    }
  });
  it('範本：名字不重複、認得回來、套用時標題與單字的調整不動', () => {
    expect(new Set(m.PRESETS.map((p) => p.name)).size).toBe(m.PRESETS.length);
    for (const p of m.PRESETS) {
      const d = doc();
      m.editChar(d, 1, (c) => {
        c.size = 150;
      });
      m.applyPreset(d, p.id);
      expect(m.presetOf(d)).toBe(p.id);
      expect(m.normalize(d)).toEqual(d);
      expect(d.title).toBe('王口の！');
      expect(d.chars[1]?.size).toBe(150);
    }
    expect(m.presetOf(doc({ skew: 3 }))).toBeUndefined();
  });
  it('改標題：前後沒變的字保留調整', () => {
    const d = doc();
    m.editChar(d, 0, (c) => {
      c.dy = 10;
    });
    m.editChar(d, 3, (c) => {
      c.cut = 'whole';
    });
    m.retitle(d, '王口之口！');
    expect(d.chars.map((c) => c?.dy ?? null)).toEqual([10, null, null, null, 0]);
    expect(d.chars[4]?.cut).toBe('whole');
    m.retitle(d, '王');
    expect(d.chars).toHaveLength(1);
    m.retitle(d, '');
    expect(d.chars).toEqual([]);
    /* 最多三行、30 個字 */
    expect(m.cleanTitle('一\n二\n三\n四')).toBe('一\n二\n三');
    expect([...m.cleanTitle('字'.repeat(80))]).toHaveLength(m.TITLE_MAX);
  });
  it('單字改回原樣就不留紀錄；不存在的字不理', () => {
    const d = doc();
    m.editChar(d, 2, (c) => {
      c.left = 40;
    });
    expect(d.chars[2]).not.toBeNull();
    m.editChar(d, 2, (c) => {
      c.left = 0;
    });
    expect(d.chars.every((c) => c === null)).toBe(true);
    m.editChar(d, 99, (c) => {
      c.left = 9;
    });
    expect(d.chars).toHaveLength(4);
  });
  it('換一種：標題、字型、副標不動，結果是整理過的樣子', () => {
    let n = 0;
    const d = doc();
    m.shuffle(d, () => (n = (n + 0.37) % 1));
    expect(d.title).toBe('王口の！');
    expect(d.font).toEqual(m.initialDoc().font);
    expect(m.normalize(d)).toEqual({ ...d, chars: [null, null, null, null] });
  });
});

describe('切與排', () => {
  it.each(m.CUTS)('%s：字色加彩色剛好是原來的字', (cut) => {
    const logo = build({ cut });
    expect(logo.pieces).toHaveLength(4);
    let colored = 0;
    for (const p of logo.pieces) {
      const [w, i, c] = [p.whole, p.ink, p.color].map(sizeOf) as [number, number, number];
      expect(i + c).toBeGreaterThan(w * 0.99);
      /* 字色有一點點墊在彩色下面 */
      expect(i + c).toBeLessThan(w * 1.03);
      if (c > 1) colored++;
    }
    if (cut === 'none') expect(colored).toBe(0);
    else if (cut === 'first') expect(colored).toBe(1);
    else expect(colored).toBeGreaterThan(1);
  });
  it('切口的縫讓兩份分開', () => {
    const sum = (seam: number) =>
      build({ seam, cut: 'line' }).pieces.reduce((a, p) => a + sizeOf(p.ink) + sizeOf(p.color), 0);
    expect(sum(40)).toBeLessThan(sum(0) * 0.99);
  });
  it('整個字都在圖裡；直排、多行、外框、影子也是', () => {
    for (const o of [
      {},
      { vertical: true },
      { title: '王口\n王王の' },
      { title: '王口\n王王の', vertical: true },
      { edge: 100, shadow: 100, decor: 'sides' as const },
      { subAbove: true, subSlant: true },
    ]) {
      const logo = build(o);
      for (const { box: b } of logo.pieces) {
        expect(b.x0).toBeGreaterThan(20);
        expect(b.y0).toBeGreaterThan(20);
        expect(b.x1).toBeLessThan(logo.width - 20);
        expect(b.y1).toBeLessThan(logo.height - 20);
      }
      const s = logo.sub!.box;
      expect(s.x0).toBeGreaterThan(20);
      expect(s.x1).toBeLessThan(logo.width - 20);
      expect(s.y1).toBeLessThan(logo.height - 20);
    }
  });
  it('直排由上往下、第二行在左邊；橫排由左往右', () => {
    const v = build({ title: '王口\n口', vertical: true, skew: 0 }).pieces.map((p) => p.box);
    expect(v[1]!.y0).toBeGreaterThan(v[0]!.y1);
    expect(v[2]!.x1).toBeLessThan(v[0]!.x0);
    const h = build({ title: '王口\n口' }).pieces.map((p) => p.box);
    expect(h[1]!.x0).toBeGreaterThan(h[0]!.x0);
    expect(h[2]!.y0).toBeGreaterThan(h[0]!.y0);
  });
  it('單獨一個字的切法與顏色；別的字不變', () => {
    const plain = build();
    const d = doc();
    m.editChar(d, 3, (c) => {
      c.cut = 'whole';
      c.color = '#123456';
    });
    const logo = buildLogo(d, glyphs);
    expect(logo.pieces[3]).toMatchObject({ ink: '', paint: '#123456' });
    expect(logo.pieces.slice(0, 3)).toEqual(plain.pieces.slice(0, 3));
  });
  it('還沒載入的字、空的標題都不會壞', () => {
    expect(buildLogo(doc(), new Map()).pieces).toEqual([]);
    expect(build({ title: '', subLeft: '', subRight: '', icon: 'none' }).sub).toBeNull();
  });
  it('漸層照位置取色', () => {
    expect(colorAt(['#000000', '#ffffff'], 0.5)).toBe('#808080');
    expect(colorAt(['#102030'], 0.7)).toBe('#102030');
    const each = build({ paint: 'each', colors: ['#000000', '#ffffff'] }).pieces.map(
      (p) => p.paint!,
    );
    expect([...each].sort()).toEqual(each);
    expect(new Set(each).size).toBe(4);
  });
});

describe('畫與動', () => {
  const texts = (items: readonly Shape[]): number =>
    items.reduce(
      (n, s) => n + (s.type === 'text' ? 1 : s.type === 'group' ? texts(s.items) : 0),
      0,
    );
  it('圖上沒有文字圖元：SVG 不用字型', () => {
    for (const p of m.PRESETS) {
      const d = m.normalize({ ...doc(), ...p.look });
      expect(texts(logoPicture(d, buildLogo(d, glyphs)).items)).toBe(0);
    }
  });
  it.each(m.MOTIONS)('%s：一開始看不到完整的字，最後一格和靜止的圖一樣', (motion) => {
    const d = doc({ motion });
    const logo = buildLogo(d, glyphs);
    const clip = logoClip(d, logo);
    expect(clip.frame(clip.duration)).toEqual(logoPicture(d, logo));
    expect(clip.frame(0)).not.toEqual(logoPicture(d, logo));
    for (const q of [0, 0.1, 0.3, 0.5, 0.7, 0.99])
      expect(JSON.stringify(logoPicture(d, logo, poseAt(d, logo, q)))).not.toMatch(/NaN|null,null/);
  });
});
