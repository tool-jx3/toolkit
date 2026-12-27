/** 遊戲大招特效：目錄、名稱、演法、時間、循環的接縫、存檔 */
import { describe, expect, it } from 'vitest';
import { EFFECTS, effectOf, longerOf, readOptions, stagingOf } from '@/tools/game-vfx/catalog';
import { SHEET_COLUMNS, SHEET_ROWS } from '@/tools/game-vfx/gallery';
import { EFFECT_IDS } from '@/tools/game-vfx/loaders';
import { cutOf, initialDoc, normalize, wear, wholeOf } from '@/tools/game-vfx/model';
import { labelOf, OPTIONS, PARAMS } from '@/tools/game-vfx/params';
import { lengthOf } from '@/tools/game-vfx/plan';
import { canLoop, ELEMENTS, KINDS, loopCut, SWING, seamAt } from '@/tools/game-vfx/rules';

const docOf = (id: (typeof EFFECT_IDS)[number]) => {
  const d = initialDoc();
  wear(d, id);
  return d;
};

describe('目錄', () => {
  it('107 種都有名稱、說明、分類與演法，小圖放得下', () => {
    expect(EFFECTS).toHaveLength(107);
    expect(EFFECTS.map((e) => e.id)).toEqual(EFFECT_IDS);
    expect(new Set(EFFECTS.map((e) => e.name)).size).toBe(107);
    expect(SHEET_COLUMNS * SHEET_ROWS).toBeGreaterThanOrEqual(107);
    const kinds = new Set<string>(KINDS.map(([k]) => k));
    const elements = new Set<string>(ELEMENTS.map(([k]) => k));
    for (const e of EFFECTS) {
      expect(e.note, e.id).toMatch(/[一-鿿]/);
      expect(kinds.has(e.kind), e.id).toBe(true);
      expect(
        e.schools.every((s) => elements.has(s)),
        e.id,
      ).toBe(true);
      const s = stagingOf(e.id);
      expect(s.seconds, e.id).toBeGreaterThan(0);
      expect(Math.min(s.wide, s.tall), e.id).toBeGreaterThan(0);
      if (s.act === 'fly') expect(s.speed, e.id).toBeGreaterThan(0);
      if (s.act === 'fly' || s.act === 'beam') expect(s.reach, e.id).toBeGreaterThan(0);
      for (const k of s.longer ?? [])
        expect(
          e.params.some((p) => p.key === k),
          `${e.id} ${k}`,
        ).toBe(true);
    }
  });
  it('每個數值與選項都有中文名稱，沒有多的；預設值在範圍裡', () => {
    const keys = new Set(['size']);
    const options = new Set<string>();
    for (const e of EFFECTS)
      for (const p of e.params) {
        keys.add(p.key);
        if (p.type === 'pick') {
          for (const o of p.options) options.add(o);
          expect(p.options, `${e.id} ${p.key}`).toContain(p.value);
        }
        if (p.type === 'number' || p.type === 'whole') {
          expect(p.value, `${e.id} ${p.key}`).toBeGreaterThanOrEqual(p.min);
          expect(p.value, `${e.id} ${p.key}`).toBeLessThanOrEqual(p.max);
        }
      }
    expect([...keys].filter((k) => !PARAMS[k])).toEqual([]);
    expect(Object.keys(PARAMS).filter((k) => !keys.has(k))).toEqual([]);
    expect([...options].filter((o) => !OPTIONS[o])).toEqual([]);
    /* 同一種特效裡的名稱不重複 */
    for (const e of EFFECTS) {
      const labels = e.params.map((p) => labelOf(p.key).label);
      expect(new Set(labels).size, `${e.id}：${labels.join('、')}`).toBe(labels.length);
    }
  });
  it('讀進來的數值：夾在範圍裡、和預設一樣的不記、看不懂的丟掉', () => {
    const id = 'thousand-slashes';
    const p = effectOf(id).params.find((x) => x.key === 'duration')!;
    expect(readOptions(id, { duration: 99, color: 'red', nothing: 1 })).toEqual({ duration: 8 });
    expect(readOptions(id, { duration: p.value })).toEqual({});
    expect(readOptions('fierce-slash', { comboMode: 'single' })).toEqual({ comboMode: 'single' });
    expect(readOptions('fierce-slash', { comboMode: 'none' })).toEqual({});
  });
});

describe('時間', () => {
  it('維持多久、飛多遠會改變總長；「幾秒」的設定也會', () => {
    const field = docOf('healing-field');
    const before = wholeOf(field);
    field.plan.hold += 1.5;
    expect(wholeOf(field)).toBeCloseTo(before + 1.5);
    const ball = docOf('fireball');
    const flight = wholeOf(ball);
    ball.plan.reach += stagingOf('fireball').speed!;
    expect(wholeOf(ball)).toBeCloseTo(flight + 1);
    expect(longerOf('thousand-slashes', { duration: 4 })).toBeCloseTo(1.5);
    expect(longerOf('plasma-dart', { travelSpeed: 48 })).toBeLessThan(0);
  });
  it('只播中間一段', () => {
    const d = docOf('meteor-strike');
    d.from = 0.25;
    d.to = 0.75;
    const cut = cutOf(d);
    expect(cut.length).toBeCloseTo(wholeOf(d) / 2);
    expect(cut.from).toBeCloseTo(wholeOf(d) / 4);
  });
  it('循環：最後一刻疊上去的就是開頭那一刻，整段都在特效還在的時候', () => {
    let n = 0;
    for (const { id } of EFFECTS) {
      const s = stagingOf(id);
      if (!canLoop(s)) continue;
      n++;
      const cut = loopCut(s, docOf(id).plan);
      const start = seamAt(cut, 0);
      const end = seamAt(cut, cut.length - 1e-9);
      expect(start.under, id).toBeNull();
      expect(end.under!.at, id).toBeCloseTo(start.at);
      expect(end.under!.part, id).toBeCloseTo(1);
      const seam = seamAt(cut, cut.length - cut.fade + 1e-9);
      expect(seam.under!.part, id).toBeCloseTo(0);
      expect(seam.under!.at, id).toBeGreaterThanOrEqual(-1e-6);
      const until = s.act === 'once' ? s.steady![1] : lengthOf(s, cut.plan) - s.seconds;
      expect(end.at, id).toBeLessThanOrEqual(until + 1e-6);
      if (s.act === 'swing') expect((cut.length / SWING) % 1, id).toBeCloseTo(0);
    }
    expect(n).toBeGreaterThan(40);
  });
});

describe('存檔', () => {
  it('每一種存了再讀回來都一樣', () => {
    for (const { id } of EFFECTS) {
      const d = docOf(id);
      d.loop = canLoop(stagingOf(id));
      expect(normalize(JSON.parse(JSON.stringify(d))), id).toEqual(d);
    }
  });
  it('壞資料整理成可以用的；換特效時留住尺寸與背景', () => {
    expect(normalize({ effect: '沒有這種' })).toEqual(initialDoc());
    const d = normalize({
      effect: 'impact-frame',
      loop: true,
      speed: 99,
      from: 0.9,
      to: 0.1,
      camera: { zoom: 'x', pitch: 9 },
      back: '別的',
      backColor: 'blue',
      plan: { hold: -1 },
    });
    expect(d).toMatchObject({ loop: false, speed: 3, back: 'none', backColor: '#0b0e1c' });
    expect(d.camera).toMatchObject({ zoom: 1, pitch: 1.55 });
    expect(d.plan.hold).toBe(0.5);
    expect(d.to).toBeGreaterThan(d.from);
    d.width = 1280;
    d.back = 'color';
    d.tone.hue = 40;
    wear(d, 'black-hole');
    expect(d).toMatchObject({ width: 1280, back: 'color', effect: 'black-hole', options: {} });
    expect(d.tone.hue).toBe(0);
  });
});
