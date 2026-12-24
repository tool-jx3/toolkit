import { describe, expect, it } from 'vitest';
import type { Shape } from '@/core/vector';
import { guidePicture } from '@/tools/x-banner/art';
import {
  AVATARS,
  avoidZones,
  type Box,
  CAMERAS,
  canvasOf,
  clampPlace,
  FRAMES,
  fullZoom,
  gapOf,
  imageBox,
  inside,
  type Mark,
  markBox,
  reportMark,
  SAFE,
  seenOf,
  startPlace,
  VIEW,
  zonesOf,
} from '@/tools/x-banner/logic';
import { initial, normalize, SAMPLE_MARKS } from '@/tools/x-banner/model';

const img = (width: number, height: number) => ({ width, height });
const SEEN = seenOf('safe', true);
const flat = (items: readonly Shape[]): Shape[] =>
  items.flatMap((s) => (s.type === 'group' ? [s, ...flat(s.items)] : [s]));

describe('X 橫幅的尺寸', () => {
  it('底稿 3:1 或 5:2，看得到的都是 5:2', () => {
    expect(canvasOf('safe')).toEqual({ x: -300, y: 0, w: 3600, h: 1200 });
    expect(canvasOf('exact')).toEqual({ x: 0, y: 0, w: 3000, h: 1200 });
    for (const f of FRAMES)
      for (const q of [true, false]) {
        const s = seenOf(f, q);
        expect(s.w / s.h).toBeCloseTo(2.5);
        const c = canvasOf(f);
        expect(s.x >= c.x && s.x + s.w <= c.x + c.w && s.y >= 0 && s.y + s.h <= c.h).toBe(true);
      }
  });

  it('5:2 的圖照 3:1 裁，再顯示中間的 5:2：和實際試過的一樣（1200 × 500 剩中間的 1000 × 400）', () => {
    /* 先裁成 3:1：3000 × 1000；再取中間的 5:2：2500 × 1000 */
    expect(seenOf('exact', true)).toEqual({ x: 250, y: 100, w: 2500, h: 1000 });
    expect(seenOf('exact', false)).toEqual({ x: 0, y: 0, w: 3000, h: 1200 });
  });

  it('兩個安全框不碰會被蓋住的地方，也不出界', () => {
    for (const a of AVATARS)
      for (const c of CAMERAS)
        for (const box of Object.values(SAFE)) {
          const r = reportMark(box, zonesOf(a, c), SEEN, 60);
          expect([a, c, r.phoneLost, r.webLost]).toEqual([a, c, 0, 0]);
        }
  });

  it('圓形的角落不算被蓋住', () => {
    const [circle, square] = AVATARS.map((a) => zonesOf(a, 'none').find((z) => z.id === 'avatar')!);
    expect(inside(circle!, circle!.x + 40, circle!.y + 40)).toBe(false);
    expect(inside(square!, square!.x + 40, square!.y + 40)).toBe(true);
    expect(inside(circle!, 424, 1100)).toBe(true);
  });
});

describe('圖片的位置', () => {
  it('放進來：接近 5:2 的對齊看得到的範圍，其他的蓋滿整張', () => {
    expect(startPlace(img(2500, 1000), 'safe').zoom).toBe(100);
    expect(startPlace(img(1500, 500), 'safe').zoom).toBe(100);
    for (const [w, h] of [
      [1500, 500],
      [1920, 1080],
      [800, 1400],
      [5000, 900],
    ] as const)
      for (const f of FRAMES) {
        const p = { zoom: fullZoom(img(w, h), f), x: 0, y: 0 };
        expect([w, h, f, gapOf(img(w, h), p, canvasOf(f))]).toEqual([w, h, f, 0]);
      }
    expect(imageBox(img(2500, 1000), { zoom: 100, x: 0, y: 0 })).toEqual({
      x: 0,
      y: 0,
      w: 3000,
      h: 1200,
    });
    expect(gapOf(img(2500, 1000), { zoom: 100, x: 0, y: 0 }, canvasOf('safe'))).toBeCloseTo(1 / 6);
  });

  it('怎麼拖都留一點在看得到的範圍裡', () => {
    for (const x of [-99999, 99999]) {
      const p = clampPlace(img(1000, 1000), { zoom: 30, x, y: x });
      const b = imageBox(img(1000, 1000), p);
      expect(Math.min(b.x + b.w, VIEW.w) - Math.max(b.x, 0)).toBeGreaterThanOrEqual(199);
      expect(Math.min(b.y + b.h, VIEW.h) - Math.max(b.y, 0)).toBeGreaterThanOrEqual(199);
    }
  });
});

describe('有沒有被擋住', () => {
  const zones = zonesOf('circle', 'island');
  it('在畫面外、被按鈕蓋住各算各的；電腦只有頭像會蓋', () => {
    expect(reportMark({ x: -100, y: 850, w: 200, h: 100 }, [], SEEN).cut).toBeCloseTo(0.5);
    const menu = reportMark({ x: 1900, y: 500, w: 300, h: 200 }, zones, SEEN);
    expect(menu).toEqual({
      cut: 0,
      phone: [{ zone: 'menu', part: 1 }],
      phoneLost: 1,
      webLost: 0,
    });
    const face = reportMark({ x: 300, y: 1000, w: 200, h: 150 }, zones, SEEN);
    expect(face.webLost).toBe(1);
    expect(face.phone[0]).toEqual({ zone: 'avatar', part: 1 });
  });

  it('範例的兩個框都看得到', () => {
    const image = imageBox(img(3600, 1200), initial().place);
    for (const m of SAMPLE_MARKS)
      expect(reportMark(markBox(m, image), zones, SEEN).phoneLost).toBe(0);
  });

  it('幫我移：移完都看得到；沒有框或本來就看得到時不動', () => {
    const now = { zoom: 120, x: 0, y: 0 };
    const cases: [ReturnType<typeof img>, Box[]][] = [
      [img(2500, 1000), [{ x: 0.7, y: 0.15, w: 0.14, h: 0.35 }]],
      [img(1920, 1080), [{ x: 0.05, y: 0.6, w: 0.2, h: 0.2 }]],
      [
        img(3600, 1200),
        [
          { x: 0.6, y: 0.3, w: 0.2, h: 0.2 },
          { x: 0.55, y: 0.75, w: 0.25, h: 0.12 },
        ],
      ],
    ];
    for (const f of FRAMES)
      for (const [size, marks] of cases) {
        const seen = seenOf(f, true);
        const p = avoidZones(size, now, marks, zones, f, seen);
        const image = imageBox(size, p);
        for (const m of marks)
          expect(reportMark(markBox(m, image), zones, seen).phoneLost).toBeLessThan(0.015);
      }
    const good = initial().place;
    expect(avoidZones(img(3600, 1200), good, SAMPLE_MARKS, zones, 'safe', SEEN)).toBe(good);
    expect(avoidZones(img(100, 100), now, [], zones, 'safe', SEEN)).toBe(now);
  });
});

describe('參考線', () => {
  it('透明、沒有圖片；沒有字的那一種真的沒有字；安全框的位置對', () => {
    for (const f of FRAMES) {
      const d = { ...initial(), frame: f };
      const words = guidePicture(d, true);
      const plain = guidePicture(d, false);
      expect([words.width, words.height, words.background]).toEqual([
        canvasOf(f).w,
        1200,
        undefined,
      ]);
      const all = [...flat(words.items), ...flat(plain.items)];
      expect(all.some((s) => s.type === 'image')).toBe(false);
      expect(flat(plain.items).some((s) => s.type === 'text')).toBe(false);
      const texts = flat(words.items).flatMap((s) => (s.type === 'text' ? [s.text] : []));
      for (const t of ['時間', '前鏡頭', '返回鍵', '右上的按鈕', '頭像', '臉、Logo、標題'])
        expect(texts).toContain(t);
    }
  });
});

describe('存檔', () => {
  it('存了讀回來一模一樣；壞資料整理成可以用的', () => {
    const d = initial();
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
    expect(normalize(null)).toEqual(d);
    const bad = normalize({
      frame: 'x',
      place: { zoom: 9999, x: 'a' },
      color: 'red',
      marks: [{ id: 'a' }, { id: 'a', w: 9 }, 5, 1, 2, 3, 4, 5],
      camera: 3,
      name: 7,
    });
    expect(bad.frame).toBe('safe');
    expect(bad.place).toEqual({ zoom: 400, x: 0, y: 0 });
    expect(bad.marks).toHaveLength(6);
    expect(new Set(bad.marks.map((m: Mark) => m.id)).size).toBe(6);
    expect(bad.marks.every((m) => m.w <= 1 && m.h > 0)).toBe(true);
    expect([bad.camera, bad.name, bad.color]).toEqual([d.camera, d.name, d.color]);
    /* 刪光的框不會自己回來 */
    expect(normalize({ ...d, marks: [] }).marks).toEqual([]);
  });
});
