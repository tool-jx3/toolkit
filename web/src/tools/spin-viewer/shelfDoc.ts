/** 展示架的文件（規格 3.8）：放了誰、架子的樣子 */
import type { AssetImageRef } from '@/core/assets';
import { asArray, asBool, asHex, asInt, asNumber, asOneOf, asRecord, asText } from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';
import { asDisplay, type Display } from './display';

export const MAX_SHELF = 10;
export const RACKS = ['wood', 'white', 'black', 'none'] as const;
export interface ShelfItem {
  id: string;
  name: string;
  /** 只有角色的一圈，排成一張大圖；罩子和底座畫的時候才照 display 做 */
  image: AssetImageRef;
  count: number;
  cols: number;
  /** 大圖裡一格的大小（px） */
  cw: number;
  ch: number;
  lo: number;
  hi: number;
  loop: boolean;
  /** 多大（%） */
  size: number;
  display: Display;
}
export interface Shelf {
  items: ShelfItem[];
  rack: (typeof RACKS)[number];
  color: string;
  /** 一層幾個；0＝自動 */
  row: number;
  names: boolean;
}
export const initialShelf = (): Shelf => ({
  items: [],
  rack: 'wood',
  color: '#7a4e2e',
  row: 0,
  names: true,
});
export function asShelf(raw: unknown): Shelf {
  const d = asRecord(raw);
  const f = initialShelf();
  const seen = new Set<string>();
  return {
    items: asArray(d.items)
      .slice(0, MAX_SHELF)
      .flatMap((v): ShelfItem[] => {
        const x = asRecord(v);
        const image = asImageRef(x.image);
        const id = asText(x.id, '', 20);
        if (!image || !id || seen.has(id)) return [];
        seen.add(id);
        const count = asInt(x.count, 1, 1, 72);
        const lo = asNumber(x.lo, 0, -360, 360);
        return [
          {
            id,
            name: asText(x.name, '', 40),
            image,
            count,
            cols: asInt(x.cols, 1, 1, 72),
            cw: asInt(x.cw, 1, 1, 4000),
            ch: asInt(x.ch, 1, 1, 4000),
            lo,
            hi: Math.max(lo + 1, asNumber(x.hi, 360, -360, 720)),
            loop: asBool(x.loop, true),
            size: asNumber(x.size, 100, 50, 150),
            display: asDisplay(x.display),
          },
        ];
      }),
    rack: asOneOf(d.rack, RACKS, f.rack),
    color: asHex(d.color, f.color),
    row: asInt(d.row, 0, 0, 6),
    names: asBool(d.names, true),
  };
}
