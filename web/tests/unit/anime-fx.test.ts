/** 動畫風特效：動作的頭尾、極端值、圖案的外圍、存檔 */
import { describe, expect, it } from 'vitest';
import {
  defaultPopFx,
  LOOPS,
  type Mark,
  outline,
  POP_GROUPS,
  POP_KINDS,
  POP_SECONDS,
  POP_SHAPES,
  type PopFx,
  popGroup,
  popMarks,
  popShapePath,
} from '@/core/popfx';
import { Goo } from '@/core/popfx/goo';
import { flatten } from '@/core/popfx/shapes';
import * as M from '@/tools/anime-fx/model';

const round = (marks: Mark[]) =>
  JSON.stringify(marks, (_, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 || 0 : v));
const finite = (v: unknown): boolean => {
  if (typeof v === 'number') return Number.isFinite(v);
  return !v || typeof v !== 'object' || Object.values(v).every(finite);
};
const VARIANTS: Partial<PopFx>[] = [
  {},
  { seed: 7, mix: true, amount: 3, spread: 2, size: 2.5, shape: null },
  { seed: 99, amount: 0.2, spread: 0.4, size: 0.4, scale: 0.2, angle: -130, x: 0.1, y: 0.9 },
];

describe.each(POP_KINDS)('動作 %s', (kind) => {
  it.each(VARIANTS)('頭尾接得起來或是空的，中間有東西 %#', (v) => {
    const fx = { ...defaultPopFx(kind, 640, 360), ...v };
    const first = popMarks(fx, 0);
    const last = popMarks(fx, fx.seconds);
    if (LOOPS.has(kind)) {
      expect(round(last)).toBe(round(first));
      /* 接縫前後的一瞬間不會跳：東西的數量差不多 */
      const near = popMarks(fx, fx.seconds - 1e-4).length;
      expect(Math.abs(near - first.length)).toBeLessThanOrEqual(2);
    } else {
      expect(first).toEqual([]);
      expect(last).toEqual([]);
    }
    expect(popMarks(fx, fx.seconds * 0.4).length).toBeGreaterThan(0);
  });
  it('每一格都是正常的數字；同樣的時間畫出同樣的東西', () => {
    /* 色塊一格有幾千個點，抽幾格看就好 */
    const frames = popGroup(kind) === 'shape' ? 60 : 15;
    /* 最後一個放在角落，大半在畫面外 */
    for (const v of [...VARIANTS, { x: 0, y: 1, scale: 0.2 }]) {
      const fx = { ...defaultPopFx(kind, 640, 360), ...v };
      for (let i = 0; i <= frames; i++) {
        const marks = popMarks(fx, (fx.seconds * i) / frames);
        expect(finite(marks)).toBe(true);
        for (const m of marks)
          if (m.type === 'shape') {
            expect(m.size).toBeGreaterThan(0);
            expect(m.hole).toBeGreaterThanOrEqual(0);
            expect(m.hole).toBeLessThan(1);
          }
      }
      expect(popMarks(fx, 1)).toEqual(popMarks(fx, 1));
    }
  });
  it('換排法就不一樣', () => {
    const fx = defaultPopFx(kind, 640, 360);
    /* 蓋滿畫面在中間那一刻是整片的，看還沒蓋滿的時候 */
    const at = fx.seconds * (kind === 'flood' ? 0.25 : 0.4);
    expect(round(popMarks({ ...fx, seed: 2 }, at))).not.toBe(round(popMarks(fx, at)));
  });
});

describe('色塊', () => {
  const VIEW = { x0: -2, y0: -2, x1: 2, y1: 2 };
  const area = (loops: readonly (readonly (readonly [number, number])[])[]) =>
    loops.reduce(
      (sum, l) =>
        sum +
        l.reduce((s, [x, y], i) => {
          const [a, b] = l[(i + 1) % l.length]!;
          return s + (x * b - a * y) / 2;
        }, 0),
      0,
    );
  const ball = (x: number, r: number) => ({ at: [[x, 0]] as [number, number][], r: [r] });
  const loops = (add: ReturnType<typeof ball>[], cut: ReturnType<typeof ball>[] = [], stick = 0) =>
    Goo.of({ add, cut, stick }, VIEW, 0.01)!.edges();
  it('圓的面積對；挖洞的方向相反；往裡縮會變小', () => {
    expect(Math.abs(area(loops([ball(0, 0.5)])))).toBeCloseTo(Math.PI / 4, 2);
    const ring = loops([ball(0, 0.5)], [ball(0, 0.3)]);
    expect(ring).toHaveLength(2);
    expect(Math.abs(area(ring))).toBeCloseTo(Math.PI * 0.16, 2);
    const inner = Goo.of({ add: [ball(0, 0.5)], stick: 0 }, VIEW, 0.01)!.edges(0.1);
    expect(Math.abs(area(inner))).toBeCloseTo(Math.PI * 0.16, 2);
  });
  it('靠近的會黏起來，沒有黏性就分開', () => {
    const two = [ball(-0.21, 0.2), ball(0.21, 0.2)];
    expect(loops(two)).toHaveLength(2);
    expect(loops(two, [], 0.2)).toHaveLength(1);
  });
  it('超出畫面的切齊，輪廓還是封閉的；沒有東西就是 null', () => {
    for (const l of loops([ball(2, 0.5)])) {
      expect(l.length).toBeGreaterThan(3);
      for (const [x] of l) expect(x).toBeLessThanOrEqual(2.02);
    }
    expect(Goo.of({ add: [ball(0, 0)], stick: 0.1 }, VIEW, 0.01)).toBeNull();
    expect(Goo.of({ add: [ball(9, 0.1)], stick: 0.1 }, VIEW, 0.01)).toBeNull();
  });
  it('蓋滿畫面：中間那一刻每個角落都蓋到', () => {
    for (const [w, h] of [
      [1280, 720],
      [720, 1280],
      [400, 400],
    ] as const)
      for (const amount of [0.2, 1, 3]) {
        const fx = { ...defaultPopFx('flood', w, h), amount };
        const mark = popMarks(fx, fx.seconds * 0.5).find((m) => m.type === 'goo');
        if (mark?.type !== 'goo') throw new Error('沒有色塊');
        expect(mark.loops).toHaveLength(1);
        const xs = mark.loops[0]!.map((p) => p[0]);
        const ys = mark.loops[0]!.map((p) => p[1]);
        expect(Math.min(...xs)).toBeLessThan(0);
        expect(Math.max(...xs)).toBeGreaterThan(w);
        expect(Math.min(...ys)).toBeLessThan(0);
        expect(Math.max(...ys)).toBeGreaterThan(h);
        expect(Math.abs(area(mark.loops))).toBeGreaterThan(w * h);
      }
  });
  it('分類剛好分完所有的動作', () => {
    expect(POP_GROUPS.flatMap((g) => [...g.kinds]).sort()).toEqual([...POP_KINDS].sort());
  });
  it('混入圖案：多了圖案；圖案類的不受影響', () => {
    const shapes = (kind: 'blast' | 'boil' | 'burst', mix: boolean) =>
      popMarks({ ...defaultPopFx(kind, 640, 360), mix }, 0.6).filter((m) => m.type === 'shape')
        .length;
    for (const kind of ['blast', 'boil'] as const) {
      expect(shapes(kind, false)).toBe(0);
      expect(shapes(kind, true)).toBeGreaterThan(4);
    }
    expect(shapes('burst', true)).toBe(shapes('burst', false));
  });
});

describe('圖案', () => {
  it.each(POP_SHAPES)('%s：畫在框裡，外圍的點平均排開', (id) => {
    const pts = flatten(popShapePath(id)).flat();
    expect(pts.length).toBeGreaterThan(3);
    for (const [x, y] of pts) {
      expect(Math.abs(x)).toBeLessThanOrEqual(54);
      expect(Math.abs(y)).toBeLessThanOrEqual(54);
    }
    const around = outline(id, 24);
    expect(around).toHaveLength(24);
    for (const [x, y] of around) expect(Math.hypot(x, y)).toBeLessThan(75);
  });
  it('圓弧轉成點之後還在圓上', () => {
    for (const [x, y] of flatten(popShapePath('dot')).flat())
      expect(Math.hypot(x, y)).toBeCloseTo(44, 1);
  });
  it('文字的外圍用圓形', () => {
    for (const [x, y] of outline(null, 12)) expect(Math.hypot(x, y)).toBeCloseTo(44, 0);
  });
});

describe('設定', () => {
  it('存了再讀回來一模一樣；情境也是', () => {
    for (const s of [null, ...M.SCENES]) {
      const d = M.initialDoc();
      if (s) M.applyScene(d, s);
      expect(M.normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
    }
  });
  it.each([null, 'x', [], { colors: 'x' }, { colors: [], kind: 3, tenths: 'x', x: 1e9 }])(
    '壞資料整理成可以用的 %#',
    (bad) => {
      const d = M.normalize(bad);
      expect(d.colors.length).toBeGreaterThan(0);
      expect(M.normalize(d)).toEqual(d);
      expect(finite(popMarks(M.fxOf(d), 0.5))).toBe(true);
    },
  );
  it('顏色最多五個', () => {
    expect(M.normalize({ colors: Array(9).fill('#123456') }).colors).toHaveLength(M.MAX_COLORS);
  });
  it('情境不動尺寸與位置，之前調的份量會回到原本的', () => {
    const d = { ...M.initialDoc(), width: 400, height: 300, x: 20, amount: 300, angle: 90 };
    M.applyScene(d, M.SCENES[0]!);
    expect(d).toMatchObject({ width: 400, height: 300, x: 20, amount: 100, angle: 0 });
  });
  it('換動作：長度沒改過才換成建議的', () => {
    const d = M.initialDoc();
    M.setKind(d, 'rise');
    expect(d.tenths).toBe(POP_SECONDS.rise * 10);
    d.tenths = 33;
    M.setKind(d, 'crack');
    expect(d.tenths).toBe(33);
  });
  it('換種類：跳到那一類的第一種，已經在那一類就不動', () => {
    const d = M.initialDoc();
    M.setGroup(d, 'liquid');
    expect(d.kind).toBe('splash');
    M.setKind(d, 'boil');
    M.setGroup(d, 'liquid');
    expect(d.kind).toBe('boil');
    expect(M.usesMark(d)).toBe(false);
    expect(M.usesMark({ ...d, mix: true })).toBe(true);
  });
  it('影子與光暈：關掉是 null，濃度變成顏色的透明度', () => {
    const d = M.initialDoc();
    expect(M.lookOf(d)).toMatchObject({ shadow: null, glow: null });
    d.shadow = true;
    d.shadowColor = '#102030';
    d.shadowAlpha = 100;
    expect(M.lookOf(d).shadow).toBe('#102030ff');
    d.shadowAlpha = 5;
    expect(M.lookOf(d).shadow).toBe('#1020300d');
  });
  it('抽格：同一格停住，換格的時間對', () => {
    expect(M.stepped(0.33, '0')).toBe(0.33);
    expect(M.stepped(0.12, '8')).toBe(0);
    expect(M.stepped(0.125, '8')).toBe(0.125);
    expect(M.stepped(1 / 12, '12')).toBeCloseTo(1 / 12);
  });
});
