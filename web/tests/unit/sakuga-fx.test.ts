/** 作畫特效：每一種都畫得出正常的數字、轉場真的蓋滿、抽候選、演出、存檔 */
import { describe, expect, it } from 'vitest';
import * as X from '@/core/sakugafx';
import type { Picture } from '@/core/sakugafx/renderer';
import { coverOrder } from '@/core/sakugafx/wipe';
import { sheetPlan } from '@/tools/sakuga-fx/draw';
import * as M from '@/tools/sakuga-fx/model';

const ASPECT = 16 / 9;
const numbers = (p: Picture): number[] =>
  p.layers.flatMap((l) =>
    'uniforms' in l ? Object.values(l.uniforms).flatMap((v) => v as number | number[]) : l.data,
  );
const amount = (p: Picture): number =>
  p.layers.reduce((n, l) => n + ('uniforms' in l ? 1 : l.data.length), 0);
const at = (r: X.Recipe, f: number) => X.compose(r, f, ASPECT);
/** 每一格都要是正常的數字，而且中途有東西 */
function check(r: X.Recipe, step = 3) {
  let most = 0;
  for (let f = 0; f < r.frames; f += step) {
    const p = at(r, f);
    if (!numbers(p).every(Number.isFinite))
      throw new Error(`${r.effect} 第 ${f} 格有不正常的數字：${JSON.stringify(r)}`);
    most = Math.max(most, amount(p));
  }
  expect(most).toBeGreaterThan(0);
}
const EXTREME: Partial<X.Look>[] = [
  Object.fromEntries(X.LOOK_KEYS.map((k) => [k, X.SIGNED.has(k) ? -1 : 0])),
  Object.fromEntries(X.LOOK_KEYS.map((k) => [k, 1])),
];

describe.each(X.KIND_IDS)('特效 %s', (id) => {
  const base = X.preset(id);
  it('固定的演法、極端的數值、倒著播、一次放好幾個都是正常的數字', () => {
    X.KINDS[id].variants.forEach((_, variant) => {
      check({ ...base, variant });
      for (const look of EXTREME) check({ ...base, variant, look: { ...base.look, ...look } }, 13);
    });
    for (const flow of X.FLOWS) check({ ...base, flow }, 9);
    check({ ...base, repeat: 5, impact: true });
  });
  it('自己組合：每一種來處、軌跡、結束都是正常的數字', () => {
    const n = Math.max(X.FORM_IDS.length, X.MOVE_IDS.length);
    for (let i = 0; i < n; i++)
      check(
        {
          ...base,
          variant: null,
          motion: {
            form: X.FORM_IDS[i % X.FORM_IDS.length]!,
            move: X.MOVE_IDS[(i * 3) % X.MOVE_IDS.length]!,
            end: X.END_IDS[i % X.END_IDS.length]!,
          },
        },
        11,
      );
  });
  it('同樣的設定畫出同樣的東西，換排法就不一樣', () => {
    const f = X.stillFrame(base);
    expect(at(base, f)).toEqual(at(base, f));
    expect(numbers(at({ ...base, seed: base.seed + 1 }, f))).not.toEqual(numbers(at(base, f)));
  });
});

describe('時間', () => {
  it('一張圖停幾格', () => {
    const r = { ...X.preset('boom'), frames: 40 };
    const shown = (step: number) =>
      new Set(Array.from({ length: 40 }, (_, f) => X.heldFrame(f, { ...r, step }))).size;
    expect([1, 2, 4].map(shown)).toEqual([40, 20, 10]);
    /* 先快後慢：開頭每格都換，結尾三格一張 */
    const auto = Array.from({ length: 40 }, (_, f) => X.heldFrame(f, r));
    expect(auto.slice(0, 5)).toEqual([0, 1, 2, 3, 4]);
    expect(new Set(auto.slice(-9)).size).toBeLessThanOrEqual(4);
    auto.forEach((held, f) => {
      expect(held).toBeLessThanOrEqual(f);
    });
  });
  it('整段的長度、循環、最長 10 秒', () => {
    const cel = (id: X.EffectId, o: Partial<X.Cel> = {}): X.Cel => ({
      ...{ recipe: X.preset(id), start: 0, x: 0, y: 0, scale: 1, laps: 1 },
      ...o,
    });
    expect(X.totalFrames([cel('boom')])).toBe(42);
    expect(X.totalFrames([cel('boom', { start: 10 }), cel('fire', { laps: 2 })])).toBe(52);
    expect(X.totalFrames([cel('fire', { laps: 99 })])).toBe(X.MAX_TOTAL);
    /* 超過的部分不畫 */
    expect(X.celsKey([cel('fire', { laps: 99 })], X.MAX_TOTAL)).toBe('-');
    expect(X.loops([cel('fire')])).toBe(true);
    expect(X.loops([cel('boom')])).toBe(false);
    expect(X.loops([cel('fire'), cel('smoke')])).toBe(false);
    /* 停著的那幾格不用重畫 */
    expect(X.celsKey([cel('smoke')], 38)).toBe(X.celsKey([cel('smoke')], 37));
  });
  it('衝擊格只閃一下', () => {
    const r = { ...X.preset('boom'), impact: true };
    const list = Array.from({ length: r.frames }, (_, f) => at(r, f).impact);
    expect(list.filter((v) => v === 1)).toHaveLength(2);
    expect(list.filter((v) => v === 2)).toHaveLength(2);
    expect(at({ ...X.preset('fire'), impact: true }, 1).impact).toBe(0);
  });
});

describe('場面轉換', () => {
  it.each(X.WIPE_IDS)('%s：不論停幾格、怎麼走，都有整個蓋住的格子', (id) => {
    for (const step of [0, 1, 2, 3, 4])
      for (const hold of [0, 1, 2])
        for (const frames of [X.MIN_FRAMES * 2, 32, X.MAX_FRAMES]) {
          const r = { ...X.preset(id), step, frames, wipe: { enter: 7, leave: 9, hold } };
          const c = X.coveredFrames(r);
          expect(c, `${step} ${hold} ${frames}`).not.toBeNull();
          expect(c![0]).toBeGreaterThan(0);
          expect(c![1]).toBeLessThan(frames - 1);
        }
    X.WAYS.forEach((_, i) => {
      check({ ...X.preset(id), wipe: { enter: i, leave: X.WAYS.length - 1 - i, hold: 0 } }, 5);
    });
  });
  it('手繪火焰：每一種來法與退法都不一樣；沒寫的用那一種的預設', () => {
    for (const id of X.FLAME_IDS) {
      const [enters, leaves] = X.pathCounts(id);
      const seen = new Set<string>();
      for (let enter = 0; enter < enters; enter++)
        for (let leave = 0; leave < leaves; leave++) {
          const p = at({ ...X.preset(id), wipe: { enter, leave, hold: 1 } }, 20);
          expect(numbers(p).every(Number.isFinite)).toBe(true);
          seen.add(JSON.stringify(p.layers));
        }
      expect(seen.size, id).toBe(enters * leaves);
      const d = M.normalize({ layers: [{ recipe: { effect: id, wipe: { leave: 99 } } }] });
      expect(d.layers[0]!.recipe.wipe).toEqual({
        enter: X.preset(id).wipe.enter,
        leave: leaves - 1,
        hold: 1,
      });
    }
  });
  it('蓋住的先後順序在 0～1 附近', () => {
    X.WAYS.forEach((_, way) => {
      for (const x of [-ASPECT, 0, ASPECT])
        for (const y of [-1, 0, 1]) {
          const o = coverOrder(way, x, y, ASPECT, 0, 0.3);
          expect(o).toBeGreaterThan(-0.05);
          expect(o).toBeLessThan(1.05);
        }
    });
  });
});

describe('抽候選', () => {
  const dice = M.fixedDice(5);
  it.each(M.DRAWS)('%s：給 8 個，都畫得出來', (draw) => {
    for (const wild of X.WILD)
      for (const id of ['boom', 'fire', 'slash'] as const) {
        const hand = M.deal(draw, X.preset(id), { wild, dice, recolor: true });
        expect(hand).toHaveLength(M.HAND);
        expect(new Set(hand.map((c) => c.id)).size).toBe(M.HAND);
        for (const c of hand)
          for (const cel of c.cels ?? [{ recipe: c.recipe! }]) check(cel.recipe, 17);
      }
  });
  it('這種特效的其他樣子：種類不變；配色沒有打開就不換', () => {
    const r = X.preset('water');
    for (const c of M.deal('more', r, { wild: 'bold', dice, recolor: false })) {
      expect(c.recipe!.effect).toBe('water');
      expect(c.recipe!.colors).toEqual(r.colors);
    }
  });
  it('場面轉換也能抽', () => {
    for (const draw of ['more', 'near', 'mix'] as const)
      for (const c of M.deal(draw, X.preset('wipe-ink'), { wild: 'normal', dice, recolor: false }))
        expect(X.isWipe(c.recipe!.effect)).toBe(true);
  });
  it('現成的演出：每一段最多 6 層，整理過也不變', () => {
    expect(M.SCENES).toHaveLength(12);
    for (const s of M.SCENES) {
      expect(s.cels.length).toBeLessThanOrEqual(M.MAX_LAYERS);
      const doc = { ...M.initialDoc(), layers: M.withIds(s.cels) };
      expect(M.normalize(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
      expect(M.posterFrame(s.cels)).toBeLessThan(X.totalFrames(s.cels));
    }
  });
});

describe('文件', () => {
  it('壞掉的資料整理成可以用的', () => {
    expect(M.normalize(null)).toEqual(M.initialDoc());
    const d = M.normalize({
      layers: [
        {
          recipe: { effect: 'ice', variant: 99, frames: 9999, colors: ['red'], look: { size: 9 } },
          x: 'a',
          laps: -3,
        },
        { recipe: { effect: 'wipe-fire', variant: null, wipe: { enter: 77 } } },
        ...Array(9).fill({}),
      ],
      width: 99999,
    });
    expect(d.layers).toHaveLength(M.MAX_LAYERS);
    expect(d.width).toBe(1920);
    const [ice, wipe] = d.layers;
    expect(ice).toMatchObject({ x: 0, laps: 1, recipe: { variant: 3, frames: X.MAX_FRAMES } });
    expect(ice!.recipe.look.size).toBe(1);
    expect(ice!.recipe.colors).toEqual(X.preset('ice').colors);
    expect(wipe!.recipe).toMatchObject({ variant: 0, wipe: { enter: X.WAYS.length - 1 } });
  });
  it('預覽上的框和圖層互相換算：位置、大小、方向', () => {
    const l = { ...M.initialDoc().layers[0]!, recipe: X.preset('beam') };
    for (const [w, h] of [
      [1280, 720],
      [600, 900],
    ] as const) {
      Object.assign(l, { x: 0.4, y: -0.3, scale: 1.5 });
      l.recipe.look.angle = 0.25;
      const box = M.boxOf(l, w, h);
      expect(box.cy).toBeGreaterThan(h / 2);
      expect(box.rotation).toBe(-45);
      M.placeLayer(l, box, w, h);
      expect(l).toMatchObject({ x: 0.4, y: -0.3, scale: 1.5 });
      expect(l.recipe.look.angle).toBe(0.25);
      /* 轉超過半圈會繞回來；大小夾在範圍裡 */
      M.placeLayer(l, { ...box, rotation: 270, width: h * 9 }, w, h);
      expect(l.recipe.look.angle).toBe(0.5);
      expect(l.scale).toBe(M.MAX_SCALE);
      M.placeLayer(l, { ...box, cx: w / 2, rotation: 0 }, w, h);
      expect(Object.is(l.x, 0) && Object.is(l.recipe.look.angle, 0)).toBe(true);
    }
  });
  it('加一層、複製在原來的上面；兩色放進每一層', () => {
    const d = M.initialDoc();
    const a = M.addLayer(d);
    const b = M.addLayer(d, d.layers[0]);
    expect(d.layers.map((l) => l.id)).toEqual([1, b, a]);
    expect(d.layers[1]!.recipe).toEqual(d.layers[0]!.recipe);
    expect(d.layers[1]!.recipe).not.toBe(d.layers[0]!.recipe);
    d.duo.on = true;
    expect(M.celsOf(d).every((c) => c.recipe.duo?.ink === d.duo.ink)).toBe(true);
    expect(M.titleOf(d.layers)).toBe('爆炸、閃光');
  });
  it('精靈圖的排法放得下每一格', () => {
    for (const [n, w, h] of [
      [1, 100, 100],
      [42, 1280, 720],
      [240, 720, 1280],
    ] as const) {
      const p = sheetPlan(n, w, h, 128);
      expect(p.columns * p.rows).toBeGreaterThanOrEqual(n);
      expect(p.columns * (p.rows - 1)).toBeLessThan(n);
      expect(p.tooBig).toBe(false);
    }
    expect(sheetPlan(240, 1280, 720, 1280).tooBig).toBe(true);
  });
});
