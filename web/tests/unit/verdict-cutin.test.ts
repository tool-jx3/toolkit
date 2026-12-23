/** 劇本判定 cut-in：資料整理、時間表、範本、字的排法、排在一起的格子 */
import { describe, expect, it } from 'vitest';
import { SHEET_CELL, sheetGrid } from '@/tools/verdict-cutin/draw/clip';
import { lettersOf, pieces, titleGlyphs } from '@/tools/verdict-cutin/draw/letters';
import { tile } from '@/tools/verdict-cutin/draw/surface';
import {
  BODIES,
  base,
  cueOf,
  EXITS,
  MAX_VERDICTS,
  normalize,
  SETS,
  SURFACES,
  TITLE_LAYOUTS,
  verdict,
} from '@/tools/verdict-cutin/model';
import { triesFor } from '@/tools/verdict-cutin/output';
import { applyPreset, PRESETS } from '@/tools/verdict-cutin/presets';
import { acts, restTime } from '@/tools/verdict-cutin/timeline';

describe('資料', () => {
  it('存了讀回來一模一樣', () => {
    for (const p of PRESETS) {
      const d = applyPreset(p.id);
      expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(JSON.parse(JSON.stringify(d)));
    }
  });
  it('壞資料整理成可以用的', () => {
    for (const bad of [null, 3, [], { verdicts: 'x', colors: 7 }, { verdicts: [] }])
      expect(normalize(bad).verdicts.length).toBeGreaterThan(0);
    const d = normalize({
      body: 'nope',
      seconds: 9999,
      current: 50,
      colors: { main: 'red' },
      verdicts: [
        { id: 'a', title: '一'.repeat(99), effects: ['shake', 'nope', 'shake'] },
        { id: 'a', tone: 'nope' },
        ...Array.from({ length: 40 }, () => ({ title: '多' })),
      ],
    });
    expect(d.body).toBe('planet');
    expect(d.seconds).toBe(80);
    expect(d.colors.main).toBe(base().colors.main);
    expect(d.verdicts).toHaveLength(MAX_VERDICTS);
    expect(d.current).toBe(MAX_VERDICTS - 1);
    expect(d.verdicts[0]!.title).toHaveLength(10);
    expect(d.verdicts[0]!.effects).toEqual(['shake']);
    expect(d.verdicts[1]!.tone).toBe('main');
    expect(new Set(d.verdicts.map((v) => v.id)).size).toBe(MAX_VERDICTS);
  });
  it('切入的名稱：骰子顯示的字優先，沒填就用大字', () => {
    expect(cueOf(verdict('成功', '', '', 'main', [], '一般成功'), 'dice')).toBe('＞ 一般成功');
    expect(cueOf(verdict('大成功', '', '', 'sub'), 'dice')).toBe('＞ 大成功');
    expect(cueOf(verdict('大成功', '', '', 'sub'), 'at')).toBe('@大成功');
    expect(cueOf(verdict('', '', '', 'main'), 'at')).toBe('@判定');
  });
  it('同一套裡的名稱不重複，不然會一次播兩張', () => {
    for (const make of Object.values(SETS)) {
      const names = make().map((v) => cueOf(v, 'dice'));
      expect(new Set(names).size).toBe(names.length);
    }
  });
});

describe('範本', () => {
  it('每一個都有縮圖、id 不重複，形狀都用得到', () => {
    const thumbs = Object.keys(import.meta.glob('../../src/tools/verdict-cutin/thumbs/*.webp'));
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
    for (const p of PRESETS) expect(thumbs.some((t) => t.endsWith(`/${p.id}.webp`))).toBe(true);
    const used = new Set(PRESETS.map((p) => applyPreset(p.id).body));
    expect(used.size).toBeGreaterThanOrEqual(BODIES.length - 3);
  });
  it('保留現在的文字：只換外觀', () => {
    const now = { ...base(), title: '自己的劇本', motto: '一句話', seconds: 50 };
    const d = applyPreset('eye', now);
    expect(d).toMatchObject({ title: '自己的劇本', motto: '一句話', seconds: 50, body: 'eye' });
    expect(d.verdicts).toBe(now.verdicts);
  });
});

describe('時間表', () => {
  it('每一段照順序，最短到最長都一樣', () => {
    for (const seconds of [15, 25, 36, 80])
      for (const title of ['', '劇本'])
        for (const exit of EXITS) {
          const a = acts({ seconds, title, exit });
          expect(a.light).toBeGreaterThan(0);
          expect(a.light).toBeLessThan(a.turn[0]);
          expect(a.type[0]).toBeLessThan(a.type[1]);
          expect(a.type[1]).toBeLessThan(a.turn[0]);
          expect(a.turn[0]).toBeLessThan(a.turn[1]);
          expect(a.land[0]).toBeLessThan(a.land[1]);
          expect(a.land[1]).toBeLessThan(a.exit[0]);
          expect(restTime(a)).toBeGreaterThan(a.land[1]);
          expect(restTime(a)).toBeLessThan(a.exit[0]);
          if (exit === 'stay') expect(a.exit[0]).toBe(a.total);
          else expect(a.exit[1]).toBeLessThan(a.total);
        }
  });
  it('沒有劇本名就早一點亮出結果', () => {
    expect(acts({ seconds: 36, title: ' ', exit: 'fade' }).turn[0]).toBeLessThan(
      acts({ seconds: 36, title: '劇本', exit: 'fade' }).turn[0],
    );
  });
});

describe('字', () => {
  it('英文與數字整串一塊，中文一個字一塊', () => {
    expect(pieces('第 13 號 Room')).toEqual(['第', '13', '號', 'Room']);
    expect(pieces('')).toEqual([]);
  });
  it('四種排法都不會超出形狀，每個字都有出場順序', () => {
    for (const titleLayout of TITLE_LAYOUTS)
      for (const title of ['夜', '最後一班\n前往木星的\n夜行列車', '一二三四五六七八九十\n甲']) {
        const g = titleGlyphs({ ...base(), titleLayout, title });
        expect(g.map((x) => x.text).join('')).toBe(title.replace(/\s/g, ''));
        for (const x of g) {
          expect(Math.hypot(x.x, x.y)).toBeLessThan(1.15);
          expect(x.at).toBeGreaterThanOrEqual(0);
          expect(x.at).toBeLessThanOrEqual(1);
        }
      }
    expect(titleGlyphs({ ...base(), title: '\n \n' })).toEqual([]);
  });
  it('要載的字：劇本名、大字、小字都在', () => {
    const t = lettersOf(base());
    expect(t.title).toContain('木星');
    expect(t.big).toContain('極限成功');
    for (const w of ['座位', '骰出 01', 'Fumble']) expect(t.small).toContain(w);
  });
});

describe('畫面', () => {
  it('排在一起：每一格都在裡面、不重疊，最後一列置中', () => {
    for (let n = 1; n <= MAX_VERDICTS; n++) {
      const g = sheetGrid(n);
      expect(g.cells).toHaveLength(n);
      expect(new Set(g.cells.map(String)).size).toBe(n);
      for (const [x, y] of g.cells) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x + SHEET_CELL).toBeLessThanOrEqual(g.width);
        expect(y + SHEET_CELL).toBeLessThanOrEqual(g.height);
      }
    }
    expect(sheetGrid(5).cells[3]).toEqual([SHEET_CELL / 2, SHEET_CELL]);
  });
  it('花紋左右、上下接得起來（球面轉一圈不會有接縫）', () => {
    for (const id of SURFACES) {
      const px = tile(id, 3);
      const n = Math.sqrt(px.length);
      /* 接縫兩邊的差，不比裡面相鄰兩行的差大多少 */
      const gap = (a: (i: number) => number, b: (i: number) => number) => {
        let sum = 0;
        for (let i = 0; i < n; i++) sum += Math.abs(px[a(i)]! - px[b(i)]!);
        return sum / n;
      };
      let inner = 0;
      for (let k = 0; k < n - 1; k += 16)
        inner = Math.max(
          inner,
          gap(
            (i) => i * n + k,
            (i) => i * n + k + 1,
          ),
          gap(
            (i) => k * n + i,
            (i) => (k + 1) * n + i,
          ),
        );
      expect(
        gap(
          (i) => i * n,
          (i) => i * n + n - 1,
        ),
        id,
      ).toBeLessThanOrEqual(inner * 2 + 2);
      expect(
        gap(
          (i) => i,
          (i) => (n - 1) * n + i,
        ),
        id,
      ).toBeLessThanOrEqual(inner * 2 + 2);
    }
  });
  it('匯出一次比一次小', () => {
    for (const canvas of ['square', 'large', 'wide', 'banner'] as const)
      for (const format of ['apng', 'webp', 'gif'] as const) {
        const t = triesFor({ ...base(), canvas }, format);
        for (let i = 1; i < t.length; i++) {
          expect(t[i]!.scale).toBeLessThanOrEqual(t[i - 1]!.scale);
          /* 縮小之後可以把影格率調回來 */
          if (t[i]!.scale === t[i - 1]!.scale) expect(t[i]!.fps).toBeLessThanOrEqual(t[i - 1]!.fps);
        }
      }
  });
});
