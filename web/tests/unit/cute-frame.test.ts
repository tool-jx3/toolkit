/** 可愛相框（docs/refactor/specs/cute-frame.md）：存檔、範本、每種零件都畫得出來、邊線的斷點與對稱 */
import { describe, expect, it } from 'vitest';
import { type Picture, pictureSvg, type Shape } from '@/core/vector';
import { framePicture, outlined, photoRect, sizeOf } from '@/tools/cute-frame/art';
import { CORNER_IDS } from '@/tools/cute-frame/corners';
import { LINE_IDS } from '@/tools/cute-frame/lines';
import * as m from '@/tools/cute-frame/model';
import { MOTIFS } from '@/tools/cute-frame/motifs';
import { type Box, parts, perimeter, spotAt, spots, tracks } from '@/tools/cute-frame/track';

const doc = (o: Partial<m.FrameDoc> = {}): m.FrameDoc => ({ ...m.initialDoc(), ...o });
const svg = (o: Partial<m.FrameDoc>) => pictureSvg(framePicture(doc(o)));
const keys = <K extends string>(o: Record<K, unknown>) => Object.keys(o) as K[];

describe('內容', () => {
  it('存了再讀回來一模一樣', () => {
    const d = JSON.parse(JSON.stringify(m.initialDoc()));
    expect(m.normalize(d)).toEqual(d);
  });
  it.each([null, 'x', -1, 1e9, Number.NaN, [], {}, { id: 3 }])('壞資料 %j 也能用', (bad) => {
    const first = m.initialDoc();
    for (const raw of [bad, Object.fromEntries(Object.keys(first).map((k) => [k, bad]))]) {
      const d = m.normalize(raw);
      expect(m.normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
      expect(Object.keys(d).sort()).toEqual(Object.keys(first).sort());
      expect(pictureSvg(framePicture(d))).not.toMatch(/NaN|undefined|Infinity/);
    }
  });
});

describe('範本與配色', () => {
  it('套用後認得出是哪一個，改一個地方就不是了；尺寸、文字不動', () => {
    expect(new Set(m.PRESETS.map((p) => p.id)).size).toBe(26);
    expect(new Set(m.PRESETS.map((p) => p.name)).size).toBe(26);
    for (const p of m.PRESETS) {
      const d = doc({ size: 'wide', text: '別動我', scale: 80 });
      m.applyPreset(d, p.id);
      expect(m.presetOf(d)).toBe(p.id);
      expect([d.size, d.text, d.scale]).toEqual(['wide', '別動我', 80]);
      expect(m.normalize(d)).toEqual(d);
      expect(m.presetOf({ ...d, margin: d.margin + 1 })).toBe('');
    }
  });
  it('每個範本的圖都不一樣', () => {
    expect(new Set(m.PRESETS.map((p) => svg({ ...p.look, size: 'square' }))).size).toBe(26);
  });
  it('配色認得出來，改一個顏色就是自訂', () => {
    for (const [name, c] of m.PALETTES) expect(m.paletteOf(c)).toBe(name);
    expect(m.paletteOf({ ...m.PALETTES[0]![1], leaf: '#010203' })).toBe('custom');
  });
  it('隨機配一個：同一份結果一樣，尺寸、文字、照片不動', () => {
    const d = doc({ size: 'square', text: '別動我' });
    for (let i = 0; i < 40; i++) {
      const same = structuredClone(d);
      m.shuffle(d);
      m.shuffle(same);
      expect(same).toEqual(d);
      expect(m.normalize(d)).toEqual(d);
      expect([d.size, d.text, d.photo]).toEqual(['square', '別動我', null]);
      expect(pictureSvg(framePicture(d))).not.toMatch(/NaN|undefined|Infinity/);
    }
  });
});

describe('每一種都畫得出來', () => {
  const different = (list: string[]) => {
    for (const s of list) expect(s).not.toMatch(/NaN|undefined|Infinity/);
    expect(new Set(list).size).toBe(list.length);
  };
  it('角落、邊線、圖案', () => {
    different(CORNER_IDS.map((corner) => svg({ corner })));
    different(LINE_IDS.map((line) => svg({ line, corner: 'none', mid: 'none' })));
    different(MOTIFS.map((cornerMotif) => svg({ corner: 'single', cornerMotif })));
    different(MOTIFS.map((lineMotif) => svg({ line: 'vine', lineMotif })));
  });
  it('中間、底紙、文字、描邊', () => {
    different(keys(m.MIDS).map((mid) => svg({ mid })));
    different(keys(m.MID_SIDES).map((midSides) => svg({ mid: 'one', midSides })));
    different(keys(m.MATS).map((mat) => svg({ mat })));
    different(keys(m.MAT_EDGES).map((matEdge) => svg({ mat: 'plain', matEdge })));
    different(keys(m.CAPTIONS).map((caption) => svg({ caption })));
    different([0, 4, 9].map((edge) => svg({ edge })));
  });
  it('沒有字就不畫緞帶', () => {
    expect(svg({ caption: 'banner', text: '  ' })).toBe(svg({ caption: 'none' }));
  });
  it('極端的尺寸與大小', () => {
    for (const [width, height] of [
      [200, 4096],
      [4096, 200],
      [200, 200],
    ] as const)
      for (const corner of CORNER_IDS)
        expect(
          svg({
            size: 'custom',
            width,
            height,
            corner,
            mid: 'swash',
            scale: 180,
            margin: 160,
            radius: 300,
            mat: 'dots',
            matEdge: 'lace',
            matWidth: 200,
            caption: 'banner',
            scatter: true,
          }),
        ).not.toMatch(/NaN|undefined|Infinity/);
  });
});

describe('尺寸', () => {
  it('六種尺寸，自訂照填的', () => {
    expect(m.SIZE_IDS.map((size) => sizeOf(doc({ size })).join('x'))).toEqual([
      '1080x1920',
      '1080x1350',
      '1200x1600',
      '1080x1080',
      '1920x1080',
      '1440x1080',
    ]);
    expect(sizeOf(doc({ size: 'custom', width: 700, height: 300 }))).toEqual([700, 300]);
  });
  it('換尺寸時裝飾一樣大（以短邊算）', () => {
    const scale = (p: Picture) => (p.items[0] as Extract<Shape, { type: 'group' }>).scale;
    expect(scale(framePicture(doc({ size: 'story' })))).toBe(1);
    expect(scale(framePicture(doc({ size: 'wide' })))).toBe(1);
    expect(scale(framePicture(doc({ size: 'photo' })))).toBeCloseTo(1200 / 1080);
  });
  it('照片先填滿，再照放大與位置移動', () => {
    const img = { width: 200, height: 100 };
    expect(photoRect(doc(), img, 100, 100)).toEqual({ x: -50, y: 0, w: 200, h: 100 });
    expect(photoRect(doc({ photoZoom: 200, photoX: 10 }), img, 100, 100)).toEqual({
      x: -140,
      y: -50,
      w: 400,
      h: 200,
    });
  });
});

describe('沿著方框走', () => {
  const box: Box = { x0: 10, y0: 20, x1: 410, y1: 620, r: 30 };
  const none = [0, 0, 0, 0] as const;
  it('從上邊中點順時針，走到一半是下邊中點', () => {
    const total = perimeter(box);
    expect(spotAt(box, 0)).toMatchObject({ x: 210, y: 20, angle: 0 });
    const half = spotAt(box, total / 2);
    expect([half.x, half.y]).toEqual([expect.closeTo(210), expect.closeTo(620)]);
    expect(spotAt(box, total / 4).x).toBeCloseTo(410);
    expect(spotAt(box, -5).x).toBeCloseTo(205);
  });
  it('沒有空出來是封閉的一圈，左右、上下對稱', () => {
    const [t, ...more] = tracks(box, { corner: 0, mid: none });
    expect(more).toEqual([]);
    expect(t!.closed).toBe(true);
    expect(parts(t!, 24, 4) % 4).toBe(0);
    const at = spots(t!, 24, 4).map((s) => [Math.round(s.x), Math.round(s.y)].join());
    const all = new Set(at);
    for (const p of at) {
      const [x, y] = p.split(',').map(Number) as [number, number];
      /* 四捨五入可能差 1 */
      const near = (a: number, b: number) =>
        [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => all.has(`${a + i},${b + j}`)));
      expect(near(420 - x, y)).toBe(true);
      expect(near(x, 640 - y)).toBe(true);
    }
  });
  it('角落與中間空出來：八段，每段離角落夠遠', () => {
    const list = tracks(box, { corner: 80, mid: [40, 40, 40, 40] });
    expect(list).toHaveLength(8);
    for (const t of list)
      for (const s of spots(t, 10)) {
        const dx = Math.min(s.x - box.x0, box.x1 - s.x);
        const dy = Math.min(s.y - box.y0, box.y1 - s.y);
        expect(Math.max(dx, dy)).toBeGreaterThanOrEqual(79.9);
      }
    expect(tracks(box, { corner: 0, mid: [40, 0, 0, 0] })).toHaveLength(1);
    expect(tracks(box, { corner: 80, mid: none })).toHaveLength(4);
  });
});

it('描邊：反光不描，縮小的群組照成品的粗細算', () => {
  const [g] = outlined(
    [
      {
        type: 'group',
        scale: 0.5,
        items: [
          { type: 'circle', x: 0, y: 0, r: 5, fill: '#f00' },
          { type: 'circle', x: 0, y: 0, r: 5, fill: '#fff', opacity: 0.5 },
        ],
      },
    ],
    4,
    '#ffffff',
  );
  expect((g as Extract<Shape, { type: 'group' }>).items).toEqual([
    expect.objectContaining({ fill: '#ffffff', stroke: '#ffffff', width: 16 }),
  ]);
});
