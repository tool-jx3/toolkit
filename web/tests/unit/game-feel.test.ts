/** 遊戲手感圖解：每個示範都跑得動、同樣的時間同樣的狀態、文字沒有漏字、匯出的程式自給自足 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { feelClip } from '@/tools/game-feel/clip';
import { CHAPTERS } from '@/tools/game-feel/demos';
import { buildHtml } from '@/tools/game-feel/exportHtml';
import { makeKit } from '@/tools/game-feel/kit';
import { initialDoc, normalize, range, tidyValues, valuesOf } from '@/tools/game-feel/model';
import {
  beside,
  chapterOf,
  DEMOS,
  dayseed,
  defaults,
  demoOf,
  ENGINES,
  findDemos,
  findSigns,
  makeQuiz,
  promptFor,
} from '@/tools/game-feel/rules';
import { makeRunner } from '@/tools/game-feel/runner';
import type { Demo, Key, Vals } from '@/tools/game-feel/types';

/** 記下每個畫圖指令的假畫布；座標不可以是 NaN */
function pen() {
  const log: string[] = [];
  const bad: string[] = [];
  const own: Record<string | symbol, unknown> = { globalAlpha: 1 };
  const saved: unknown[] = [];
  const gradient = {
    addColorStop: (at: number, color: string) => {
      if (!(at >= 0 && at <= 1) || /NaN|undefined/.test(color)) bad.push(`stop ${at} ${color}`);
    },
  };
  const c = new Proxy(own, {
    get(_, k) {
      if (k in own) return own[k];
      if (k === 'canvas') return { width: 640, height: 300 };
      return (...args: unknown[]) => {
        const line = `${String(k)}(${args.map((a) => (typeof a === 'number' ? a.toFixed(2) : String(a))).join()})`;
        if (/NaN|undefined|Infinity/.test(line)) bad.push(line);
        log.push(line);
        if (k === 'save') saved.push(own.globalAlpha);
        if (k === 'restore') own.globalAlpha = saved.pop() ?? 1;
        if (k === 'getTransform') return { a: 1, d: 1, e: 0, f: 0 };
        if (k === 'createImageData') {
          const data = new Uint8ClampedArray(Number(args[0]) * Number(args[1]) * 4);
          return { data, toString: () => `${data.reduce((n, v, i) => (n * 31 + v + i) % 1e9, 0)}` };
        }
        if (k === 'measureText') return { width: String(args[0]).length * 12 };
        if (String(k).startsWith('create')) return gradient;
        return undefined;
      };
    },
    set(_, k, v) {
      if (typeof v === 'number' ? !Number.isFinite(v) : /NaN|undefined/.test(String(v)))
        bad.push(`${String(k)}=${String(v)}`);
      own[k] = v;
      log.push(`${String(k)}=${String(v)}`);
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { c, log, bad };
}
/* 有些示範另外開一張畫布（黑幕、剪影） */
beforeAll(() => {
  vi.stubGlobal('document', {
    createElement: () => {
      const p = pen();
      return {
        width: 1,
        height: 1,
        getContext: () => p.c,
        toString: () => p.log.slice(-60).join('|') + p.bad.join(),
      };
    },
  });
});
afterAll(() => {
  vi.unstubAllGlobals();
});
const start = (d: Demo, v: Vals = defaults(d)) =>
  makeRunner(makeKit(), d, v, { lanes: d.lanes.length, loop: d.loop });
const print = (r: ReturnType<typeof start>, d: Demo) => {
  const p = pen();
  d.lanes.forEach((_, i) => {
    r.draw(p.c, i, 640, d.h ?? 180);
  });
  expect(p.bad).toEqual([]);
  return p.log.join('\n');
};
const ALL = DEMOS.map((d) => [d.id, d] as const);

describe.each(ALL)('%s', (_, d) => {
  it('從頭演兩輪，會動；最小、最大的數字也跑得動', () => {
    const r = start(d);
    const seen = new Set<string>();
    for (let i = 0; i < 12; i++) {
      r.run(d.loop / 6);
      seen.add(print(r, d));
      d.lanes.forEach((_n, k) => {
        expect(r.say(k)[0]).not.toMatch(/undefined|NaN|Infinity/);
      });
    }
    expect(seen.size).toBeGreaterThan(1);
    for (const end of [0, 1] as const) {
      const v = Object.fromEntries(Object.entries(d.params).map(([k, p]) => [k, range(p)[end]]));
      const q = start(d, v);
      for (let i = 0; i < 4; i++) {
        q.run(d.loop / 4);
        print(q, d);
      }
      expect(`${d.code(v)}${d.ask(v)}`).not.toMatch(/undefined|NaN|Infinity/);
    }
  });
  it('同樣的時間同樣的畫面；自己操作也不會壞', () => {
    {
      const [a, b] = [start(d), start(d)];
      a.run(d.still);
      for (let i = 0; i < Math.floor(d.still * 120 + 1e-6); i++) b.run(1 / 120);
      expect(print(a, d)).toBe(print(b, d));
    }
    const r = start(d);
    const keys = (d.keys ?? []).map(([k]) => k);
    for (let i = 0; i < 40; i++) {
      const k = keys[(i * 7) % Math.max(1, keys.length)] as Key | undefined;
      if (k) r.key(k, i % 3 !== 2);
      if (d.tap) r.point({ x: (i * 97) % 640, y: (i * 53) % 180 }, i % 4 === 0);
      r.run(0.11);
      if (i % 10 === 0) print(r, d);
    }
    if (keys.length || d.tap) expect(r.auto).toBe(false);
    r.release();
    r.run(30);
    expect(r.auto).toBe(true);
  });
  it('文字齊全', () => {
    expect(d.name && d.tag && d.look && d.use && d.check).toBeTruthy();
    expect(d.tag).not.toMatch(/。$/);
    for (const list of [d.text, d.trap, d.signs]) {
      expect(list.length).toBeGreaterThan(0);
      expect(new Set(list).size).toBe(list.length);
    }
    expect(d.still).toBeLessThan(d.loop);
    expect(Object.keys(d.params).length).toBeGreaterThan(0);
    for (const p of Object.values(d.params)) {
      const [lo, hi] = range(p);
      expect(p.v).toBeGreaterThanOrEqual(lo);
      expect(p.v).toBeLessThanOrEqual(hi);
    }
    for (const p of d.presets ?? [])
      expect(tidyValues(d, { ...defaults(d), ...p.v }), p.name).toEqual({
        ...defaults(d),
        ...p.v,
      });
    for (const e of ENGINES) {
      const words = promptFor(d, defaults(d), e);
      expect(words).toContain(d.name);
      expect(words).not.toMatch(/undefined|NaN|\[object/);
    }
  });
  it('放進 HTML 的函式不用外面的東西', () => {
    /* 重新編譯成沒有外層範圍的函式，跑起來一樣 */
    const again = (fn: unknown) => new Function(`return (${String(fn)})`)();
    const copy = { init: again(d.init), make: again(d.make) } as Pick<Demo, 'init' | 'make'>;
    const r = again(makeRunner)(again(makeKit)(), copy, defaults(d), {
      lanes: d.lanes.length,
      loop: d.loop,
    }) as ReturnType<typeof start>;
    r.run(d.loop * 0.8);
    print(r, d);
  });
});

describe('找與指令', () => {
  it('代號不重複，前後接得起來，每章都有', () => {
    expect(new Set(DEMOS.map((d) => d.id)).size).toBe(DEMOS.length);
    expect(new Set(DEMOS.map((d) => d.name)).size).toBe(DEMOS.length);
    expect(DEMOS).toHaveLength(61);
    for (const d of DEMOS) expect(beside(beside(d.id, 1).id, -1)).toBe(d);
    for (const c of CHAPTERS) for (const d of c.demos) expect(chapterOf(d.id)).toBe(c);
  });
  it('用感覺找得到該試的那一招', () => {
    expect(findSigns('跳起來輕飄飄的')[0]!.demo.id).toBe('jump-arc');
    expect(findSigns('穿牆').map((s) => s.demo.id)).toContain('tunnel');
    expect(findSigns('打起來沒有感覺').length).toBeGreaterThan(0);
    expect(findSigns('ㄅㄆㄇ')).toEqual([]);
    expect(findSigns('  ')).toHaveLength(DEMOS.reduce((n, d) => n + d.signs.length, 0));
    expect(findDemos('保底').map((d) => d.id)).toContain('pity');
    expect(findDemos('')).toHaveLength(DEMOS.length);
  });
  it('指令帶著現在的數字與引擎', () => {
    const d = demoOf('jump-arc');
    const [k, p] = Object.entries(d.params).find(([, x]) => x.max !== undefined)!;
    const v = { ...defaults(d), [k]: p.max! };
    expect(promptFor(d, v, 'godot')).not.toBe(promptFor(d, defaults(d), 'godot'));
    expect(promptFor(d, v, 'godot')).toContain('GDScript');
    expect(promptFor(d, v, 'any')).not.toContain('GDScript');
  });
  it('小測驗：同一天同樣的題目，答案都在選項裡，其他選項在別章', () => {
    const day = dayseed(new Date(2026, 11, 24));
    expect(makeQuiz(day)).toEqual(makeQuiz(day));
    expect(makeQuiz(day)).not.toEqual(makeQuiz(day + 1));
    for (let s = 0; s < 200; s++) {
      const list = makeQuiz(s);
      expect(new Set(list.map((q) => q.demo.id)).size).toBe(5);
      for (const q of list) {
        expect(q.demo.lanes).toHaveLength(2);
        if (q.kind !== 'sign') continue;
        expect(q.picks).toHaveLength(4);
        expect(new Set(q.picks).size).toBe(4);
        expect(q.picks.filter((d) => chapterOf(d.id) === chapterOf(q.demo.id))).toEqual([q.demo]);
      }
    }
  });
});

describe('存檔與匯出', () => {
  it('壞掉的資料整理成可以用的；沒改過的示範不存', () => {
    expect(normalize(null)).toEqual(initialDoc());
    const d = normalize({
      demo: '沒有這個',
      values: { accel: { speed: 1e9 }, 'jump-arc': 'x', 沒有: {} },
      engine: 3,
      layout: 'side',
    });
    expect(d.demo).toBe(DEMOS[0]!.id);
    expect(Object.keys(d.values)).toEqual(['accel', 'jump-arc']);
    expect(normalize(d)).toEqual(d);
    expect(valuesOf(d, 'jump-arc')).toEqual(defaults(demoOf('jump-arc')));
    expect(d.layout).toBe('side');
  });
  it('動圖：往前、往回同一格都一樣，三種排法的大小', () => {
    const d = demoOf('hit-stop');
    const clip = feelClip(d, defaults(d), 'stack', true);
    const at = (t: number) => {
      const p = pen();
      clip.render!(p.c, t);
      expect(p.bad).toEqual([]);
      return p.log.join('\n');
    };
    const [a, b] = [at(0.4), at(1.1)];
    expect(at(0.4)).toBe(a);
    expect(at(1.1)).toBe(b);
    expect(a).not.toBe(b);
    const size = (l: 'stack' | 'side' | 'on', heads: boolean) => {
      const { width, height } = feelClip(d, defaults(d), l, heads);
      return [width, height];
    };
    expect(size('stack', false)).toEqual([640, 368]);
    expect(size('side', false)).toEqual([1288, 180]);
    expect(size('on', true)).toEqual([640, 214]);
  });
  it('HTML 只帶那一個示範；可以不給調整', () => {
    const doc = { ...initialDoc(), demo: 'platform' };
    const full = buildHtml(doc).standalone;
    expect(full).toContain('穿盔甲的騎士');
    expect(full.length).toBeLessThan(120_000);
    expect(full).toContain('"knobs":{');
    expect(buildHtml({ ...doc, knobs: false }).standalone).not.toContain('"knobs":{');
    expect(full).not.toMatch(/https?:\/\//);
  });
});
