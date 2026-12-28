/** 線索卡與盤面：每一種零件都畫得出來、字看得清楚、排法、存檔、CCFOLIA 的位置 */
import { describe, expect, it } from 'vitest';
import { contrastRatio, parseColor } from '@/core/color';
import { docText } from '@/core/richtext';
import type { Shape } from '@/core/vector';
import { CENTRE_IDS, centreName } from '@/tools/evidence-cards/art/centres';
import { CORNER_IDS, cornerName } from '@/tools/evidence-cards/art/corners';
import { FRAME_IDS, frameName } from '@/tools/evidence-cards/art/frames';
import { GROUND_IDS, groundName } from '@/tools/evidence-cards/art/grounds';
import { HEAD_IDS, headName } from '@/tools/evidence-cards/art/heads';
import { ICON_IDS, iconName } from '@/tools/evidence-cards/art/icons';
import { FINISHES } from '@/tools/evidence-cards/art/pen';
import { SCENE_IDS, sceneName } from '@/tools/evidence-cards/art/scenes';
import { alignItems, freeSpot, snapTo, spreadItems, tidyItems } from '@/tools/evidence-cards/board';
import { parseBatch } from '@/tools/evidence-cards/CardTab';
import { backFace, boardGround, frontFace } from '@/tools/evidence-cards/face';
import {
  AUTO,
  asDesign,
  type Design,
  lookOf,
  makeDesign,
  nearThemes,
  PART_KEYS,
  readable,
  SIZE_IDS,
  sizeOf,
  tonesFromPalette,
  tonesOf,
} from '@/tools/evidence-cards/look';
import {
  type Card,
  initial,
  makeCard,
  makeItem,
  markup,
  normalize,
} from '@/tools/evidence-cards/model';
import { cellsOf, panelBox } from '@/tools/evidence-cards/output';
import { SCATTERS, THEMES } from '@/tools/evidence-cards/themes';

const none = () => null;
const card = (design: Partial<Design> = {}, more: Partial<Card> = {}): Card =>
  makeCard({
    tag: '線索 01',
    name: '結冰的窗戶',
    body: markup('二樓走廊的窗戶從*內側*結了一層冰。'),
    foot: '大廳',
    design: makeDesign(design),
    ...more,
  });
/** 每一個數字、路徑都要是正常的 */
function sound(items: readonly Shape[], what: string): string {
  const s = JSON.stringify(items, (_k, v) => {
    if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${what}：${v}`);
    return v;
  });
  expect(s, what).not.toMatch(/NaN|undefined|Infinity/);
  return s;
}
const ratio = (a: string, b: string) => contrastRatio(parseColor(a)!, parseColor(b)!);

describe('零件', () => {
  const PARTS = [
    ['frame', FRAME_IDS, frameName, 40],
    ['corner', CORNER_IDS, cornerName, 25],
    ['ground', GROUND_IDS, groundName, 60],
    ['centre', CENTRE_IDS, centreName, 17],
    ['head', HEAD_IDS, headName, 23],
    ['scene', SCENE_IDS, sceneName, 20],
    ['icon', ICON_IDS, iconName, 80],
    ['scatter', SCATTERS, null, 10],
  ] as const;
  for (const [part, ids, nameOf, least] of PARTS)
    it(`${part}：每一種都畫得出來、彼此不同`, () => {
      expect(ids.length).toBeGreaterThanOrEqual(least);
      if (nameOf) {
        const names = (ids as readonly string[]).map(nameOf as (id: string) => string);
        expect(new Set(names).size).toBe(ids.length);
      }
      const seen = new Set<string>();
      for (const id of ids) {
        const c = card({ centre: 'icon', centrePower: 60, [part]: id } as Partial<Design>);
        const s = sound(frontFace(c, none).picture.items, `${part} ${id}`);
        /* 漸層的代號每次不同，不算 */
        seen.add(s.replace(/"id":"[^"]*"/g, ''));
      }
      expect(seen.size).toBe(ids.length);
    });
  it('四種做法 × 外框與角落都畫得出來；細緻、密度調到底也一樣', () => {
    for (const finish of FINISHES)
      for (const id of FRAME_IDS)
        for (const k of [0, 100])
          sound(
            frontFace(card({ finish, frame: id, corner: CORNER_IDS[1]!, fine: k, rich: k }), none)
              .picture.items,
            `${finish} ${id} ${k}`,
          );
  });
});

describe('主題', () => {
  it('夠多，編號與名字不重複，用到的零件都存在', () => {
    expect(THEMES.length).toBeGreaterThanOrEqual(70);
    expect(new Set(THEMES.map((t) => t.id)).size).toBe(THEMES.length);
    expect(new Set(THEMES.map((t) => t.name)).size).toBe(THEMES.length);
    for (const t of THEMES) {
      for (const [list, ids] of [
        [t.frames, FRAME_IDS],
        [t.corners, CORNER_IDS],
        [t.grounds, GROUND_IDS],
        [t.centres, CENTRE_IDS],
        [t.heads, HEAD_IDS],
        [t.scenes, SCENE_IDS],
        [t.icons, ICON_IDS],
      ] as const)
        for (const id of list) expect(ids as readonly string[], `${t.name} ${id}`).toContain(id);
    }
  });
  it('正反面與盤面的底都畫得出來，字和底分得開', () => {
    for (const t of THEMES) {
      const c = card({ theme: t.id });
      sound(frontFace(c, none).picture.items, t.name);
      sound(backFace(c, none)!.picture.items, `${t.name} 背面`);
      sound(boardGround(c.design, false, 1600, 900), `${t.name} 盤面`);
      const { ground, ink, accent } = tonesOf(c.design);
      expect(ratio(ink, ground), `${t.name} 內文`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(accent, ground), `${t.name} 重點`).toBeGreaterThanOrEqual(3);
    }
  });
  it('花樣編號：一樣的編號一樣、換了會變；指定的零件不動', () => {
    let changed = 0;
    for (const t of THEMES) {
      const at = (seed: number) => lookOf(makeDesign({ theme: t.id, seed, corner: 'rose' }));
      expect(at(5)).toEqual(at(5));
      expect(at(9).corner).toBe('rose');
      const many = new Set([0, 1, 2, 3, 4, 5].map((s) => JSON.stringify(at(s))));
      if (many.size > 2) changed++;
    }
    expect(changed).toBe(THEMES.length);
  });
  it('主色：整組顏色跟著轉，內文仍然看得清楚', () => {
    for (const main of ['#d02020', '#20c060', '#3040ff', '#ffffff', '#000000'])
      for (const t of THEMES) {
        const tones = tonesOf(makeDesign({ theme: t.id, main }));
        expect(ratio(tones.ink, tones.ground), `${t.name} ${main}`).toBeGreaterThanOrEqual(4.5);
      }
    expect(ratio(readable('#777777', '#808080'), '#808080')).toBeGreaterThanOrEqual(4.5);
  });
  it('照圖配色：配出來的看得清楚，也找得到接近的主題', () => {
    const tones = tonesFromPalette([
      { hex: '#1a2233', share: 0.6 },
      { hex: '#c8a050', share: 0.2 },
      { hex: '#a02030', share: 0.2 },
    ])!;
    expect(ratio(tones.ink, tones.ground)).toBeGreaterThanOrEqual(4.5);
    expect(new Set(nearThemes(tones, 6).map((t) => t.id)).size).toBe(6);
    expect(tonesFromPalette([])).toBeNull();
  });
});

describe('排版', () => {
  it('每一種大小、版面都畫得出來；內文太長會說', () => {
    for (const size of SIZE_IDS)
      for (const layout of ['top', 'centre', 'left'] as const) {
        const c = card({ size, layout });
        const f = frontFace(c, none);
        expect([f.picture.width, f.picture.height]).toEqual([...sizeOf(c.design)]);
        expect(f.tight, `${size} ${layout}`).toBe(false);
        sound(f.picture.items, `${size} ${layout}`);
      }
    expect(frontFace(card({}, { body: markup('字'.repeat(1600)) }), none).tight).toBe(true);
  });
  it('什麼都沒寫也畫得出來；標題可以換行', () => {
    for (const layout of ['top', 'centre', 'left'] as const) {
      sound(frontFace(makeCard({ design: makeDesign({ layout }) }), none).picture.items, layout);
      sound(frontFace(card({ layout }, { name: '第一行\n第二行' }), none).picture.items, layout);
    }
  });
  it('背面：可以沒有、可以寫字', () => {
    expect(backFace(card({}, { back: 'none' }), none)).toBeNull();
    const c = card({}, { back: 'text', backName: '真相', backBody: markup('兇手是*管家*') });
    expect(JSON.stringify(backFace(c, none)!.picture)).toContain('管家');
  });
});

describe('盤面', () => {
  const board = { w: 1600, h: 900, grid: 40 };
  const three = () => [
    makeItem({ kind: 'text', x: 100, y: 100, w: 100, h: 50 }),
    makeItem({ kind: 'text', x: 500, y: 300, w: 200, h: 80 }),
    makeItem({ kind: 'text', x: 1300, y: 700, w: 60, h: 60 }),
  ];
  it('對齊好幾個時對齊彼此，一個時對齊盤面', () => {
    const l = three();
    alignItems(l, 'left', board);
    expect(new Set(l.map((i) => i.x - i.w / 2))).toEqual(new Set([50]));
    alignItems(l, 'bottom', board);
    expect(new Set(l.map((i) => i.y + i.h / 2)).size).toBe(1);
    const one = three().slice(0, 1);
    alignItems(one, 'centre', board);
    alignItems(one, 'middle', board);
    expect([one[0]!.x, one[0]!.y]).toEqual([800, 450]);
  });
  it('平均分布：頭尾不動，空隙一樣寬', () => {
    const l = three();
    spreadItems(l, 'x');
    expect([l[0]!.x, l[2]!.x]).toEqual([100, 1300]);
    const gap = (a: number, b: number) => l[b]!.x - l[b]!.w / 2 - (l[a]!.x + l[a]!.w / 2);
    expect(Math.abs(gap(0, 1) - gap(1, 2))).toBeLessThanOrEqual(1);
  });
  it('排成格子：不互相蓋到，都在盤面裡', () => {
    for (const n of [2, 6, 13, 40]) {
      const l = Array.from({ length: n }, () => makeItem({ w: 380, h: 285 }));
      tidyItems(l, board);
      for (const [i, a] of l.entries()) {
        expect(a.x - a.w / 2).toBeGreaterThanOrEqual(-0.5);
        expect(a.x + a.w / 2).toBeLessThanOrEqual(1600.5);
        expect(a.y - a.h / 2).toBeGreaterThanOrEqual(-0.5);
        expect(a.y + a.h / 2).toBeLessThanOrEqual(900.5);
        for (const b of l.slice(i + 1))
          expect(
            Math.abs(a.x - b.x) >= (a.w + b.w) / 2 - 1 ||
              Math.abs(a.y - b.y) >= (a.h + b.h) / 2 - 1,
            `${n}`,
          ).toBe(true);
      }
    }
  });
  it('吸附：左上角落在格線上', () => {
    const x = snapTo(333, 100, 40);
    expect((x - 50) % 40).toBe(0);
    expect(Math.abs(x - 333)).toBeLessThanOrEqual(20);
  });
  it('一張一張放上去不會疊在同一點', () => {
    const b = { ...initial().board, items: [] as ReturnType<typeof makeItem>[] };
    for (let i = 0; i < 6; i++) {
      const [x, y] = freeSpot(b, 300, 225);
      b.items.push(makeItem({ x, y, w: 300, h: 225 }));
    }
    expect(new Set(b.items.map((i) => `${i.x},${i.y}`)).size).toBe(6);
  });
});

describe('CCFOLIA', () => {
  it('整數格，長寬比差不到 4%，位置以盤面中央為原點', () => {
    for (const [w, h] of [
      [360, 270],
      [240, 320],
      [250, 350],
      [300, 169],
    ] as const) {
      const [a, b] = cellsOf(w, h);
      expect(Number.isInteger(a) && Number.isInteger(b)).toBe(true);
      expect(Math.abs((a / b) * (h / w) - 1)).toBeLessThan(0.04);
    }
    const p = panelBox({ x: 800, y: 450, w: 480, h: 360 }, { w: 1600, h: 900 });
    /* 奇數格沒辦法剛好在正中央，差半格 */
    for (const v of [p.x + p.width / 2, p.y + p.height / 2])
      expect(Math.abs(v)).toBeLessThanOrEqual(0.5);
  });
});

describe('存檔與貼上', () => {
  it('讀回一樣；壞資料整理成可以用的', () => {
    const d = initial();
    d.board.items.push(makeItem({ kind: 'text', text: '第一章' }));
    d.saved.push({ id: 's', name: '我的', design: makeDesign({ theme: 'cat' }) });
    const { cards, board, saved, title } = d;
    expect(normalize(structuredClone(d))).toMatchObject({ cards, board, saved, title });
    expect(normalize(null).cards.length).toBe(d.cards.length);
    const bad = normalize({
      cards: [
        { id: 'a', name: 3, design: { theme: '__proto__', frame: 'nope', seed: 'x', w: 1e9 } },
        { id: 'a', name: '同一個編號' },
      ],
      board: {
        w: -5,
        items: [{ card: '不存在' }, { kind: 'image' }, { kind: 'text', x: Number.NaN, text: 'a' }],
      },
    });
    expect(new Set(bad.cards.map((c) => c.id)).size).toBe(2);
    expect(bad.board.items.length).toBe(1);
    expect(bad.board.w).toBe(200);
    for (const c of bad.cards) sound(frontFace(c, none).picture.items, '壞資料');
  });
  it('外觀：不認得的零件交給主題', () => {
    const d = asDesign({ frame: 'x', corner: 'rose', ground: 5 });
    expect(d.frame).toBe(AUTO);
    expect(d.corner).toBe('rose');
    expect(d.ground).toBe(AUTO);
    expect(PART_KEYS.every((k) => k in d)).toBe(true);
  });
  it('貼上一整批：欄位、換行、重點、張數上限', () => {
    const l = parseBatch('窗戶\t結了*冰*／／很冷\t線索 01\t大廳\n\n只有標題\n第三張', 2);
    expect(l.length).toBe(2);
    expect(l[0]).toMatchObject({ name: '窗戶', tag: '線索 01', foot: '大廳' });
    expect(docText(l[0]!.body!)).toContain('結了冰\n很冷');
    expect(l[0]!.body!.lines[0]!.runs.find((r) => r.bold)?.text).toBe('冰');
    expect(l[1]!.name).toBe('只有標題');
  });
});
