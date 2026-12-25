/** Y2K 裝飾素材（docs/refactor/specs/y2k-kit.md）：存檔、每種圖案、質感、自己調的形狀、版面、打包的內容 */
import { describe, expect, it } from 'vitest';
import type { GlyphOutline } from '@/core/fonts/outline';
import { cut, frameOf, joined, type Loops, offset, shared } from '@/core/path/clip';
import type { Shape } from '@/core/vector';
import {
  arranged,
  buildShape,
  FAMILIES,
  FAMILY_IDS,
  FINISH_IDS,
  finished,
  isPiece,
  isVector,
  lookFrom,
  PIECE_IDS,
  PLAIN,
  pieceName,
  pieceShape,
  piecesOf,
  REPEATS,
  type RepeatId,
  rollKnobs,
  SET_IDS,
  STYLES,
  setOf,
  spread,
  startKnobs,
} from '@/core/y2k';
import { allVector, docItems, docPicture, moving, sizeOf, words } from '@/tools/y2k-kit/art';
import { LAYOUT_DRAW } from '@/tools/y2k-kit/layouts';
import * as m from '@/tools/y2k-kit/model';
import { MANY_SIDE, motionClip, packPictures } from '@/tools/y2k-kit/output';

const doc = (o: Partial<m.Y2kDoc> = {}): m.Y2kDoc => ({ ...m.initialDoc(), ...o });
const keys = <K extends string>(o: Record<K, unknown>) => Object.keys(o) as K[];
/** 每個字都是一個方塊 */
const box: GlyphOutline = {
  advance: 1,
  rings: [
    [
      [0.1, -0.8],
      [0.9, -0.8],
      [0.9, 0],
      [0.1, 0],
    ],
  ],
};
const glyphs = new Map([...'千禧電波角色名字ABC123'].map((c) => [c, box] as const));
const more = { big: glyphs, small: glyphs };
const styled = (name: string, o: Partial<m.Y2kDoc> = {}) => {
  const d = doc(o);
  m.applyStyle(d, name);
  return d;
};
const area = (a: Loops) =>
  a.reduce(
    (sum, r) =>
      sum +
      r.reduce((s, p, i) => {
        const q = r[(i + 1) % r.length]!;
        return s + (p[0] * q[1] - q[0] * p[1]) / 2;
      }, 0),
    0,
  );
const sane = (a: Loops) =>
  a.length > 0 && a.every((r) => r.length > 2 && r.every((p) => p.every(Number.isFinite)));
const flat = (items: readonly Shape[]): Shape[] =>
  items.flatMap((s) => (s.type === 'group' ? [s, ...flat(s.items)] : [s]));

describe('形狀的運算', () => {
  const square: Loops = [
    [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
    ],
  ];
  const right: Loops = square.map((r) => r.map(([x, y]) => [x + 5, y] as const));
  it('合起來、扣掉、重疊的地方、往外推', () => {
    expect(Math.abs(area(joined(square, right)))).toBeCloseTo(150, 1);
    expect(Math.abs(area(cut(square, right)))).toBeCloseTo(50, 1);
    expect(Math.abs(area(shared(square, right)))).toBeCloseTo(50, 1);
    expect(Math.abs(area(offset(square, 1)))).toBeCloseTo(144, 0);
    expect(Math.abs(area(offset(square, -1)))).toBeCloseTo(64, 0);
    expect(offset(square, -6)).toEqual([]);
  });
});

describe('內容', () => {
  it('存了再讀回來一模一樣', () => {
    const d = JSON.parse(JSON.stringify(m.initialDoc()));
    expect(m.normalize(d)).toEqual(d);
  });
  it.each([null, 'x', -1, 1e9, Number.NaN, [], {}, { id: 3 }])('壞資料 %j 也能用', (bad) => {
    const first = m.initialDoc();
    for (const raw of [bad, Object.fromEntries(Object.keys(first).map((k) => [k, bad]))]) {
      const d = m.normalize(raw);
      expect(m.normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
      expect(Object.keys(d).sort()).toEqual(Object.keys(first).sort());
      const { width, height } = sizeOf(d);
      expect(Math.max(width, height)).toBe(d.side);
    }
    const inner = m.normalize({
      look: { finish: bad, line: bad, main: bad },
      arrange: { count: bad, repeat: bad },
      knobs: { spark: [bad, bad] },
    });
    expect(m.normalize(JSON.parse(JSON.stringify(inner)))).toEqual(inner);
    /* 金屬要在瀏覽器裡算 */
    inner.look.finish = 'solid';
    expect(docItems({ d: inner, k: 1, ...more }, LAYOUT_DRAW)).toHaveLength(1);
  });
  it('現成風格：套用後認得回來；外圍的邊留著，改了顏色就不是', () => {
    for (const name of m.STYLE_NAMES) {
      const d = doc();
      d.look = { ...d.look, border: 9, borderColor: '#123456' };
      m.applyStyle(d, name);
      expect(m.styleOf(d)).toBe(name);
      expect(d.look.border).toBe(9);
    }
    expect(m.styleOf(doc({ ink: '#123456' }))).toBe('');
    expect(new Set(m.STYLE_NAMES).size).toBe(18);
  });
  it('換版面：沒改過的文字與底換成新的範例，改過的留著', () => {
    const d = doc({ title: '自己的標題' });
    m.applyLayout(d, 'plate');
    expect(d).toMatchObject({ layout: 'plate', title: '自己的標題', number: '07', bg: 'dots' });
    d.bg = 'rays';
    m.applyLayout(d, 'frame');
    expect(d.bg).toBe('rays');
  });
  it('隨機：字與版面不動；內容都認得', () => {
    for (const o of [
      { mode: 'piece' },
      { mode: 'shape' },
      { mode: 'layout', title: '不要動' },
    ] as const) {
      const d = doc(o);
      const seen = new Set<string>();
      for (let i = 0; i < 40; i++) {
        m.shuffle(d);
        expect(d).toMatchObject(o);
        expect(m.normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
        seen.add(`${d.piece}${d.family}${d.knobs[d.family]}${d.look.main}`);
      }
      expect(seen.size).toBeGreaterThan(30);
    }
  });
});

describe('圖案與自己調的形狀', () => {
  it('208 種、15 類，id 與名字都不重複，長邊剛好 200、放在正中間', () => {
    expect(PIECE_IDS).toHaveLength(208);
    expect(SET_IDS).toHaveLength(15);
    expect(SET_IDS.flatMap(piecesOf)).toEqual([...PIECE_IDS]);
    expect(new Set(PIECE_IDS.map(pieceName)).size).toBe(208);
    for (const id of PIECE_IDS) {
      expect(piecesOf(setOf(id))).toContain(id);
      const a = pieceShape(id);
      expect(sane(a), id).toBe(true);
      const b = frameOf(a);
      expect(Math.max(b.w, b.h), id).toBeCloseTo(200, 1);
      expect(Math.abs(b.x + b.w / 2) + Math.abs(b.y + b.h / 2), id).toBeLessThan(0.1);
      expect(Math.abs(area(a)), id).toBeGreaterThan(300);
    }
    expect(isPiece('沒有這個')).toBe(false);
    expect(isPiece('toString')).toBe(false);
  });
  it('七種形狀：預設、兩端、隨機都畫得出來；同樣的種子畫出同樣的', () => {
    expect(FAMILY_IDS).toHaveLength(7);
    for (const id of FAMILY_IDS) {
      const { knobs, random } = FAMILIES[id];
      const start = startKnobs()[id];
      expect(sane(buildShape(id, start, 1)), id).toBe(true);
      for (const [i, k] of knobs.entries())
        for (const v of [k[1], k[2]]) {
          const at = start.map((s, j) => (j === i ? v : s));
          expect(sane(buildShape(id, at, 3)), `${id} ${k[0]} ${v}`).toBe(true);
        }
      for (let seed = 1; seed < 12; seed++) {
        const v = rollKnobs(id, seed);
        for (const [i, k] of knobs.entries()) {
          expect(v[i]).toBeGreaterThanOrEqual(k[1]);
          expect(v[i]).toBeLessThanOrEqual(k[2]);
        }
        expect(sane(buildShape(id, v, seed)), `${id} ${seed}`).toBe(true);
      }
      expect(buildShape(id, start, 5)).toEqual(buildShape(id, start, 5));
      if (random) expect(buildShape(id, start, 5)).not.toEqual(buildShape(id, start, 6));
    }
  });
  it('變形與排列：不動時是同一份；其他的都放得好', () => {
    const a = pieceShape('heart-plain');
    expect(arranged(a, PLAIN)).toBe(a);
    for (const repeat of keys(REPEATS) as RepeatId[])
      for (const more of [{}, { wide: 180, skew: 30, turn: 45, gap: -40, count: 9 }]) {
        const s = arranged(a, { ...PLAIN, repeat, ...more });
        expect(sane(s), repeat).toBe(true);
        const b = frameOf(s);
        expect(Math.max(b.w, b.h)).toBeCloseTo(200, 1);
      }
    const row = frameOf(arranged(a, { ...PLAIN, repeat: 'row', count: 6 }));
    expect(row.w / row.h).toBeGreaterThan(5);
  });
});

describe('質感', () => {
  it('向量的十種都畫得出來，沒有超出預留的邊', () => {
    const list = FINISH_IDS.filter(isVector);
    expect(list).toHaveLength(10);
    for (const finish of list)
      for (const id of ['spark-planet', 'globe-net', 'tribal-back'])
        for (const corner of ['round', 'sharp'] as const) {
          const look = { ...lookFrom(finish, '#112233', '#ff0066', '#00ffcc'), corner, border: 4 };
          const items = finished(pieceShape(id), look, { scale: 1 });
          expect(items.length, `${finish} ${id}`).toBeGreaterThan(1);
          const b = frameOf(pieceShape(id));
          const [l, t, r, u] = spread(look);
          const nums = items
            .filter((s) => s.type === 'path')
            .flatMap((s) => [
              ...(s.type === 'path' ? s.d : '').matchAll(/[ML](-?[\d.]+)[ ,](-?[\d.]+)/g),
            ]);
          for (const [, x, y] of nums) {
            expect(Number(x)).toBeGreaterThan(b.x - l - 1);
            expect(Number(x)).toBeLessThan(b.x + b.w + r + 1);
            expect(Number(y)).toBeGreaterThan(b.y - t - 1);
            expect(Number(y)).toBeLessThan(b.y + b.h + u + 1);
          }
        }
  });
  it('每種質感都有說明用到哪些設定；十八種風格用到每一種', () => {
    expect(Object.keys(m.USES).sort()).toEqual([...FINISH_IDS].sort());
    const used = new Set(STYLES.map(([, v]) => v.look.finish));
    expect(used.size).toBeGreaterThanOrEqual(12);
  });
});

describe('版面', () => {
  it('九種版面在不透明、透明、沒有字、每種底時都畫得出來', () => {
    expect(m.LAYOUT_IDS).toHaveLength(9);
    for (const layout of m.LAYOUT_IDS)
      for (const bg of keys(m.BACKS)) {
        const d = styled('酸性綠', { mode: 'layout' });
        m.applyLayout(d, layout);
        d.bg = bg;
        expect(docItems({ d, k: 1, ...more }, LAYOUT_DRAW).length).toBeGreaterThan(0);
        Object.assign(d, { title: '', sub: '', body: '', number: '', decoAmount: 0, art: 'shape' });
        expect(docItems({ d, k: 1, ...more }, LAYOUT_DRAW).length).toBeGreaterThan(0);
      }
  });
  it('字：太長會縮小，靠左靠右靠中，換行排成兩行', () => {
    const at = { x: 100, y: 50, size: 100, max: 1000 };
    const [mid, size] = words(glyphs, '千禧', at);
    expect(size).toBe(100);
    const b = frameOf(mid);
    expect(b.x + b.w / 2).toBeCloseTo(100, 0);
    expect(frameOf(words(glyphs, '千禧', { ...at, anchor: 'start' })[0]).x).toBeGreaterThan(100);
    const end = frameOf(words(glyphs, '千禧', { ...at, anchor: 'end' })[0]);
    expect(end.x + end.w).toBeLessThan(100);
    const [long, small] = words(glyphs, '千禧電波'.repeat(8), at);
    expect(small).toBeLessThan(40);
    expect(frameOf(long).w).toBeLessThanOrEqual(1000);
    const count = (title: string) =>
      docItems({ d: styled('酸性綠', { mode: 'layout', title }), k: 1, ...more }, LAYOUT_DRAW)
        .length;
    expect(count('千禧\n電波')).toBe(count('千禧電波') + 1);
  });
  it('無縫底紋：左邊超出去的，右邊補得回來', () => {
    const d = styled('酸性綠', { mode: 'layout', layout: 'pattern', bg: 'plain', decoAmount: 100 });
    const at = docItems({ d, k: 1, ...more }, LAYOUT_DRAW)
      .filter((s) => s.type === 'group')
      .map((s) => [s.x!, s.y!, s.scale! * 100] as const);
    const has = (x: number, y: number) => at.some(([a, b]) => a === x && b === y);
    for (const [x, y, r] of at) {
      if (x - r < 0) expect(has(x + 800, y)).toBe(true);
      if (x + r > 800) expect(has(x - 800, y)).toBe(true);
      if (y - r < 0) expect(has(x, y + 800)).toBe(true);
      if (y + r > 800) expect(has(x, y - 800)).toBe(true);
    }
  });
  it('向量的質感整張都是形狀，沒有點陣圖與文字；金屬要照倍率畫', () => {
    for (const layout of m.LAYOUT_IDS) {
      const d = styled('藍白印刷', { mode: 'layout' });
      m.applyLayout(d, layout);
      const made = docPicture(d, LAYOUT_DRAW, more);
      expect(made.finish).toBeUndefined();
      expect(flat(made.picture.items).some((s) => s.type === 'text' || s.type === 'image')).toBe(
        false,
      );
    }
    expect(allVector(doc())).toBe(false);
    expect(docPicture(doc(), LAYOUT_DRAW, more).finish).toBeDefined();
    /* 點綴是金屬時也算 */
    expect(allVector(styled('酸性綠', { mode: 'layout', decoFinish: 'chrome' }))).toBe(false);
    expect(allVector(styled('酸性綠', { mode: 'piece', decoFinish: 'chrome' }))).toBe(true);
  });
});

describe('會動的與打包', () => {
  it('頭尾接得起來，五種都會動', () => {
    for (const motion of keys(m.MOTIONS)) {
      const [a, b] = [moving(motion, 0, 0.3, 100), moving(motion, 1, 0.3, 100)];
      for (const k of keys(a)) {
        const gap = Math.abs(a[k] - b[k]);
        expect(k === 'turn' ? gap % 360 : gap, `${motion} ${k}`).toBeCloseTo(0, 6);
      }
      if (motion !== 'shine')
        expect(moving(motion, 0.4, 0, 100)).not.toEqual(moving(motion, 0, 0, 100));
    }
    const d = styled('酸性綠', { mode: 'layout', motion: 'shine' });
    const at = (t: number) => JSON.stringify(docItems({ d, k: 1, t, ...more }, LAYOUT_DRAW));
    expect(at(0.3)).not.toBe(at(0.6));
  });
  it('轉圈時的畫布放得下整個圖', () => {
    for (const piece of ['spark-thin', 'heart-plain', 'line-glint']) {
      const d = styled('酸性綠', { piece, motion: 'spin' });
      const { width, height } = motionClip(d, more);
      expect(width).toBe(height);
      const b = frameOf(pieceShape(piece));
      const far = Math.max(
        ...pieceShape(piece)
          .flat()
          .map(([x, y]) => Math.hypot(x, y)),
      );
      const group = docItems({ d, k: 1, t: 0, ...more }, LAYOUT_DRAW)[0]!;
      const scale = group.type === 'group' ? group.scale! : 0;
      expect(far * scale).toBeLessThanOrEqual(d.side / 2 + 1);
      expect(b.w).toBeGreaterThan(0);
    }
  });
  it('一整類、全部、每種質感、風格、版面', () => {
    const count = (pack: m.PackId, o: Partial<m.Y2kDoc> = {}) => {
      const list = packPictures(doc({ pack, ...o }), more);
      expect(new Set(list.map((p) => p.name)).size).toBe(list.length);
      return list;
    };
    expect(count('set')).toHaveLength(piecesOf('spark').length);
    const all = count('all', { side: 2000 });
    expect(all).toHaveLength(208);
    for (const p of all) expect(Math.max(p.picture.width, p.picture.height)).toBe(MANY_SIDE);
    expect(count('finishes')).toHaveLength(14);
    expect(count('styles')).toHaveLength(18);
    expect(count('layouts').map((p) => p.picture.width)).toEqual(
      m.LAYOUT_IDS.map((id) => m.LAYOUTS[id][1]),
    );
  });
  it('打包不會改到目前的內容', () => {
    const d = doc({ pack: 'layouts' });
    const before = JSON.stringify(d);
    packPictures(d, more);
    packPictures({ ...d, pack: 'styles' }, more);
    expect(JSON.stringify(d)).toBe(before);
  });
});
