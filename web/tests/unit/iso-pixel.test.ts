/** 等距像素場景：場景與東西都畫得出來、放與轉、瀑布、燈、會動的頭尾相接 */
import { describe, expect, it } from 'vitest';
import { drawFrame, type FrameOptions } from '@/tools/iso-pixel/frame';
import { type Cell, sizeOf } from '@/tools/iso-pixel/grid';
import {
  applyScene,
  type IsoDoc,
  initialDoc,
  itemAt,
  normalize,
  putThing,
  resize,
  WEATHERS,
} from '@/tools/iso-pixel/model';
import { SCENES } from '@/tools/iso-pixel/presets';
import { type Rendered, render } from '@/tools/iso-pixel/render';
import { THING_GROUPS, THING_IDS, thingOf } from '@/tools/iso-pixel/things';

const empty = (n = 6, cell: Cell = { g: 'grass', z: 2 }): IsoDoc => ({
  ...initialDoc(),
  w: n,
  h: n,
  cells: Array.from({ length: n * n }, () => ({ ...cell })),
  items: [],
});
const solid = (r: Rendered) => {
  let n = 0;
  for (let i = 3; i < r.rgba.length; i += 4) if (r.rgba[i]) n++;
  return n;
};
const light = (r: Rendered, cell: number) => {
  let s = 0;
  let n = 0;
  r.pick.forEach((p, i) => {
    if (p !== cell) return;
    s += r.rgba[i * 4]! + r.rgba[i * 4 + 1]! + r.rgba[i * 4 + 2]!;
    n++;
  });
  return s / n;
};
const options = (patch: Partial<FrameOptions> = {}): FrameOptions => ({
  frames: 24,
  weather: 'none',
  amount: 60,
  time: 'day',
  back: null,
  seconds: 3,
  ...patch,
});

describe('等距像素場景', () => {
  it('每個現成的場景都畫得出來、東西沒有重疊、存得回來、同編號一樣', () => {
    for (const s of SCENES) {
      const d = initialDoc();
      applyScene(d, s.id, 7);
      expect(normalize(structuredClone(d)), s.label).toEqual(d);
      const again = initialDoc();
      applyScene(again, s.id, 7);
      expect(again).toEqual(d);
      for (const i of d.items) {
        const [w, h] = sizeOf(i);
        expect(i.x >= 0 && i.y >= 0 && i.x + w <= d.w && i.y + h <= d.h, `${s.label} ${i.k}`).toBe(
          true,
        );
      }
      const r = render(d);
      expect(solid(r), s.label).toBeGreaterThan(3000);
      expect(r.pick.reduce((a, b) => Math.max(a, b), 0)).toBeLessThan(d.w * d.h);
    }
  }, 60_000);
  it('每一種東西、每個方向、每種顏色都畫得出東西', () => {
    const bare = solid(render({ ...empty(), outline: false }));
    for (const g of THING_GROUPS) expect(THING_IDS.some((k) => thingOf(k).group === g)).toBe(true);
    for (const k of THING_IDS) {
      const colors = thingOf(k).colors?.length ?? 1;
      const seen = new Set<string>();
      for (let c = 0; c < colors; c++) {
        const d = { ...empty(), items: [{ k, x: 1, y: 1, r: 0, c }] };
        const r = render(d);
        expect(solid(r), k).toBeGreaterThanOrEqual(bare);
        seen.add(r.rgba.filter((_, i) => i % 5 === 0).join());
      }
      expect(seen.size, k).toBe(colors);
      const turned = { ...empty(), items: [{ k, x: 1, y: 1, r: 1 + (k.length % 3), c: 0 }] };
      expect(solid(render(turned)), k).toBeGreaterThanOrEqual(bare);
    }
  }, 60_000);
  it('放、再點一次轉方向、換顏色；縮小後放不下的拿掉', () => {
    const d = empty(8);
    const bed = THING_IDS.find(
      (k) => thingOf(k).w + thingOf(k).h === 3 && (thingOf(k).colors?.length ?? 0) > 1,
    )!;
    expect(putThing(d, { k: bed, x: 2, y: 2, r: 0, c: 0 })).toBe(true);
    putThing(d, { k: bed, x: 2, y: 2, r: 0, c: 0 });
    expect(d.items).toHaveLength(1);
    expect(d.items[0]!.r).toBe(1);
    putThing(d, { k: bed, x: 2, y: 2, r: 0, c: 1 });
    expect(d.items[0]).toMatchObject({ r: 1, c: 1 });
    expect(itemAt(d, 2, 2)?.k).toBe(bed);
    putThing(d, { k: bed, x: 6, y: 6, r: 0, c: 0 });
    expect(d.items).toHaveLength(2);
    resize(d, 6, 6);
    expect(d.items).toHaveLength(1);
    expect(d.cells).toHaveLength(36);
  });
  it('高低差的水有瀑布，一樣高的沒有', () => {
    const d = empty(6, { g: 'water', z: 1 });
    expect(render(d).water.kind.includes(1)).toBe(false);
    for (let i = 0; i < 18; i++) d.cells[i] = { g: 'water', z: 5 };
    expect(render(d).water.kind.includes(1)).toBe(true);
  });
  it('晚上比白天暗，燈的旁邊比較亮', () => {
    const d = empty(10);
    const day = light(render({ ...d, time: 'day' }), 11);
    const night = { ...d, time: 'night' as const };
    const dark = light(render(night), 11);
    expect(dark).toBeLessThan(day * 0.8);
    const lamp = render({ ...night, items: [{ k: 'campfire', x: 2, y: 1, r: 0, c: 0 }] });
    expect(light(lamp, 11)).toBeGreaterThan(dark * 1.1);
  });
  it('會動的：每一種天氣都會動、頭尾接得起來', () => {
    const d = initialDoc();
    applyScene(d, 'valley', 7);
    const r = render(d);
    for (const weather of WEATHERS) {
      const o = options({ weather, time: weather === 'fireflies' ? 'night' : 'day' });
      const a = drawFrame(r, 0, o);
      expect(drawFrame(r, o.frames, o), weather).toEqual(a);
      expect(drawFrame(r, 7, o), weather).not.toEqual(a);
    }
    /* 透明背景：角落是空的；有顏色就填滿 */
    expect(drawFrame(r, 0, options())[3]).toBe(0);
    expect(drawFrame(r, 0, options({ back: '#112233' })).slice(0, 4)).toEqual(
      new Uint8ClampedArray([17, 34, 51, 255]),
    );
  });
  it('壞掉的存檔補回能用的', () => {
    const d = normalize({ w: 8, h: 8, cells: [], items: [{ k: 'nope' }], season: '?' });
    expect(d.cells).toHaveLength(d.w * d.h);
    expect(d.season).toBe(initialDoc().season);
    expect(d.items.every((i) => THING_IDS.includes(i.k))).toBe(true);
  });
});
