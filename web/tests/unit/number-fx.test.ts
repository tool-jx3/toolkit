/** 數字動畫：數字的讀寫、對齊、時間、情境、存檔 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { floorsBetween, niceStep, painter, STYLES, scoreParts } from '@/tools/number-fx/draw';
import * as M from '@/tools/number-fx/model';
import { STYLE_LABEL } from '@/tools/number-fx/strings';
import { MAX_STEPS, momentAt, planOf, valuesOf } from '@/tools/number-fx/timeline';
import {
  countSteps,
  difference,
  formatLike,
  pairCells,
  parseValue,
  risesTo,
} from '@/tools/number-fx/values';

const show = (a: string, b: string) => pairCells(a, b).map((c) => `${c.a || '_'}${c.b || '_'}`);

describe('數字的讀法', () => {
  it.each([
    ['65', 65],
    ['-7', -7],
    ['$3,150', 3150],
    ['72%', 72],
    ['9.5', 9.5],
    ['第12天', 12],
    ['００：４１', 41],
    ['23:59', 1439],
    ['1:00:05', 3605],
    ['0128', 128],
  ])('%s → %d，照樣寫得回去', (s, n) => {
    const p = parseValue(s)!;
    expect(p.value).toBe(n);
    expect(formatLike(n, p)).toBe(s.replace('００：４１', '00:41'));
  });
  it('看不懂的是 null', () => {
    for (const s of ['', 'abc', '2:1', '1-2-3', '10 / 20']) expect(parseValue(s)).toBeNull();
  });
  it('差多少', () => {
    expect(difference('65', '58')).toBe('−7');
    expect(difference('$0', '$12,480')).toBe('+12,480');
    expect(difference('9.5', '10')).toBe('+0.5');
    expect(difference('09', '10')).toBe('+1');
    expect(difference('3', '3')).toBe('');
    expect(difference('00:10', '00:00')).toBe('');
    expect(difference('B1', 'x')).toBe('');
  });
  it('半夜往前走，其他照大小', () => {
    expect(risesTo('23:59', '00:00')).toBe(true);
    expect(risesTo('00:10', '00:09')).toBe(false);
    expect(risesTo('65', '58')).toBe(false);
  });
});
describe('一格一格對齊', () => {
  it('個位對個位、小數點對小數點，符號不混在一起', () => {
    expect(show('9', '10')).toEqual(['_1', '90']);
    expect(show('$99', '$100')).toEqual(['$$', '_1', '90', '90']);
    expect(show('9.5', '10')).toEqual(['_1', '90', '._', '5_']);
    expect(show('7%', '12%')).toEqual(['_1', '72', '%%']);
    expect(show('2:1', '10:1')).toEqual(['_1', '20', '::', '11']);
  });
});
describe('一格一格數', () => {
  it('倒數、時間、往上數', () => {
    expect(countSteps('3', '0', 60)).toEqual(['3', '2', '1', '0']);
    expect(countSteps('01:01', '00:59', 60)).toEqual(['01:01', '01:00', '00:59']);
    expect(countSteps('08', '11', 60)).toEqual(['08', '09', '10', '11']);
    expect(countSteps('0.8', '1.1', 60)).toEqual(['0.8', '0.9', '1.0', '1.1']);
  });
  it('太多格就跳著數，最後一定停在終點', () => {
    const v = countSteps('1000', '0', MAX_STEPS);
    expect(v.length).toBeLessThanOrEqual(MAX_STEPS + 1);
    expect(v[0]).toBe('1000');
    expect(v.at(-1)).toBe('0');
  });
});
describe('時間', () => {
  const doc = (v: Partial<M.NumberFxDoc> = {}) => ({ ...M.initialDoc(), ...v });
  it('三種變法的數字', () => {
    expect(valuesOf(doc())).toEqual(['65', '58']);
    expect(valuesOf(doc({ back: true }))).toEqual(['65', '58', '65']);
    expect(valuesOf(doc({ mode: 'list', list: '1\n\n 2 \n3' }))).toEqual(['1', '2', '3']);
    expect(valuesOf(doc({ mode: 'list', list: '5' }))).toEqual(['5', '5']);
    expect(valuesOf(doc({ mode: 'count', from: '2', to: '0' }))).toEqual(['2', '1', '0']);
    expect(valuesOf(doc({ from: '', to: '' }))).toEqual(['0', '0']);
  });
  it('全長：開頭＋每次變化＋中間停＋結尾；一格一格數的每一格固定幾秒', () => {
    expect(planOf(doc({ lead: 1, change: 2, tail: 3 })).duration).toBeCloseTo(6);
    const c = planOf(
      doc({ mode: 'count', from: '10', to: '0', lead: 1, change: 5, tick: 1, tail: 2 }),
    );
    expect(c.change).toBe(1);
    expect(c.duration).toBeCloseTo(13);
  });
  it('頭是第一個數字、尾是最後一個；一個變完，下一個從同一個數字開始', () => {
    const plan = planOf(doc({ mode: 'list', list: '10\n8\n3', lead: 0.5, change: 1, hold: 0.5 }));
    expect(momentAt(plan, 0)).toMatchObject({ from: '10', p: 0, done: false });
    expect(momentAt(plan, 1.6)).toMatchObject({ from: '10', to: '8', p: 1 });
    expect(momentAt(plan, 2)).toMatchObject({ from: '8', to: '3', p: 0 });
    expect(momentAt(plan, plan.duration)).toMatchObject({ to: '3', p: 1, done: true, stay: 0 });
  });
  it('倒數圓環：每個數字從滿的一圈跑到空', () => {
    const plan = planOf(
      doc({ mode: 'count', from: '3', to: '0', lead: 0.7, change: 0.3, tick: 1 }),
    );
    expect(momentAt(plan, 0).stay).toBeCloseTo(1);
    let last = 1;
    for (let t = 0; t < 0.99; t += 0.05) {
      const { stay } = momentAt(plan, t);
      expect(stay).toBeLessThanOrEqual(last + 1e-9);
      last = stay;
    }
    expect(momentAt(plan, 1.001).stay).toBeGreaterThan(0.95);
  });
});
describe('樣式與情境', () => {
  it('每一種都有畫法、名字與範例', () => {
    expect(M.STYLE_IDS).toHaveLength(37);
    expect(new Set(M.STYLE_IDS).size).toBe(37);
    expect(Object.keys(STYLES).sort()).toEqual([...M.STYLE_IDS].sort());
    expect(new Set(Object.values(STYLE_LABEL)).size).toBe(37);
    for (const s of M.STYLE_IDS) expect(M.SAMPLE[s][0]).not.toBe(M.SAMPLE[s][1]);
  });
  it('每個情境都是正常的設定，配色找得到', () => {
    expect(new Set(M.SCENES.map((s) => s.id)).size).toBe(M.SCENES.length);
    for (const s of M.SCENES) {
      const d = M.initialDoc();
      d.width = 400;
      M.applyScene(d, s);
      expect(d.width).toBe(400);
      expect(M.normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
      expect(d.accent).toBe(M.PALETTES.find((p) => p[0] === s.palette)![2]);
      if (M.HAS_MAX.has(d.style))
        for (const v of valuesOf(d)) expect(parseValue(v)!.value).toBeLessThanOrEqual(d.max);
    }
  });
  it('換樣式：沒改過的數字跟著換，改過的留著、滿格不夠才加大', () => {
    const d = M.initialDoc();
    M.setStyle(d, 'score');
    expect([d.from, d.to]).toEqual(['2:1', '3:1']);
    M.setStyle(d, 'ring');
    expect([d.from, d.to, d.max]).toEqual(['18%', '72%', 100]);
    d.to = '250%';
    M.setStyle(d, 'progress');
    expect([d.from, d.to, d.max]).toEqual(['18%', '250%', 300]);
  });
  it('電梯沒有 0 樓；比分拆兩邊；刻度好讀', () => {
    expect(floorsBetween('B2', '2')).toEqual(['B2', 'B1', '1', '2']);
    expect(floorsBetween('3', 'B1')).toEqual(['3', '2', '1', 'B1']);
    expect(floorsBetween('大廳', '頂樓')).toEqual(['大廳', '頂樓']);
    expect(scoreParts('玩家／主持人')).toEqual(['玩家', '主持人']);
    expect(scoreParts('7')).toEqual(['7', null]);
    expect(niceStep(15, 30)).toBe(0.5);
    expect(niceStep(12480, 30)).toBe(500);
  });
});
describe('存檔', () => {
  it('存了讀回來一模一樣；壞資料整理成可以用的', () => {
    const d = M.initialDoc();
    expect(M.normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
    const bad = M.normalize({ style: 'x', change: -5, max: 'a', font: 3, ink: 'red', width: 9e9 });
    expect(bad).toMatchObject({ style: 'roll', change: 0.1, max: 99, ink: '#ffffff', width: 1920 });
    expect(bad.font).toEqual(d.font);
    expect(M.normalize(null)).toEqual(d);
  });
  it('一格一格數要看得懂的數字', () => {
    const d = { ...M.initialDoc(), mode: 'count' as const, from: '十' };
    expect(M.problems(d).from).toBeTruthy();
    expect(M.problems(d).to).toBeUndefined();
    expect(M.problems({ ...d, mode: 'once' })).toEqual({});
  });
});

/** 記下畫了什麼（座標換算成畫面上的位置）的假畫布 */
function recorder() {
  const log: string[] = [];
  let state = { m: [1, 0, 0, 1, 0, 0], alpha: 1, fill: '', stroke: '', line: 1, font: '' };
  const stack: (typeof state)[] = [];
  const r = (v: number) => Math.round(v * 100) / 100 || 0;
  const at = (x: number, y: number) => {
    const [a, b, c, d, e, f] = state.m as [number, number, number, number, number, number];
    return `${r(a * x + c * y + e)},${r(b * x + d * y + f)}`;
  };
  const mul = (n: number[]) => {
    const [a, b, c, d, e, f] = state.m as [number, number, number, number, number, number];
    const [g, h, i, j, k, l] = n as [number, number, number, number, number, number];
    state.m = [
      a * g + c * h,
      b * g + d * h,
      a * i + c * j,
      b * i + d * j,
      a * k + c * l + e,
      b * k + d * l + f,
    ];
  };
  let path: string[] = [];
  const ink = (c: unknown) => (typeof c === 'string' ? c : 'gradient');
  const put = (s: string) => log.push(`${s} @${r(state.alpha)}`);
  const ctx = {
    save: () => stack.push({ ...state, m: [...state.m] }),
    restore: () => {
      state = stack.pop()!;
    },
    translate: (x: number, y: number) => mul([1, 0, 0, 1, x, y]),
    scale: (x: number, y: number) => mul([x, 0, 0, y, 0, 0]),
    rotate: (q: number) => mul([Math.cos(q), Math.sin(q), -Math.sin(q), Math.cos(q), 0, 0]),
    transform: (...n: number[]) => mul(n),
    measureText: (s: string) => ({
      width: s.length * 56,
      actualBoundingBoxAscent: 72,
      actualBoundingBoxDescent: 0,
    }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    beginPath: () => {
      path = [];
    },
    closePath() {},
    clip() {},
    moveTo: (x: number, y: number) => path.push(at(x, y)),
    lineTo: (x: number, y: number) => path.push(at(x, y)),
    bezierCurveTo: (...n: number[]) => path.push(at(n[4]!, n[5]!)),
    rect: (x: number, y: number, w: number, h: number) => path.push(at(x, y), at(x + w, y + h)),
    roundRect: (x: number, y: number, w: number, h: number) =>
      path.push(at(x, y), at(x + w, y + h)),
    arc: (x: number, y: number, q: number, a: number, b: number) =>
      path.push(`${at(x, y)}r${r(q)}:${r(a)}~${r(b)}`),
    fill: () => put(`fill ${ink(state.fill)} ${path.join(' ')} ${at(0, 0)}`),
    stroke: () => put(`stroke ${state.stroke} ${r(state.line)} ${path.join(' ')} ${at(0, 0)}`),
    fillRect: (x: number, y: number, w: number, h: number) =>
      put(`rect ${ink(state.fill)} ${at(x, y)} ${at(x + w, y + h)}`),
    fillText: (s: string, x: number, y: number) => put(`text ${s} ${state.fill} ${at(x, y)}`),
    strokeText: (s: string, x: number, y: number) => put(`line ${s} ${at(x, y)}`),
    get globalAlpha() {
      return state.alpha;
    },
    set globalAlpha(v: number) {
      state.alpha = v;
    },
    set fillStyle(v: string) {
      state.fill = v;
    },
    set strokeStyle(v: string) {
      state.stroke = v;
    },
    set lineWidth(v: number) {
      state.line = v;
    },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, log, left: () => stack.length };
}
describe('接縫', () => {
  beforeAll(() => {
    vi.stubGlobal('Path2D', class {});
  });
  afterAll(() => {
    vi.unstubAllGlobals();
  });
  const LISTS = ['10\n9\n8', '$99\n$1,000\n$7', '23:59\n00:00\n00:01', '5\n5\n6'];
  it.each(M.STYLE_IDS)('%s：這次變完的樣子就是下一次開始的樣子', (style) => {
    for (const list of LISTS) {
      const d = {
        ...M.initialDoc(),
        style,
        mode: 'list' as const,
        list,
        delta: false,
        max: 12,
        /* 不要落在整數秒，游標剛好在閃 */
        lead: 0.6,
        change: 1,
        hold: 1,
      };
      const p = painter(d);
      const draw = (t: number) => {
        const { ctx, log, left } = recorder();
        p.paint(ctx, t);
        expect(left()).toBe(0);
        return log;
      };
      expect(draw(2.6), list).toEqual(draw(2.6 - 1e-7));
      expect(draw(0).length).toBeGreaterThan(0);
      expect(draw(p.duration).join()).not.toContain('NaN');
    }
  });
});
