/** 素材庫：分類沒有漏、小圖對得到、上色、檔名 */
import { describe, expect, it } from 'vitest';
import { ARTS } from '@/core/artlib/arts';
import { artGroups, artThumb, hasClear, nextPlate } from '@/core/artlib/gallery';
import { drawnShapes, INKS, pickLabel, tintPixels } from '@/core/artlib/make';
import { PLATES } from '@/core/artlib/photo';
import { PIECE_IDS } from '@/core/handdrawn';
import { MOTIFS } from '@/core/vector/motifs';
import { PROP_IDS } from '@/core/vector/papercuts';

const items = (kind: 'item' | 'photo') => artGroups(kind).flatMap((g) => g.items);

describe('素材庫', () => {
  it('每張館藏圖與每種景都在某一類裡，剛好一次，而且有名字與小圖', () => {
    const all = [...items('item'), ...items('photo')];
    expect(all).toHaveLength(ARTS.length + Object.keys(PLATES).length);
    expect(new Set(all.map((q) => q.art)).size).toBe(all.length);
    const cells = new Set(all.map((q) => artThumb(q.art)?.backgroundPosition));
    expect(cells.size).toBe(all.length);
    for (const q of all) expect(q.label, q.art).not.toBe('');
    expect(artThumb('nope')).toBeUndefined();
  });
  it('去背物品有透明的地方，照片沒有；景看種類', () => {
    for (const q of items('item')) expect(hasClear(q.art), q.art).toBe(true);
    expect(hasClear('sea')).toBe(false);
    expect(hasClear('plate:peaks:3')).toBe(true);
    expect(hasClear('plate:corridor:1')).toBe(false);
  });
  it('景換一種長相會繞回來；館藏圖沒有別的長相', () => {
    expect(nextPlate('plate:peaks:1')).toBe('plate:peaks:2');
    expect(nextPlate('plate:peaks:99')).toBe('plate:peaks:1');
    expect(nextPlate('violin')).toBeNull();
  });
  it('上色：黑變成暗的顏色、白變成亮的、透明度不動；剪影全部是暗的顏色', () => {
    const src = [0, 0, 0, 255, 255, 255, 255, 128];
    const two = new Uint8ClampedArray(src);
    tintPixels(two, '#102030', '#a0b0c0', false);
    expect([...two]).toEqual([16, 32, 48, 255, 160, 176, 192, 128]);
    const flat = new Uint8ClampedArray(src);
    tintPixels(flat, '#102030', '#a0b0c0', true);
    expect([...flat]).toEqual([16, 32, 48, 255, 16, 32, 48, 128]);
  });
  it('每種剪紙與小圖案在每組配色都畫得出來，也有名字', () => {
    for (const ink of INKS.keys()) {
      for (const id of PROP_IDS) expect(drawnShapes({ from: 'cut', id }, ink).length).toBeTruthy();
      for (const id of MOTIFS) expect(drawnShapes({ from: 'motif', id }, ink).length).toBeTruthy();
    }
    for (const id of MOTIFS) expect(pickLabel({ from: 'motif', id })).not.toBe('');
    expect(pickLabel({ from: 'art', art: 'violin' })).toBe('小提琴');
    for (const id of PIECE_IDS) expect(pickLabel({ from: 'drawn', id })).not.toBe('');
  });
});
