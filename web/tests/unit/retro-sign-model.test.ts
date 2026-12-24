/** 懷舊招牌產生器：設定的整理、燈的編號、閃爍的節奏、排字、透視、圖案與範本。 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { GlyphMetrics } from '@/core/typeset';
import { CALM_GAP, type Dip, flickerPlan, levelAt, MIN_GAP } from '@/tools/retro-sign/flicker';
import { ICON_IDS, ICONS, pathLines } from '@/tools/retro-sign/icons';
import { carryLamps, flickers, lampItems, lampKeeper, liveLamps } from '@/tools/retro-sign/lamps';
import {
  type Doc,
  glows,
  isVertical,
  KINDS,
  newDoc,
  normalizeDoc,
  tidyNotes,
  WALLS,
  wearsOf,
} from '@/tools/retro-sign/model';
import { SAMPLES } from '@/tools/retro-sign/samples';
import {
  circuitsOf,
  planScene,
  turnAt,
  turnBack,
  turnScale,
  turnX,
  wearAt,
} from '@/tools/retro-sign/scene';
import { flickerIds, motionLevels } from '@/tools/retro-sign/session';
import {
  fitText,
  type Letters,
  layRows,
  setMeasure,
  splitRows,
  typedRows,
} from '@/tools/retro-sign/text';

const with_ = (p: Partial<Doc>): Doc => ({ ...newDoc(), ...p });

describe('設定', () => {
  it('整理過的再整理一次不變；範本都是整理好的', () => {
    const d = newDoc();
    expect(normalizeDoc(d)).toEqual(d);
    expect(normalizeDoc({})).toEqual(d);
    /* 連欄位的順序都要一樣：store 用 JSON 比，不一樣就當成改過，第一次造訪會跳過範本畫面 */
    expect(JSON.stringify(normalizeDoc(d))).toBe(JSON.stringify(d));
    for (const s of SAMPLES) expect(normalizeDoc(s.doc)).toEqual(s.doc);
  });

  it('缺的補預設值、看不懂的換掉、超出範圍的收回來', () => {
    const d = normalizeDoc({
      kind: 'balloon',
      name: '一'.repeat(99),
      notes: 'a\nb\nc\nd',
      icon: 'rocket',
      age: 400,
      seed: -3,
      angle: 99,
      without: ['rust', 'mould'],
      lamps: { 0: 'dead', 1: 'on', x: 'dead', 2: 'flicker' },
      looks: { neon: { back: 'frame', colors: { ink: '#ABCDEF', trim: 'red' } } },
      motion: { seconds: 5 },
    });
    const n = newDoc();
    expect(d.kind).toBe(n.kind);
    expect(Array.from(d.name)).toHaveLength(40);
    expect(d.notes).toBe('a\nb\nc');
    expect(d.icon).toBe(n.icon);
    expect([d.age, d.seed, d.angle]).toEqual([100, 0, 30]);
    expect(d.without).toEqual(['rust']);
    expect(d.lamps).toEqual({ 0: 'dead', 2: 'flicker' });
    expect(d.looks.neon.back).toBe('frame');
    expect(d.looks.neon.colors.ink).toBe('#abcdef');
    expect(d.looks.neon.colors.trim).toBe(n.looks.neon.colors.trim);
    expect(d.motion.seconds).toBe(n.motion.seconds);
  });

  it('店名的寫法：以前存的檔案照字型；霓虹沒有「中間挖線」；粗細與寬度收在範圍裡', () => {
    const d = normalizeDoc({
      looks: {
        enamel: { lettering: 'inline', bold: 300, wide: 10 },
        neon: { lettering: 'inline' },
        wood: { lettering: 'comic' },
      },
    });
    expect(d.looks.enamel).toMatchObject({ lettering: 'inline', bold: 100, wide: 70 });
    expect(d.looks.neon.lettering).toBe('bold');
    expect(d.looks.wood).toMatchObject({ lettering: 'font', bold: 50, wide: 100 });
  });

  it('小字最多三行、每行最多 32 字', () => {
    expect(tidyNotes(`${'長'.repeat(40)}\n二\n三\n四`)).toBe(`${'長'.repeat(32)}\n二\n三`);
  });

  it('直書與橫書：能選的照設定，其他的固定', () => {
    const d = newDoc();
    d.looks.enamel.vertical = true;
    expect(isVertical({ ...d, kind: 'enamel' })).toBe(true);
    expect(isVertical({ ...d, kind: 'side' })).toBe(true);
    expect(isVertical({ ...d, kind: 'lantern' })).toBe(true);
    d.looks.noren.vertical = true;
    expect(isVertical({ ...d, kind: 'noren' })).toBe(false);
    expect(isVertical({ ...d, kind: 'awning' })).toBe(false);
  });

  it('舊的程度：0 沒有任何痕跡，越大越重；關掉的、這種招牌沒有的是 0', () => {
    for (const kind of KINDS) {
      const d = with_({ kind });
      for (const w of wearsOf(d)) {
        expect(wearAt({ ...d, age: 0 }, w)).toBe(0);
        expect(wearAt({ ...d, age: 100 }, w)).toBe(1);
        expect(wearAt({ ...d, age: 80 }, w)).toBeGreaterThan(wearAt({ ...d, age: 60 }, w));
        expect(wearAt({ ...d, age: 100, without: [w] }, w)).toBe(0);
      }
    }
    expect(wearAt(with_({ kind: 'wood', age: 100 }), 'rust')).toBe(0);
    /* 側掛的燈箱面會發黃，鐵板面會掉漆 */
    const side = with_({ kind: 'side', age: 100 });
    expect(wearAt(side, 'yellow')).toBe(1);
    side.looks.side.face = 'plate';
    expect(wearAt(side, 'yellow')).toBe(0);
    expect(wearAt(side, 'chip')).toBe(1);
  });
});

describe('燈', () => {
  it('每個看得見的字一盞，圖案接在後面；不會發光的沒有', () => {
    const d = with_({ kind: 'neon', name: '月 光\n堂', icon: 'moon', sub: '酒' });
    expect(lampItems(d).map((l) => l.name)).toEqual(['月', '光', '堂', '圖案', '副標與外框']);
    expect(lampItems({ ...d, kind: 'lightbox' }).map((l) => l.id)).toEqual([0, 1, 2, 3]);
    expect(lampItems({ ...d, kind: 'enamel' })).toEqual([]);
    expect(lampItems({ ...d, kind: 'lantern' }).map((l) => l.name)).toEqual(['整個燈籠']);
    d.looks.lantern.each = true;
    expect(lampItems({ ...d, kind: 'lantern' })).toHaveLength(4);
    d.looks.side.face = 'plate';
    expect(glows({ ...d, kind: 'side' })).toBe(false);
  });

  it('改店名：相同的開頭與結尾燈跟著字走，中間照位置；圖案與外框的燈跟著移', () => {
    /* 前面加字：不亮的還是「星」 */
    expect(carryLamps('星屑酒場', { 0: 'dead', 4: 'flicker' }, '大星屑酒場')).toEqual({
      1: 'dead',
      5: 'flicker',
    });
    /* 後面加字、去掉字 */
    expect(carryLamps('月光', { 1: 'dead', 2: 'flicker', 3: 'dead' }, '月光食堂')).toEqual({
      1: 'dead',
      4: 'flicker',
      5: 'dead',
    });
    expect(carryLamps('月光食堂', { 1: 'dead', 3: 'flicker', 4: 'dead' }, '月光堂')).toEqual({
      1: 'dead',
      2: 'flicker',
      3: 'dead',
    });
    /* 中間換掉：照位置；多出來的不要 */
    expect(carryLamps('大眾酒場', { 1: 'dead' }, '大人酒場')).toEqual({ 1: 'dead' });
    expect(carryLamps('甲乙丙丁', { 1: 'dead', 2: 'flicker' }, '甲丁')).toEqual({});
    /* 整個不一樣 */
    expect(carryLamps('甲乙', { 0: 'dead', 1: 'flicker' }, '月')).toEqual({ 0: 'dead' });
    /* 空白、換行不算字 */
    expect(carryLamps('月 光', { 1: 'dead' }, '月\n大光')).toEqual({ 2: 'dead' });
  });

  it('編輯店名：每次都從開始編輯時的店名與燈重算', () => {
    const d = with_({ kind: 'neon', name: '星屑酒場', icon: 'none', lamps: { 0: 'dead' } });
    const k = lampKeeper();
    k.begin(d);
    /* 清空後重打（中文輸入法組字中的字母也會進來） */
    for (const name of ['星屑酒', '', 'y', 'yu', '月', '月光', '月光jiu', '月光酒場'])
      k.rename(d, name);
    expect(d).toMatchObject({ name: '月光酒場', lamps: { 0: 'dead' } });
    k.rename(d, '');
    expect(d.lamps).toEqual({});
    k.rename(d, '大星屑酒場');
    expect(d.lamps).toEqual({ 1: 'dead' });
    /* 離開再編輯：以那時的狀態為準 */
    k.begin(d);
    k.rename(d, '大酒場');
    expect(d.lamps).toEqual({});
    k.rename(d, '大星屑酒場');
    expect(d.lamps).toEqual({ 1: 'dead' });
    /* 中途在別的地方改了燈：從那時候重新開始 */
    d.lamps = { 4: 'flicker' };
    k.rename(d, '新大星屑酒場');
    expect(d.lamps).toEqual({ 5: 'flicker' });
  });

  it('整個店名在一個燈籠上：改店名時燈還是那一盞', () => {
    const d = with_({ kind: 'lantern', name: '關東煮', lamps: { 0: 'flicker' } });
    const k = lampKeeper();
    k.begin(d);
    k.rename(d, '正宗關東煮');
    expect(d.lamps).toEqual({ 0: 'flicker' });
  });

  it('白天、或壞的那盞已經不存在時，不算在閃', () => {
    const d = with_({ kind: 'lightbox', name: '月光', icon: 'none', lamps: { 1: 'flicker' } });
    expect(flickers({ ...d, time: 'night' })).toBe(true);
    expect(flickers({ ...d, time: 'day' })).toBe(false);
    expect(flickers({ ...d, time: 'night', name: '月' })).toBe(false);
    expect(liveLamps({ ...d, name: '月' })).toEqual({});
  });

  it('看不到的燈不佔節奏：拿掉圖案後只剩畫面上的燈在閃，設定留著', () => {
    const d = with_({
      kind: 'lightbox',
      name: '酒場',
      icon: 'none',
      time: 'night',
      lamps: { 0: 'flicker', 2: 'flicker' },
    });
    expect(flickerIds(d)).toEqual([1]);
    expect(circuitsOf(d).map((c) => c.id)).toEqual([0, 1]);
    /* 只剩這一盞時，節奏和本來就只有它一樣 */
    const alone = with_({ ...d, lamps: { 0: 'flicker' } });
    for (let t = 0; t < d.motion.seconds; t += 0.05)
      expect(motionLevels(d)(t)(1)).toBe(motionLevels(alone)(t)(1));
    /* 圖案那一盞忽明忽暗、沒有圖案：不能播放 */
    const only = with_({ ...d, lamps: { 2: 'flicker' } });
    expect(flickers(only)).toBe(false);
    expect(flickerIds(only)).toEqual([]);
    /* 換回圖案：還在 */
    expect(flickers({ ...only, icon: 'cup' })).toBe(true);
    expect(flickerIds({ ...only, icon: 'cup' })).toEqual([3]);
  });
});

describe('閃爍的節奏', () => {
  /** 任何一秒內有幾次暗下去 */
  const worst = (plan: Dip[], window = 1): number =>
    Math.max(
      0,
      ...plan.map((a) => plan.filter((b) => b.at >= a.at && b.at < a.at + window).length),
    );

  it('任何一秒內最多三次，不管有幾盞燈（含接回開頭）', () => {
    for (const seconds of [2, 3, 4, 6, 8])
      for (let seed = 0; seed < 60; seed++) {
        const ids = Array.from({ length: 1 + (seed % 6) }, (_, i) => i + 1);
        const plan = flickerPlan(ids, seconds, seed, false);
        expect(plan.length).toBeGreaterThan(0);
        const twice = [...plan, ...plan.map((d) => ({ ...d, at: d.at + seconds }))];
        expect(worst(twice)).toBeLessThanOrEqual(3);
        for (let i = 1; i < plan.length; i++)
          expect(plan[i].at - plan[i - 1].at).toBeGreaterThanOrEqual(MIN_GAP - 1e-9);
        /* 每一次都在結尾前亮回來 */
        for (const d of plan) expect(d.at + d.fall + d.hold + d.rise).toBeLessThan(seconds);
      }
  });

  it('減少閃爍：隔兩秒以上、慢慢變、不全暗', () => {
    for (const seconds of [2, 3, 4, 6, 8])
      for (let seed = 0; seed < 20; seed++) {
        const plan = flickerPlan([1, 3], seconds, seed, true);
        expect(plan.length).toBeGreaterThan(0);
        for (const [i, d] of plan.entries()) {
          expect(d.low).toBeGreaterThanOrEqual(0.4);
          expect(d.fall).toBeGreaterThanOrEqual(0.4);
          expect(d.at + d.fall + d.hold + d.rise).toBeLessThanOrEqual(seconds);
          if (i) expect(d.at - plan[i - 1].at).toBeGreaterThanOrEqual(CALM_GAP);
        }
      }
  });

  it('首尾相接：開頭與結尾都全亮；同樣的種子同樣的節奏', () => {
    const plan = flickerPlan([2], 4, 9, false);
    expect(levelAt(plan, 2, 0)).toBe(1);
    expect(levelAt(plan, 2, 3.999)).toBe(1);
    expect(levelAt(plan, 5, plan[0].at + 0.05)).toBe(1);
    expect(levelAt(plan, 2, plan[0].at + plan[0].fall + plan[0].hold / 2)).toBeLessThan(0.5);
    expect(flickerPlan([2], 4, 9, false)).toEqual(plan);
    expect(flickerPlan([], 4, 9, false)).toEqual([]);
  });
});

describe('排字', () => {
  /** 全形一個字寬、半形半個字寬 */
  const fake = (font: string, ch: string): GlyphMetrics => {
    const px = Number(/(\d+)px/.exec(font)?.[1]);
    const w = (ch.codePointAt(0) ?? 0) < 256 ? px * 0.5 : px;
    return { w, l: 0, r: w, a: px * 0.86, d: px * 0.1 };
  };
  beforeAll(() => setMeasure(fake));
  afterAll(() => setMeasure(undefined));
  const L: Letters = {
    face: { family: 'x', weight: 400, generic: 'serif' },
    swap: new Map([
      ['缺', { family: 'y', weight: 900, generic: 'serif' }],
      ['無', null],
    ]),
  };

  it('一個字到四十個字都排得進框裡、不重疊', () => {
    for (const vertical of [false, true])
      for (const n of [1, 2, 4, 7, 12, 20, 40]) {
        const [w, h] = vertical ? [200, 1000] : [1000, 200];
        const b = fitText('招'.repeat(n), L, w, h, { vertical });
        expect(b.letters).toHaveLength(n);
        for (const l of b.letters) {
          expect(l.x - l.sx / 2).toBeGreaterThan(-1);
          expect(l.x + l.sx / 2).toBeLessThan(w + 1);
          expect(l.y - l.sy / 2).toBeGreaterThan(-1);
          expect(l.y + l.sy / 2).toBeLessThan(h + 1);
        }
        for (const [i, p] of b.letters.entries())
          for (const q of b.letters.slice(i + 1))
            expect(
              Math.abs(p.x - q.x) >= ((p.sx + q.sx) / 2) * 0.98 ||
                Math.abs(p.y - q.y) >= ((p.sy + q.sy) / 2) * 0.98,
            ).toBe(true);
      }
  });

  it('太長時先壓窄，不超過七成；很長才分兩行', () => {
    const six = fitText('招'.repeat(6), L, 1000, 200);
    expect(six.lines).toBe(1);
    expect(six.letters[0].sx / six.letters[0].sy).toBeGreaterThanOrEqual(0.7 - 1e-9);
    expect(fitText('招'.repeat(16), L, 1000, 200).lines).toBe(2);
    /* 自己換行的照自己的 */
    expect(fitText('招牌\n店', L, 1000, 400).lines).toBe(2);
  });

  it('缺的字用後備字型；哪個字型都沒有的字不畫，但照樣佔一號', () => {
    const b = layRows(['有缺無店'], L);
    expect(b.letters.map((l) => [l.ch, l.face.family, l.index])).toEqual([
      ['有', 'x', 0],
      ['缺', 'y', 1],
      ['店', 'x', 3],
    ]);
  });

  it('分行：英文單字不切開，長音、小字不放行首，優先切在空白', () => {
    expect(splitRows('BAR MOONLIGHT', 2)).toEqual(['BAR', 'MOONLIGHT']);
    expect(splitRows('カフェー月光', 2)).toEqual(['カフェー', '月光']);
    expect(splitRows('二階 證件寫真', 2)).toEqual(['二階', '證件寫真']);
    expect(typedRows(' 月光 \n\n食堂 ')).toEqual(['月光', '食堂']);
  });

  it('每一種招牌、每一種長度：畫面的大小合理，長邊 1600 px', () => {
    for (const kind of KINDS)
      for (const wall of WALLS)
        for (const name of ['', '湯', '昭和堂寫真館本店營業部分室'])
          for (const angle of [0, 24]) {
            const d = with_({ kind, name, wall, angle, sub: '寫真', notes: '二階\n電話 二三四番' });
            const plan = planScene(d, L, L);
            expect(Math.max(plan.width, plan.height)).toBe(1600);
            expect(Math.min(plan.width, plan.height)).toBeGreaterThan(300);
            const { bounds: b } = plan.piece;
            const { area: a } = plan;
            expect(a.x).toBeLessThan(b.x);
            expect(a.y).toBeLessThan(b.y);
            expect(a.x + a.w).toBeGreaterThan(b.x + b.w);
            expect(a.y + a.h).toBeGreaterThan(b.y + b.h);
          }
  });
});

describe('從旁邊看', () => {
  it('正反算回來、近大遠小、左右對稱', () => {
    const t = turnAt(24, 1000);
    for (const x of [-500, -120, 0, 77, 500]) expect(turnBack(t, turnX(t, x))).toBeCloseTo(x, 8);
    expect(turnScale(t, -500)).toBeGreaterThan(1);
    expect(turnScale(t, 500)).toBeLessThan(1);
    const m = turnAt(-24, 1000);
    expect(turnX(m, -300)).toBeCloseTo(-turnX(t, 300), 8);
    expect(turnX(turnAt(0, 1000), 321)).toBe(321);
  });
});

describe('圖案與範本', () => {
  it('圖案 16 個以上，每個都有實心與霓虹兩種畫法，線都在格子裡', () => {
    expect(ICON_IDS.length).toBeGreaterThanOrEqual(16);
    for (const id of ICON_IDS) {
      const icon = ICONS[id];
      expect(icon.solid.length).toBeGreaterThan(0);
      for (const d of [
        icon.line,
        ...icon.solid.flatMap((m) => ['f', 's'].map((k) => (m as Record<string, string>)[k] ?? '')),
      ])
        expect(d.replace(/[MLCQZ0-9 .-]/g, '')).toBe('');
      const lines = pathLines(icon.line);
      expect(lines.length).toBeGreaterThan(0);
      for (const l of lines) {
        expect(l.points.length).toBeGreaterThan(1);
        for (const [x, y] of l.points) {
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThanOrEqual(100);
          expect(y).toBeGreaterThanOrEqual(0);
          expect(y).toBeLessThanOrEqual(100);
        }
      }
    }
  });

  it('範本 12 個以上，八種招牌都用到，沒有阿拉伯數字的電話', () => {
    expect(SAMPLES.length).toBeGreaterThanOrEqual(12);
    expect(new Set(SAMPLES.map((s) => s.doc.kind))).toEqual(new Set(KINDS));
    expect(new Set(SAMPLES.map((s) => s.id)).size).toBe(SAMPLES.length);
    for (const { doc } of SAMPLES) {
      expect(`${doc.name}${doc.sub}${doc.notes}`).not.toMatch(/\d/);
      expect(doc.name).not.toBe('');
    }
  });
});
