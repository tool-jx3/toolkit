/** 歌詞演出「星線連字」「聚光成句」（lyric-fx 規格 7.8） */
import { describe, expect, it } from 'vitest';
import {
  type AnyLyricStyle,
  buildLyricLines,
  DEFAULT_LYRIC_STYLE,
  getLyricStyle,
  LYRIC_STYLES,
  roughMeasure,
} from '@/core/lyricfx';
import type { GatherPlan } from '@/core/lyricfx/styles/gather';
import type { StarPlan } from '@/core/lyricfx/styles/starline/plan';

const env = roughMeasure();
const WIDE = { width: 1920, height: 1080 };
const TALL = { width: 1080, height: 1920 };
const LRC = [
  '[00:01.00]星光落在沒有人的海面上',
  '[00:05.00]走',
  '[00:05.40]很短的一句',
  '[00:09.00]We will meet again under the same sky',
  '[00:14.00]這一句特別長特別長特別長特別長特別長特別長特別長特別長特別長特別長特別長',
  '[00:20.00]最後一句',
].join('\n');
const { lines } = buildLyricLines(LRC, {});
const planOf = <P>(style: AnyLyricStyle, seed = 7, size = WIDE, raw: unknown = null) =>
  style.plan(lines, style.normalize(raw), seed, size, env, {}) as P;

it('預設的風格還是「散落」；看不懂的 id 也用它', () => {
  expect(DEFAULT_LYRIC_STYLE).toBe('scatter');
  expect(LYRIC_STYLES.map((s) => s.id)).toEqual(['scatter', 'starline', 'gather']);
  expect(getLyricStyle('沒有這個').id).toBe('scatter');
});

describe.each(['starline', 'gather'])('%s', (id) => {
  const style = getLyricStyle(id);
  it('預設值整理後不變；壞掉的設定回到預設', () => {
    const d = style.defaults();
    expect(style.normalize(d)).toEqual(d);
    expect(style.normalize({ font: 3, fontSize: 'x', textColor: 'red' })).toEqual(d);
  });
  it('同樣的種子排出同樣的位置，換種子就不同', () => {
    const [a, b, c] = [planOf(style), planOf(style), planOf(style, 8)];
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(JSON.stringify(c)).not.toBe(JSON.stringify(a));
  });
  it('一次只看得到自己時間裡的句子；沒有歌詞也不會壞', () => {
    const plan = planOf(style);
    const [first, second] = lines;
    expect(style.visibleAt?.(plan, first!.key, first!.t + 1)).toBe(true);
    expect(style.visibleAt?.(plan, first!.key, 60)).toBe(false);
    expect(style.visibleAt?.(plan, second!.key, first!.t)).toBe(false);
    const none = style.plan([], style.normalize(null), 1, WIDE, env, {});
    expect(style.settledAt?.(none) ?? 0).toBeGreaterThanOrEqual(0);
  });
});

it('星線連字：每個字都在畫面裡，在下一句開始前出完，一句只有一個最大的字', () => {
  for (const size of [WIDE, TALL])
    for (let seed = 1; seed <= 20; seed++) {
      const plan = planOf<StarPlan>(getLyricStyle('starline'), seed, size);
      expect(plan.lines).toHaveLength(lines.length);
      for (const l of plan.lines) {
        const big = Math.max(...l.nodes.map((n) => n.size));
        expect(l.nodes.filter((n) => n.size === big).length).toBe(1);
        for (const n of l.nodes) {
          expect(n.x).toBeGreaterThan(0);
          expect(n.x).toBeLessThan(size.width);
          expect(n.y).toBeGreaterThan(0);
          expect(n.y).toBeLessThan(size.height);
          expect(n.at).toBeGreaterThanOrEqual(l.start);
          expect(n.at).toBeLessThanOrEqual(l.end);
        }
      }
    }
});

it('聚光成句：停住的位置不超出畫面，長句會折行', () => {
  for (const size of [WIDE, TALL]) {
    const plan = planOf<GatherPlan>(getLyricStyle('gather'), 3, size);
    for (const l of plan.lines)
      for (const g of l.glyphs) {
        expect(g.x).toBeGreaterThan(0);
        expect(g.x).toBeLessThan(size.width);
      }
  }
  const long = planOf<GatherPlan>(getLyricStyle('gather')).lines.at(-2)!;
  expect(new Set(long.glyphs.map((g) => g.y)).size).toBeGreaterThan(1);
});
