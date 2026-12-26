/** 科幻彈出視窗：資料整理、時間表、版面、範本、匯出的試法與盤面位置 */
import { describe, expect, it } from 'vitest';
import { buttonsOf, layoutPanel, type Measure, parseBody, rowsOf } from '@/tools/holo-popup/layout';
import {
  base,
  CLOSINGS,
  FRAMES,
  IDLES,
  imagePage,
  MAX_PAGES,
  newPage,
  normalize,
  OPENINGS,
  PATTERNS,
  pageName,
  RATIOS,
  SLOTS,
} from '@/tools/holo-popup/model';
import { cellsOf, placeCells, silentFiles, triesFor } from '@/tools/holo-popup/output';
import { lettersOf } from '@/tools/holo-popup/panel';
import { applyLook, CONTENTS, contentPage, PRESETS } from '@/tools/holo-popup/presets';
import {
  CLOSING_LABEL,
  FRAME_LABEL,
  IDLE_LABEL,
  OPENING_LABEL,
  PATTERN_LABEL,
  RATIO_LABEL,
  SLOT_LABEL,
} from '@/tools/holo-popup/strings';
import { momentAt, planOf, restTime } from '@/tools/holo-popup/timeline';

const again = <T>(v: T): T => JSON.parse(JSON.stringify(v));
/** 每個字都一樣寬 */
const measure: Measure = (_, text, size) => [...text].length * size;

describe('資料', () => {
  it('存了讀回來一模一樣', () => {
    for (const p of PRESETS) {
      const d = applyLook(base(), p.id);
      expect(normalize(again(d))).toEqual(again(d));
    }
  });
  it('壞資料整理成可以用的', () => {
    for (const bad of [null, 3, [], { pages: 'x', colors: 7 }, { pages: [] }])
      expect(normalize(bad).pages.length).toBe(1);
    const d = normalize({
      frame: 'nope',
      speed: 9999,
      current: 99,
      colors: { main: 'red' },
      pages: Array.from({ length: 40 }, () => ({ id: 'a', title: '字'.repeat(99), slot: 'nope' })),
    });
    expect(d.frame).toBe(base().frame);
    expect(d.speed).toBe(200);
    expect(d.colors.main).toBe(base().colors.main);
    expect(d.pages).toHaveLength(MAX_PAGES);
    expect(new Set(d.pages.map((p) => p.id)).size).toBe(MAX_PAGES);
    expect(d.current).toBe(MAX_PAGES - 1);
    expect(d.pages[0]!.title.length).toBeLessThanOrEqual(40);
    expect(d.pages[0]!.slot).toBe('none');
  });
  it('每一種都有名稱', () => {
    for (const [ids, label] of [
      [FRAMES, FRAME_LABEL],
      [PATTERNS, PATTERN_LABEL],
      [SLOTS, SLOT_LABEL],
      [RATIOS, RATIO_LABEL],
      [OPENINGS, OPENING_LABEL],
      [IDLES, IDLE_LABEL],
      [CLOSINGS, CLOSING_LABEL],
    ] as [readonly string[], Record<string, string>][]) {
      expect(Object.keys(label)).toEqual([...ids]);
      expect(new Set(Object.values(label)).size).toBe(ids.length);
    }
  });
  it('檔名：自己取的、標題、第幾張；圖用原本的檔名', () => {
    expect(pageName(newPage({ name: 'A', title: 'B' }), 0)).toBe('A');
    expect(pageName(newPage({ title: 'B' }), 0)).toBe('B');
    expect(pageName(newPage(), 2)).toBe('第 3 張');
    const p = imagePage({ id: 'x', name: '秘密.HO1.png', width: 10, height: 10 });
    expect([p.kind, p.name]).toEqual(['image', '秘密.HO1']);
  });
});

describe('時間', () => {
  const d = base();
  it('和原作一樣：光 0.25 秒、上下展開 0.5 秒、穩定 0.35 秒，慢一倍就是兩倍久', () => {
    const p = planOf(d, 0);
    expect(p.open - p.light).toBeCloseTo(0.25);
    expect(p.settle - p.open).toBeCloseTo(0.5);
    expect(p.type - p.settle).toBeCloseTo(0.35);
    expect(p.total - p.hold).toBeCloseTo(1.5);
    const slow = planOf({ ...d, speed: 50 }, 0);
    expect(slow.type).toBeCloseTo(p.type * 2);
    /* 停多久是自己設的，不跟著速度變 */
    expect(slow.close - slow.hold).toBeCloseTo(p.close - p.hold);
  });
  it('每一段照順序接起來，沒有空隙', () => {
    for (const opening of OPENINGS)
      for (const closing of CLOSINGS)
        for (const typing of [true, false]) {
          const p = planOf({ ...d, opening, closing, typing }, 9);
          const at = [p.light, p.open, p.settle, p.type, p.hold, p.close, p.total];
          expect(at).toEqual([...at].sort((a, b) => a - b));
          const order = ['wait', 'light', 'open', 'settle', 'type', 'hold', 'close', 'rest'];
          let last = 0;
          for (let t = 0; t <= p.total; t += 0.01) {
            const m = momentAt(p, t, closing === 'stay');
            expect(m.u).toBeGreaterThanOrEqual(0);
            expect(m.u).toBeLessThanOrEqual(1);
            const now = order.indexOf(m.phase);
            expect(now).toBeGreaterThanOrEqual(last);
            last = now;
          }
          expect(momentAt(p, restTime(p), closing === 'stay').phase).toBe('hold');
        }
  });
  it('留著不關時最後一格是成品；要打字才多一段', () => {
    const p = planOf(d, 9);
    expect(momentAt(p, p.total, true).phase).toBe('rest');
    expect(p.hold).toBe(p.type);
    expect(planOf({ ...d, typing: true }, 9).hold).toBeGreaterThan(p.hold);
    expect(planOf({ ...d, typing: true }, 0).hold).toBe(p.hold);
  });
});

describe('內容', () => {
  it('內文的記號', () => {
    const list = parseBody('# 使命\n- 找到**他**\n---\n!小心\n\n平常');
    expect(list.map((p) => [p.role, p.line.runs.map((r) => r.text)])).toEqual([
      ['head', ['使命']],
      ['item', ['找到', '他']],
      ['rule', []],
      ['alert', ['小心']],
      ['plain', []],
      ['plain', ['平常']],
    ]);
    expect(list[1]!.line.runs.map((r) => r.bold)).toEqual([false, true]);
  });
  it('資料一行一筆、按鈕最多 4 顆', () => {
    expect(rowsOf('等級：紅色\n時間: 3:12\n沒有冒號\n\n')).toEqual([
      { name: '等級', value: '紅色' },
      { name: '時間', value: '3:12' },
      { name: '', value: '沒有冒號' },
    ]);
    expect(buttonsOf('甲｜乙|丙｜｜丁｜戊')).toEqual(['甲', '乙', '丙', '丁']);
  });
});

describe('版面', () => {
  it('每一種外框、比例、現成的內容：東西都在框裡，字不會超出去', () => {
    for (const frame of FRAMES)
      for (const ratio of RATIOS)
        for (const c of CONTENTS) {
          const d = { ...base(), frame, ratio };
          const l = layoutPanel(contentPage(c.id), d, measure);
          expect(l.w).toBe(d.width);
          for (const it of l.items) {
            expect(it.x).toBeGreaterThanOrEqual(0);
            expect(it.y).toBeGreaterThanOrEqual(0);
            expect(it.x).toBeLessThanOrEqual(l.w);
            expect(it.y).toBeLessThanOrEqual(l.h);
            if (it.kind === 'text' && it.align === 'left')
              expect(it.x + measure(it.role, it.text, it.size, it.bold)).toBeLessThanOrEqual(
                l.w + 1,
              );
          }
          expect(l.lines).toBe(Math.max(...l.items.map((it) => it.order)));
        }
  });
  it('固定比例：放得下就剛好那個比例，放不下就變高，不會切掉', () => {
    const one = (ratio: (typeof RATIOS)[number], body: string) =>
      layoutPanel(newPage({ title: '標題', body }), { ...base(), ratio }, measure);
    const few = one('4:3', '短短的');
    expect(few.w / few.h).toBeCloseTo(4 / 3, 1);
    const many = one('16:9', '一行\n'.repeat(60));
    expect(many.h).toBeGreaterThan((many.w * 9) / 16);
  });
  it('什麼都沒打也畫得出來', () => {
    const l = layoutPanel(newPage(), base(), measure);
    expect(l.h).toBeGreaterThan(0);
    expect(Number.isFinite(l.h)).toBe(true);
  });
});

describe('範本', () => {
  it('名稱不重複，只換外觀與動態', () => {
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
    expect(new Set(PRESETS.map((p) => p.name)).size).toBe(PRESETS.length);
    const mine = {
      ...base(),
      pages: [newPage({ title: '自己的' }), contentPage('call')],
      current: 1,
      width: 500,
      repeat: true,
      hold: 40,
      speed: 150,
    };
    for (const p of PRESETS) {
      const d = applyLook(mine, p.id);
      expect(d.pages).toEqual(mine.pages);
      expect([d.current, d.width, d.repeat, d.hold, d.speed]).toEqual([1, 500, true, 40, 150]);
      expect(d.preset).toBe(p.id);
    }
  });
  it('每一種外框、花紋、展開方式至少有一個範本用到', () => {
    const all = PRESETS.map((p) => applyLook(base(), p.id));
    for (const f of FRAMES) expect(all.some((d) => d.frame === f)).toBe(true);
    for (const f of PATTERNS) expect(all.some((d) => d.pattern === f)).toBe(true);
    for (const f of OPENINGS) expect(all.some((d) => d.opening === f)).toBe(true);
  });
  it('現成的內容把 12 種圖都用到，字都交給字型去載', () => {
    const used = new Set(CONTENTS.map((c) => c.page.slot));
    const now = base().pages[0]!.slot;
    for (const s of SLOTS)
      if (s !== 'image') expect(used.has(s) || s === 'none' || s === now).toBe(true);
    for (const c of CONTENTS) {
      const page = contentPage(c.id);
      const t = lettersOf({ ...base(), pages: [page] });
      const all = t.title + t.body + t.code;
      for (const ch of page.tag + page.title + page.body + page.rows + page.buttons + page.foot)
        expect(all).toContain(ch);
    }
  });
});

describe('匯出', () => {
  it('試法一次比一次省', () => {
    for (const f of ['webp', 'apng'] as const) {
      const work = triesFor(f).map(
        (t) => t.scale ** 2 * t.fps * (t.quality ?? 1) * (t.colors ?? 1),
      );
      expect(work).toEqual([...work].sort((a, b) => b - a));
      expect(triesFor(f)[0]!.scale).toBe(1);
    }
  });
  it('面板是整數格，長寬比接近原本的', () => {
    for (const [w, h] of [
      [704, 726],
      [640, 360],
      [300, 900],
      [40, 40],
      [1240, 233],
    ] as const) {
      const [a, b] = cellsOf(w, h);
      expect(Number.isInteger(a) && Number.isInteger(b) && a > 0 && b > 0).toBe(true);
      expect(Math.abs(a / b / (w / h) - 1)).toBeLessThan(0.08);
    }
  });
  it('排在盤面中間，不會疊在一起', () => {
    const sizes = [29, 29, 29, 20, 40, 10].map((w, i) => [w, 20 + i] as const);
    const at = placeCells(sizes);
    for (let i = 0; i < sizes.length; i++)
      for (let j = i + 1; j < sizes.length; j++) {
        const [a, b] = [at[i]!, at[j]!];
        const apart =
          a[0] + sizes[i]![0] <= b[0] ||
          b[0] + sizes[j]![0] <= a[0] ||
          a[1] + sizes[i]![1] <= b[1] ||
          b[1] + sizes[j]![1] <= a[1];
        expect(apart).toBe(true);
      }
    expect(placeCells([[30, 20]])).toEqual([[-15, -10]]);
  });
  it('無聲 MP3：每一種長度各一個', async () => {
    const files = await silentFiles([{ duration: 1 }, { duration: 2.004 }, { duration: 2 }]);
    expect(files.map((f) => f.name)).toEqual(['無聲-1 秒.mp3', '無聲-2 秒.mp3']);
    for (const f of files) expect(f.data.length).toBeGreaterThan(1000);
  });
});
