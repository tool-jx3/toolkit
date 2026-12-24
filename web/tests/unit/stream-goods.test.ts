/** 直播小物：日期、排版不超出圖、每種樣子都畫得出來、動畫的頭尾、讀檔 */
import { describe, expect, it } from 'vitest';
import { estimateTextWidth } from '@/core/vector';
import { alertClip } from '@/tools/stream-goods/alert';
import {
  BADGE_PX,
  badgePicture,
  on,
  panelPicture,
  panelsPicture,
  rangeText,
  sheetPicture,
  slotsOf,
  themeFor,
  wrap,
} from '@/tools/stream-goods/art';
import {
  BADGES,
  dayAfter,
  initialDoc,
  KINDS,
  LANGS,
  LAYOUTS,
  MAX_PANELS,
  MAX_TIERS,
  MOVES,
  mondayOf,
  newPanel,
  normalize,
  parseDate,
  RAMPS,
  SIZE_IDS,
  SIZES,
} from '@/tools/stream-goods/model';
import { THEME_IDS } from '@/tools/stream-goods/themes';

const none = new Map<string, ImageBitmap>();
const long = () => {
  const d = initialDoc();
  for (const v of d.sheet.days) {
    v.off = false;
    v.time = '晚上八點半以後看看';
    v.title = '很長很長的節目名稱：和好朋友一起跑團《雨夜的旅館與消失的十三號房》完結篇';
    v.note = '記得先看過角色介紹再來，也歡迎第一次來的朋友留言打招呼';
  }
  d.sheet.foot = '底下的字也寫得很長很長'.repeat(5);
  return d;
};

describe('日期', () => {
  it('跨月跨年、星期對得上', () => {
    expect(dayAfter('2026-12-28', 0)).toEqual({ month: 12, date: 28, week: 1 });
    expect(dayAfter('2026-12-28', 6)).toEqual({ month: 1, date: 3, week: 0 });
    expect(rangeText(initialDoc())).toBe('12/28 – 1/3');
  });
  it('不存在的日子讀不懂', () => {
    expect(parseDate('2026-02-29')).toBeNull();
    expect(parseDate('2028-02-29')).toEqual([2028, 2, 29]);
    expect(parseDate('明天')).toBeNull();
  });
  it('這個與下個星期一；星期天算在前一個星期', () => {
    expect(mondayOf(new Date(2026, 11, 24))).toBe('2026-12-21');
    expect(mondayOf(new Date(2026, 11, 24), 1)).toBe('2026-12-28');
    expect(mondayOf(new Date(2026, 11, 27))).toBe('2026-12-21');
    expect(mondayOf(new Date(2026, 11, 28))).toBe('2026-12-28');
  });
  it('三種星期的寫法、不列沒開台的', () => {
    const d = initialDoc();
    const first = LANGS.map((lang) => {
      d.sheet.lang = lang;
      return slotsOf(d)[0]?.week;
    });
    expect(first).toEqual(['週一', 'MON', '月']);
    d.sheet.hideOff = true;
    expect(slotsOf(d)).toHaveLength(5);
  });
});

describe('排版', () => {
  it('斷行：先在冒號、書名號斷，不要只剩一個字，太長的加刪節號', () => {
    expect(wrap('跑團《雨夜的旅館》', 30, 220, 2)).toEqual(['跑團', '《雨夜的旅館》']);
    expect(wrap('雜談：年末回顧', 30, 180, 2)).toEqual(['雜談：', '年末回顧']);
    expect(wrap('今天要來畫新的棋', 30, 210, 2)).toEqual(['今天要來', '畫新的棋']);
    expect(wrap('一二三四五六七八九十'.repeat(3), 30, 150, 2)[1]).toMatch(/…$/);
  });
  it('每種大小、排法、天數，字再長都不會跑出圖外', () => {
    for (const size of SIZE_IDS)
      for (const layout of LAYOUTS)
        for (const n of [7, 4, 1, 0]) {
          const d = long();
          Object.assign(d.sheet, { size, layout, hideOff: true });
          d.sheet.days.forEach((v, i) => {
            v.off = i >= n;
          });
          const p = sheetPicture(d, none);
          const [w, h] = SIZES[size];
          expect([p.width, p.height]).toEqual([w, h]);
          /* 前面是滿版的底與花紋，只看字與卡片 */
          for (const s of p.items) {
            if (s.type !== 'text') continue;
            const at = `${size} ${layout} ${n} ${s.text}`;
            const wide = estimateTextWidth(s.text, s.size);
            const x = s.x - (s.anchor === 'middle' ? wide / 2 : s.anchor === 'end' ? wide : 0);
            expect(x, at).toBeGreaterThanOrEqual(0);
            expect(x + wide, at).toBeLessThanOrEqual(w);
            expect(s.y + s.size / 2, at).toBeLessThanOrEqual(h);
          }
        }
  });
  it('14 種樣子的四樣都畫得出來，框也沒有壞掉的數字', () => {
    expect(THEME_IDS).toHaveLength(14);
    for (const theme of THEME_IDS) {
      const d = { ...initialDoc(), theme };
      const all = [
        sheetPicture(d, none),
        panelsPicture(d),
        badgePicture(d, 5, 72),
        alertClip(d, none).frame(1.5),
      ];
      for (const p of all) {
        expect(p.items.length, theme).toBeGreaterThan(0);
        expect(JSON.stringify(p), theme).not.toMatch(/NaN|undefined|null/);
      }
    }
  });
});

describe('面板與徽章', () => {
  it('面板寬 640（兩倍的 320），高照設定', () => {
    const d = initialDoc();
    d.panel.height = 100;
    const p = panelPicture(d, newPanel('標題'));
    expect([p.width, p.height]).toEqual([640, 200]);
    d.panel.list = [];
    expect(panelsPicture(d).height).toBeGreaterThan(0);
  });
  it('每種外形、顏色、級數；後半有亮邊、最高級多一頂皇冠', () => {
    const d = initialDoc();
    for (const shape of BADGES)
      for (const ramp of RAMPS)
        for (const tiers of [1, 2, MAX_TIERS]) {
          d.badge = { ...d.badge, shape, ramp, tiers };
          for (let i = 0; i < tiers; i++)
            for (const px of BADGE_PX) {
              const p = badgePicture(d, i, px);
              expect(p.width).toBe(px);
              expect(JSON.stringify(p)).not.toMatch(/NaN|undefined/);
            }
        }
    const parts = (i: number) => JSON.stringify(badgePicture(d, i, 72)).length;
    expect(parts(6)).toBeGreaterThan(parts(1));
    expect(parts(8)).toBeGreaterThan(parts(6));
  });
  it('自己選的顏色、小圖案蓋過樣子的；字在深淺底上換顏色', () => {
    const d = { ...initialDoc(), main: '#102030', charm: 'moon' as const };
    expect(themeFor(d)).toMatchObject({ main: '#102030', charm: 'moon' });
    expect(on('#102030')).toBe('#ffffff');
    expect(on('#ffe9a0')).not.toBe('#ffffff');
  });
});

describe('提示動畫', () => {
  const words = (v: unknown) => JSON.stringify(v).includes('謝謝追隨');
  it('五種進場：開始與結束都是空的，中間停在同一個地方', () => {
    for (const move of MOVES) {
      const d = initialDoc();
      d.alert.move = move;
      d.alert.burst = false;
      const c = alertClip(d, none);
      expect(c.loop).toBe(false);
      expect(words(c.frame(0)), move).toBe(false);
      expect(words(c.frame(c.duration)), move).toBe(false);
      expect(words(c.frame(2)), move).toBe(true);
      expect(JSON.stringify(c.frame(2))).toBe(JSON.stringify(c.frame(3)));
      expect(JSON.stringify(c.frame(0.3))).not.toBe(JSON.stringify(c.frame(2)));
    }
  });
  it('六種都有自己的字；第二行可以清空；小圖案每次一樣', () => {
    const d = initialDoc();
    expect(new Set(KINDS.map((k) => d.alert.words[k].head)).size).toBe(6);
    d.alert.words.follow.line = '';
    const a = JSON.stringify(alertClip(d, none).frame(1.2));
    expect(a).not.toContain('新朋友');
    expect(JSON.stringify(alertClip(d, none).frame(1.2))).toBe(a);
  });
});

describe('讀檔', () => {
  it('存了再讀一模一樣；空的補成範例', () => {
    const d = initialDoc();
    d.theme = 'neon';
    d.sheet.hideOff = true;
    d.badge.emblem = 'crown';
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
    expect(normalize(null)).toEqual(initialDoc());
  });
  it('壞掉的值夾回來', () => {
    const d = normalize({
      theme: 'x',
      main: 'red',
      sheet: { start: '2026-13-40', zoom: 9999, days: [{ off: false, title: '一'.repeat(99) }] },
      panel: { list: Array.from({ length: 40 }, () => ({ emblem: '沒有這個' })), height: 3 },
      badge: { tiers: 99 },
      alert: { seconds: -1 },
    });
    expect(d.theme).toBe('strawberry');
    expect(d.main).toBeNull();
    expect(d.sheet.start).toBe('2026-12-28');
    expect(d.sheet.zoom).toBe(200);
    expect(d.sheet.days).toHaveLength(7);
    expect(d.sheet.days[0]?.title).toHaveLength(40);
    expect(d.sheet.days[6]?.off).toBe(true);
    expect(d.panel.list).toHaveLength(MAX_PANELS);
    expect(d.panel.list[0]?.emblem).toBeNull();
    expect([d.panel.height, d.badge.tiers, d.alert.seconds]).toEqual([50, 9, 3]);
  });
});
