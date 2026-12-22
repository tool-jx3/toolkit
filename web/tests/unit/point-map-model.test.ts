/**
 * 地點關係圖：讀回的整理、檢查、範例、配色的對比、符號、點選（規格第 2 節、3.3、3.5～3.7）。
 */
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../../src/core/color';
import { checkDoc, reachableFrom } from '../../src/tools/point-map/checks';
import { fitName, planPage } from '../../src/tools/point-map/draw/plan';
import { SYMBOL_PARTS } from '../../src/tools/point-map/draw/symbols';
import { editionOf } from '../../src/tools/point-map/edition';
import { boxesTouch, boxOf } from '../../src/tools/point-map/geometry';
import { hitTest, insideBox } from '../../src/tools/point-map/hit';
import {
  blankDoc,
  type Doc,
  LIMITS,
  newPage,
  newPlace,
  newRoute,
  normalizeDoc,
  STYLES,
  SYMBOLS,
} from '../../src/tools/point-map/model';
import { SAMPLES } from '../../src/tools/point-map/samples';
import { colorsOf, STYLE_SPECS } from '../../src/tools/point-map/themes';

const measure = (t: string, size: number) => Array.from(t).length * size;

describe('讀回的整理', () => {
  it('空的、亂的資料：變成一頁空白', () => {
    for (const raw of [null, 3, 'x', [], {}, { pages: 'x' }, { pages: [null, 4] }]) {
      const d = normalizeDoc(raw, '1F');
      expect(d.pages).toHaveLength(1);
      expect(d.pages[0].name).toBe('1F');
      expect(d.routes).toEqual([]);
    }
  });

  it('好的資料讀回來完全一樣；空白的連欄位順序都一樣（開頁時不會多寫一次）', () => {
    const again = (d: Doc) => normalizeDoc(JSON.parse(JSON.stringify(d)), '1F');
    for (const s of SAMPLES) expect(again(s.doc())).toEqual(s.doc());
    expect(JSON.stringify(again(blankDoc('1F')))).toBe(JSON.stringify(blankDoc('1F')));
  });

  it('接不上、接到自己的路線拿掉；重複的 id 換新；跨頁的路線沒有彎', () => {
    const d = blankDoc('1F');
    d.pages[0].places = [newPlace({ id: 'a' }), newPlace({ id: 'a' }), newPlace({ id: 'b' })];
    d.pages.push(newPage('2F', { places: [newPlace({ id: 'c' })] }));
    d.routes = [
      newRoute('a', 'b', { id: 'r1', bends: [{ x: 5, y: 5 }] }),
      newRoute('a', 'zz', { id: 'r2' }),
      newRoute('b', 'b', { id: 'r3' }),
      newRoute('a', 'c', { id: 'r4', bends: [{ x: 5, y: 5 }] }),
    ];
    const n = normalizeDoc(d, '1F');
    const ids = n.pages.flatMap((p) => p.places.map((q) => q.id));
    expect(new Set(ids).size).toBe(4);
    expect(n.routes.map((r) => [r.id, r.bends.length])).toEqual([
      ['r1', 1],
      ['r4', 0],
    ]);
  });

  it('沒有寫 secret 的祕道當成未公開（寧可少給）', () => {
    const d = blankDoc('1F');
    d.pages[0].places = [newPlace({ id: 'a' }), newPlace({ id: 'b' })];
    const { secret: _, ...bare } = newRoute('a', 'b', { kind: 'secret' });
    const n = normalizeDoc({ ...d, routes: [bare] }, '1F');
    expect(n.routes[0].secret).toBe(true);
  });

  it('超出範圍的夾回來、太多的截掉、壞掉的顏色不收', () => {
    const d = normalizeDoc(
      {
        title: 'あ'.repeat(500),
        look: { style: 'zzz', colors: { ground: 'red', ink: '#ABCDEF' }, nameSize: 9999 },
        pages: [
          {
            w: 1e9,
            h: -5,
            places: Array.from({ length: 300 }, () => ({ w: 1, h: Number.NaN, tone: 99, x: -40 })),
            doodles: [{ pts: [1] }, { pts: [1, 2, 3] }],
          },
        ],
      },
      '1F',
    );
    expect(Array.from(d.title)).toHaveLength(LIMITS.title);
    expect(d.look.style).toBe('cutout');
    expect(d.look.colors).toEqual({ ink: '#abcdef' });
    expect(d.pages[0]).toMatchObject({ w: 4000, h: 400 });
    expect(d.pages[0].places).toHaveLength(LIMITS.places);
    expect(d.pages[0].places[0]).toMatchObject({ w: 40, h: 100, tone: 5, x: 0 });
    expect(d.pages[0].doodles.map((s) => s.pts)).toEqual([[1, 2]]);
  });
});

describe('檢查', () => {
  const codes = (d: Doc) => checkDoc(d).map((i) => i.code);
  const base = (): Doc => {
    const d = blankDoc('1F');
    d.pages[0].places = ['甲', '乙', '丙'].map((name, i) =>
      newPlace({ id: `p${i}`, name, x: i * 300, y: 0 }),
    );
    d.routes = [newRoute('p0', 'p1'), newRoute('p1', 'p2')];
    return d;
  };

  it('都連起來、都有名字時沒有要注意的', () => {
    expect(checkDoc(base())).toEqual([]);
    expect(checkDoc(blankDoc('1F'))).toEqual([]);
  });

  it('沒有名字、同名、疊在一起、沒有路', () => {
    const d = base();
    d.pages[0].places[1].name = ' ';
    d.pages[0].places[2].name = '甲';
    d.pages[0].places[2].x = 20;
    d.pages[0].places.push(newPlace({ id: 'p3', name: '丁', x: 900 }));
    expect(codes(d)).toEqual(['noName', 'sameName', 'overlap', 'noRoute']);
    expect(checkDoc(d).find((i) => i.code === 'noRoute')?.message).toContain('4 丁');
  });

  it('走不到：照方向走；跨頁也算', () => {
    const d = base();
    d.routes[1].way = 'back';
    const list = checkDoc(d);
    expect(list.map((i) => i.code)).toEqual(['unreachable', 'oneWay']);
    expect(list[0].message).toBe('從 1 甲 走不到：3 丙');
    expect(reachableFrom('p2', d.routes)).toEqual(new Set(['p2', 'p1', 'p0']));
  });

  it('只有單向：說明回不回得來；同一對地點有另一條回來的路就不算', () => {
    const d = base();
    d.routes[1].way = 'go';
    expect(checkDoc(d)[0].message).toBe('2 乙 → 3 丙 只有單向，過去就回不來');
    d.routes.push(newRoute('p2', 'p0'));
    expect(checkDoc(d)[0].message).toBe('2 乙 → 3 丙 只有單向，要從別的路繞回來');
    d.routes[2] = newRoute('p2', 'p1', { way: 'go', kind: 'door' });
    expect(checkDoc(d)).toEqual([]);
  });

  it('玩家版：描述提到未公開的地點、只剩未公開的路、全部未公開', () => {
    const d = base();
    d.pages[0].places[2] = { ...d.pages[0].places[2], name: '祭壇', secret: true };
    d.pages[0].places[0].text = '牆後面好像是祭壇。';
    expect(checkDoc(d).map((i) => [i.code, i.level])).toEqual([['leak', 'warning']]);
    d.pages[0].places[0].text = '';
    d.routes[0].secret = true;
    expect(codes(d)).toEqual(['publicAlone']);
    for (const p of d.pages[0].places) p.secret = true;
    expect(codes(d)).toEqual(['emptyPublic']);
  });
});

describe('範例、配色、符號', () => {
  it('範例沒有要修的地方，兩頁以上，有未公開的地點與跨頁的路線', () => {
    for (const s of SAMPLES) {
      const d = s.doc();
      expect(
        checkDoc(d).filter((i) => i.level === 'warning'),
        s.id,
      ).toEqual([]);
      expect(d.pages.length).toBeGreaterThan(1);
      expect(d.pages.some((p) => p.places.some((q) => q.secret))).toBe(true);
    }
  });

  it('每一組配色的字都看得清楚（對比 4.5 以上）', () => {
    for (const style of STYLES) {
      const { palettes } = STYLE_SPECS[style];
      expect(palettes.length).toBeGreaterThanOrEqual(3);
      expect(new Set(palettes.map((p) => p.id)).size).toBe(palettes.length);
      for (const p of palettes) {
        const tag = `${style}/${p.id}`;
        expect(contrastRatio(p.onGround, p.ground), `${tag} 標題`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(p.tagInk, p.tag), `${tag} 標示`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(p.onAccent, p.accent), `${tag} 編號`).toBeGreaterThanOrEqual(4.5);
        /* 地鐵的地點是底牌色、黑板是底色；其他是六種顏色 */
        const under = style === 'metro' ? [p.tag] : style === 'chalk' ? [p.ground] : p.fills;
        for (const f of under)
          expect(contrastRatio(p.ink, f), `${tag} 名字 ${f}`).toBeGreaterThanOrEqual(4.5);
        if (style === 'metro')
          for (const f of p.fills)
            expect(contrastRatio(p.tag, f), `${tag} 編號 ${f}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('自己改底色：上面的字看不清楚時換成黑或白', () => {
    const c = colorsOf({ style: 'cutout', palette: {}, colors: { ground: '#ffffff' } });
    expect(contrastRatio(c.onGround, '#ffffff')).toBeGreaterThanOrEqual(4.5);
    const chalk = colorsOf({ style: 'chalk', palette: {}, colors: { ground: '#fff8e0' } });
    expect(chalk.tag).toBe('#fff8e0');
    expect(contrastRatio(chalk.tagInk, chalk.tag)).toBeGreaterThanOrEqual(4.5);
  });

  it('符號 22 個，都畫在方框裡', () => {
    expect(SYMBOLS).toHaveLength(22);
    for (const id of SYMBOLS) {
      const parts = SYMBOL_PARTS[id];
      expect(parts.length, id).toBeGreaterThan(0);
      for (const p of parts)
        for (const q of p.pts) {
          expect(Math.abs(q.x), id).toBeLessThanOrEqual(1.02);
          expect(Math.abs(q.y), id).toBeLessThanOrEqual(1.02);
        }
    }
  });
});

describe('版面與點選', () => {
  it('名字：放得下用設定的字級，放不下就縮小、斷行，最小 12', () => {
    const room = { w: 160, h: 80 };
    expect(fitName('大廳', room, 24, measure)).toEqual({ lines: ['大廳'], size: 24 });
    const long = fitName('通往地下的長長階梯與走廊', room, 24, measure);
    expect(long.lines.length).toBeGreaterThan(1);
    expect(long.size).toBeLessThanOrEqual(24);
    expect(fitName('很'.repeat(40), { w: 40, h: 30 }, 24, measure).size).toBe(12);
    expect(fitName('  ', room, 24, measure).lines).toEqual([]);
  });

  it('點到什麼：符號在地點上面、路線有容許範圍、小牌、空白處', () => {
    const d = blankDoc('1F');
    d.look.heading = false;
    d.pages[0].places = [
      newPlace({ id: 'a', x: 100, y: 100 }),
      newPlace({ id: 'b', x: 700, y: 100 }),
    ];
    d.pages[0].marks = [
      { id: 'm', symbol: 'key', x: 190, y: 150, size: 40, turn: 0, ink: 'ink', secret: false },
    ];
    d.pages.push(newPage('2F', { places: [newPlace({ id: 'c' })] }));
    d.routes = [newRoute('a', 'b', { id: 'r' }), newRoute('b', 'c', { id: 'x' })];
    const ed = editionOf(d, 'gm');
    const plan = planPage(ed, ed.pages[0], measure);
    expect(hitTest(plan, { x: 190, y: 150 }, 4)).toEqual({ type: 'mark', id: 'm' });
    expect(hitTest(plan, { x: 120, y: 180 }, 4)).toEqual({ type: 'place', id: 'a' });
    expect(hitTest(plan, { x: 450, y: 158 }, 4)).toEqual({ type: 'route', id: 'r' });
    expect(hitTest(plan, { x: 450, y: 300 }, 4)).toBeNull();
    const [badge] = plan.badges;
    expect(hitTest(plan, { x: badge.box.x + 5, y: badge.box.y + 5 }, 4)).toEqual({
      type: 'badge',
      id: 'x',
      place: 'b',
    });
    expect(insideBox(plan, { x: 90, y: 90, w: 220, h: 130 })).toEqual(['a', 'm']);
  });

  it('跨頁的小牌不蓋住編號、地點，也不凸出紙外', () => {
    for (const s of SAMPLES) {
      const ed = editionOf(s.doc(), 'gm');
      for (const page of ed.pages) {
        const plan = planPage(ed, page, (t, size) => measure(t, size) * 0.8);
        for (const b of plan.badges) {
          for (const p of plan.places) {
            expect(boxesTouch(b.box, boxOf(p.place)), `${s.id} ${b.text}`).toBe(false);
            expect(boxesTouch(b.box, p.noBox), `${s.id} ${b.text}`).toBe(false);
          }
          expect(b.box.x).toBeGreaterThanOrEqual(0);
          expect(b.box.x + b.box.w).toBeLessThanOrEqual(page.w);
        }
      }
    }
  });
});
