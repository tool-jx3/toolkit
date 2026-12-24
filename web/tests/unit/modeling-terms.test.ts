/** 3D 建模用語圖解（modeling-terms）：用語、網格、指令、測驗、存檔。規格 docs/refactor/specs/modeling-terms.md 第 6 節。 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEMOS } from '@/tools/modeling-terms/demos';
import {
  initialDoc,
  MAX_STEPS,
  normalize,
  stepFrom,
  stepsOf,
  valuesOf,
} from '@/tools/modeling-terms/model';
import {
  badEdges,
  bevelBox,
  box,
  centerOf,
  cylinder,
  decimate,
  dot,
  extrude,
  inset,
  lathe,
  normalOf,
  type Poly,
  quadSphere,
  smooth,
  sphere,
  TOP,
  torus,
  triangulate,
  triCount,
} from '@/tools/modeling-terms/poly';
import {
  APP_NAME,
  gradeAsk,
  PARTS,
  passed,
  planPrompt,
  ruleLines,
  termPrompt,
} from '@/tools/modeling-terms/prompt';
import {
  dice,
  findTerms,
  KINDS,
  makeRound,
  missed,
  others,
  ROUND,
  scoreOf,
} from '@/tools/modeling-terms/quiz';
import { RECIPES } from '@/tools/modeling-terms/recipes';
import { HOLD, lengthOf, secsOf, stepsAt } from '@/tools/modeling-terms/stage';
import { CATS, TERMS, type Term, termOf } from '@/tools/modeling-terms/terms';

const term = (id: string): Term => {
  const t = termOf(id);
  if (!t) throw new Error(id);
  return t;
};

describe('用語', () => {
  it('100 個，編號不重複，每一類都有', () => {
    expect(TERMS).toHaveLength(100);
    expect(new Set(TERMS.map((t) => t.id)).size).toBe(100);
    for (const c of CATS) expect(TERMS.filter((t) => t.cat === c.id).length).toBeGreaterThan(3);
  });
  it.each(TERMS.map((t) => [t.id, t] as const))('%s：每一欄都有字，有示範', (_, t) => {
    for (const k of [
      'zh',
      'en',
      'line',
      'why',
      'on',
      'how',
      'num',
      'done',
      'vague',
      'result',
      'trap',
      'want',
    ] as const)
      expect(t[k].trim(), k).not.toBe('');
    expect(t.apps.every((a) => a.trim())).toBe(true);
    expect(t.near.length).toBeGreaterThan(0);
    for (const n of t.near) expect(termOf(n), n).toBeTruthy();
    expect(t.near).not.toContain(t.id);
    /* 測驗的白話需求不可以講出名字 */
    expect(t.want).not.toContain(t.zh);
    /* 指令裡的數字和可以調的數值一樣 */
    const used = new Set([...t.num.matchAll(/\{(\w+)\}/g)].map((m) => m[1]));
    expect([...used].sort()).toEqual((t.knobs ?? []).map((k) => k.id).sort());
    for (const k of t.knobs ?? []) {
      expect(k.value).toBeGreaterThanOrEqual(k.min);
      expect(k.value).toBeLessThanOrEqual(k.max);
    }
    const d = DEMOS[t.id];
    expect(d.steps.length).toBeGreaterThan(1);
    if (d.secs) expect(d.secs).toHaveLength(d.steps.length);
  });
  it('沒有多出來的示範', () => {
    expect(Object.keys(DEMOS).sort()).toEqual(TERMS.map((t) => t.id).sort());
  });
  it('小圖的大小對得上用語的數目', () => {
    const b = readFileSync(new URL('../../src/tools/modeling-terms/thumbs.webp', import.meta.url));
    /* 有損壓縮的 WebP（VP8）：大小在固定的位置 */
    expect(b.toString('latin1', 8, 15)).toBe('WEBPVP8');
    const at = b.indexOf(Buffer.from([0x9d, 0x01, 0x2a]));
    expect([b.readUInt16LE(at + 3), b.readUInt16LE(at + 5)]).toEqual([
      1600,
      110 * Math.ceil(TERMS.length / 10),
    ]);
  });
});

describe('時間軸', () => {
  it('每一步從 0 做到 1，做完就停住', () => {
    const d = DEMOS.bevel;
    const secs = secsOf(d);
    expect(stepsAt(secs, 0)(0)).toBe(0);
    const end = stepsAt(secs, lengthOf(d) - HOLD);
    secs.forEach((_, i) => {
      expect(end(i)).toBe(1);
    });
    expect(end.at).toBe(secs.length - 1);
    expect(stepsAt(secs, secs[0] / 2)(1)).toBe(0);
  });
});

/** 封閉、每個面都朝外（體積是正的） */
const volume = (m: Poly): number =>
  m.f.reduce((s, f) => {
    const [a, ...rest] = f.v.map((i) => m.p[i]);
    let v = s;
    for (let i = 0; i + 1 < rest.length; i++) {
      const [b, c] = [rest[i], rest[i + 1]];
      v +=
        (a[0] * (b[1] * c[2] - b[2] * c[1]) +
          a[1] * (b[2] * c[0] - b[0] * c[2]) +
          a[2] * (b[0] * c[1] - b[1] * c[0])) /
        6;
    }
    return v;
  }, 0);
describe('網格', () => {
  const cube = box(1, 1, 1);
  const solids: [string, Poly][] = [
    ['方塊', cube],
    ['切過的方塊', box(1, 2, 1, 3, 2, 4)],
    ['圓柱', cylinder(0.5, 1)],
    ['球', sphere()],
    ['四邊形球', quadSphere()],
    ['甜甜圈', torus(1, 0.3)],
    ['擠出', extrude(cube, [TOP], 0.5)],
    ['內縮再壓下去', inset(cube, TOP, 0.1, -0.3)],
    ['細分', smooth(cube, 2)],
    ['三角化', triangulate(cylinder(0.5, 1))],
  ];
  it.each(solids)('%s：封閉、面朝外', (_, m) => {
    expect(badEdges(m)).toBe(0);
    expect(volume(m)).toBeGreaterThan(0);
  });
  it('擠出：多出來的體積和高度一樣', () => {
    expect(volume(extrude(cube, [TOP], 0.5))).toBeCloseTo(1.5, 5);
  });
  it('倒角：封閉、面朝外、比原本小', () => {
    for (const seg of [1, 2, 6]) {
      const m = bevelBox(1, 1, 1, 0.1, seg);
      expect(badEdges(m)).toBe(0);
      expect(volume(m)).toBeLessThan(1);
      expect(volume(m)).toBeGreaterThan(0.9);
      for (const f of m.f) {
        const [x, y, z] = centerOf(m, f);
        expect(dot(normalOf(m, f), [x, y - 0.5, z])).toBeGreaterThan(0);
      }
    }
  });
  it('旋轉成形、減面：面數照要的變少', () => {
    const m = lathe(
      [
        [0, 0],
        [0.6, 0],
        [0.4, 0.8],
        [0, 1.2],
      ],
      32,
    );
    const all = triCount(m);
    const [half, few] = decimate(m, [Math.round(all / 2), Math.round(all / 4)]);
    expect(triCount(half)).toBeLessThanOrEqual(all / 2 + 2);
    expect(triCount(few)).toBeLessThan(triCount(half));
    expect(badEdges(few)).toBe(0);
  });
});

describe('指令', () => {
  it('四個部分、數值、自己的對象', () => {
    const d = initialDoc();
    const t = term('bevel');
    const first = termPrompt(t, d);
    for (const x of ['對象：', '手法：', '數值：', '完成的樣子：', '要避開的錯：'])
      expect(first).toContain(x);
    expect(first).toContain(t.on);
    expect(first).not.toContain('共通規則');
    const [k] = t.knobs ?? [];
    d.values.bevel = { [k.id]: k.max };
    d.subjects.bevel = '椅子的扶手';
    d.withRules = true;
    d.withTrap = false;
    const next = termPrompt(t, d);
    expect(next).toContain(String(k.max));
    expect(next).toContain('對象：椅子的扶手');
    expect(next).toContain('共通規則');
    expect(next).not.toContain('要避開的錯');
  });
  it('每個用語的數字都填好了', () => {
    for (const t of TERMS)
      expect(termPrompt(t, initialDoc()), t.id).not.toMatch(/[{}]|undefined|NaN/);
  });
  it('軟體：換成那個軟體的功能名稱和朝上的軸', () => {
    const d = { ...initialDoc(), withRules: true };
    const t = term('bevel');
    for (const [app, i] of [
      ['blender', 0],
      ['maya', 1],
      ['three', 2],
    ] as const) {
      const text = termPrompt(t, { ...d, app });
      expect(text).toContain(APP_NAME[app]);
      expect(text).toContain(t.apps[i]);
      expect(text).toContain(app === 'blender' ? 'Z 軸朝上' : 'Y 軸朝上');
    }
  });
  it('規則：關掉的不列，自己的一行一條', () => {
    const { rules } = initialDoc();
    const all = ruleLines(rules, 'any');
    const less = ruleLines(
      { ...rules, parts: false, only: false, report: false, origin: 'free', naming: 'free' },
      'any',
    );
    expect(less.length).toBe(all.length - 5);
    expect(ruleLines({ ...rules, extra: '不要貼圖\n\n  只用三種顏色 ' }, 'any').slice(-2)).toEqual([
      '不要貼圖',
      '只用三種顏色',
    ]);
  });
  it.each(RECIPES.map((r) => [r.name, r] as const))('現成的步驟：%s', (_, r) => {
    const steps = stepsOf(r);
    expect(steps.length).toBeGreaterThan(3);
    for (const s of steps) {
      expect(termOf(s.term), s.term).toBeTruthy();
      expect(s.on && s.how && s.num && s.done).toBeTruthy();
    }
    expect(termOf(r.cover)).toBeTruthy();
    expect(new Set(steps.map((s) => s.id)).size).toBe(steps.length);
    const text = planPrompt({ ...initialDoc(), goal: r.goal, steps });
    expect(text).toContain(r.goal);
    expect(text).toContain(`${steps.length}. `);
    expect(text).toContain('共通規則');
  });
  it('加進步驟時帶著現在的數值和對象', () => {
    const d = initialDoc();
    const t = term('extrude');
    d.values.extrude = { high: 21 };
    d.subjects.extrude = '屋頂';
    const s = stepFrom(d, t);
    expect(s.num).toContain('21');
    expect(s.on).toBe('屋頂');
    expect(planPrompt(d)).toBe('');
  });
});

describe('自己寫的指令', () => {
  it('參考寫法全部都過，四個部分都有', () => {
    const d = { ...initialDoc(), withTrap: false };
    for (const t of TERMS) {
      const g = gradeAsk(t, termPrompt(t, d));
      expect(passed(g), t.id).toBe(true);
      expect([g.on, g.how, g.done], t.id).toEqual([true, true, true]);
    }
  });
  it('含糊的寫法不過，並指出少了什麼', () => {
    for (const t of TERMS) expect(passed(gradeAsk(t, t.vague)), t.id).toBe(false);
    const t = term('bevel');
    const g = gradeAsk(t, '請做倒角');
    expect(PARTS.filter((p) => g[p])).toEqual(['how']);
    expect(gradeAsk(t, 'bevel 2 cm').how).toBe(true);
    expect(gradeAsk(t, '寬三公分').num).toBe(true);
    expect(gradeAsk(t, '做一個一樣的').num).toBe(false);
  });
});

describe('測驗', () => {
  it('一輪十題，選項四個不重複、有正確答案', () => {
    for (let seed = 1; seed < 40; seed++) {
      const round = makeRound(TERMS, KINDS, dice(seed));
      expect(round).toHaveLength(ROUND);
      expect(new Set(round.map((q) => q.term)).size).toBe(ROUND);
      expect(new Set(round.map((q) => q.kind)).size).toBe(3);
      for (const q of round)
        if (q.kind === 'write') expect(q.options).toEqual([]);
        else {
          expect(new Set(q.options).size).toBe(4);
          expect(q.options).toContain(q.term);
        }
    }
  });
  it('範圍很小、沒有東西時', () => {
    const one = [term('bevel')];
    expect(makeRound(one, KINDS, dice(1)).map((q) => q.term)).toEqual(['bevel', 'bevel', 'bevel']);
    expect(makeRound(one, ['name'], dice(1))).toHaveLength(1);
    expect(makeRound([], KINDS, dice(1))).toEqual([]);
    expect(makeRound(TERMS, [], dice(1))).toEqual([]);
  });
  it('錯的選項不會是答案', () => {
    for (const t of TERMS) {
      const o = others(t, dice(3));
      expect(o).toHaveLength(3);
      expect(o).not.toContain(t.id);
    }
  });
  it('算分數、挑出答錯的', () => {
    const [a, b, c] = makeRound(TERMS, ['name'], dice(5));
    const round = [{ ...a, right: true }, { ...b, right: false }, c];
    expect(scoreOf(round)).toBe(1);
    expect(missed(round).map((t) => t.id)).toEqual([b.term]);
  });
});

describe('搜尋', () => {
  it.each([
    ['倒角', 'bevel'],
    ['BEVEL', 'bevel'],
    ['拉伸', 'extrude'],
    ['ｕｖ 展開', 'uv-unwrap'],
    ['ik', 'ik'],
    ['OverhangS'.slice(0, 8), 'overhang'],
  ])('%s', (q, id) => {
    expect(findTerms(q)[0]?.id).toBe(id);
  });
  it('空白列出全部；找不到是空的', () => {
    expect(findTerms('  ')).toHaveLength(TERMS.length);
    expect(findTerms('沒有這種東西')).toEqual([]);
  });
});

describe('存檔', () => {
  it('壞掉的檔案換回預設，數字夾在範圍裡', () => {
    expect(normalize(null)).toEqual(initialDoc());
    const d = normalize({
      app: 'zbrush',
      values: { bevel: { width: 9999, other: 3 }, nope: { a: 1 } },
      subjects: { bevel: '桌角', nope: 'x', extrude: 3 },
      stars: ['bevel', 'bevel', 'nope', 7],
      steps: [
        { id: 'a', term: 'bevel', on: '桌子' },
        { id: 'a', term: 'extrude' },
        { term: 'nope' },
        null,
      ],
      scores: { edit: [9, 4], print: 'x' },
      rules: { unit: 'inch', pause: true },
    });
    expect(d.app).toBe('any');
    expect(valuesOf(d, term('bevel')).width).toBe(
      term('bevel').knobs?.find((k) => k.id === 'width')?.max,
    );
    expect(Object.keys(d.values)).toEqual(['bevel']);
    expect(d.subjects).toEqual({ bevel: '桌角' });
    expect(d.stars).toEqual(['bevel']);
    expect(d.steps.map((s) => s.term)).toEqual(['bevel', 'extrude']);
    expect(new Set(d.steps.map((s) => s.id)).size).toBe(2);
    expect(d.scores).toEqual({ edit: [4, 4] });
    expect(d.rules.unit).toBe('m');
    expect(d.rules.pause).toBe(true);
  });
  it('步驟太多時只留上限；存了再讀不變', () => {
    const steps = Array.from({ length: MAX_STEPS + 9 }, () => stepFrom(initialDoc(), TERMS[0]));
    const d = normalize({ ...initialDoc(), steps });
    expect(d.steps).toHaveLength(MAX_STEPS);
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });
});
