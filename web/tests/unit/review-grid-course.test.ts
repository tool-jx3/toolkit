/**
 * 劇本心得九宮格的「TRPG 人生全餐」（規格 1.10、3.10）：用假的字寬排菜單，檢查 1200 × 1600、8 道的分類名與順序、
 * 前 8 格依序放進 8 道（第 9 格以後不畫）、空白欄位不畫、個人資料、點選區；九宮格與清單照舊走 layoutCard；用到的字。
 */
import { describe, expect, it } from 'vitest';
import type { SceneNode, TextFont, TextNode } from '@/core/scene';
import {
  COURSE,
  COURSE_TEXT,
  layoutCourse,
  layoutView,
  viewFontUses,
} from '@/tools/review-grid/course';
import { cardFontUses, type LayoutEnv, layoutCard } from '@/tools/review-grid/layout';
import {
  COURSES,
  emptyCell,
  initialState,
  normalizeState,
  type ReviewState,
  VIEW_MODES,
} from '@/tools/review-grid/model';

const measure = (f: TextFont, t: string) => Array.from(t).length * f.size * 0.6;
const env: LayoutEnv = { measure, image: () => null };
const texts = (nodes: readonly SceneNode[]): TextNode[] =>
  nodes.filter((n): n is TextNode => n.kind === 'text');
const textOf = (nodes: readonly SceneNode[], s: string) => texts(nodes).find((n) => n.text === s);

function state(patch: (d: ReviewState) => void): ReviewState {
  const d = initialState();
  d.view = 'course';
  patch(d);
  return d;
}

describe('全餐的菜單', () => {
  it('分類名：本站自訂的 8 道（台灣西餐套餐的說法）', () => {
    expect(COURSES).toEqual([
      '開胃菜',
      '沙拉',
      '湯品',
      '海鮮料理',
      '冰沙',
      '肉類主菜',
      '甜點',
      '餐後飲品',
    ]);
    expect(VIEW_MODES).toEqual(['grid', 'list', 'course']);
  });

  it('固定 1200 × 1600；標題、8 道的序號與分類名、最後一句；空的格子只畫盤子', () => {
    const lay = layoutCourse(
      state(() => {}),
      env,
    );
    expect([lay.width, lay.height]).toEqual([1200, 1600]);
    expect(textOf(lay.nodes, COURSE_TEXT.title)?.align).toBe('center');
    expect(textOf(lay.nodes, COURSE_TEXT.footer)).toBeDefined();
    COURSES.forEach((c, i) => {
      expect(textOf(lay.nodes, c)).toBeDefined();
      expect(textOf(lay.nodes, `第 ${i + 1} 道`)).toBeDefined();
    });
    /* 分類名由上往下 */
    const ys = COURSES.map((c) => textOf(lay.nodes, c)?.y ?? 0);
    expect([...ys].sort((a, b) => a - b)).toEqual(ys);
    /* 盤子：每一道一個白色盤緣＋淡色盤心（沒有圖） */
    const plates = lay.nodes.filter((n) => n.kind === 'rect' && n.circle);
    expect(plates).toHaveLength(16);
    /* 9 格（預設）只有前 8 格有點選區，每一道一列 */
    expect(lay.cells.map((c) => c.id)).toEqual(['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8']);
    expect(lay.profile).toBeNull();
    const top = lay.cells[0].box.y;
    const h = lay.cells[0].box.height;
    expect(h).toBeCloseTo((COURSE.rowsBottom - top) / 8, 6);
    expect(lay.cells[7].box.y + h).toBeCloseTo(COURSE.rowsBottom, 6);
    /* 只有標題、分類名等固定的字，沒有格子的字 */
    expect(texts(lay.nodes)).toHaveLength(2 + 16);
  });

  it('前 8 格依序放進 8 道；第 9 格不畫；空白欄位不畫', () => {
    const d = state((d) => {
      d.cells = Array.from({ length: 10 }, (_, i) => ({
        ...emptyCell(`c${i + 1}`),
        title: `劇本${i + 1}`,
      }));
      d.cells[0].rule = 'CoC 7版';
      d.cells[0].writer = '作者甲';
      d.cells[0].tags = ['後勁超強', '強力推坑！'];
    });
    const lay = layoutCourse(d, env);
    for (let i = 1; i <= 8; i++) expect(textOf(lay.nodes, `劇本${i}`)).toBeDefined();
    expect(textOf(lay.nodes, '劇本9')).toBeUndefined();
    expect(textOf(lay.nodes, '劇本10')).toBeUndefined();
    /* 劇本名稱在那一道的列裡 */
    for (let i = 0; i < 8; i++) {
      const t = textOf(lay.nodes, `劇本${i + 1}`)!;
      const box = lay.cells[i].box;
      expect(t.y).toBeGreaterThan(box.y);
      expect(t.y + (t.h ?? 0)).toBeLessThan(box.y + box.height);
    }
    expect(textOf(lay.nodes, 'CoC 7版')).toBeDefined();
    expect(textOf(lay.nodes, '作者甲')).toBeDefined();
    expect(textOf(lay.nodes, '後勁超強')).toBeDefined();
    /* 第 2 格只有名稱：沒有規則、作者 */
    expect(texts(lay.nodes).filter((n) => n.text.startsWith('作者'))).toHaveLength(1);
  });

  it('格子不到 8 格：後面的道只畫分類名與空盤子', () => {
    const lay = layoutCourse(
      state((d) => {
        d.cells = [{ ...emptyCell('c1'), title: '只有一格' }];
      }),
      env,
    );
    expect(lay.cells.map((c) => c.id)).toEqual(['c1']);
    expect(textOf(lay.nodes, '餐後飲品')).toBeDefined();
    expect(textOf(lay.nodes, '只有一格')).toBeDefined();
  });

  it('太長的劇本名稱截短加「…」，不超出右邊', () => {
    const lay = layoutCourse(
      state((d) => {
        d.cells[2].title = '長'.repeat(60);
      }),
      env,
    );
    const t = texts(lay.nodes).find((n) => n.text.startsWith('長'))!;
    expect(t.text.endsWith('…')).toBe(true);
    expect(t.x + measure(t.font, t.text)).toBeLessThanOrEqual(COURSE.right + 1e-6);
  });

  it('個人資料：「暱稱的私房菜單」與帳號置中，8 道往下排', () => {
    const plain = layoutCourse(
      state(() => {}),
      env,
    );
    const lay = layoutCourse(
      state((d) => {
        d.profile.name = '阿草';
        d.profile.handle = '@kusa';
      }),
      env,
    );
    expect(textOf(lay.nodes, '阿草的私房菜單')?.align).toBe('center');
    expect(textOf(lay.nodes, '@kusa')?.align).toBe('center');
    expect(lay.profile).not.toBeNull();
    expect(lay.profile!.x + lay.profile!.width / 2).toBeCloseTo(600, 6);
    expect(lay.cells[0].box.y).toBeGreaterThan(plain.cells[0].box.y);
    expect(lay.height).toBe(1600);
  });

  it('layoutView：九宮格、清單照舊用 layoutCard（逐值相同）；全餐用 layoutCourse', () => {
    for (const view of ['grid', 'list'] as const) {
      const d = initialState();
      d.view = view;
      d.cells[0].title = '甲';
      expect(JSON.stringify(layoutView(d, env))).toBe(JSON.stringify(layoutCard(d, env)));
      expect(viewFontUses(d)).toEqual(cardFontUses(d));
    }
    const d = state(() => {});
    expect(layoutView(d, env).width).toBe(1200);
  });

  it('用到的字：全餐另外用思源宋體（標題、分類名、暱稱、最後一句）', () => {
    const uses = viewFontUses(
      state((d) => {
        d.profile.name = '阿草';
        d.cells[0].title = '霧港';
      }),
    );
    const serif = uses.filter((u) => u.family === 'Noto Serif TC');
    expect(serif.map((u) => u.weight).sort()).toEqual([500, 700, 900]);
    expect(serif.find((u) => u.weight === 700)?.text).toContain('餐後飲品'.slice(0, 1));
    expect(serif.find((u) => u.weight === 700)?.text).toContain('草');
    expect(uses.find((u) => u.family === 'Noto Sans TC' && u.weight === 700)?.text).toContain('霧');
  });

  it('存檔的整理認得「全餐」；看不懂的回到九宮格', () => {
    expect(normalizeState({ ...initialState(), view: 'course' }).view).toBe('course');
    expect(normalizeState({ ...initialState(), view: 'menu' }).view).toBe('grid');
  });
});
